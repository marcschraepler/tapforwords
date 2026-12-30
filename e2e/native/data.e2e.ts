import type { Page } from '@playwright/test';
import { pageUntil, newTile, PNG, restore } from '../helpers';
import { calls, expect, test } from './helpers';
import { webPort } from '../ports';

const photos = (page: Page) => page.locator('[data-app-tiles] > li[data-app-own="foto"]');

async function newPhotoTile(page: Page, sentence: string): Promise<void> {
  await newTile(page);
  await page.locator('#app-new-sentence').fill(sentence);
  await page.locator('[data-app-photo-choice]').setInputFiles(PNG);
  await page.locator('[data-app-new] [type="submit"]').click();
  await expect(photos(page)).toHaveCount(1);
}

test('lost web storage including photos comes back from the copy', async ({ page, dateien: files }) => {
  await page.goto('/de/');
  await newPhotoTile(page, 'Mein Hund');
  await expect.poll(() => Object.keys(files).some((p) => p.startsWith('tfw-daten/foto-'))).toBe(true);
  await expect.poll(() => Object.values(files).join('')).toContain('"text":"Mein Hund"');

  // A file without scripts, so that nothing of the app runs while deleting.
  await page.goto('/bridge.js');
  await page.evaluate(
    () =>
      new Promise<void>((done) => {
        localStorage.clear();
        sessionStorage.clear();
        indexedDB.deleteDatabase('navigator-sprechhilfe-fotos').onsuccess = () => done();
      }),
  );
  await page.goto('/de/');
  await expect(photos(page)).toHaveCount(1);
});

for (const platform of ['android', 'ios'] as const)
  test.describe(platform, () => {
    test.use({ plattformName: platform });
    test('lost topics come back from the copy together with their own photo', async ({ page, dateien: files }) => {
      await page.goto('/de/');
      await newPhotoTile(page, 'Mein Hund');
      await page.goto('/de/help/my-topics/');
      await page.locator('[data-create]').click();
      await page.locator('#app-topic-name').fill('Mein Garten');
      // “New topic” lay where “Change picture” is now; within a second that counts as a double tap.
      await page.waitForTimeout(1100);
      await page.locator('[data-open-image]').click();
      await page.locator('[data-topic-gallery-file]').setInputFiles(PNG);
      await expect(page.locator('[data-topic-image] image')).toHaveAttribute('href', /^data:/);
      await page.locator('[data-open-add]').click();
      await page.waitForTimeout(1100);
      await page.locator('[data-group="own"]').click();
      await page.waitForTimeout(1100);
      await page.locator('[data-group-list] label').click();
      const main = page.locator('[data-topics-main]');
      await main.click();
      await page.waitForTimeout(1100);
      await main.click();
      await expect(main).toHaveText('Fertig');
      await page.locator('[data-open-sort]').click();
      await page.locator('[data-sort-topic^="t:"]').click();
      await page.waitForTimeout(1100);
      await page.locator('[data-sort-topic="hospital"]').click();
      await main.click();
      await expect(main).toHaveText('Fertig');
      await page.waitForTimeout(1100);
      await main.click();
      await expect.poll(() => Object.values(files).join('')).toContain('Mein Garten');
      await page.goto('/bridge.js');
      await page.evaluate(() => new Promise<void>((done) => {
        localStorage.clear();
        sessionStorage.clear();
        indexedDB.deleteDatabase('navigator-sprechhilfe-fotos').onsuccess = () => done();
      }));
      // Restoring leads to the home page.
      await page.goto('/de/');
      await expect(photos(page)).toHaveCount(1);
      await page.goto('/de/boards/');
      await expect(page.locator('[data-app-topic^="t:"] image')).toHaveAttribute('href', /^data:/);
      await expect(page.locator('[data-app-topics] > li').first()).toContainText('Mein Garten');
      await page.getByRole('link', { name: 'Mein Garten' }).click();
      await expect(page.locator('[data-app-tiles] > li img')).toBeVisible();
    });
  });

test('a backup from the web app can be loaded', async ({ page, browser }, info) => {
  const web = await browser.newContext({ baseURL: `http://localhost:${webPort(info.parallelIndex)}`, serviceWorkers: 'block', acceptDownloads: true });
  await web.addInitScript(() => Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined }));
  const alt = await web.newPage();
  await alt.goto('/de/');
  await alt.evaluate(() => localStorage.setItem('navigator-sprechhilfe-saetze', '["Mein ganz eigener Satz"]'));
  await alt.reload();
  await newPhotoTile(alt, 'Mein Hund');
  await alt.goto('/de/help/backup/');
  const [download] = await Promise.all([alt.waitForEvent('download'), alt.locator('[data-app-backup-save]').click()]);
  const file = await download.path();

  await page.goto('/de/help/backup/');
  await restore(page, file!);
  await expect(page.locator('[data-app-backup-message]')).toBeVisible();
  await page.goto('/de/');
  await expect(page.locator('li[data-app-own="satz"]')).toHaveCount(1);
  await expect(photos(page)).toHaveCount(1);
  await web.close();
});

test('passing on a tile goes to the save dialog with only this tile', async ({ page, dateien: files }) => {
  await page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-saetze', '["Mein Satz.","Geheim."]'));
  await page.goto('/de/help/backup/');
  await page.locator('[data-app-tileshare-give]').click();
  await page.locator('[data-app-tileshare-list] > li').filter({ hasText: 'Mein Satz.' }).locator('label').click();
  await page.locator('[data-app-tileshare-confirm]').click();
  await expect.poll(async () => (await calls(page, 'Save')).length).toBe(1);
  expect((await calls(page, 'Save'))[0]!.optionen.name).toMatch(/^tap-for-words-tiles-.*\.json$/);
  const written = (await calls(page, 'Filesystem')).find((a) => a.method === 'writeFile' && String(a.optionen.path).startsWith('ausgabe/'))!;
  const content = Buffer.from(String(written.optionen.data), 'base64').toString();
  expect(content).toContain('Mein Satz.');
  expect(content).not.toContain('Geheim.');
  await expect.poll(() => Object.keys(files).filter((p) => p.startsWith('ausgabe/'))).toEqual([]);
});

test('without voice and recording a message appears', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('navigator-sprechhilfe-saetze', '["Mein ganz eigener Satz"]');
    const w = window as unknown as { native: { fail: Record<string, string> } };
    w.native.fail['SpeechOutput.speak'] = 'no voice';
  });
  await page.goto('/de/');
  await pageUntil(page, 'li[data-app-own="satz"] .app-tile');
  await page.locator('li[data-app-own="satz"] .app-tile').click();
  await expect(page.getByRole('dialog').getByRole('paragraph').filter({ hasText: 'Vorlesen ist gerade nicht möglich. Bitte lesen Sie den Text.' })).toBeVisible();
});

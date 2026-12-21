import type { Page } from '@playwright/test';
import { pageUntil, newTile, PNG } from '../helpers';
import { expect, test } from './helpers';

const photos = (page: Page) => page.locator('[data-sh-kacheln] > li[data-sh-eigen="foto"]');

async function newPhotoTile(page: Page, sentence: string): Promise<void> {
  await newTile(page);
  await page.locator('#sh-neuer-satz').fill(sentence);
  await page.locator('[data-sh-foto-wahl]').setInputFiles(PNG);
  await page.locator('[data-sh-neu] [type="submit"]').click();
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

test('a backup from the web app can be loaded', async ({ page, browser }) => {
  const web = await browser.newContext({ baseURL: 'http://localhost:4173', serviceWorkers: 'block', acceptDownloads: true });
  await web.addInitScript(() => Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined }));
  const alt = await web.newPage();
  await alt.goto('/de/');
  await alt.evaluate(() => localStorage.setItem('navigator-sprechhilfe-saetze', '["Mein ganz eigener Satz"]'));
  await alt.reload();
  await newPhotoTile(alt, 'Mein Hund');
  await alt.goto('/de/help/backup/');
  const [download] = await Promise.all([alt.waitForEvent('download'), alt.locator('[data-sh-sicherung-speichern]').click()]);
  const file = await download.path();

  await page.goto('/de/help/backup/');
  await page.locator('[data-sh-sicherung-datei]').setInputFiles(file);
  await expect(page.locator('[data-sh-sicherung-meldung]')).toBeVisible();
  await page.goto('/de/');
  await expect(page.locator('li[data-sh-eigen="satz"]')).toHaveCount(1);
  await expect(photos(page)).toHaveCount(1);
  await web.close();
});

test('without voice and recording a message appears', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('navigator-sprechhilfe-saetze', '["Mein ganz eigener Satz"]');
    const w = window as unknown as { nativ: { fail: Record<string, string> } };
    w.nativ.fail['Sprachausgabe.sprechen'] = 'no voice';
  });
  await page.goto('/de/');
  await pageUntil(page, 'li[data-sh-eigen="satz"] .sh-kachel');
  await page.locator('li[data-sh-eigen="satz"] .sh-kachel').click();
  await expect(page.getByRole('dialog').getByRole('paragraph').filter({ hasText: 'Vorlesen ist gerade nicht möglich. Bitte lesen Sie den Text.' })).toBeVisible();
});

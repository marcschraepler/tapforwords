import { readFileSync } from 'node:fs';
import { test, expect, offlineReady, restore } from './helpers';

test('a backup brings back speed, voice gender and vibration, and reports a damaged photo', async ({ page }) => {
  await page.goto('/de/help/backup/');
  await page.evaluate(() => {
    localStorage.setItem('navigator-sprechhilfe-tempo', 'langsam');
    localStorage.setItem('navigator-sprechhilfe-geschlecht', 'm');
    localStorage.setItem('navigator-sprechhilfe-haptik', 'aus');
    localStorage.setItem('navigator-sprechhilfe-grosse-schrift', 'an');
    localStorage.setItem('navigator-sprechhilfe-hoher-kontrast', 'an');
  });
  const download = page.waitForEvent('download');
  await page.locator('[data-app-backup-save]').click();
  const content = JSON.parse(readFileSync((await (await download).path())!, 'utf8')) as Record<string, unknown>;
  expect(content).toMatchObject({ tempo: 'langsam', geschlecht: 'm', haptik: 'aus', grosseSchrift: true, hoherKontrast: true });
  await page.evaluate(() => localStorage.clear());
  const load = (data: object) => restore(page, { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
  await load({ ...content, saetze: ['Hallo.'], fotos: [{ id: 'x', text: 'Anna', erstellt: 1, bild: 'kaputt' }] });
  await expect(page.locator('[data-app-backup-message]')).toContainText('Nicht alle Fotos');
  expect(await page.evaluate(() => ['tempo', 'geschlecht', 'haptik', 'grosse-schrift', 'hoher-kontrast'].map((k) => localStorage.getItem(`navigator-sprechhilfe-${k}`)))).toEqual(['langsam', 'm', 'aus', 'an', 'an']);
  await expect(page.locator('html')).toHaveClass(/app-larger-text app-high-contrast/);
});

test('the card in a second window does not overwrite newer details', async ({ page, context }) => {
  await page.goto('/de/my-card/edit/');
  const second = await context.newPage();
  await second.goto('/de/my-card/edit/');
  await second.locator('input[name="name"]').fill('Anna Muster');
  await expect(page.locator('input[name="name"]')).toHaveValue('Anna Muster');
  await page.locator('input[name="kontaktName"]').fill('Karl');
  const card = await page.evaluate(() => JSON.parse(localStorage.getItem('navigator-sprechhilfe-karte')!) as Record<string, string>);
  expect(card).toMatchObject({ name: 'Anna Muster', kontaktName: 'Karl' });
});

test('with a device voice, the recordings are stored as a fallback too', async ({ page }) => {
  await page.goto('/de/');
  await offlineReady(page);
  await expect.poll(() => page.evaluate(async () => (await (await caches.open('sh-stimmen-de')).keys()).length), { timeout: 20_000 }).toBeGreaterThan(100);
});

test('Loading a backup asks first; “Abbrechen” and Escape change nothing', async ({ page }) => {
  await page.goto('/de/');
  await page.evaluate(() => localStorage.setItem('navigator-sprechhilfe-karte', JSON.stringify({ name: 'Erika Muster' })));
  await page.goto('/de/help/backup/');
  const card = () => page.evaluate(() => localStorage.getItem('navigator-sprechhilfe-karte'));
  const before = await card();
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-app-backup-save]').click()]);
  const file = JSON.parse(readFileSync((await download.path())!, 'utf8')) as Record<string, unknown>;
  const question = page.locator('dialog[data-app-restore][open]');
  for (const way of ['no', 'Escape']) {
    await page.locator('[data-app-backup-file]').setInputFiles({ name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...file, karte: undefined, saetze: ['Neu.'] })) });
    await expect(question).toBeVisible();
    await page.waitForTimeout(700);
    if (way === 'no') await page.locator('[data-app-restore-no]').click();
    else await page.keyboard.press('Escape');
    await expect(question).toHaveCount(0);
    await expect(page.locator('[data-app-backup-load]')).toBeFocused();
    expect(await card()).toBe(before);
    expect(await page.evaluate(() => localStorage.getItem('navigator-sprechhilfe-saetze') ?? '')).not.toContain('Neu.');
  }
});

test('on a large screen the question before loading a backup lies inside the phone frame', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/de/');
  await page.evaluate(() => localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(['Mein Garten'])));
  await page.goto('/de/help/backup/');
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-app-backup-save]').click()]);
  await page.locator('[data-app-backup-file]').setInputFiles((await download.path())!);
  const question = page.locator('dialog[data-app-restore]');
  await expect(question).toBeVisible();
  const [inner, frame] = [(await question.boundingBox())!, (await page.locator('[data-app-root]').boundingBox())!];
  expect(inner.x).toBeGreaterThanOrEqual(frame.x);
  expect(inner.x + inner.width).toBeLessThanOrEqual(frame.x + frame.width);
  expect(inner.y).toBeGreaterThanOrEqual(frame.y);
});

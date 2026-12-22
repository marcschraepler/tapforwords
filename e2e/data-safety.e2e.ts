import { readFileSync } from 'node:fs';
import { test, expect, offlineReady } from './helpers';

test('a backup brings back speed, voice gender and vibration, and reports a damaged photo', async ({ page }) => {
  await page.goto('/de/help/backup/');
  await page.evaluate(() => {
    localStorage.setItem('navigator-sprechhilfe-tempo', 'langsam');
    localStorage.setItem('navigator-sprechhilfe-geschlecht', 'm');
    localStorage.setItem('navigator-sprechhilfe-haptik', 'aus');
  });
  const download = page.waitForEvent('download');
  await page.locator('[data-app-backup-save]').click();
  const content = JSON.parse(readFileSync((await (await download).path())!, 'utf8')) as Record<string, unknown>;
  expect(content).toMatchObject({ tempo: 'langsam', geschlecht: 'm', haptik: 'aus' });
  await page.evaluate(() => localStorage.clear());
  const load = (data: object) => page.locator('[data-app-backup-file]').setInputFiles({ name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
  await load({ ...content, saetze: ['Hallo.'], fotos: [{ id: 'x', text: 'Anna', erstellt: 1, bild: 'kaputt' }] });
  await expect(page.locator('[data-app-backup-message]')).toContainText('Nicht alle Fotos');
  expect(await page.evaluate(() => ['tempo', 'geschlecht', 'haptik'].map((k) => localStorage.getItem(`navigator-sprechhilfe-${k}`)))).toEqual(['langsam', 'm', 'aus']);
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

import { expect, test } from './helpers';

test('deleted web storage is restored from the copy', async ({ page, dateien: files }) => {
  await page.goto('/de/');
  await expect.poll(() => Object.keys(files).filter((p) => p.startsWith('tfw-daten/stand')).length).toBeGreaterThan(0);
  await page.evaluate(async () => {
    localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(['Mein Testsatz.']));
    localStorage.setItem('sh_lang', 'de');
  });
  await expect.poll(() => Object.values(files).join('')).toContain('Mein Testsatz.');
  await page.evaluate(() => localStorage.clear());
  // `clear` itself would be a change; removal by the system is not one.
  await page.evaluate(() => localStorage.removeItem('tfw-kopie-offen'));
  await page.goto('/');
  await expect(page).toHaveURL(/\/de\/$/);
  expect(await page.evaluate(() => localStorage.getItem('navigator-sprechhilfe-saetze'))).toContain('Mein Testsatz.');
  await expect(page.locator('html')).toBeVisible();
});

import { expect, test } from './hilfen';

test('gelöschter Web-Speicher wird aus der Kopie wiederhergestellt', async ({ page, dateien }) => {
  await page.goto('/de/');
  await expect.poll(() => Object.keys(dateien).filter((p) => p.startsWith('tfw-daten/stand')).length).toBeGreaterThan(0);
  await page.evaluate(async () => {
    localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(['Mein Testsatz.']));
    localStorage.setItem('sh_lang', 'de');
  });
  await expect.poll(() => Object.values(dateien).join('')).toContain('Mein Testsatz.');
  await page.evaluate(() => localStorage.clear());
  // `clear` selbst wäre eine Änderung; das Verschwinden durch das System ist keine.
  await page.evaluate(() => localStorage.removeItem('tfw-kopie-offen'));
  await page.goto('/');
  await expect(page).toHaveURL(/\/de\/$/);
  expect(await page.evaluate(() => localStorage.getItem('navigator-sprechhilfe-saetze'))).toContain('Mein Testsatz.');
  await expect(page.locator('html')).toBeVisible();
});

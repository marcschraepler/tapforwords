import { expect, test } from './helpers';

test.use({ locale: 'de-DE' });

test('resetting the whole app also removes the recovery copy', async ({ page, dateien: files }) => {
  await page.goto('/de/');
  await page.evaluate(() => localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(['Mein Testsatz.'])));
  await expect.poll(() => Object.values(files).join('')).toContain('Mein Testsatz.');
  await page.goto('/de/help/reset/');
  await page.locator('[data-app-full]').click();
  await page.waitForTimeout(900);
  await page.locator('[data-app-full-delete]').click();
  await expect(page).toHaveURL(/\/de\/$/);
  const tiles = page.locator('[data-app-start] [data-app-tiles] > li:not([data-app-hidden])');
  await expect(tiles).toHaveCount(6);
  await expect.poll(() => Object.keys(files).length).toBeGreaterThan(0);
  expect(Object.values(files).join('')).not.toContain('Mein Testsatz.');
  await page.goto('/de/');
  await expect(tiles).toHaveCount(6);
});

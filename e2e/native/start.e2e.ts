import { expect, test } from './helpers';

const BASEN = ['/', '/de/', '/fr/', '/it/', '/sv/', '/es/', '/pt/', '/nl/', '/pl/'];

for (const basis of BASEN) {
  test(`Start page ${basis}: a tile shows the sentence large`, async ({ page }) => {
    await page.goto(basis);
    await page.locator('[data-satz]:visible').first().click();
    await expect(page.locator('[data-sh-gross]')).toBeVisible();
    await expect(page.locator('[data-sh-gross-text]')).not.toBeEmpty();
  });
}

test('a saved language leads there on start', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('sh_lang', 'fr');
    // The start page's redirect skips automated browsers.
    Object.defineProperty(navigator, 'webdriver', { configurable: true, get: () => false });
  });
  await page.goto('/');
  await expect(page).toHaveURL(/\/fr\/$/);
});

test('Android: the system font size scales the whole page', async ({ page }) => {
  await page.addInitScript(() => Object.assign(window, { TfwSchrift: { faktor: () => 2 } }));
  await page.goto('/de/');
  await expect(page.locator('html')).toHaveClass(/sh-grosse-schrift/);
  expect(await page.locator('html').evaluate((e) => e.style.fontSize)).toBe('200%');
});

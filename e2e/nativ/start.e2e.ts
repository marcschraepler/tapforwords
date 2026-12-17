import { expect, test } from './hilfen';

const BASEN = ['/', '/de/', '/fr/', '/it/', '/sv/', '/es/', '/pt/', '/nl/', '/pl/'];

for (const basis of BASEN) {
  test(`Startseite ${basis}: eine Kachel zeigt den Satz groß`, async ({ page }) => {
    await page.goto(basis);
    await page.locator('[data-satz]:visible').first().click();
    await expect(page.locator('[data-sh-gross]')).toBeVisible();
    await expect(page.locator('[data-sh-gross-text]')).not.toBeEmpty();
  });
}

test('gespeicherte Sprache führt beim Start dorthin', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('sh_lang', 'fr');
    // Die Weiche der Startseite lässt automatisierte Browser aus.
    Object.defineProperty(navigator, 'webdriver', { configurable: true, get: () => false });
  });
  await page.goto('/');
  await expect(page).toHaveURL(/\/fr\/$/);
});

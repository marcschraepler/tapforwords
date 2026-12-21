import { test, expect, tileManager } from './helpers';

const SIZES = [[320, 568], [375, 667], [390, 844], [667, 375], [768, 1024]] as const;
const LEVELS = [
  ['standard', 6],
  ['gross', 4],
  ['sehr-gross', 2],
] as const;

for (const [level, per] of LEVELS) {
  for (const [width, height] of SIZES) {
    test(`Tile size ${level} at ${width}×${height}: nothing overflows, words stay whole`, async ({ page }) => {
      await page.setViewportSize({ width: width, height: height });
      if (level !== 'standard') await page.addInitScript((g) => localStorage.setItem('navigator-sprechhilfe-kachelgroesse', g), level);
      await page.goto('/de/');
      const tiles = page.locator('[data-app-start] [data-app-tiles] > li:not([data-app-off]):not([data-app-hidden])');
      await expect(tiles).toHaveCount(per);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      for (const w of await page.locator('[data-app-start] [data-app-tiles] > li:not([data-app-off]):not([data-app-hidden]) .app-word').all()) {
        expect(await w.evaluate((e) => e.scrollWidth - e.clientWidth), await w.textContent() ?? '').toBeLessThanOrEqual(1);
      }
    });
  }
}

test('“Anfang” leads from the last page back to page 1 with very large tiles', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-kachelgroesse', 'sehr-gross'));
  await page.goto('/de/');
  const state = page.locator('[data-app-state]');
  await expect(state).toContainText('1');
  const next = page.locator('[data-app-page="1"]');
  while (await next.isEnabled()) await next.click();
  await expect(page.locator('[data-app-first]')).toHaveAttribute('aria-disabled', 'false');
  await page.locator('[data-app-first]').click();
  await expect(page.locator('[data-app-first]')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('[data-app-tiles] > li:not([data-app-off]):not([data-app-hidden]) .app-word').first()).toHaveText('Hilfe');
});

test('Selection under “Anpassen” applies on the board after “Fertig”, also after reload', async ({ page }) => {
  await page.goto('/de/');
  await tileManager(page);
  await page.getByRole('radio', { name: '4 Groß' }).click();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.locator('[data-app-tiles] > li:not([data-app-off]):not([data-app-hidden])')).toHaveCount(4);
  await page.reload();
  await expect(page.locator('[data-app-tiles] > li:not([data-app-off]):not([data-app-hidden])')).toHaveCount(4);
});

test('My data: “Kommunikationstafel drucken” opens the print page and leads back', async ({ page }) => {
  await page.goto('/de/help/backup/');
  await page.getByRole('link', { name: 'Kommunikationstafel drucken' }).click();
  await expect(page).toHaveURL(/\/de\/help\/print-board\/$/);
  await page.locator('a.app-back').click();
  await expect(page).toHaveURL(/\/de\/help\/backup\/$/);
});

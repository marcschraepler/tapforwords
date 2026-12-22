import { writeFileSync } from 'node:fs';
import { test, expect } from './helpers';

/** With TFW_PDF_DIR the PDFs land in this folder for visual inspection. */
const FOLDER = process.env.TFW_PDF_DIR;

for (const count of [18, 30, 50]) {
  test(`board printing with ${count} tiles: rows stay whole, the page count fits`, async ({ page }) => {
    await page.goto('/de/help/print-board/');
    if (count > 18) {
      // Counted below: on a slow machine the page may not have drawn its tiles yet.
      await expect(page.locator('.std-feld')).toHaveCount(18);
      // Unhidden library tiles turn the 18 default tiles into the larger board.
      await page.evaluate((n) => {
        const all = Object.keys(JSON.parse(document.getElementById('app-print-data')!.textContent ?? '{}'));
        const fallbackValue = [...document.querySelectorAll('.std-feld')].length;
        const extra = all.slice(-(n - fallbackValue));
        localStorage.setItem('navigator-sprechhilfe-ordnung', JSON.stringify({ tafel: { r: [], aus: [], ein: extra } }));
      }, count);
      await page.reload();
    }
    await expect(page.locator('[data-app-print]')).toHaveAttribute('aria-disabled', 'false');
    await expect(page.locator('.std-feld')).toHaveCount(count);
    await page.emulateMedia({ media: 'print' });
    const rules = await page.locator('.std-reihe').first().evaluate((e) => getComputedStyle(e).breakInside);
    expect(rules).toBe('avoid');
    const pdf = await page.pdf({ preferCSSPageSize: true, format: 'A4' });
    const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
    const rows = Math.ceil(count / 3);
    // Answers 22 mm plus at least 55 mm per row on 269 mm usable height.
    expect(pages).toBeGreaterThanOrEqual(Math.ceil((22 + rows * 55) / 269));
    expect(pages).toBeLessThanOrEqual(Math.ceil((22 + rows * 75) / 269) + 1);
    if (FOLDER) writeFileSync(`${FOLDER}/tafel-${count}.pdf`, pdf);
  });
}

test('board printing: the app header is absent in print, the source line is there', async ({ page }) => {
  await page.goto('/de/help/print-board/');
  await expect(page.locator('[data-app-print]')).toHaveAttribute('aria-disabled', 'false');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.app-bar').first()).toBeHidden();
  await expect(page.locator('.std-herkunft')).toBeVisible();
  await expect(page.locator('[data-app-print]')).toBeHidden();
});

import { writeFileSync } from 'node:fs';
import { test, expect } from './helpers';

/** With TFW_PDF_DIR the PDFs land in this folder for visual inspection. */
const ORDNER = process.env.TFW_PDF_DIR;

for (const anzahl of [18, 30, 50]) {
  test(`board printing with ${anzahl} tiles: rows stay whole, the page count fits`, async ({ page }) => {
    await page.goto('/de/help/print-board/');
    if (anzahl > 18) {
      // Unhidden library tiles turn the 18 default tiles into the larger board.
      await page.evaluate((n) => {
        const alle = Object.keys(JSON.parse(document.getElementById('sh-druck-daten')!.textContent ?? '{}'));
        const standard = [...document.querySelectorAll('.std-feld')].length;
        const extra = alle.slice(-(n - standard));
        localStorage.setItem('navigator-sprechhilfe-ordnung', JSON.stringify({ tafel: { r: [], aus: [], ein: extra } }));
      }, anzahl);
      await page.reload();
    }
    await expect(page.locator('[data-sh-drucken]')).toHaveAttribute('aria-disabled', 'false');
    await expect(page.locator('.std-feld')).toHaveCount(anzahl);
    await page.emulateMedia({ media: 'print' });
    const regeln = await page.locator('.std-reihe').first().evaluate((e) => getComputedStyle(e).breakInside);
    expect(regeln).toBe('avoid');
    const pdf = await page.pdf({ preferCSSPageSize: true, format: 'A4' });
    const seiten = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
    const reihen = Math.ceil(anzahl / 3);
    // Answers 22 mm plus at least 55 mm per row on 269 mm usable height.
    expect(seiten).toBeGreaterThanOrEqual(Math.ceil((22 + reihen * 55) / 269));
    expect(seiten).toBeLessThanOrEqual(Math.ceil((22 + reihen * 75) / 269) + 1);
    if (ORDNER) writeFileSync(`${ORDNER}/tafel-${anzahl}.pdf`, pdf);
  });
}

test('board printing: the app header is absent in print, the source line is there', async ({ page }) => {
  await page.goto('/de/help/print-board/');
  await expect(page.locator('[data-sh-drucken]')).toHaveAttribute('aria-disabled', 'false');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.sh-leiste').first()).toBeHidden();
  await expect(page.locator('.std-herkunft')).toBeVisible();
  await expect(page.locator('[data-sh-drucken]')).toBeHidden();
});

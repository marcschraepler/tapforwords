import { writeFileSync } from 'node:fs';
import { test, expect } from './hilfen';

/** Mit TFW_PDF_DIR landen die PDFs zur Sichtprüfung in diesem Ordner. */
const ORDNER = process.env.TFW_PDF_DIR;

for (const anzahl of [18, 30, 50]) {
  test(`Tafeldruck mit ${anzahl} Kacheln: Reihen bleiben ganz, die Seitenzahl passt`, async ({ page }) => {
    await page.goto('/de/help/print-board/');
    if (anzahl > 18) {
      // Eingeblendete Bibliothekskacheln machen aus den 18 Standardkacheln die größere Tafel.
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
    // Antworten 22 mm plus je Reihe mindestens 55 mm auf 269 mm nutzbarer Höhe.
    expect(seiten).toBeGreaterThanOrEqual(Math.ceil((22 + reihen * 55) / 269));
    expect(seiten).toBeLessThanOrEqual(Math.ceil((22 + reihen * 75) / 269) + 1);
    if (ORDNER) writeFileSync(`${ORDNER}/tafel-${anzahl}.pdf`, pdf);
  });
}

test('Tafeldruck: Kopfzeile der App fehlt im Druck, die Herkunftszeile steht', async ({ page }) => {
  await page.goto('/de/help/print-board/');
  await expect(page.locator('[data-sh-drucken]')).toHaveAttribute('aria-disabled', 'false');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.sh-leiste').first()).toBeHidden();
  await expect(page.locator('.std-herkunft')).toBeVisible();
  await expect(page.locator('[data-sh-drucken]')).toBeHidden();
});

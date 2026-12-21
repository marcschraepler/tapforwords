import { test, expect } from './hilfen';

const GROESSEN = [[320, 568], [375, 667], [390, 844], [667, 375], [768, 1024]] as const;
const STUFEN = [
  ['standard', 6],
  ['gross', 4],
  ['sehr-gross', 2],
] as const;

for (const [stufe, je] of STUFEN) {
  for (const [breite, hoehe] of GROESSEN) {
    test(`Kachelgröße ${stufe} bei ${breite}×${hoehe}: nichts läuft über, Wörter bleiben ganz`, async ({ page }) => {
      await page.setViewportSize({ width: breite, height: hoehe });
      if (stufe !== 'standard') await page.addInitScript((g) => localStorage.setItem('navigator-sprechhilfe-kachelgroesse', g), stufe);
      await page.goto('/de/');
      const kacheln = page.locator('[data-sh-start] [data-sh-kacheln] > li:not([data-sh-aus]):not([data-sh-ausgeblendet])');
      await expect(kacheln).toHaveCount(je);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      for (const w of await page.locator('[data-sh-start] [data-sh-kacheln] > li:not([data-sh-aus]):not([data-sh-ausgeblendet]) .sh-wort').all()) {
        expect(await w.evaluate((e) => e.scrollWidth - e.clientWidth), await w.textContent() ?? '').toBeLessThanOrEqual(1);
      }
    });
  }
}

test('„Anfang“ führt bei sehr großen Kacheln von der letzten Seite zurück auf Seite 1', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-kachelgroesse', 'sehr-gross'));
  await page.goto('/de/');
  const stand = page.locator('[data-sh-stand]');
  await expect(stand).toContainText('1');
  const weiter = page.locator('[data-sh-seite="1"]');
  while (await weiter.isEnabled()) await weiter.click();
  await expect(page.locator('[data-sh-anfang]')).toHaveAttribute('aria-disabled', 'false');
  await page.locator('[data-sh-anfang]').click();
  await expect(page.locator('[data-sh-anfang]')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('[data-sh-kacheln] > li:not([data-sh-aus]):not([data-sh-ausgeblendet]) .sh-wort').first()).toHaveText('Hilfe');
});

test('Auswahl unter „Anpassen“ gilt nach „Fertig“ auf der Tafel, auch nach dem Neuladen', async ({ page }) => {
  await page.goto('/de/');
  await page.getByRole('button', { name: 'Anpassen' }).click();
  await page.getByRole('radio', { name: '4 Groß' }).click();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.locator('[data-sh-kacheln] > li:not([data-sh-aus]):not([data-sh-ausgeblendet])')).toHaveCount(4);
  await page.reload();
  await expect(page.locator('[data-sh-kacheln] > li:not([data-sh-aus]):not([data-sh-ausgeblendet])')).toHaveCount(4);
});

test('Meine Daten: „Kommunikationstafel drucken“ öffnet die Druckseite und führt zurück', async ({ page }) => {
  await page.goto('/de/help/backup/');
  await page.getByRole('link', { name: 'Kommunikationstafel drucken' }).click();
  await expect(page).toHaveURL(/\/de\/help\/print-board\/$/);
  await page.locator('a.sh-zurueck').click();
  await expect(page).toHaveURL(/\/de\/help\/backup\/$/);
});

import { test, expect, kachelverwaltung } from './hilfen';

const GROESSEN = [[320, 568], [375, 667], [390, 844], [667, 375], [768, 1024]] as const;
const STUFEN = [
  ['standard', 6],
  ['gross', 4],
  ['sehr-gross', 2],
] as const;

for (const [stufe, je] of STUFEN) {
  for (const [breite, hoehe] of GROESSEN) {
    test(`Tile size ${stufe} at ${breite}×${hoehe}: nothing overflows, words stay whole`, async ({ page }) => {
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

test('Keyboard: “Previous” and “Next” move one page at a time and stop at both ends', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-kachelgroesse', 'sehr-gross'));
  await page.goto('/de/');
  const stand = page.locator('[data-sh-start] [data-sh-stand]');
  const davor = page.getByRole('button', { name: 'Zurück', exact: true });
  const weiter = page.getByRole('button', { name: 'Weiter', exact: true });
  await expect(stand).toHaveText(/^1 von \d+$/);
  const seiten = Number((await stand.textContent())!.split(' von ')[1]);
  await expect(davor).toBeDisabled();
  await weiter.focus();
  for (let seite = 2; seite <= seiten; seite++) {
    await page.keyboard.press('Enter');
    await expect(stand).toHaveText(`${seite} von ${seiten}`);
  }
  await expect(weiter).toBeDisabled();
  // The disabled button hands the focus to the other one.
  await expect(davor).toBeFocused();
  await page.keyboard.press('Space');
  await expect(stand).toHaveText(`${seiten - 1} von ${seiten}`);
});

test('Selection under “Anpassen” applies on the board after “Fertig”, also after reload', async ({ page }) => {
  await page.goto('/de/');
  await kachelverwaltung(page);
  await page.getByRole('radio', { name: '4 Groß' }).click();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.locator('[data-sh-kacheln] > li:not([data-sh-aus]):not([data-sh-ausgeblendet])')).toHaveCount(4);
  await page.reload();
  await expect(page.locator('[data-sh-kacheln] > li:not([data-sh-aus]):not([data-sh-ausgeblendet])')).toHaveCount(4);
});

test('My data: “Kommunikationstafel drucken” opens the print page and leads back', async ({ page }) => {
  await page.goto('/de/help/backup/');
  await page.getByRole('link', { name: 'Kommunikationstafel drucken' }).click();
  await expect(page).toHaveURL(/\/de\/help\/print-board\/$/);
  await page.locator('a.sh-zurueck').click();
  await expect(page).toHaveURL(/\/de\/help\/backup\/$/);
});

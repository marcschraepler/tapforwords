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

/** Longest labels and widest page number together: many own sentences on the narrowest phone. */
test('320 px with ten or more pages: both labels fit their buttons in every language', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript(() => {
    localStorage.setItem('navigator-sprechhilfe-kachelgroesse', 'sehr-gross');
    localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(Array.from({ length: 20 }, (_, i) => `Satz ${i}`)));
  });
  for (const pfad of ['/de/', '/', '/fr/', '/it/', '/es/', '/pt/', '/nl/', '/sv/', '/pl/']) {
    await page.goto(pfad);
    await page.evaluate(() => document.fonts.ready);
    const weiter = page.locator('[data-sh-start] [data-sh-seite="1"]');
    while (await weiter.isEnabled()) await weiter.click();
    await expect(page.locator('[data-sh-start] [data-sh-stand]'), pfad).toHaveText(/\d\d \D+ \d\d$/);
    const eng = await page.locator('[data-sh-start] [data-sh-blaettern] button').evaluateAll((tasten) =>
      tasten.filter((t) => [...t.children].some((c) => c.getBoundingClientRect().left < t.getBoundingClientRect().left + 1 || c.getBoundingClientRect().right > t.getBoundingClientRect().right - 1)).length);
    expect(eng, pfad).toBe(0);
  }
});

for (const [breite, hoehe] of [[320, 568], [667, 375]])
  test(`${breite}×${hoehe}: every tile can be scrolled fully clear of the bottom bar`, async ({ page }) => {
    await page.setViewportSize({ width: breite!, height: hoehe! });
    await page.goto('/fr/');
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    const verdeckt = await page.evaluate(() => {
      const fuss = document.querySelector('.sh-aktionen')!.getBoundingClientRect();
      const grenze = fuss.width > innerWidth / 2 ? fuss.top : innerHeight;
      return [...document.querySelectorAll('[data-sh-start] [data-sh-kacheln] > li:not([data-sh-aus]):not([data-sh-ausgeblendet])')]
        .filter((li) => li.getBoundingClientRect().bottom > grenze + 0.5).length;
    });
    expect(verdeckt).toBe(0);
  });

test('Swiping and turning the screen keep the page controls working', async ({ page }) => {
  await page.goto('/de/');
  const stand = page.locator('[data-sh-start] [data-sh-stand]');
  const wische = (von: number, bis: number) =>
    page.locator('[data-sh-start] [data-sh-kacheln]').evaluate((r, [a, b]) => {
      r.dispatchEvent(new PointerEvent('pointerdown', { clientX: a, clientY: 100, bubbles: true }));
      r.dispatchEvent(new PointerEvent('pointerup', { clientX: b, clientY: 100, bubbles: true }));
    }, [von, bis]);
  await wische(300, 100);
  await expect(stand).toHaveText('2 von 3');
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(stand).toHaveText('2 von 3');
  await wische(100, 300);
  await expect(stand).toHaveText('1 von 3');
  await expect(page.locator('[data-sh-start] [data-sh-seite="-1"]')).toBeDisabled();
});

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

test('Keyboard: “Previous” and “Next” move one page at a time and stop at both ends', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-kachelgroesse', 'sehr-gross'));
  await page.goto('/de/');
  const state = page.locator('[data-app-start] [data-app-state]');
  const before = page.getByRole('button', { name: 'Zurück', exact: true });
  const next = page.getByRole('button', { name: 'Weiter', exact: true });
  await expect(state).toHaveText(/^1 von \d+$/);
  const pages = Number((await state.textContent())!.split(' von ')[1]);
  await expect(before).toBeDisabled();
  await next.focus();
  for (let number = 2; number <= pages; number++) {
    await page.keyboard.press('Enter');
    await expect(state).toHaveText(`${number} von ${pages}`);
  }
  await expect(next).toBeDisabled();
  // The disabled button hands the focus to the other one.
  await expect(before).toBeFocused();
  await page.keyboard.press('Space');
  await expect(state).toHaveText(`${pages - 1} von ${pages}`);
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

test('Settings: “Kommunikationstafel drucken” opens the print page and leads back', async ({ page }) => {
  await page.goto('/de/help/');
  await page.getByRole('link', { name: 'Kommunikationstafel drucken' }).click();
  await expect(page).toHaveURL(/\/de\/help\/print-board\/$/);
  await page.locator('a.app-back').click();
  await expect(page).toHaveURL(/\/de\/help\/$/);
});

/** Longest labels and widest page number together: many own sentences on the narrowest phone. */
test('320 px with ten or more pages: both labels fit their buttons in every language', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript(() => {
    localStorage.setItem('navigator-sprechhilfe-kachelgroesse', 'sehr-gross');
    localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(Array.from({ length: 20 }, (_, i) => `Sentence ${i}`)));
  });
  for (const path of ['/de/', '/', '/fr/', '/it/', '/es/', '/pt/', '/nl/', '/sv/', '/pl/', '/tr/', '/uk/', '/ru/', '/zh/']) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const next = page.locator('[data-app-start] [data-app-page="1"]');
    while (await next.isEnabled()) await next.click();
    await expect(page.locator('[data-app-start] [data-app-state]'), path).toHaveText(/\d\d \D+ \d\d$/);
    const tight = await page.locator('[data-app-start] [data-app-paging] button').evaluateAll((keys) =>
      keys.filter((t) => [...t.children].some((c) => c.getBoundingClientRect().left < t.getBoundingClientRect().left + 1 || c.getBoundingClientRect().right > t.getBoundingClientRect().right - 1)).length);
    expect(tight, path).toBe(0);
  }
});

for (const [width, height] of [[320, 568], [667, 375]])
  test(`${width}×${height}: every tile can be scrolled fully clear of the bottom bar`, async ({ page }) => {
    await page.setViewportSize({ width: width!, height: height! });
    await page.goto('/fr/');
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    const verdeckt = await page.evaluate(() => {
      const footer = document.querySelector('.app-actions')!.getBoundingClientRect();
      const grenze = footer.width > innerWidth / 2 ? footer.top : innerHeight;
      return [...document.querySelectorAll('[data-app-start] [data-app-tiles] > li:not([data-app-off]):not([data-app-hidden])')]
        .filter((li) => li.getBoundingClientRect().bottom > grenze + 0.5).length;
    });
    expect(verdeckt).toBe(0);
  });

test('Swiping and turning the screen keep the page controls working', async ({ page }) => {
  await page.goto('/de/');
  const state = page.locator('[data-app-start] [data-app-state]');
  const swipe = (from: number, until: number) =>
    page.locator('[data-app-start] [data-app-tiles]').evaluate((r, [a, b]) => {
      r.dispatchEvent(new PointerEvent('pointerdown', { clientX: a, clientY: 100, bubbles: true }));
      r.dispatchEvent(new PointerEvent('pointerup', { clientX: b, clientY: 100, bubbles: true }));
    }, [from, until]);
  await swipe(300, 100);
  await expect(state).toHaveText('2 von 3');
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(state).toHaveText('2 von 3');
  await swipe(100, 300);
  await expect(state).toHaveText('1 von 3');
  await expect(page.locator('[data-app-start] [data-app-page="-1"]')).toBeDisabled();
});

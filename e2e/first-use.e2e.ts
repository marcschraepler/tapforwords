import { expect, test } from './helpers';
import type { Page } from '@playwright/test';

const FIRST_USE = 'navigator-sprechhilfe-erstinfo';
const LANGUAGES = ['/', '/de/', '/fr/', '/it/', '/sv/', '/es/', '/pt/', '/nl/', '/pl/', '/tr/', '/uk/', '/ru/', '/zh/'];
const tiles = (page: Page) => page.locator('[data-app-start] [data-app-tiles] > li:not([data-app-hidden]) .app-tile');
const tileBoxes = (page: Page) => page.evaluate(() => [...document.querySelectorAll('[data-app-start] [data-app-tiles] > li:not([data-app-hidden]) .app-tile')].slice(0, 6).map((t) => { const r = t.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }));

test('first visit: no note, no outline, no dimming; the first tap speaks and “Next” pages at once', async ({ page }) => {
  for (const path of LANGUAGES) {
    await page.goto(path);
    await expect(tiles(page).first()).toBeVisible();
    await expect(page.locator('[data-app-firstuse], [data-app-firstvisit]'), path).toHaveCount(0);
    const rings = await page.locator('[data-app-start] [data-app-tiles]').evaluate((u) => ['::before', '::after'].map((p) => getComputedStyle(u, p).content));
    expect(rings, path).toEqual(['none', 'none']);
  }
  await page.goto('/de/');
  await page.locator('[data-app-start] [data-app-page="1"]').click();
  await expect(page.locator('[data-app-start] [data-app-state]')).toHaveText('2 von 3');
  await page.reload();
  await tiles(page).first().click();
  await expect(page.locator('[data-app-large]')).toHaveJSProperty('open', true);
  await expect.poll(() => page.evaluate(() => (window as unknown as { spoken: string[] }).spoken.length)).toBe(1);
});

test('without local storage the board still works', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { configurable: true, get: () => { throw new DOMException('blocked', 'SecurityError'); } });
  });
  await page.goto('/de/');
  await tiles(page).first().click();
  await expect(page.locator('[data-app-large]')).toHaveJSProperty('open', true);
});

// The two widest sizes are the phone frame on the computer page.
for (const [w, h] of [[320, 568], [375, 667], [360, 740], [390, 844], [844, 390], [820, 1180], [1280, 800], [1440, 900]] as const)
  test(`${w}×${h}: in every language the tiles are where a returning visitor has them`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    for (const path of LANGUAGES) {
      await page.goto(path);
      await page.evaluate((k) => {
        localStorage.clear();
        localStorage.setItem(k, 'gesehen');
      }, FIRST_USE);
      await page.reload();
      const known = await tileBoxes(page);
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      expect(await tileBoxes(page), path).toEqual(known);
    }
  });

// Fonts differ a little between devices and while loading. A header that only just fits wraps then and moves every tile.
for (const w of [320, 344, 360, 375, 390])
  test(`${w} px wide: the header of the board has room to spare in every language`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 740 });
    for (const path of LANGUAGES) {
      await page.goto(path);
      // Android, Windows and Linux show Inter, which is wider than the font of a Mac or iPhone.
      await page.addStyleTag({ content: "body, body * { font-family: Inter, 'Inter Fallback', sans-serif !important; }" });
      await page.evaluate(() => document.fonts.ready);
      const [normal, wider] = await page.locator('header.app-bar').evaluate((bar) => {
        const height = () => Math.round(bar.getBoundingClientRect().height);
        const before = height();
        for (const e of bar.querySelectorAll<HTMLElement>('span')) e.style.letterSpacing = '0.3px';
        return [before, height()];
      });
      expect(wider, path).toBe(normal);
    }
  });

// The same as in read/dock.e2e.ts, but with a classic scrollbar, which takes 15 px from the bar.
for (const w of [320, 344, 360, 375, 390])
  test(`${w} px wide: the bar at the bottom has as many rows before as after the font has loaded`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 568 });
    for (const path of LANGUAGES) {
      await page.goto(path);
      const heights: number[] = [];
      for (const font of ["'Inter Fallback'", "Inter, 'Inter Fallback'"]) {
        await page.addStyleTag({ content: `body, body * { font-family: ${font}, sans-serif !important; }` });
        await page.evaluate(() => document.fonts.ready);
        heights.push(await page.locator('.app-actions').evaluate((bar) => Math.round(bar.getBoundingClientRect().height)));
      }
      expect(heights[0], path).toBe(heights[1]);
    }
  });

import type { Page } from '@playwright/test';
import { test, expect, tileManager } from './helpers';

const PATHS = ['/de/', '/', '/fr/', '/it/', '/sv/', '/es/', '/pt/', '/nl/', '/pl/', '/tr/', '/uk/', '/ru/', '/zh/'];
/** Android, Windows and Linux show Inter, which is wider than the font of a Mac or iPhone. */
const INTER = "body, body * { font-family: Inter, 'Inter Fallback', sans-serif !important; }";

/** Outer edges of the two header buttons, of the visible tiles and of the tools at the bottom, and labels that do not fit. */
const measure = (page: Page) =>
  page.evaluate(async () => {
    await document.fonts.ready;
    const box = (e: Element) => {
      const r = e.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, width: r.width, height: r.height };
    };
    const header = [...document.querySelectorAll('.app-bar .app-header-action')];
    const tools = [...document.querySelectorAll('.app-actions .app-action')];
    const outside = [...header, ...tools].filter((e) => {
      const range = document.createRange();
      range.selectNodeContents(e.querySelector('span')!);
      const [text, button] = [range.getBoundingClientRect(), e.getBoundingClientRect()];
      return text.left < button.left - 0.5 || text.right > button.right + 0.5 || text.top < button.top - 1 || text.bottom > button.bottom + 1;
    });
    return {
      header: header.map(box),
      tools: tools.map(box),
      tiles: [...document.querySelectorAll('[data-app-start] .app-tile')].map(box).filter((r) => r.width),
      outside: outside.map((e) => e.textContent!.trim()),
      symbols: [...header, ...tools].filter((e) => !e.querySelector('svg')!.getBoundingClientRect().width).length,
      tooWide: document.documentElement.scrollWidth - innerWidth,
    };
  });

for (const [width, height] of [[320, 568], [360, 740], [390, 844], [430, 932], [667, 375], [768, 1024], [1024, 768], [1280, 800]] as const)
  test(`${width}×${height}: two equal header buttons on the edges of the tiles, four tools in one row or in two rows of two, in every language`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const path of PATHS) {
      await page.goto(path);
      await page.addStyleTag({ content: INTER });
      const { header, tools, tiles, outside, symbols, tooWide } = await measure(page);
      expect(header, path).toHaveLength(2);
      const [card, words] = header;
      expect(Math.abs(card!.width - words!.width), path).toBeLessThan(0.6);
      expect(card!.height, path).toBeGreaterThanOrEqual(48);
      expect(words!.height, path).toBe(card!.height);
      expect(words!.top, path).toBe(card!.top);
      expect(Math.abs(card!.left - tiles[0]!.left), path).toBeLessThan(0.6);
      expect(Math.abs(words!.right - Math.max(...tiles.map((t) => t.right))), path).toBeLessThan(0.6);
      // Two tile columns: the gap between the buttons is the gap between the columns.
      if (tiles[2]!.top > tiles[0]!.top + 1) {
        expect(Math.abs(card!.right - tiles[0]!.right), path).toBeLessThan(0.6);
        expect(Math.abs(words!.left - tiles[1]!.left), path).toBeLessThan(0.6);
      }
      expect(tools, path).toHaveLength(4);
      for (const t of tools) expect(Math.min(t.width, t.height), path).toBeGreaterThanOrEqual(48);
      // On low landscape screens the tools are the rail on the left. Elsewhere no entry stands alone (e2e/read/dock.e2e.ts).
      if (height > 500) {
        const rows = [...new Set(tools.map((t) => Math.round(t.top)))];
        expect(rows.length, path).toBeLessThanOrEqual(2);
        if (rows.length === 2) expect(rows.map((top) => tools.filter((t) => Math.round(t.top) === top).length), path).toEqual([2, 2]);
      }
      expect(outside, path).toEqual([]);
      expect(symbols, path).toBe(0);
      expect(tooWide, path).toBeLessThanOrEqual(0);
    }
  });

for (const size of ['gross', 'sehr-gross'])
  test(`tiles ${size}: the header buttons stay equal and keep to the outer edges of the tiles`, async ({ page }) => {
    await page.addInitScript((g) => localStorage.setItem('navigator-sprechhilfe-kachelgroesse', g), size);
    for (const [width, height] of [[320, 568], [390, 844], [667, 375], [768, 1024]] as const) {
      await page.setViewportSize({ width, height });
      await page.goto('/de/');
      const { header, tiles } = await measure(page);
      const [card, words] = header;
      expect(Math.abs(card!.width - words!.width), String(width)).toBeLessThan(0.6);
      expect(Math.abs(card!.left - Math.min(...tiles.map((t) => t.left))), String(width)).toBeLessThan(0.6);
      expect(Math.abs(words!.right - Math.max(...tiles.map((t) => t.right))), String(width)).toBeLessThan(0.6);
    }
  });

test('the settings open from the end of the footer, and “Zurück” leads to the same page of tiles', async ({ page }) => {
  await page.goto('/de/');
  await expect(page.locator('.app-actions a')).toHaveText(['Schreiben', 'Zeichnen', 'Lesen', 'Einstellungen']);
  // Only tile management shows “Zurück” to the settings up there.
  await expect(page.locator('.app-bar a[href="/de/help/"]')).toBeHidden();
  await page.locator('[data-app-page="1"]').click();
  const state = page.locator('[data-app-start] [data-app-state]');
  await expect(state).toHaveText(/^2 von/);
  await page.getByRole('link', { name: 'Einstellungen', exact: true }).click();
  await expect(page).toHaveURL(/\/de\/help\/$/);
  await page.waitForTimeout(1000);
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/de\/$/);
  await expect(state).toHaveText(/^2 von/);
});

test('while arranging, neither the header buttons nor the tools are there; afterwards both are back', async ({ page }) => {
  await page.goto('/de/');
  await tileManager(page);
  const both = page.locator('.app-header-action, .app-action').filter({ visible: true });
  await expect(both).toHaveCount(0);
  // A second, unintended tap on “Fertig” must not open what lies underneath.
  const done = (await page.locator('[data-app-arrange-done]').boundingBox())!;
  const [x, y] = [done.x + done.width / 2, done.y + done.height / 2];
  await page.mouse.click(x, y);
  await page.waitForTimeout(250);
  await page.mouse.click(x, y);
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/\/de\/help\/$/);
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/de\/$/);
  await expect(both).toHaveCount(6);
});

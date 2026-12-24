import { test, expect } from './helpers';

const edges = (page: import('@playwright/test').Page) =>
  page.evaluate(async () => {
    await document.fonts.ready;
    const box = (e: Element) => e.getBoundingClientRect();
    const card = box(document.querySelector('.app-idcard-banner')!);
    const tile = box([...document.querySelectorAll('[data-app-start] .app-tile')].find((e) => box(e).width)!);
    return { left: Math.abs(card.left - tile.left), right: card.right - tile.right, gear: box(document.querySelector('.app-gear')!).left - card.right };
  });

for (const [width, height] of [[360, 740], [390, 844], [430, 932], [667, 375], [768, 1024], [1024, 768]] as const)
  for (const size of ['standard', 'gross'])
    test(`${width}×${height}, tiles ${size}: the aphasia card is exactly as wide as the tile below it`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.addInitScript((g) => localStorage.setItem('navigator-sprechhilfe-kachelgroesse', g), size);
      await page.goto('/de/');
      const e = await edges(page);
      expect(e.left).toBeLessThan(0.6);
      expect(Math.abs(e.right)).toBeLessThan(0.6);
    });

test('320×568: a label longer than the tile grows to the right and stays clear of the gear', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  for (const path of ['/fr/', '/es/', '/ru/']) {
    await page.goto(path);
    const e = await edges(page);
    expect(e.left, path).toBeLessThan(0.6);
    expect(e.right, path).toBeGreaterThan(0);
    expect(e.gear, path).toBeGreaterThan(0);
  }
});

import { expect, test, close } from './helpers';
import type { Page } from '@playwright/test';

const FIRST_USE = 'navigator-sprechhilfe-erstinfo';
const LANGUAGES = ['/', '/de/', '/fr/', '/it/', '/sv/', '/es/', '/pt/', '/nl/', '/pl/'];
const line = (page: Page) => page.locator('[data-app-firstuse]:visible');
const tiles = (page: Page) => page.locator('[data-app-start] [data-app-tiles] > li:not([data-app-hidden]) .app-tile');
const thirst = (page: Page) => page.locator("[data-app-start] li[data-app-id='durst'] .app-tile");
const halo = (page: Page) => thirst(page).evaluate((t) => ({ animation: getComputedStyle(t).animationName, shadow: getComputedStyle(t).boxShadow }));

test('first visit: the line is there, nothing is spoken, the first tap works as usual and ends it for good', async ({ page }) => {
  await page.goto('/de/');
  await expect(line(page)).toHaveCount(1);
  await expect(line(page)).toContainText('Tippen Sie auf ein Bild. Die App spricht für Sie.');
  // Directly above the tiles it refers to.
  const note = (await line(page).boundingBox())!;
  const first = (await tiles(page).first().boundingBox())!;
  expect(first.y - (note.y + note.height)).toBeGreaterThanOrEqual(0);
  expect(first.y - (note.y + note.height)).toBeLessThanOrEqual(20);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as unknown as { spoken: string[] }).spoken)).toEqual([]);

  // Not a particular tile: the fourth one.
  await tiles(page).nth(3).click();
  await expect(page.locator('[data-app-large]')).toHaveJSProperty('open', true);
  await expect.poll(() => page.evaluate(() => (window as unknown as { spoken: string[] }).spoken.length)).toBe(1);
  expect(await page.evaluate((k) => localStorage.getItem(k), FIRST_USE)).not.toBeNull();
  await close(page);
  await expect(line(page)).toHaveCount(0);

  await page.reload();
  await expect(line(page)).toHaveCount(0);
  await page.goto('/fr/');
  await expect(line(page)).toHaveCount(0);
});

test('the halo around “Thirst” runs twice, stops at the first touch and does not take the tap', async ({ page }) => {
  await page.goto('/de/');
  expect((await halo(page)).animation).toBe('app-demo');
  const run = await thirst(page).evaluate((t) => t.getAnimations().map((a) => ({ n: (a.effect?.getTiming().iterations), d: Number(a.effect?.getTiming().duration) + Number(a.effect?.getTiming().delay) })));
  expect(run).toEqual([{ n: 2, d: 2300 }]);
  // A touch elsewhere stops the demonstration; the instruction stays until the first large view.
  await page.locator('.app-subline').click();
  expect((await halo(page)).animation).toBe('none');
  await expect(line(page)).toHaveCount(1);
  // The highlighted tile works like any other: its own sentence, no extra step.
  await thirst(page).click();
  await expect(page.locator('[data-app-large-text]')).toHaveText('Ich habe Durst.');
  await close(page);
  expect((await halo(page)).shadow).not.toMatch(/0px 0px 0px 6px/);
});

test('with reduced motion the halo stands still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/de/');
  const h = await halo(page);
  expect(h.animation).toBe('none');
  expect(h.shadow).toMatch(/0px 0px 0px 6px/);
  await tiles(page).first().click();
  await close(page);
  expect((await halo(page)).shadow).not.toMatch(/0px 0px 0px 6px/);
});

test('“Yes” ends it as well', async ({ page }) => {
  await page.goto('/de/');
  await page.locator('.app-yes').click();
  await close(page);
  await page.reload();
  await expect(line(page)).toHaveCount(0);
});

test('returning visitors with their own content do not see it', async ({ page }) => {
  await page.goto('/de/');
  await page.evaluate(() => localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(['Ich trinke Tee.'])));
  await page.reload();
  await expect(line(page)).toHaveCount(0);
});

test('without local storage the board still works', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { configurable: true, get: () => { throw new DOMException('blocked', 'SecurityError'); } });
  });
  await page.goto('/de/');
  await expect(line(page)).toHaveCount(0);
  await tiles(page).first().click();
  await expect(page.locator('[data-app-large]')).toHaveJSProperty('open', true);
});

const lastTileGap = (page: Page) =>
  page.evaluate(() => {
    const t = [...document.querySelectorAll('[data-app-start] [data-app-tiles] > li:not([data-app-hidden]) .app-tile')].slice(0, 6);
    const bar = document.querySelector('[data-app-actions]')!.getBoundingClientRect().top;
    return Math.max(...t.map((x) => x.getBoundingClientRect().bottom)) - Math.min(bar, innerHeight);
  });

// More visible than a line of text, so it costs some tile height on the first visit only. It must not push a tile
// out of view that someone who knows the app sees, and the tiles keep at least 80 % of their height.
// The two widest sizes are the phone frame on the computer page.
for (const [w, h] of [[320, 568], [375, 667], [360, 740], [390, 844], [844, 390], [820, 1180], [1280, 800], [1440, 900]] as const)
  test(`${w}×${h}: in all nine languages the tiles of page 1 stay in view`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    for (const path of LANGUAGES) {
      await page.goto(path);
      await page.evaluate((k) => {
        localStorage.clear();
        localStorage.setItem(k, 'gesehen');
      }, FIRST_USE);
      await page.reload();
      const known = await lastTileGap(page);
      const knownHeight = (await tiles(page).first().boundingBox())!.height;
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await expect(line(page)).toHaveCount(1);
      expect((await line(page).boundingBox())!.height, path).toBeLessThanOrEqual(h <= 480 ? 36 : 80);
      expect((await tiles(page).first().boundingBox())!.height, path).toBeGreaterThanOrEqual(knownHeight * 0.8);
      // Landscape scrolled before; there the instruction sits in the header row.
      if (h <= 480) continue;
      // Where the tiles already reach below the bar for everyone, the first visit may add at most a few pixels.
      expect(await lastTileGap(page), path).toBeLessThanOrEqual(known <= 0 ? 0 : known + 12);
    }
  });

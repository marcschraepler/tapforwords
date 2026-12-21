import { expect, test, close } from './helpers';
import type { Page } from '@playwright/test';

const FIRST_USE = 'navigator-sprechhilfe-erstinfo';
const LANGUAGES = ['/', '/de/', '/fr/', '/it/', '/sv/', '/es/', '/pt/', '/nl/', '/pl/'];
const line = (page: Page) => page.locator('[data-app-firstuse]:visible');
const tiles = (page: Page) => page.locator('[data-app-start] [data-app-tiles] > li:not([data-app-hidden]) .app-tile');

test('first visit: the line is there, nothing is spoken, the first tap works as usual and ends it for good', async ({ page }) => {
  await page.goto('/de/');
  await expect(line(page)).toHaveCount(1);
  await expect(line(page)).toContainText('Tippen Sie auf ein Bild.');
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

// The line must not push the tiles of the first page further down than they are for someone who knows the app.
for (const [w, h] of [[320, 568], [375, 667], [360, 740], [390, 844], [844, 390], [820, 1180]] as const)
  test(`${w}×${h}: in all nine languages the tiles of page 1 stay where they are`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    for (const path of LANGUAGES) {
      await page.goto(path);
      await page.evaluate((k) => {
        localStorage.clear();
        localStorage.setItem(k, 'gesehen');
      }, FIRST_USE);
      await page.reload();
      const known = await lastTileGap(page);
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await expect(line(page)).toHaveCount(1);
      expect((await line(page).boundingBox())!.height, path).toBeLessThanOrEqual(w > h ? 40 : 60);
      // Landscape scrolled before; there the line sits in the header row.
      if (w > h) continue;
      expect(await lastTileGap(page), path).toBeLessThanOrEqual(Math.max(known, 0) + 1);
    }
  });

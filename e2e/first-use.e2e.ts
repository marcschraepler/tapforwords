import { expect, test, close } from './helpers';
import type { Page } from '@playwright/test';

const FIRST_USE = 'navigator-sprechhilfe-erstinfo';
const LANGUAGES = ['/', '/de/', '/fr/', '/it/', '/sv/', '/es/', '/pt/', '/nl/', '/pl/', '/tr/', '/uk/', '/ru/', '/zh/'];
const line = (page: Page) => page.locator('[data-app-firstuse]:visible');
const tiles = (page: Page) => page.locator('[data-app-start] [data-app-tiles] > li:not([data-app-hidden]) .app-tile');
const ring = (page: Page, pseudo: '::before' | '::after') =>
  page.locator('[data-app-start] [data-app-tiles]').evaluate((u, p) => ({ content: getComputedStyle(u, p).content, animation: getComputedStyle(u, p).animationName }), pseudo);
const tileBoxes = (page: Page) => page.evaluate(() => [...document.querySelectorAll('[data-app-start] [data-app-tiles] > li:not([data-app-hidden]) .app-tile')].slice(0, 6).map((t) => { const r = t.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }));

test('first visit: the guidance floats below the tiles, nothing is spoken, the first tap works as usual and ends it for good', async ({ page }) => {
  await page.goto('/de/');
  await expect(line(page)).toHaveCount(1);
  await expect(line(page)).toContainText('Tippen Sie auf ein Bild. Die App spricht für Sie.');
  // It floats: just below the tiles, without covering them or the answers.
  const note = (await line(page).boundingBox())!;
  const last = (await tiles(page).nth(5).boundingBox())!;
  expect(note.y - (last.y + last.height)).toBeGreaterThanOrEqual(8);
  expect(note.y - (last.y + last.height)).toBeLessThanOrEqual(30);
  expect(note.y + note.height).toBeLessThanOrEqual((await page.locator('.app-yn').boundingBox())!.y);
  expect((await ring(page, '::before')).content).not.toBe('none');
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as unknown as { spoken: string[] }).spoken)).toEqual([]);

  // Not a particular tile: the fourth one, through the dimming and the outline.
  await tiles(page).nth(3).click();
  await expect(page.locator('[data-app-large]')).toHaveJSProperty('open', true);
  await expect.poll(() => page.evaluate(() => (window as unknown as { spoken: string[] }).spoken.length)).toBe(1);
  expect(await page.evaluate((k) => localStorage.getItem(k), FIRST_USE)).not.toBeNull();
  await close(page);
  await expect(line(page)).toHaveCount(0);
  expect((await ring(page, '::before')).content).toBe('none');

  await page.reload();
  await expect(line(page)).toHaveCount(0);
  await page.goto('/fr/');
  await expect(line(page)).toHaveCount(0);
});

test('the close button ends it without a tile, has a 48 px target and hands focus to the tiles', async ({ page }) => {
  await page.goto('/de/');
  const button = page.getByRole('button', { name: 'Schließen' });
  const box = (await button.boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(48);
  expect(box.height).toBeGreaterThanOrEqual(48);
  await button.click();
  await expect(line(page)).toHaveCount(0);
  await expect(tiles(page).first()).toBeFocused();
  expect(await page.evaluate(() => (window as unknown as { spoken: string[] }).spoken)).toEqual([]);
  await page.reload();
  await expect(line(page)).toHaveCount(0);
});

test('a tap on a covered “Next” is never without effect: the first closes the note, the second pages', async ({ page }) => {
  await page.goto('/de/');
  const next = (await page.locator('[data-app-start] [data-app-page="1"]').boundingBox())!;
  const tap = () => page.mouse.click(next.x + next.width / 2, next.y + next.height / 2);
  await tap();
  await expect(line(page)).toHaveCount(0);
  await expect(page.locator('[data-app-start] [data-app-state]')).toHaveText('1 von 3');
  await tap();
  await expect(page.locator('[data-app-start] [data-app-state]')).toHaveText('2 von 3');
  expect(await page.evaluate(() => (window as unknown as { spoken: string[] }).spoken)).toEqual([]);
});

test('Escape ends it as well', async ({ page }) => {
  await page.goto('/de/');
  await page.keyboard.press('Escape');
  await expect(line(page)).toHaveCount(0);
});

test('the outline pulses twice with the tapping hand, stops at the first touch; with reduced motion all stands still', async ({ page }) => {
  await page.goto('/de/');
  expect((await ring(page, '::after')).animation).toBe('app-firstuse-pulse');
  const run = await page.evaluate(() => document.getAnimations().filter((a) => (a as CSSAnimation).animationName?.startsWith('app-firstuse')).map((a) => ({ name: (a as CSSAnimation).animationName, n: a.effect?.getTiming().iterations, d: Number(a.effect?.getTiming().duration) * 2 + Number(a.effect?.getTiming().delay) })));
  expect(run).toEqual(expect.arrayContaining([{ name: 'app-firstuse-pulse', n: 2, d: 3200 }, { name: 'app-firstuse-tap', n: 2, d: 3200 }]));
  await page.locator('.app-bar .app-title').dispatchEvent('pointerdown');
  expect((await ring(page, '::after')).animation).toBe('none');
  await expect(line(page)).toHaveCount(1);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  expect((await ring(page, '::after')).animation).toBe('none');
  expect((await ring(page, '::before')).content).not.toBe('none');
  await expect(line(page)).toHaveCount(1);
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

// The guidance takes no space: every tile sits exactly where a returning visitor has it, before and after closing,
// and the panel never covers a tile. The two widest sizes are the phone frame on the computer page.
for (const [w, h] of [[320, 568], [375, 667], [360, 740], [390, 844], [844, 390], [820, 1180], [1280, 800], [1440, 900]] as const)
  test(`${w}×${h}: in every language the tiles do not move and stay uncovered`, async ({ page }) => {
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
      await expect(line(page)).toHaveCount(1);
      expect(await tileBoxes(page), path).toEqual(known);
      const note = (await line(page).boundingBox())!;
      const covered = await page.evaluate((n) => [...document.querySelectorAll('[data-app-start] [data-app-tiles] > li:not([data-app-hidden]) .app-tile, .app-yn-button')].filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width && r.top < n.y + n.height - 0.5 && r.bottom > n.y + 0.5 && r.left < n.x + n.width && r.right > n.x;
      }).map((e) => e.textContent!.trim()), note);
      expect(covered, path).toEqual([]);
      expect(note.y, path).toBeGreaterThanOrEqual(0);
      // Only the narrowest phone has too little room below the tiles; everywhere else card and settings stay free too.
      if (w > 320) {
        const bar = (await page.locator('header.app-bar').boundingBox())!;
        expect(note.y, path).toBeGreaterThanOrEqual(bar.y + bar.height);
      }
      await page.keyboard.press('Escape');
      await expect(line(page)).toHaveCount(0);
      expect(await tileBoxes(page), path).toEqual(known);
    }
  });

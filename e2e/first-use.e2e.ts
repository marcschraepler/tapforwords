import { expect, offlineReady, spoken, test } from './helpers';
import type { Page } from '@playwright/test';
import { NEW_START_STORED } from '../src/lib/new-device';

const FIRST_USE = 'navigator-sprechhilfe-erstinfo';
const LANGUAGES = ['/', '/de/', '/fr/', '/it/', '/sv/', '/es/', '/pt/', '/nl/', '/pl/', '/tr/', '/uk/', '/ru/', '/zh/'];
const tiles = (page: Page) => page.locator('[data-app-start] [data-app-tiles] > li:not([data-app-hidden]) .app-tile');
const tileBoxes = (page: Page) => page.evaluate(() => [...document.querySelectorAll('[data-app-start] [data-app-tiles] > li:not([data-app-hidden]) .app-tile')].slice(0, 6).map((t) => { const r = t.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }));

const intro = (page: Page) => page.locator('[data-app-firstuse]');
const start = (page: Page) => page.locator('[data-app-firstuse-start]');
const large = (page: Page) => page.locator('[data-app-large]');

test.describe('first visit', () => {
  test.use({ newDevice: true });

  test('one view, one action, then the board; the first real tile shows and speaks', async ({ page }) => {
    await page.goto('/de/');
    await expect(intro(page)).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Tap for Words' })).toBeVisible();
    // Nothing speaks by itself, and the focus is on the text.
    expect(await spoken(page)).toEqual([]);
    expect(await page.evaluate(() => document.activeElement?.hasAttribute('data-app-firstuse-scroll'))).toBe(true);
    await start(page).click();
    await expect(intro(page)).toBeHidden();
    await expect(large(page)).toBeHidden();
    await page.waitForTimeout(1000);
    await tiles(page).first().click();
    await expect(large(page)).toBeVisible();
    await expect.poll(() => spoken(page)).toHaveLength(1);
  });

  test('does not come back: after reloading, in another language, offline', async ({ page, context }) => {
    await page.goto('/de/');
    await offlineReady(page);
    await context.setOffline(true);
    await page.reload();
    // Left without closing it: it is still due, and complete without a network.
    await expect(intro(page)).toBeVisible();
    await expect(page.locator('.app-firstuse-icons svg').first()).toBeVisible();
    await start(page).click();
    await page.reload();
    await expect(tiles(page).first()).toBeVisible();
    await expect(intro(page)).toBeHidden();
    await context.setOffline(false);
    for (const path of ['/fr/', '/']) {
      await page.goto(path);
      await expect(tiles(page).first()).toBeVisible();
      await expect(intro(page), path).toBeHidden();
    }
  });

  test('is stored with the tap itself, so that leaving at once does not bring it back', async ({ page }) => {
    await page.goto('/de/');
    await expect(intro(page)).toBeVisible();
    expect(await start(page).evaluate((button: HTMLElement, key) => { button.click(); return localStorage.getItem(key); }, FIRST_USE)).toBe('gesehen');
  });

  test('Escape closes it too; the keyboard reaches every control', async ({ page }) => {
    await page.goto('/de/');
    await expect(page.locator('[data-app-firstuse-sound]')).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-app-firstuse-sound]')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(start(page)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(intro(page)).toBeHidden();
    await page.reload();
    await expect(tiles(page).first()).toBeVisible();
    await expect(intro(page)).toBeHidden();
  });

  test('a shaky double tap on the button opens nothing underneath', async ({ page }) => {
    await page.goto('/de/');
    const box = (await start(page).boundingBox())!;
    await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2, { delay: 40 });
    await page.waitForTimeout(400);
    await expect(intro(page)).toBeHidden();
    await expect(large(page)).toBeHidden();
    await expect(page).toHaveURL(/\/de\/$/);
  });

  test('“Read aloud” reads the whole view and stops when it closes', async ({ page }) => {
    await page.goto('/de/');
    await page.locator('[data-app-firstuse-sound]').click();
    const [text] = await spoken(page);
    for (const part of ['sich mitzuteilen', 'Oben', 'Aphasie-Ausweis', 'Themen', 'Schreiben und Zeichnen', 'Lesen', 'Einstellungen']) expect(text).toContain(part);
    await start(page).click();
    await expect(intro(page)).toBeHidden();
  });

  test('without a voice there is no button for it', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: undefined }));
    await page.goto('/de/');
    await expect(start(page)).toBeVisible();
    await expect(page.locator('[data-app-firstuse-sound]')).toBeHidden();
  });

  test('not over pages and links that lead to something else', async ({ page }) => {
    for (const path of ['/de/boards/', '/de/aphasia-card/', '/de/write/', '/de/#kacheln-anordnen']) {
      await page.goto(path);
      await expect(page.locator('[data-app-root]')).toBeVisible();
      await expect(page.locator('dialog[data-app-firstuse][open]'), path).toHaveCount(0);
    }
  });

  test('whoever first spoke with another page does not get it afterwards', async ({ page }) => {
    await page.goto('/de/boards/doctor/');
    await expect(page.locator('dialog[data-app-firstuse][open]')).toHaveCount(0);
    await page.locator('[data-sentence]:visible').first().click();
    await expect(large(page)).toBeVisible();
    await page.goto('/de/');
    await expect(tiles(page).first()).toBeVisible();
    await expect(intro(page)).toBeHidden();
  });

  test('if nothing can be saved, it closes for this visit and the board works', async ({ page }) => {
    await page.goto('/de/');
    await page.evaluate(() => (Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }));
    await start(page).click();
    await page.waitForTimeout(1000);
    await tiles(page).first().click();
    await expect(large(page)).toBeVisible();
  });

  test('every language: names as on the buttons, whole words, no sideways scrolling, the action in view', async ({ page }) => {
    test.slow();
    for (const [width, height, size] of [[320, 568, 100], [390, 844, 100], [844, 390, 100], [390, 844, 150], [390, 844, 200]] as const) {
      await page.setViewportSize({ width, height });
      for (const path of LANGUAGES) {
        const where = `${path} ${width} ${size} %`;
        await page.goto(path);
        await expect(intro(page), where).toBeVisible();
        const found = await page.evaluate((size) => {
          document.documentElement.style.fontSize = `${size}%`;
          const dialog = document.querySelector<HTMLDialogElement>('[data-app-firstuse]')!;
          const scroll = dialog.querySelector('[data-app-firstuse-scroll]')!;
          const text = (s: string) => document.querySelector(s)!.textContent!.trim();
          const wide = [...dialog.querySelectorAll<HTMLElement>('h2, h3, p, strong, span, button')].filter((e) => getComputedStyle(e).display !== 'inline' && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent!.trim());
          // A word is broken if its letters lie on two lines.
          const broken: string[] = [];
          const walk = document.createTreeWalker(dialog, NodeFilter.SHOW_TEXT);
          while (walk.nextNode()) {
            const node = walk.currentNode as Text;
            if (!node.parentElement!.checkVisibility()) continue;
            for (const word of node.data.matchAll(/[\p{Script=Latin}\p{Script=Cyrillic}]+/gu)) {
              const range = document.createRange();
              range.setStart(node, word.index);
              range.setEnd(node, word.index + word[0].length);
              if (new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1) broken.push(word[0]);
            }
          }
          const button = dialog.querySelector('[data-app-firstuse-start]')!.getBoundingClientRect();
          return {
            wide, broken, sideways: scroll.scrollWidth > scroll.clientWidth,
            names: dialog.textContent!, buttons: ['[data-app-card]', '[data-app-boards-link]', '[data-app-write-link]', '[data-app-draw-link]', '[data-app-read-link]', '[data-app-settings-link]'].map(text),
            height: button.height, inView: button.top >= 0 && button.bottom <= innerHeight, over: scroll.getBoundingClientRect().bottom > button.top, room: scroll.clientHeight,
          };
        }, size);
        expect(found.wide, where).toEqual([]);
        // Up to 15 letters at 150 %, up to 10 at 200 % (design document, section 43).
        expect(found.broken.filter((w) => w.length <= (size === 200 ? 10 : 15)), where).toEqual([]);
        expect(found.sideways, where).toBe(false);
        for (const name of found.buttons) expect(found.names, where).toContain(name);
        expect(found.height, where).toBeGreaterThanOrEqual(56);
        expect(found.inView && !found.over, where).toBe(true);
        expect(found.room, where).toBeGreaterThan(150);
      }
    }
  });

  for (const scheme of ['light', 'dark'] as const)
    test(`${scheme}: text and symbols stand out, nothing moves`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/de/');
      await expect(intro(page)).toBeVisible();
      const weak = await intro(page).evaluate((dialog) => {
        const context = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })!;
        const light = (colour: string) => {
          context.fillStyle = colour;
          context.fillRect(0, 0, 1, 1);
          const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const ground = (e: Element | null): string => (!e ? '#fff' : /rgba\(.*, 0\)|transparent/.test(getComputedStyle(e).backgroundColor) ? ground(e.parentElement) : getComputedStyle(e).backgroundColor);
        return [...dialog.querySelectorAll('h2, h3, p, strong, button span, svg, [data-app-firstuse-start]')].filter((e) => {
          const [a, b] = [light(getComputedStyle(e).color), light(ground(e))];
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) < 4.5;
        }).map((e) => e.textContent || e.tagName);
      });
      expect(weak).toEqual([]);
      expect(await page.evaluate(() => document.getAnimations().filter((a) => (a.effect as KeyframeEffect).target?.closest('[data-app-firstuse]')).length)).toBe(0);
    });
});

test('people who used the app before do not get it, and nothing of theirs changes', async ({ page }) => {
  for (const [key, value] of [[FIRST_USE, 'gesehen'], ['navigator-sprechhilfe-darstellung', 'dunkel'], ['navigator-sprechhilfe-saetze', '["Hallo."]'], ['navigator-sprechhilfe-tempo', 'langsam'], ['navigator-sprechhilfe-ordnung', '{"tafel":{"r":["durst","hilfe"],"aus":[],"fest":true}}']]) {
    await page.goto('/build.json');
    await page.evaluate(([k, v]) => { localStorage.clear(); localStorage.setItem(k, v); }, [key, value]);
    await page.goto('/de/');
    await expect(tiles(page).first()).toBeVisible();
    await expect(intro(page), key).toBeHidden();
    expect(await page.evaluate((k) => localStorage.getItem(k), key), key).toBe(value);
  }
});

test('the help opens the same view again; it leads back or to the board', async ({ page }) => {
  await page.goto('/de/help/guide/');
  await expect(intro(page)).toBeHidden();
  const row = page.getByRole('button', { name: 'So funktioniert die App' });
  await row.click();
  await expect(intro(page)).toBeVisible();
  const text = (await page.locator('.app-firstuse-inner ul, .app-firstuse-purpose').allInnerTexts()).join();
  await page.waitForTimeout(700);
  await page.locator('[data-app-firstuse-close]').click();
  await expect(intro(page)).toBeHidden();
  await expect(row).toBeFocused();
  await row.press('Enter');
  // A tap right after opening is taken for a second tap on the row.
  await page.waitForTimeout(700);
  await start(page).click();
  await expect(page).toHaveURL(/\/de\/$/);
  await expect(tiles(page).first()).toBeVisible();
  await expect(intro(page)).toBeHidden();
  await intro(page).evaluate((d: HTMLDialogElement) => d.showModal());
  expect((await page.locator('.app-firstuse-inner ul, .app-firstuse-purpose').allInnerTexts()).join()).toBe(text);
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
      // Known devices without an order of their own have 18 tiles; the first six lie in the same places.
      await page.evaluate((k) => localStorage.setItem('navigator-sprechhilfe-ordnung', k), NEW_START_STORED);
      await page.reload();
      const other = await tileBoxes(page);
      await page.evaluate((k) => localStorage.removeItem(k), FIRST_USE);
      await page.reload();
      await start(page).click();
      expect(await tileBoxes(page), path).toEqual(other);
      expect(other.length, path).toBe(known.length);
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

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
    await expect(page.getByRole('dialog', { name: 'Kurze Einführung Willkommen!' })).toBeVisible();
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
    await expect(page.locator('[data-app-firstuse-close]')).toBeFocused();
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
    for (const part of ['Willkommen!', 'Bilder antippen', 'Aphasie-Ausweis', 'Themen', 'Schreiben und Zeichnen', 'Lesen', 'Einstellungen']) expect(text).toContain(part);
    await start(page).click();
    await expect(intro(page)).toBeHidden();
  });

  test('reading aloud can be stopped and started again, as in the large view of a tile', async ({ page }) => {
    // A voice that goes on until it is stopped.
    await page.addInitScript(() => Object.assign(window.speechSynthesis, { speak: (a: { text: string; onstart?: () => void }) => { (window as unknown as { spoken: string[] }).spoken.push(a.text); setTimeout(() => a.onstart?.(), 0); } }));
    await page.goto('/de/');
    const sound = page.locator('[data-app-firstuse-sound]');
    // The button holds all its labels; only what is visible counts.
    const says = (text: string) => expect(sound).toHaveText(text, { useInnerText: true });
    await says('Vorlesen');
    const before = await start(page).boundingBox();
    // The second tap of a trembling hand does not stop what the first one started.
    await sound.dblclick();
    await says('Stoppen');
    await expect(page.getByRole('button', { name: 'Stoppen' })).toBeVisible();
    await expect(sound.locator('.app-wave')).toBeVisible();
    expect(await spoken(page)).toHaveLength(1);
    await page.waitForTimeout(900);
    await sound.click();
    await says('Noch einmal vorlesen');
    await expect(sound.locator('.app-wave')).toBeHidden();
    expect(await spoken(page)).toHaveLength(1);
    await sound.click();
    await says('Stoppen');
    expect(await spoken(page)).toHaveLength(2);
    expect(await start(page).boundingBox()).toEqual(before);
    await page.keyboard.press('Escape');
    await expect(intro(page)).toBeHidden();
    await intro(page).evaluate((d: HTMLDialogElement) => d.showModal());
    await says('Vorlesen');
  });

  test('when reading aloud has ended by itself, it offers to read again', async ({ page }) => {
    await page.goto('/de/');
    const sound = page.locator('[data-app-firstuse-sound]');
    await sound.click();
    await expect(sound).toHaveText('Noch einmal vorlesen', { useInnerText: true });
  });

  test('without a voice the button for it takes no room', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: undefined }));
    await page.goto('/de/');
    await expect(start(page)).toBeVisible();
    await expect(page.locator('[data-app-firstuse-sound]')).toHaveCSS('display', 'none');
    const gap = await page.locator('.app-firstuse-foot').evaluate((foot) => foot.querySelector('[data-app-firstuse-start]')!.getBoundingClientRect().top - foot.getBoundingClientRect().top);
    expect(gap).toBeLessThan(16);
  });

  test('a card over the visible board; beside it nothing happens', async ({ page }) => {
    for (const [width, height] of [[390, 844], [430, 932], [768, 1024]] as const) {
      await page.setViewportSize({ width, height });
      await page.goto('/de/');
      await expect(intro(page)).toBeVisible();
      const card = (await page.locator('.app-firstuse-card').boundingBox())!;
      // Above it the card and Topics with the first tiles, below it the bar with Write and Settings.
      expect(card.y, `${width}`).toBeGreaterThan((await tiles(page).first().boundingBox())!.y);
      expect(card.y + card.height, `${width}`).toBeLessThan((await page.locator('.app-actions').boundingBox())!.y);
      for (const place of ['[data-app-card]', '[data-app-settings-link]']) {
        const b = (await page.locator(place).boundingBox())!;
        await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
      }
      await expect(intro(page)).toBeVisible();
      await expect(page).toHaveURL(/\/de\/$/);
    }
  });

  test.describe('slow voices', () => {
    test.use({ voicesLate: true });
    test('the main button stays where it is when “Read aloud” appears', async ({ page }) => {
      await page.goto('/de/');
      const before = await start(page).boundingBox();
      await expect(page.locator('[data-app-firstuse-sound]')).toBeHidden();
      await page.evaluate(() => (window as unknown as { voicesThere: () => void }).voicesThere());
      await expect(page.locator('[data-app-firstuse-sound]')).toBeVisible();
      expect(await start(page).boundingBox()).toEqual(before);
    });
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
        // Android, Windows and Linux show Inter, which is wider than the font of a Mac or iPhone.
        await page.addStyleTag({ content: "body, body * { font-family: Inter, 'Inter Fallback', sans-serif !important; }" });
        await page.evaluate(() => document.fonts.ready);
        const found = await page.evaluate((size) => {
          document.documentElement.style.fontSize = `${size}%`;
          // The longest label of the button.
          const again = document.querySelector<HTMLElement>('[data-app-firstuse-sound] [data-again]')!;
          again.textContent = again.dataset.again!;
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
        // The bars of the wave are painted as background, in the colour of the words beside them.
        return [...dialog.querySelectorAll('h2, h3, p, strong, button span:not(.app-wave *), svg, [data-app-firstuse-start]')].filter((e) => {
          const [a, b] = [light(getComputedStyle(e).color), light(ground(e))];
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) < 4.5;
        }).map((e) => e.textContent || e.tagName);
      });
      expect(weak).toEqual([]);
      expect(await page.evaluate(() => document.getAnimations().filter((a) => (a.effect as KeyframeEffect).target?.closest('[data-app-firstuse]')).length)).toBe(0);
    });
});

test.describe('on the computer, beside the website', () => {
  test.use({ newDevice: true, viewport: { width: 1363, height: 936 } });
  const tryIt = (page: Page) => page.locator('.app-site-try');
  const link = (page: Page) => page.getByRole('button', { name: 'Kurze Einführung' });
  const frame = (page: Page) => page.locator('[data-app-root]');

  test('neither visiting nor “Try it” opens it or stores anything; “Try it” leads the focus to the app', async ({ page }) => {
    for (let visit = 0; visit < 2; visit++) {
      await page.goto('/de/');
      await page.waitForTimeout(500);
      await expect(intro(page)).toBeHidden();
    }
    await page.evaluate(() => scrollTo(0, 200));
    await tryIt(page).click();
    await expect(frame(page)).toBeFocused();
    await expect(frame(page)).toHaveCSS('outline-style', 'solid');
    await expect(page.getByRole('group', { name: 'Tap for Words' })).toBeVisible();
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.waitForTimeout(500);
    await expect(intro(page)).toBeHidden();
    await expect(large(page)).toBeHidden();
    expect(await spoken(page)).toEqual([]);
    expect(await page.evaluate((k) => localStorage.getItem(k), FIRST_USE)).toBeNull();
    await expect(page).toHaveURL(/\/de\/$/);
    await tiles(page).first().click();
    await expect(large(page)).toBeVisible();
    await expect.poll(() => spoken(page)).toHaveLength(1);
    await expect(frame(page)).not.toHaveAttribute('tabindex');
  });

  test('“Try it” by keyboard: Enter again activates nothing, Tab goes on inside the app', async ({ page }) => {
    await page.goto('/de/');
    await tryIt(page).focus();
    await page.keyboard.press('Enter');
    await expect(frame(page)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(large(page)).toBeHidden();
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement !== document.body && Boolean(document.activeElement?.closest('[data-app-root]')))).toBe(true);
    await expect(frame(page)).not.toHaveAttribute('data-app-focused');
  });

  test('“Try it” and the product name on another page lead to the board without the introduction', async ({ page }) => {
    for (const way of ['.app-site-try', '.app-site-brand']) {
      await page.goto('/de/about/');
      await page.waitForLoadState('networkidle');
      await page.locator(way).click();
      await expect(page).toHaveURL(/\/de\/$/);
      await expect(tiles(page).first()).toBeVisible();
      await page.waitForTimeout(500);
      await expect(intro(page), way).toBeHidden();
    }
  });

  test('while arranging, “Try it” leads back to the board', async ({ page }) => {
    await page.goto('/de/#kacheln-anordnen');
    await expect(frame(page)).toHaveAttribute('data-app-mode', 'anordnen');
    await tryIt(page).click();
    await expect(tiles(page).first()).toBeVisible();
    await expect(page).toHaveURL(/\/de\/$/);
    await expect(intro(page)).toBeHidden();
  });

  test('without reloading: first a tile, then “Try it”, and the introduction can still be opened', async ({ page }) => {
    await page.goto('/de/');
    await tiles(page).first().click();
    await expect(large(page)).toBeVisible();
    expect(await page.evaluate((k) => [localStorage.getItem(k), (window as unknown as { appIntroSeen: boolean }).appIntroSeen], FIRST_USE)).toEqual(['gesehen', true]);
    await page.waitForTimeout(700);
    await page.locator('[data-app-close]').click();
    await tryIt(page).click();
    await expect(frame(page)).toBeFocused();
    await page.waitForTimeout(500);
    await expect(intro(page)).toBeHidden();
    await link(page).click();
    await expect(intro(page)).toBeVisible();
    await page.waitForTimeout(700);
    await start(page).click();
    await expect(intro(page)).toBeHidden();
    await expect(frame(page)).toBeFocused();
    await expect(large(page)).toBeHidden();
    await page.waitForTimeout(1000);
    await tiles(page).nth(1).click();
    await expect(large(page)).toBeVisible();
  });

  test('the link opens it inside the phone frame, again and again, and gets the focus back', async ({ page }) => {
    await page.goto('/de/');
    expect((await link(page).boundingBox())!.height).toBeGreaterThanOrEqual(44);
    for (const key of ['Enter', 'Space', 'Enter']) {
      await link(page).press(key);
      await expect(page.getByRole('dialog', { name: 'Kurze Einführung Willkommen!' })).toBeVisible();
      const [dialog, around] = [(await intro(page).boundingBox())!, (await frame(page).boundingBox())!];
      expect(dialog.x).toBeGreaterThanOrEqual(around.x);
      expect(dialog.x + dialog.width).toBeLessThanOrEqual(around.x + around.width);
      expect(await intro(page).evaluate((d) => getComputedStyle(d, '::backdrop').backgroundColor)).toBe('rgba(0, 0, 0, 0)');
      await page.keyboard.press('Escape');
      await expect(intro(page)).toBeHidden();
      await expect(link(page)).toBeFocused();
    }
    await page.reload();
    await expect(tiles(page).first()).toBeVisible();
    await expect(intro(page)).toBeHidden();
    await link(page).click();
    await page.waitForTimeout(700);
    await page.locator('[data-app-firstuse-close]').click();
    await expect(link(page)).toBeFocused();
    // Closing after “Try it now” was used once must not count as “Try it now” again.
    await link(page).click();
    await page.waitForTimeout(700);
    await start(page).click();
    await expect(frame(page)).toBeFocused();
    await link(page).click();
    await page.keyboard.press('Escape');
    await expect(link(page)).toBeFocused();
  });

  test('a click on the website beside it closes it', async ({ page }) => {
    await page.goto('/de/');
    await link(page).click();
    await expect(intro(page)).toBeVisible();
    await page.waitForTimeout(700);
    await page.locator('.app-column-title').click({ force: true });
    await expect(intro(page)).toBeHidden();
  });

  test('if nothing can be stored, a used app stays without it for this visit', async ({ page }) => {
    await page.goto('/de/');
    await page.evaluate(() => (Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }));
    await tiles(page).first().click();
    await expect(large(page)).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { appIntroSeen: boolean }).appIntroSeen)).toBe(true);
    await page.waitForTimeout(700);
    await page.locator('[data-app-close]').click();
    await link(page).click();
    await expect(intro(page)).toBeVisible();
  });

  test('the link is there in every language, on the start page only, and never on a phone', async ({ page }) => {
    const all = page.locator('.app-column [data-app-firstuse-open]');
    for (const path of LANGUAGES) {
      await page.goto(path);
      await expect(all, path).toBeVisible();
      await expect(all, path).toHaveText((await page.locator('#app-firstuse-tag').textContent())!);
      // “Lesen” is part of this build.
      await expect(page.locator('.app-firstuse li'), path).toHaveCount(6);
    }
    await page.goto('/de/write/');
    await expect(all).toHaveCount(0);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/de/');
    await expect(all).toBeHidden();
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
  const text = (await page.locator('.app-firstuse ul, .app-firstuse-lead').allInnerTexts()).join();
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
  expect((await page.locator('.app-firstuse ul, .app-firstuse-lead').allInnerTexts()).join()).toBe(text);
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
      // Beside the website it does not open by itself.
      if (w < 1280) await start(page).click();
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

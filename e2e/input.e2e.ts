import type { CDPSession, Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { test, expect, close, done, newTile, offlineReady, pageUntil, refuseFiles, spoken, PNG } from './helpers';
import { LANGUAGES, appContent } from '../src/lib/app';
import { BOARD_IDS, boardPath, boardsPath } from '../src/lib/board-templates';
import { languageTag } from '../src/lib/bases';
import { manifest } from '../src/lib/worker';

/** Ways of using the app other than one steady finger: several fingers, a pen, a hand resting on the glass, keys, switches, pasting. */

const surface = (page: Page) => page.locator('[data-app-canvas]');
type Stored = { foto?: string; striche: [number, number][][] };
const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('navigator-sprechhilfe-zeichnung') ?? 'null') as Stored | null);
const strokes = async (page: Page) => (await stored(page))?.striche.length ?? 0;
const sheetNumber = (page: Page) => page.locator('[data-app-tiles]').getAttribute('data-app-pagenumber');

async function openDrawing(page: Page): Promise<{ x: number; y: number; width: number; height: number }> {
  await page.goto('/de/draw/');
  await expect.poll(() => surface(page).evaluate((c: HTMLCanvasElement) => c.height)).toBeGreaterThan(150);
  return (await surface(page).boundingBox())!;
}

type Finger = { id: number; x: number; y: number };
const touch = (s: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', touchPoints: Finger[]) => s.send('Input.dispatchTouchEvent', { type, touchPoints });
const pen = (s: CDPSession, type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', x: number, y: number) =>
  s.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'pen' });

test.describe('Touch', () => {
  test.use({ hasTouch: true });

  test('Two fingers resting on the board do not turn the page, one swipe does', async ({ page, context }) => {
    await page.goto('/de/');
    await expect(page.locator('[data-app-page="1"]')).toBeEnabled();
    const s = await context.newCDPSession(page);
    const r = (await page.locator('[data-app-tiles]').boundingBox())!;
    const [left, right, y] = [r.x + 40, r.x + r.width - 40, r.y + 80];
    await touch(s, 'touchStart', [{ id: 0, x: left, y }]);
    await touch(s, 'touchStart', [{ id: 0, x: left, y }, { id: 1, x: right, y }]);
    // The first finger lifts while the second one stays.
    await touch(s, 'touchMove', [{ id: 1, x: right, y }]);
    await touch(s, 'touchEnd', []);
    expect(await sheetNumber(page)).toBe('0');

    // A hand on the board and one more finger sliding.
    const hand = [{ id: 0, x: left, y }, { id: 1, x: left + 60, y }];
    await touch(s, 'touchStart', hand.slice(0, 1));
    await touch(s, 'touchStart', hand);
    await touch(s, 'touchStart', [...hand, { id: 2, x: right, y }]);
    for (const x of [right - 40, right - 90, right - 150]) await touch(s, 'touchMove', [...hand, { id: 2, x, y }]);
    await touch(s, 'touchMove', hand);
    await touch(s, 'touchEnd', []);
    expect(await sheetNumber(page)).toBe('0');

    await touch(s, 'touchStart', [{ id: 0, x: right, y }]);
    for (const x of [right - 40, right - 90, right - 150]) await touch(s, 'touchMove', [{ id: 0, x, y }]);
    await touch(s, 'touchEnd', []);
    await expect.poll(() => sheetNumber(page)).toBe('1');

    // The next activation by a switch or screen reader has no touch before it and must count.
    await page.evaluate(() => document.querySelector<HTMLElement>('[data-app-tiles] > li:not([data-app-off]) button')!.click());
    await expect(page.locator('[data-app-large]')).toBeVisible();
  });

  test('Drawing: the hand beside the pen leaves no mark, whichever comes first', async ({ page, context }) => {
    const r = await openDrawing(page);
    const s = await context.newCDPSession(page);
    const palm = { id: 0, x: r.x + 250, y: r.y + 300 };
    const line = async (y: number) => {
      await pen(s, 'mousePressed', r.x + 40, r.y + y);
      for (const x of [60, 90, 130]) await pen(s, 'mouseMoved', r.x + x, r.y + y);
      await pen(s, 'mouseReleased', r.x + 130, r.y + y);
    };
    await touch(s, 'touchStart', [palm]);
    await line(60);
    await touch(s, 'touchEnd', []);
    await expect.poll(() => strokes(page)).toBe(1);
    expect((await stored(page))!.striche[0]!.every(([x]) => x < 200)).toBe(true);

    await pen(s, 'mousePressed', r.x + 40, r.y + 120);
    await touch(s, 'touchStart', [palm]);
    await touch(s, 'touchMove', [{ ...palm, x: palm.x + 20 }]);
    await pen(s, 'mouseMoved', r.x + 120, r.y + 120);
    await touch(s, 'touchEnd', []);
    await pen(s, 'mouseMoved', r.x + 150, r.y + 120);
    await pen(s, 'mouseReleased', r.x + 150, r.y + 120);
    await expect.poll(() => strokes(page)).toBe(2);
    expect((await stored(page))!.striche[1]!.at(-1)![0]).toBeGreaterThan(140);

    // The finger alone draws as before.
    await touch(s, 'touchStart', [palm]);
    await touch(s, 'touchEnd', []);
    await expect.poll(() => strokes(page)).toBe(3);
  });

  test('Drawing: an interrupted stroke stays, and the next one starts afresh', async ({ page, context }) => {
    const r = await openDrawing(page);
    const s = await context.newCDPSession(page);
    const at = (x: number, y: number) => [{ id: 0, x: r.x + x, y: r.y + y }];
    await touch(s, 'touchStart', at(40, 40));
    await touch(s, 'touchMove', at(90, 60));
    await touch(s, 'touchCancel', []);
    await expect.poll(() => strokes(page)).toBe(1);
    await touch(s, 'touchStart', at(40, 140));
    await touch(s, 'touchMove', at(90, 160));
    await touch(s, 'touchEnd', []);
    await expect.poll(() => strokes(page)).toBe(2);
    expect((await stored(page))!.striche[1]![0]![1]).toBeGreaterThan(130);
  });
});

for (const [name, spoil] of [
  ['without intermediate points', () => Reflect.deleteProperty(PointerEvent.prototype, 'getCoalescedEvents')],
  ['with an empty list of intermediate points', () => (PointerEvent.prototype.getCoalescedEvents = () => [])],
] as const)
  test(`Drawing ${name}: slow, quick and tiny strokes and a dot arrive`, async ({ page }) => {
    await page.addInitScript(spoil);
    const r = await openDrawing(page);
    const line = async (from: [number, number], to: [number, number], steps: number) => {
      await page.mouse.move(r.x + from[0], r.y + from[1]);
      await page.mouse.down();
      await page.mouse.move(r.x + to[0], r.y + to[1], { steps });
      await page.mouse.up();
    };
    await line([40, 40], [160, 90], 60);
    await line([40, 140], [240, 150], 1);
    await line([60, 200], [64, 203], 2);
    await line([120, 200], [120, 200], 1);
    await expect.poll(() => strokes(page)).toBe(4);
    const [slow, quick, tiny, dot] = (await stored(page))!.striche;
    expect(slow!.length).toBeGreaterThan(20);
    expect(quick!.at(-1)![0]).toBeGreaterThan(230);
    expect(tiny!.length).toBeGreaterThan(1);
    expect(dot).toHaveLength(1);
  });

test('Drawing: lost capture, switching apps and undo in the middle of a stroke never join two strokes', async ({ page }) => {
  const r = await openDrawing(page);
  const down = async (x: number, y: number) => {
    await page.mouse.move(r.x + x, r.y + y);
    await page.mouse.down();
    await page.mouse.move(r.x + x + 30, r.y + y, { steps: 3 });
  };
  const goOn = async (x: number, y: number) => {
    await page.mouse.move(r.x + x, r.y + y, { steps: 3 });
    await page.mouse.up();
  };
  await down(40, 40);
  await surface(page).evaluate((c) => c.releasePointerCapture(1));
  await goOn(200, 200);
  expect((await stored(page))!.striche[0]!.at(-1)![1]).toBeLessThan(60);

  await down(40, 80);
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await goOn(200, 220);
  expect(await strokes(page)).toBe(2);
  expect((await stored(page))!.striche[1]!.at(-1)![1]).toBeLessThan(100);

  const before = (await stored(page))!.striche[1];
  await down(40, 120);
  await page.evaluate(() => document.querySelector<HTMLElement>('[data-app-draw-back]')!.click());
  await goOn(200, 240);
  expect((await stored(page))!.striche).toHaveLength(2);
  expect((await stored(page))!.striche[1]).toEqual(before);

  await down(40, 160);
  await page.mouse.up();
  expect(await strokes(page)).toBe(3);
});

type Clip = { type: string; name?: string; base64?: string; text?: string };
/** A paste as the browser reports it after the paste command; `true` if the app took it. */
const paste = (page: Page, clips: Clip[], target = 'body') =>
  page.evaluate(
    ([list, selector]) => {
      const data = new DataTransfer();
      for (const c of list) {
        if (c.text !== undefined) data.setData(c.type, c.text);
        else data.items.add(new File([Uint8Array.from(atob(c.base64!), (z) => z.charCodeAt(0))], c.name ?? 'image', { type: c.type }));
      }
      const e = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: data });
      document.querySelector(selector)!.dispatchEvent(e);
      return e.defaultPrevented;
    },
    [clips, target] as const,
  );
const base64 = (path: string) => readFileSync(path).toString('base64');
const PICTURE: Clip = { type: 'image/png', base64: base64(PNG) };
const OTHER: Clip = { type: 'image/png', base64: base64('public/sprechhilfe-bilder/kurz-karte.png') };
const TEXT: Clip = { type: 'text/plain', text: 'Hallo' };

test('Drawing: a pasted picture lies under the strokes; what was there comes back with undo', async ({ page }) => {
  const r = await openDrawing(page);
  await page.mouse.move(r.x + 40, r.y + 40);
  await page.mouse.down();
  await page.mouse.move(r.x + 140, r.y + 90, { steps: 4 });
  await page.mouse.up();
  await expect.poll(() => strokes(page)).toBe(1);

  for (const clip of [TEXT, { type: 'text/html', text: '<img src="https://example.org/a.png">' }, { type: 'image/svg+xml', base64: btoa('<svg xmlns="http://www.w3.org/2000/svg"/>') }, { type: 'application/pdf', base64: btoa('%PDF') }])
    expect(await paste(page, [clip]), clip.type).toBe(false);
  expect((await stored(page))!.foto).toBeUndefined();

  expect(await paste(page, [{ type: 'image/png', base64: btoa('broken') }])).toBe(true);
  await expect(page.locator('[data-app-draw-message]')).toHaveText('Dieses Foto lässt sich nicht öffnen. Versuchen Sie ein anderes.');
  expect(await strokes(page)).toBe(1);

  // The paste key held down: one picture, and the drawing stays within reach of undo.
  for (let i = 0; i < 8; i++) {
    await paste(page, [TEXT, PICTURE]);
    await page.waitForTimeout(60);
  }
  await expect.poll(async () => (await stored(page))?.foto).toBeTruthy();
  expect(await strokes(page)).toBe(0);
  await page.locator('[data-app-draw-back]').click();
  await expect.poll(() => strokes(page)).toBe(1);
  expect((await stored(page))!.foto).toBeUndefined();
});

test('Drawing: a picture pasted in the middle of a stroke is still there after a restart, with what was drawn on it', async ({ page }) => {
  const r = await openDrawing(page);
  await page.mouse.move(r.x + 40, r.y + 40);
  await page.mouse.down();
  await page.mouse.move(r.x + 140, r.y + 60, { steps: 4 });
  await paste(page, [PICTURE]);
  await expect.poll(async () => (await stored(page))?.foto).toBeTruthy();
  await page.mouse.up();
  await page.mouse.move(r.x + r.width / 2 - 40, r.y + r.height / 2);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width / 2 + 40, r.y + r.height / 2, { steps: 4 });
  await page.mouse.up();
  await expect.poll(() => strokes(page)).toBe(1);
  const before = await stored(page);
  await page.waitForTimeout(500);
  await page.reload();
  await expect.poll(() => surface(page).evaluate((c: HTMLCanvasElement) => c.height)).toBeGreaterThan(150);
  await page.waitForTimeout(500);
  await expect(page.locator('[data-app-draw-message]')).toBeHidden();
  expect(await stored(page)).toEqual(before);
});

test('Drawing: a very large pasted picture is made smaller, and one that cannot be stored says so', async ({ page }) => {
  await openDrawing(page);
  const large = await sharp({ create: { width: 6000, height: 4000, channels: 3, background: '#1e3cc8' } }).png().toBuffer();
  const clip = { type: 'image/png', base64: large.toString('base64') };
  expect(await paste(page, [clip])).toBe(true);
  const size = () =>
    page.evaluate(
      () =>
        new Promise<number[]>((done) => {
          const request = indexedDB.open('tap-for-words-drawing', 1);
          request.onsuccess = () => {
            const all = request.result.transaction('photos').objectStore('photos').getAll();
            all.onsuccess = async () => {
              request.result.close();
              const kept = all.result[0] as { bild: Blob } | undefined;
              if (!kept) return done([]);
              const b = await createImageBitmap(kept.bild);
              done([b.width, b.height]);
            };
          };
        }),
    );
  await expect.poll(async () => (await stored(page))?.foto).toBeTruthy();
  await expect.poll(size).toEqual([1200, 800]);

  await refuseFiles(page);
  expect(await paste(page, [OTHER])).toBe(true);
  await expect(page.locator('[data-app-draw-message]')).toHaveText('Sie können auf dem Foto zeichnen. Es kann hier aber nicht gespeichert werden.');
  // A paste without any content, as some browsers report it.
  expect(await page.evaluate(() => {
    const e = new Event('paste', { bubbles: true, cancelable: true });
    document.body.dispatchEvent(e);
    return e.defaultPrevented;
  })).toBe(false);
});

test('Drawing: the paste command of the keyboard works with a real clipboard', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openDrawing(page);
  await page.evaluate(async (data) => {
    const blob = new Blob([Uint8Array.from(atob(data), (z) => z.charCodeAt(0))], { type: 'image/png' });
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
  }, PICTURE.base64!);
  await page.keyboard.press('ControlOrMeta+V');
  await expect.poll(async () => (await stored(page))?.foto).toBeTruthy();
});

test('Drawing: leaving while a pasted picture is being read keeps the stored drawing', async ({ page }) => {
  await openDrawing(page);
  await surface(page).click({ position: { x: 50, y: 50 } });
  await expect.poll(() => strokes(page)).toBe(1);
  await page.evaluate(() => {
    let count = 0;
    const make = window.createImageBitmap.bind(window) as (b: Blob) => Promise<ImageBitmap>;
    window.createImageBitmap = (async (b: Blob) => {
      await new Promise((done) => setTimeout(done, 600));
      const picture = await make(b);
      if (++count === 2) (window as unknown as { read: boolean }).read = true;
      return picture;
    }) as typeof createImageBitmap;
  });
  await paste(page, [PICTURE]);
  await page.locator('[data-app-back]').click();
  await expect(page.locator('[data-app-tiles]')).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as unknown as { read?: boolean }).read)).toBe(true);
  await page.waitForTimeout(300);
  expect(await strokes(page)).toBe(1);
  expect((await stored(page))!.foto).toBeUndefined();
});

test('Own tile: a pasted picture is taken in the sheet only, text stays text, and cancelling keeps the stored photo', async ({ page }) => {
  await page.goto('/de/');
  expect(await paste(page, [PICTURE])).toBe(false);
  await newTile(page);
  const preview = page.locator('[data-app-current-image] img');
  const field = page.locator('#app-new-sentence');
  await field.fill('Mein Hund');
  expect(await paste(page, [TEXT], '#app-new-sentence')).toBe(false);
  expect(await paste(page, [TEXT, PICTURE], '#app-new-sentence')).toBe(false);
  await expect(preview).toHaveCount(0);

  expect(await paste(page, [{ type: 'image/jpeg', base64: btoa('broken') }], '#app-new-sentence')).toBe(true);
  await expect(page.locator('[data-app-image-error]')).toBeVisible();
  expect(await paste(page, [PICTURE], '#app-new-sentence')).toBe(true);
  await expect(preview).toBeVisible();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('Mein Hund');
  await page.locator('[data-app-save]').click();
  await expect(page.locator('dialog[data-app-sheet][open]')).toHaveCount(0);

  const photo = page.locator('[data-app-tiles] > li[data-app-own="foto"]');
  const size = () => photo.locator('img').evaluate((i: HTMLImageElement) => i.naturalWidth);
  await done(page);
  await pageUntil(page, '[data-app-tiles] > li[data-app-own="foto"]');
  await expect.poll(size).toBeGreaterThan(0);
  const was = await size();
  await page.waitForTimeout(1000);
  await photo.locator('button').first().click();
  await page.waitForTimeout(1000);
  await page.locator('[data-app-large-edit]').click();
  await expect(preview).toBeVisible();
  const address = await preview.getAttribute('src');
  expect(await paste(page, [OTHER])).toBe(true);
  await expect(preview).not.toHaveAttribute('src', address!);
  await page.waitForTimeout(600);
  await page.locator('[data-app-sheet-close]').click();
  await expect(page.locator('dialog[data-app-alarm][open]')).toBeVisible();
  // While the question is open, nothing changes behind it.
  expect(await paste(page, [PICTURE])).toBe(false);
  await page.waitForTimeout(600);
  await page.locator('[data-app-alarm-yes]').click();
  await expect(page.locator('dialog[data-app-sheet][open]')).toHaveCount(0);
  await expect.poll(size).toBe(was);
});

test('Fixed tile and settings take no pasted picture', async ({ page }) => {
  await page.goto('/de/help/');
  expect(await paste(page, [PICTURE])).toBe(false);
  await page.goto('/de/');
  await page.locator('[data-app-tiles] > li:not([data-app-off]) button').first().click();
  await page.waitForTimeout(1000);
  await page.locator('[data-app-large-edit]').click();
  await expect(page.locator('dialog[data-app-sheet][open]')).toBeVisible();
  expect(await paste(page, [PICTURE])).toBe(false);
});

test('The display stays on while drawing, writing and showing, on one lock, and is free in the settings', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { held: number; most: number };
    w.held = w.most = 0;
    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: {
        request: async () => {
          const lock = Object.assign(new EventTarget(), { released: false, release: async () => {} });
          lock.release = async () => {
            if (!lock.released) w.held--;
            lock.released = true;
          };
          w.most = Math.max(w.most, ++w.held);
          return lock;
        },
      },
    });
  });
  const held = () => page.evaluate(() => (window as unknown as { held: number }).held);
  await page.goto('/de/');
  expect(await held()).toBe(0);
  await page.locator('[data-app-draw-link]').click();
  await expect(surface(page)).toBeVisible();
  await expect.poll(held).toBe(0);
  await page.waitForTimeout(1000);
  await surface(page).click({ position: { x: 60, y: 60 } });
  await expect.poll(held).toBe(1);
  await page.locator('[data-app-back]').click();
  await expect(page.locator('[data-app-write-link]')).toBeVisible();
  await expect.poll(held).toBe(0);
  await page.waitForTimeout(1000);
  await page.locator('[data-app-write-link]').click();
  await page.locator('[data-app-write] textarea').first().fill('Hallo');
  await expect.poll(held).toBe(1);
  await page.waitForTimeout(1000);
  await page.locator('[data-app-back]').click();
  await expect(page.locator('[data-app-settings-link]')).toBeVisible();
  await page.waitForTimeout(1000);
  await page.locator('[data-app-settings-link]').click();
  await expect(page.locator('[data-app-settings]')).toBeVisible();
  await expect.poll(held).toBe(0);
  expect(await page.evaluate(() => (window as unknown as { most: number }).most)).toBe(1);
});

test('Without touch: switch, screen reader and keys act at once, one after the other', async ({ page }) => {
  await page.goto('/de/');
  await expect(page.locator('[data-app-page="1"]')).toBeEnabled();
  const said = await page.evaluate(() => {
    const yn = [...document.querySelectorAll<HTMLElement>('.app-yn button')];
    return yn.map((b) => {
      b.click();
      const large = document.querySelector<HTMLDialogElement>('[data-app-large]')!;
      const shown = [large.open, large.querySelector('[data-app-large-text]')!.textContent];
      large.querySelector<HTMLElement>('[data-app-close]')!.click();
      return [...shown, large.open, b.dataset.sentence];
    });
  });
  expect(said).toHaveLength(3);
  for (const [open, text, after, sentence] of said) expect([open, text, after]).toEqual([true, sentence, false]);
  await expect.poll(async () => (await spoken(page)).length).toBeGreaterThan(0);
  await expect(page.locator('[data-app-large]')).toBeHidden();
  await expect(page.locator('.app-yn button').last()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-app-large]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-app-large]')).toBeHidden();
  await expect(page.locator('.app-yn button').last()).toBeFocused();
});

test('Yes and right after it No, by finger', async ({ page }) => {
  await page.goto('/de/');
  const yn = page.locator('.app-yn button');
  const text = page.locator('[data-app-large-text]');
  const yes = await yn.nth(0).getAttribute('data-sentence');
  const no = await yn.nth(1).getAttribute('data-sentence');
  await yn.nth(0).click();
  await expect(text).toHaveText(yes!);
  await close(page);
  await yn.nth(1).click();
  await expect(text).toHaveText(no!);
});

for (const language of ['de', 'fr', 'zh'] as const)
  test(`Shortcuts of the app icon open their page without a network and lead back to the board (${language})`, async ({ page, request }) => {
    const { pfade } = appContent(language);
    await page.goto(pfade.tafel);
    await offlineReady(page);
    await request.post('/__stoerung', { data: { aus: true } });
    for (const { url } of manifest(language).shortcuts) {
      await page.goto(url);
      expect(await page.evaluate(() => document.documentElement.lang)).toBe(languageTag(language));
      expect(new URL(page.url()).pathname).toBe(new URL(url, 'https://x').pathname);
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('[data-app-large]')).toBeHidden();
      await expect(page.locator('a.app-back[data-app-back]')).toHaveAttribute('href', pfade.tafel);
    }
    expect(await spoken(page)).toEqual([]);
  });

for (const language of LANGUAGES)
  test(`Every board address works on a device that has never seen the app (${language})`, async ({ browser, baseURL }) => {
    for (const id of BOARD_IDS) {
      const context = await browser.newContext({ baseURL, serviceWorkers: 'block', locale: language === 'de' ? 'en-US' : 'de-DE' });
      await context.route((url) => url.protocol.startsWith('http') && url.origin !== baseURL, (route) => route.abort());
      await context.addInitScript(() => {
        const w = window as unknown as { said: number };
        w.said = 0;
        speechSynthesis.speak = () => void w.said++;
      });
      const page = await context.newPage();
      const path = boardPath(language, id);
      await page.goto(path);
      await expect(page.locator('[data-app-tiles] > li:not([data-app-off]) button').first()).toBeVisible();
      expect(new URL(page.url()).pathname).toBe(path);
      expect(await page.evaluate(() => ({ lang: document.documentElement.lang, canonical: new URL(document.querySelector<HTMLLinkElement>('link[rel="canonical"]')!.href).pathname, said: (window as unknown as { said: number }).said }))).toEqual({ lang: languageTag(language), canonical: path, said: 0 });
      expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => /saetze|kacheln|reihenfolge|fotos/.test(k)))).toEqual([]);
      await page.locator('[data-app-back]').click();
      await expect(page).toHaveURL(new RegExp(`${boardsPath(language)}$`));
      await context.close();
    }
  });

import type { Page } from '@playwright/test';
import sharp from 'sharp';
import { test, expect, offlineReady, refuseFiles } from './helpers';
import { layoutFaults, show } from './layout-audit';

const KEY = 'navigator-sprechhilfe-zeichnung';
const DB = 'tap-for-words-drawing';
const NOT_KEPT = 'Sie können auf dem Foto zeichnen. Es kann hier aber nicht gespeichert werden.';
const BROKEN = 'Dieses Foto lässt sich nicht öffnen. Versuchen Sie ein anderes.';

type Rgb = [number, number, number];
const BLUE: Rgb = [30, 60, 200];
const GREEN: Rgb = [20, 150, 60];
const YELLOW: Rgb = [240, 210, 40];
const GREY: Rgb = [120, 120, 120];
const CORNERS = [BLUE, GREEN, YELLOW, GREY];
const MARK: Rgb = [200, 16, 46];

/** Synthetic picture: every corner has its own colour, so that cropping, mirroring and turning show. */
async function picture(width: number, height: number, colours = CORNERS): Promise<Buffer> {
  const half = [Math.round(width / 2), Math.round(height / 2)] as const;
  const part = ([r, g, b]: Rgb) => ({ create: { width: half[0], height: half[1], channels: 3 as const, background: { r, g, b } } });
  return sharp({ create: { width, height, channels: 3, background: '#000' } })
    .composite(colours.map((c, i) => ({ input: part(c), left: (i % 2) * half[0], top: Math.floor(i / 2) * half[1] })))
    .jpeg({ quality: 95 })
    .toBuffer();
}
const file = (buffer: Buffer, name = 'photo.jpg', mimeType = 'image/jpeg') => ({ name, mimeType, buffer });
const landscape = picture(800, 600);
const portrait = picture(600, 800);
const plain = (c: Rgb) => picture(800, 600, [c, c, c, c]);

const surface = (page: Page) => page.locator('[data-app-canvas]');
const photo = (page: Page) => page.locator('[data-app-draw-photo]');
const undo = (page: Page) => page.locator('[data-app-draw-back]');
const clear = (page: Page) => page.locator('[data-app-draw-clear]');
const message = (page: Page) => page.locator('[data-app-draw-message]');
type Stored = { v: number; b: number; h: number; foto?: string; striche: [number, number][][]; verlauf: { art: string }[] };
const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null') as Stored | null, KEY);
const strokes = async (page: Page) => (await stored(page))?.striche.length;

const storedPhotos = (page: Page) =>
  page.evaluate(
    (name) =>
      new Promise<string[]>((done, error) => {
        const request = indexedDB.open(name, 1);
        request.onupgradeneeded = () => request.result.createObjectStore('photos', { keyPath: 'id' });
        request.onerror = () => error(request.error);
        request.onsuccess = () => {
          const keys = request.result.transaction('photos').objectStore('photos').getAllKeys();
          keys.onsuccess = () => {
            request.result.close();
            done(keys.result.map(String));
          };
        };
      }),
    DB,
  );

async function open(page: Page, path = '/de/draw/'): Promise<void> {
  await page.goto(path);
  await expect.poll(() => surface(page).evaluate((c: HTMLCanvasElement) => c.height)).toBeGreaterThan(150);
}

async function choose(page: Page, buffer: Buffer | Promise<Buffer>): Promise<void> {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), photo(page).click()]);
  await chooser.setFiles(file(await buffer));
}

async function stroke(page: Page, points: [number, number][]): Promise<void> {
  const r = (await surface(page).boundingBox())!;
  const [x0, y0] = points[0]!;
  await page.mouse.move(r.x + x0, r.y + y0);
  await page.mouse.down();
  for (const [x, y] of points.slice(1)) await page.mouse.move(r.x + x, r.y + y, { steps: 4 });
  await page.mouse.up();
}

/** Colour at a place of the surface in CSS pixels, transparent as `null`. */
const at = (page: Page, x: number, y: number) =>
  surface(page).evaluate(
    (c: HTMLCanvasElement, [px, py]) => {
      const f = c.width / c.getBoundingClientRect().width;
      const [r, g, b, a] = c.getContext('2d')!.getImageData(Math.floor(px! * f), Math.floor(py! * f), 1, 1).data;
      return a === 0 ? null : ([r, g, b] as [number, number, number]);
    },
    [x, y],
  );
const near = (a: Rgb | null, b: Rgb) => a !== null && a.every((n, i) => Math.abs(n - b[i]!) < 25);

/** Where a photo of these proportions must lie on the surface. */
async function place(page: Page, width: number, height: number) {
  const r = (await surface(page).boundingBox())!;
  const scale = Math.min(r.width / width, r.height / height);
  const [w, h] = [width * scale, height * scale];
  return { x: (r.width - w) / 2, y: (r.height - h) / 2, w, h, frame: r };
}

/** The whole photo is there: each corner shows its colour, and the surface is free beside it. */
async function whole(page: Page, width: number, height: number, colours = CORNERS): Promise<void> {
  const p = await place(page, width, height);
  for (const [i, c] of colours.entries()) {
    const x = p.x + (i % 2 ? p.w - 4 : 4);
    const y = p.y + (i > 1 ? p.h - 4 : 4);
    await expect.poll(async () => near(await at(page, x, y), c), `corner ${i}`).toBe(true);
  }
  // Exactly in the middle the colours meet: not distorted.
  expect(near(await at(page, p.x + p.w / 2 - 5, p.y + p.h / 2 - 5), colours[0]!)).toBe(true);
  expect(near(await at(page, p.x + p.w / 2 + 5, p.y + p.h / 2 + 5), colours[3]!)).toBe(true);
  if (p.y > 6) expect(await at(page, p.x + p.w / 2, p.y - 4)).toBeNull();
  if (p.x > 6) expect(await at(page, p.x - 4, p.y + p.h / 2)).toBeNull();
}

test('Photo: choose, draw at once, undo, start over, bring back', async ({ page }) => {
  await open(page);
  await expect(photo(page)).toHaveText('Foto wählen');
  await expect(clear(page)).toHaveAttribute('aria-disabled', 'true');
  await choose(page, landscape);
  await whole(page, 800, 600);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(photo(page)).toHaveText('Foto wechseln');
  await expect(surface(page)).toHaveAttribute('aria-label', 'Zeichenfläche mit Ihrem Foto');
  await expect(message(page)).toBeHidden();
  await expect(clear(page)).toHaveAttribute('aria-disabled', 'false');

  const p = await place(page, 800, 600);
  const [x, y] = [p.x + p.w * 0.25, p.y + p.h * 0.25];
  await stroke(page, [[x - 30, y], [x + 30, y]]);
  await stroke(page, [[p.x + p.w * 0.75, p.y + p.h * 0.75]]);
  await expect.poll(() => strokes(page)).toBe(2);
  expect(near(await at(page, x, y), MARK)).toBe(true);
  // A single dot shows as well, and a white edge sets the stroke off from the photo.
  expect(near(await at(page, p.x + p.w * 0.75, p.y + p.h * 0.75), MARK)).toBe(true);
  expect(near(await at(page, x, y + 5), [255, 255, 255])).toBe(true);

  await undo(page).click();
  await expect.poll(() => strokes(page)).toBe(1);
  expect(near(await at(page, p.x + p.w * 0.75, p.y + p.h * 0.75), GREY)).toBe(true);

  await clear(page).click();
  await expect(photo(page)).toHaveText('Foto wählen');
  await expect(clear(page)).toHaveAttribute('aria-disabled', 'true');
  expect(await at(page, x, y)).toBeNull();
  await undo(page).click();
  await whole(page, 800, 600);
  expect(near(await at(page, x, y), MARK)).toBe(true);
  await expect(photo(page)).toHaveText('Foto wechseln');
  await undo(page).click();
  await expect.poll(() => strokes(page)).toBe(0);
  // One step further the photo itself goes, and nothing of it stays on the device.
  await undo(page).click();
  await expect(undo(page)).toHaveAttribute('aria-disabled', 'true');
  await expect.poll(() => stored(page)).toBeNull();
  await expect.poll(() => storedPhotos(page)).toEqual([]);
});

test('Photo: after “Neu beginnen” drawing works on an empty sheet, and undo still leads back to the photo', async ({ page }) => {
  await open(page);
  await choose(page, landscape);
  await whole(page, 800, 600);
  await clear(page).click();
  await stroke(page, [[20, 20], [200, 20]]);
  await expect.poll(() => strokes(page)).toBe(1);
  expect(near(await at(page, 100, 20), [20, 40, 61])).toBe(true);
  await page.reload();
  await expect.poll(async () => near(await at(page, 100, 20), [20, 40, 61])).toBe(true);
  await undo(page).click();
  await undo(page).click();
  await whole(page, 800, 600);
});

test('Photo: cancelling the picker changes nothing and keeps the focus', async ({ page }) => {
  // Playwright only starts to intercept the picker with the first listener; asked for together with the key press, it can come too late.
  page.on('filechooser', () => undefined);
  await open(page);
  await choose(page, landscape);
  await whole(page, 800, 600);
  await stroke(page, [[60, 300], [160, 300]]);
  await expect.poll(() => strokes(page)).toBe(1);
  const before = await stored(page);
  await photo(page).focus();
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.keyboard.press('Enter')]);
  expect(chooser.isMultiple()).toBe(false);
  await chooser.setFiles([]);
  await page.locator('[data-app-draw-photo-field]').dispatchEvent('cancel');
  await expect(photo(page)).toBeFocused();
  await expect(message(page)).toBeHidden();
  expect(await stored(page)).toEqual(before);
  await whole(page, 800, 600);
  await expect(page.locator('[data-app-draw-photo-field]')).toHaveAttribute('accept', 'image/*');
  await expect(page.locator('[data-app-draw-photo-field]')).not.toHaveAttribute('capture');
});

test('Photo: changing it takes no strokes along; undo brings back each photo with its own', async ({ page }) => {
  await open(page);
  await choose(page, landscape);
  await whole(page, 800, 600);
  await stroke(page, [[60, 300], [160, 300]]);
  await expect.poll(() => strokes(page)).toBe(1);
  const first = await stored(page);
  await choose(page, portrait);
  await whole(page, 600, 800);
  await expect.poll(() => strokes(page)).toBe(0);
  await expect.poll(async () => (await storedPhotos(page)).length).toBe(2);
  await stroke(page, [[100, 100], [100, 200]]);
  await stroke(page, [[200, 100], [200, 200]]);
  await expect.poll(() => strokes(page)).toBe(2);
  // Also after a restart.
  await page.reload();
  await whole(page, 600, 800);
  for (let i = 0; i < 3; i++) await undo(page).click();
  await whole(page, 800, 600);
  await expect.poll(async () => (await stored(page))?.striche).toEqual(first!.striche);
  await expect.poll(async () => (await storedPhotos(page)).length).toBe(1);
});

test('Photo: an existing drawing is not lost, and drawings of earlier versions still open', async ({ page }) => {
  const old = { v: 1, b: 349, h: 699, breite: 7, striche: [[[40, 60], [200, 60]]], verlauf: [{ art: 'strich' }] };
  await page.addInitScript(([k, v]) => localStorage.getItem(k!) ?? localStorage.setItem(k!, v!), [KEY, JSON.stringify(old)]);
  await open(page);
  // The old sheet is a little taller than today's surface and is fitted into it as a whole.
  const { h } = await place(page, 349, 699);
  await expect.poll(() => at(page, 349 / 2, (60 * h) / 699)).not.toBeNull();
  await choose(page, landscape);
  await whole(page, 800, 600);
  await expect.poll(() => strokes(page)).toBe(0);
  await undo(page).click();
  await expect(photo(page)).toHaveText('Foto wählen');
  await expect.poll(() => stored(page)).toEqual(old);
});

test('Photo: the memory for undo is limited, the visible photo stays', async ({ page }) => {
  await open(page);
  for (const c of [BLUE, GREEN, YELLOW, GREY, BLUE]) {
    await choose(page, plain(c));
    await whole(page, 800, 600, [c, c, c, c]);
  }
  await expect.poll(async () => (await storedPhotos(page)).length).toBe(3);
  await undo(page).click();
  await whole(page, 800, 600, [GREY, GREY, GREY, GREY]);
  await undo(page).click();
  await whole(page, 800, 600, [YELLOW, YELLOW, YELLOW, YELLOW]);
  await expect(undo(page)).toHaveAttribute('aria-disabled', 'true');
});

for (const [name, buffer, width, height] of [['landscape', landscape, 800, 600], ['portrait', portrait, 600, 800]] as const)
  test(`Photo, ${name}: marks stay on their place when the device is turned or resized`, async ({ page }) => {
    await open(page);
    await choose(page, buffer);
    await whole(page, width, height);
    // Two places on the photo, each as a dot, and a stroke running far beyond its edge.
    const spots = [[0.25, 0.3], [0.8, 0.7]] as const;
    const p = await place(page, width, height);
    for (const [x, y] of spots) await stroke(page, [[p.x + p.w * x, p.y + p.h * y]]);
    await stroke(page, [[p.x + p.w / 2, p.y + p.h * 0.9], [p.x + p.w / 2, p.frame.height - 3]]);
    await expect.poll(() => strokes(page)).toBe(3);
    const before = await stored(page);
    await whole(page, width, height);
    for (const [w, h] of [[844, 390], [320, 568], [768, 1024], [1280, 800], [390, 844]] as const) {
      await page.setViewportSize({ width: w, height: h });
      await whole(page, width, height);
      const q = await place(page, width, height);
      for (const [x, y] of spots) expect(near(await at(page, q.x + q.w * x, q.y + q.h * y), MARK), `${w}×${h}`).toBe(true);
    }
    expect(await stored(page)).toEqual(before);
  });

test('Photo: drawn on in landscape, the marks fit after turning to portrait', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await open(page);
  await choose(page, portrait);
  await whole(page, 600, 800);
  const p = await place(page, 600, 800);
  await stroke(page, [[p.x + p.w * 0.75, p.y + p.h * 0.25]]);
  await page.setViewportSize({ width: 390, height: 844 });
  await whole(page, 600, 800);
  const q = await place(page, 600, 800);
  expect(near(await at(page, q.x + q.w * 0.75, q.y + q.h * 0.25), MARK)).toBe(true);
});

test('Photo: stays when leaving the page quickly, coming back and restarting', async ({ page }) => {
  await page.goto('/de/');
  await page.locator('[data-app-draw-link]').click();
  await expect.poll(() => surface(page).evaluate((c: HTMLCanvasElement) => c.height)).toBeGreaterThan(150);
  await choose(page, landscape);
  await expect(photo(page)).toHaveText('Foto wechseln');
  await stroke(page, [[60, 300], [160, 300]]);
  for (let i = 0; i < 3; i++) {
    await page.locator('a.app-back').click();
    await expect(page.locator('[data-app-start]')).toBeVisible();
    await page.waitForTimeout(1100);
    await page.locator('[data-app-draw-link]').click();
    await whole(page, 800, 600);
  }
  expect(await strokes(page)).toBe(1);
  await page.reload();
  await whole(page, 800, 600);
  await expect(photo(page)).toHaveText('Foto wechseln');
  expect(await strokes(page)).toBe(1);
  // The strokes stay in localStorage, the picture does not.
  expect(await page.evaluate((k) => localStorage.getItem(k)!.length, KEY)).toBeLessThan(2000);
});

test('Photo: a broken file is explained and changes nothing', async ({ page }) => {
  await open(page);
  await stroke(page, [[40, 60], [200, 60]]);
  await expect.poll(() => strokes(page)).toBe(1);
  const before = await stored(page);
  await choose(page, Buffer.from('no picture at all'));
  await expect(message(page)).toHaveText(BROKEN);
  expect(await stored(page)).toEqual(before);
  await expect(photo(page)).toHaveText('Foto wählen');
  // The message goes with the next stroke, which is not swallowed.
  await stroke(page, [[40, 600], [200, 600]]);
  await expect(message(page)).toBeHidden();
  await expect.poll(() => strokes(page)).toBe(2);
  await choose(page, landscape);
  await whole(page, 800, 600);
  await choose(page, Buffer.from('no picture at all'));
  await expect(message(page)).toHaveText(BROKEN);
  await whole(page, 800, 600);
});

test('Photo: very large and turned pictures', async ({ page }) => {
  await open(page);
  await choose(page, picture(8000, 6000));
  await whole(page, 800, 600);
  const size = await page.evaluate(
    (name) =>
      new Promise<number[]>((done) => {
        const request = indexedDB.open(name, 1);
        request.onsuccess = () => {
          const all = request.result.transaction('photos').objectStore('photos').getAll();
          all.onsuccess = async () => {
            const b = await createImageBitmap((all.result[0] as { bild: Blob }).bild);
            done([b.width, b.height]);
          };
        };
      }),
    DB,
  );
  expect(size).toEqual([1200, 900]);
  // A phone held upright stores the picture lying down and only notes the rotation.
  await choose(page, sharp(await landscape).withMetadata({ orientation: 6 }).toBuffer());
  await whole(page, 600, 800, [YELLOW, BLUE, GREY, GREEN]);
  await choose(page, sharp(await landscape).png().toBuffer());
  await whole(page, 800, 600);
});

for (const [name, spoil] of [
  ['a private tab refuses files', refuseFiles],
  ['the storage is full', (page: Page) => page.evaluate(() => void (IDBObjectStore.prototype.put = () => { throw new DOMException('full', 'QuotaExceededError'); }))],
  ['there is no database', (page: Page) => page.evaluate(() => void (IDBFactory.prototype.open = () => { throw new DOMException('', 'SecurityError'); }))],
] as const)
  test(`Photo: ${name}, drawing works all the same and the draft before it stays`, async ({ page }) => {
    await page.goto('/de/');
    await page.locator('[data-app-draw-link]').click();
    await expect.poll(() => surface(page).evaluate((c: HTMLCanvasElement) => c.height)).toBeGreaterThan(150);
    await stroke(page, [[40, 60], [200, 60]]);
    await expect.poll(() => strokes(page)).toBe(1);
    const before = await stored(page);
    await spoil(page);
    await choose(page, landscape);
    await expect(message(page)).toHaveText(NOT_KEPT);
    await expect(message(page)).not.toContainText(/voll|Speicherplatz/);
    await whole(page, 800, 600);
    await stroke(page, [[60, 300], [160, 300]]);
    await stroke(page, [[60, 340], [160, 340]]);
    // Said once, not after every stroke.
    await page.waitForTimeout(300);
    await expect(message(page)).toBeHidden();
    // Until the app is closed, the photo survives a visit to the board.
    await page.locator('a.app-back').click();
    await expect(page.locator('[data-app-start]')).toBeVisible();
    await page.waitForTimeout(1100);
    await page.locator('[data-app-draw-link]').click();
    await whole(page, 800, 600);
    expect(near(await at(page, 100, 300), MARK)).toBe(true);
    expect(await stored(page)).toEqual(before);
    await page.reload();
    await expect.poll(() => at(page, 120, 60)).not.toBeNull();
    await expect(photo(page)).toHaveText('Foto wählen');
  });

test('Photo: a lost picture never shows its strokes alone', async ({ page }) => {
  await open(page);
  await stroke(page, [[40, 60], [200, 60]]);
  await choose(page, landscape);
  await whole(page, 800, 600);
  await stroke(page, [[60, 300], [160, 300]]);
  await expect.poll(async () => (await storedPhotos(page)).length).toBe(1);
  await page.goto('/de/');
  await page.evaluate((name) => new Promise((done) => (indexedDB.deleteDatabase(name).onsuccess = done)), DB);
  await open(page);
  await expect(message(page)).toHaveText(BROKEN);
  await expect.poll(() => at(page, 120, 60)).not.toBeNull();
  expect(await at(page, 100, 300)).toBeNull();
  await expect(photo(page)).toHaveText('Foto wählen');
});

test('Photo: deleting own data removes it for good, also from another open tab', async ({ page, context }) => {
  await open(page);
  await choose(page, landscape);
  await whole(page, 800, 600);
  await stroke(page, [[60, 300], [160, 300]]);
  await expect.poll(async () => (await storedPhotos(page)).length).toBe(1);

  const other = await context.newPage();
  await other.goto('/de/help/reset/');
  await other.locator('[data-app-reset-custom]').click();
  await other.waitForTimeout(1500);
  await other.locator('[data-app-reset-delete]').click();
  await expect(other.locator('[data-app-reset-text]')).toHaveText('Gelöscht.');
  await expect(other.locator('[data-app-reset-custom]')).toBeHidden();
  expect(await stored(other)).toBeNull();
  expect(await storedPhotos(other)).toEqual([]);

  await expect(photo(page)).toHaveText('Foto wählen');
  await expect(undo(page)).toHaveAttribute('aria-disabled', 'true');
  expect(await at(page, 170, 340)).toBeNull();
  await stroke(page, [[40, 60], [200, 60]]);
  await expect.poll(() => stored(page)).toMatchObject({ v: 1 });
  expect(await storedPhotos(page)).toEqual([]);
});

test('Photo: deleting own data also removes a photo that could not be stored', async ({ page }) => {
  await open(page);
  await refuseFiles(page);
  await choose(page, landscape);
  await expect(message(page)).toHaveText(NOT_KEPT);
  // Without a reload, as when tapping through the settings: the photo only lives in memory.
  const go = async (path: string) => {
    await page.evaluate((p) => {
      const a = Object.assign(document.createElement('a'), { href: p });
      document.body.append(a);
      a.click();
    }, path);
    await expect(page).toHaveURL(new RegExp(`${path}$`));
  };
  await go('/de/help/reset/');
  await page.locator('[data-app-reset-custom]').click();
  await page.waitForTimeout(1500);
  await page.locator('[data-app-reset-delete]').click();
  await expect(page.locator('[data-app-reset-text]')).toHaveText('Gelöscht.');
  await go('/de/draw/');
  await expect(photo(page)).toHaveText('Foto wählen');
  await expect(undo(page)).toHaveAttribute('aria-disabled', 'true');
});

/** Every picture takes as long as `wait` says, in the order they are opened. */
const slowPictures = (page: Page, wait: number[]) =>
  page.evaluate((times) => {
    const real = window.createImageBitmap;
    window.createImageBitmap = (async (image: ImageBitmapSource) => {
      await new Promise((done) => setTimeout(done, times.shift() ?? 0));
      return real(image);
    }) as typeof createImageBitmap;
  }, wait);

test('Photo: of several quick choices the last one counts, however long each takes', async ({ page }) => {
  await open(page);
  await slowPictures(page, [1500, 100]);
  await choose(page, plain(BLUE));
  await choose(page, plain(GREEN));
  await whole(page, 800, 600, [GREEN, GREEN, GREEN, GREEN]);
  await page.waitForTimeout(1800);
  await whole(page, 800, 600, [GREEN, GREEN, GREEN, GREEN]);
  await undo(page).click();
  await expect(undo(page)).toHaveAttribute('aria-disabled', 'true');
});

test('Photo: a slow one says so, takes no stray stroke, and is discarded when leaving the page', async ({ page }) => {
  await page.goto('/de/');
  await page.locator('[data-app-draw-link]').click();
  await expect.poll(() => surface(page).evaluate((c: HTMLCanvasElement) => c.height)).toBeGreaterThan(150);
  await slowPictures(page, [1200, 0, 1500]);
  await choose(page, landscape);
  await expect(message(page)).toHaveText('Foto wird vorbereitet …');
  await stroke(page, [[40, 60], [200, 60]]);
  await whole(page, 800, 600);
  await expect(message(page)).toBeHidden();
  await expect.poll(() => strokes(page)).toBe(0);
  const before = await stored(page);

  await choose(page, portrait);
  await page.locator('a.app-back').click();
  await page.waitForTimeout(1800);
  await page.locator('[data-app-draw-link]').click();
  await whole(page, 800, 600);
  expect(await stored(page)).toEqual(before);
});

test('Photo: works without a network, and neither photo nor strokes nor file name leave the device', async ({ page, context, request }) => {
  await page.goto('/de/');
  await offlineReady(page);
  await request.post('/__stoerung', { data: { aus: true } });
  const sent: string[] = [];
  context.on('request', (r) => sent.push(`${r.method()} ${r.url()} ${r.postData() ?? ''}`));
  await open(page);
  await choose(page, landscape);
  await whole(page, 800, 600);
  await stroke(page, [[60, 300], [160, 300]]);
  await expect.poll(() => strokes(page)).toBe(1);
  await page.reload();
  await whole(page, 800, 600);
  expect(sent.filter((s) => !s.startsWith('GET ') || s.includes('photo.jpg') || s.includes('blob:') || s.includes('data:image/jpeg'))).toEqual([]);
  // Nor does the offline store hold anything but the files of the app.
  const cached = await page.evaluate(async () => (await Promise.all((await caches.keys()).map(async (n) => (await (await caches.open(n)).keys()).map((r) => r.url)))).flat());
  expect(cached.filter((u) => /blob:|\.jpe?g$/.test(u) && !u.startsWith(new URL('/', page.url()).href))).toEqual([]);
  expect(cached.filter((u) => u.includes('photo.jpg'))).toEqual([]);
});

test('Photo: pen, touch and dark appearance draw the same clearly visible mark', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page);
  await expect(page.locator('html')).toHaveClass(/dark/);
  await choose(page, landscape);
  await whole(page, 800, 600);
  const p = await place(page, 800, 600);
  for (const [i, kind] of ['touch', 'pen'].entries())
    await surface(page).evaluate(
      (c, [pointerType, x, y]) => {
        const r = c.getBoundingClientRect();
        for (const typ of ['pointerdown', 'pointerup']) c.dispatchEvent(new PointerEvent(typ, { pointerId: 1, pointerType: pointerType as string, isPrimary: true, clientX: r.left + (x as number), clientY: r.top + (y as number), bubbles: true }));
      },
      [kind, p.x + p.w * 0.3, p.y + p.h * (0.2 + i * 0.5)] as const,
    );
  for (const y of [0.2, 0.7]) expect(near(await at(page, p.x + p.w * 0.3, p.y + p.h * y), MARK)).toBe(true);
});

const PATHS = ['/de/', '/', '/fr/', '/it/', '/es/', '/pt/', '/nl/', '/sv/', '/pl/', '/tr/', '/uk/', '/ru/', '/zh/'];
for (const [width, height, text] of [[320, 568, 100], [320, 568, 200], [390, 844, 100], [390, 844, 150], [390, 844, 200], [430, 932, 200], [568, 320, 100], [844, 390, 100], [768, 1024, 100]] as const)
  test(`Photo ${width}×${height}, text ${text} %: buttons complete in every language, before and after`, async ({ page }) => {
    test.setTimeout(90_000);
    for (const path of PATHS) {
      // Each language starts with an empty sheet, not with the photo of the one before.
      await page.goto(`${path}help/`);
      await page.evaluate((k) => localStorage.removeItem(k), KEY);
      await page.goto(`${path}draw/`);
      await show(page, { width, height, text, wide: text === 200 });
      await expect.poll(() => surface(page).evaluate((c: HTMLCanvasElement) => c.height)).toBeGreaterThan(150);
      for (const chosen of [false, true]) {
        if (chosen) {
          const label = await photo(page).textContent();
          await page.locator('[data-app-draw-photo-field]').setInputFiles(file(await landscape));
          await expect(photo(page)).not.toHaveText(label!);
        }
        expect.soft(await layoutFaults(page), `${path} ${chosen}`).toEqual([]);
        const [a, b, c] = await Promise.all([photo(page), clear(page), undo(page)].map(async (l) => (await l.boundingBox())!));
        for (const box of [a!, b!, c!]) expect.soft(box.height, path).toBeGreaterThanOrEqual(52);
        if (width > height) {
          // Held sideways: one row, equally wide, none narrower than half a row on the smallest phone.
          for (const box of [b!, c!]) expect.soft(Math.abs(box.y - a!.y), path).toBeLessThan(1);
          for (const box of [a!, b!, c!]) expect.soft(box.width, path).toBeGreaterThan(130);
        } else {
          expect.soft(b!.y, path).toBeGreaterThanOrEqual(a!.y + a!.height + 6);
          if (text === 200) {
            // One below the other, so that no word is torn.
            expect.soft(c!.y, path).toBeGreaterThanOrEqual(b!.y + b!.height + 6);
          } else {
            // Photo across the full width, below it the two others where they were.
            expect.soft(a!.width, path).toBeGreaterThan(b!.width * 2);
            expect.soft(Math.abs(b!.y - c!.y), path).toBeLessThan(1);
          }
        }
        if (width === 844) expect.soft((await surface(page).boundingBox())!.height, path).toBeGreaterThan(240);
        if (text === 100 && height > 320) {
          await expect.soft(clear(page), path).toBeInViewport({ ratio: 1 });
          expect.soft(await page.evaluate(() => document.scrollingElement!.scrollHeight - innerHeight), path).toBeLessThanOrEqual(1);
        }
      }
    }
  });

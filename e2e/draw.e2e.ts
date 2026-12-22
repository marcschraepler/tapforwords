import type { Page } from '@playwright/test';
import { test, expect, closeFirstUse, done } from './helpers';

const KEY = 'navigator-sprechhilfe-zeichnung';
const surface = (page: Page) => page.locator('[data-app-canvas]');
const undo = (page: Page) => page.locator('[data-app-draw-back]');
const clear = (page: Page) => page.locator('[data-app-draw-clear]');
const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null') as { striche: unknown[] } | null, KEY);
const ink = (page: Page) =>
  surface(page).evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i]! > 0) n++;
    return n;
  });

async function stroke(page: Page, points: [number, number][]): Promise<void> {
  const r = (await surface(page).boundingBox())!;
  const [x0, y0] = points[0]!;
  await page.mouse.move(r.x + x0, r.y + y0);
  await page.mouse.down();
  for (const [x, y] of points.slice(1)) await page.mouse.move(r.x + x, r.y + y, { steps: 4 });
  await page.mouse.up();
}

test('Drawing: stroke, dot, undo, clear and bring back, persists after reload and rotation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/de/');
  await page.locator('[data-app-draw-link]').click();
  await expect(page).toHaveURL(/\/de\/draw\/$/);
  await expect(page.locator('h1')).toHaveText('Zeichnen');
  // After the page change the surface first sets itself up (default size of a canvas: 300 × 150).
  await expect.poll(() => surface(page).evaluate((c: HTMLCanvasElement) => c.height)).toBeGreaterThan(150);
  // While the page transition is running, its image lies over the page.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
  await expect(undo(page)).toHaveAttribute('aria-disabled', 'true');
  await expect(clear(page)).toHaveAttribute('aria-disabled', 'true');
  // The surface fills the space between header and buttons; nothing scrolls.
  const r = (await surface(page).boundingBox())!;
  expect(r.height).toBeGreaterThan(450);
  await expect(undo(page)).toBeInViewport();
  expect(await page.evaluate(() => document.scrollingElement!.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);

  await stroke(page, [[40, 60], [120, 140], [200, 90]]);
  await stroke(page, [[250, 250]]);
  await expect.poll(async () => (await stored(page))?.striche.length).toBe(2);
  expect(await ink(page)).toBeGreaterThan(100);
  await expect(undo(page)).toHaveAttribute('aria-disabled', 'false');

  await undo(page).click();
  await expect.poll(async () => (await stored(page))?.striche.length).toBe(1);

  await clear(page).click();
  await expect(clear(page)).toHaveAttribute('aria-disabled', 'true');
  await expect(undo(page)).toHaveAttribute('aria-disabled', 'false');
  expect(await ink(page)).toBe(0);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await undo(page).click();
  await expect.poll(async () => (await stored(page))?.striche.length).toBe(1);
  const before = await ink(page);
  expect(before).toBeGreaterThan(100);

  await page.reload();
  await expect.poll(() => ink(page)).toBeGreaterThan(100);
  await expect(undo(page)).toHaveAttribute('aria-disabled', 'false');

  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(() => ink(page)).toBeGreaterThan(30);
  await expect(undo(page)).toBeInViewport();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => ink(page)).toBe(before);
  expect((await stored(page))?.striche.length).toBe(1);
});

test('Drawing: back leads to the previously open sheet of the board', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/de/');
  await closeFirstUse(page);
  const state = page.locator('[data-app-state]');
  await page.locator('[data-app-page="1"]').click();
  await page.locator('[data-app-page="1"]').click();
  await expect(state).toHaveText(/^3 /);
  await page.locator('[data-app-draw-link]').click();
  await expect(surface(page)).toBeVisible();
  await page.locator('a.app-back').click();
  await expect(state).toHaveText(/^3 /);
});

for (const target of ['draw', 'write'])
  test(`Back button of the device leads from ${target} to the previously open sheet of the board`, async ({ page }) => {
    await page.goto('/de/');
    await closeFirstUse(page);
    const state = page.locator('[data-app-state]');
    await page.locator('[data-app-page="1"]').click();
    await expect(state).toHaveText(/^2 /);
    await page.locator(`a.app-action[href$="/${target}/"]`).click();
    await expect(page).toHaveURL(new RegExp(`/${target}/$`));
    await page.goBack();
    await expect(state).toHaveText(/^2 /);
  });

test('Drawing: the first stroke right after opening is not lost to the page transition', async ({ page }) => {
  // Longer than in reality, so that a cross-fade would certainly swallow the stroke. Adopted sheets survive the change of page.
  await page.addInitScript(() => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync('::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation-duration: 3s !important; }');
    document.adoptedStyleSheets = [sheet];
  });
  await page.goto('/de/');
  await closeFirstUse(page);
  await page.locator('[data-app-draw-link]').click();
  await expect.poll(() => surface(page).evaluate((c: HTMLCanvasElement) => c.height)).toBeGreaterThan(150);
  await stroke(page, [[40, 60], [120, 140]]);
  await expect.poll(async () => (await stored(page))?.striche.length, { timeout: 1500 }).toBe(1);
});

test('Drawing: a second finger neither draws nor zooms', async ({ page }) => {
  await page.goto('/de/draw/');
  expect(await surface(page).evaluate((c) => getComputedStyle(c).touchAction)).toBe('none');
  await surface(page).evaluate((c) => {
    const r = c.getBoundingClientRect();
    const ev = (typ: string, id: number, x: number) => c.dispatchEvent(new PointerEvent(typ, { pointerId: id, pointerType: 'touch', isPrimary: id === 1, clientX: r.left + x, clientY: r.top + 50, bubbles: true }));
    ev('pointerdown', 1, 20);
    ev('pointerdown', 2, 200);
    ev('pointermove', 2, 240);
    ev('pointermove', 1, 60);
    ev('pointerup', 2, 240);
    ev('pointerup', 1, 60);
  });
  await expect.poll(async () => (await stored(page))?.striche.length).toBe(1);
});

test('Drawing is reachable without a network and sends no content away', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (a) => a.method() !== 'GET' && requests.push(a.url()));
  await page.goto('/de/draw/');
  await stroke(page, [[30, 30], [90, 90]]);
  await page.locator('a.app-back').click();
  expect(requests.filter((u) => !u.includes('/__stoerung'))).toEqual([]);
});

for (const [width, height] of [[320, 568], [390, 844], [844, 390]] as const) {
  for (const language of ['de', 'en', 'es', 'fr', 'it', 'nl', 'pl', 'pt', 'sv']) {
    test(`Bar and drawing ${language} ${width}×${height}: nothing cut off`, async ({ page }) => {
      await page.setViewportSize({ width: width, height: height });
      await page.goto(language === 'en' ? '/' : `/${language}/`);
      const overflow = (selection: string) =>
        page.locator(selection).evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map((e) => e.textContent?.trim()));
      await expect(page.locator('.app-action').first()).toBeVisible();
      expect(await overflow('.app-action, .app-action span')).toEqual([]);
      expect(await overflow('.app-paging button, .app-state')).toEqual([]);
      await page.locator('[data-app-draw-link]').click();
      await expect(surface(page)).toBeVisible();
      expect(await overflow('.app-sign-buttons .app-button, .app-sign-buttons span')).toEqual([]);
      await expect(clear(page)).toBeInViewport();
      const f = (await surface(page).boundingBox())!;
      expect(f.width * f.height).toBeGreaterThan(width * height * 0.3);
    });
  }
}

test('Paging: page 1 without „Zurück“, from page 2 with it; page number, „Weiter“ and bar stay in place', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/de/');
  await closeFirstUse(page);
  const next = page.locator('[data-app-page="1"]');
  const bar = page.locator('.app-actions');
  const position = async () => [(await next.boundingBox())!, (await bar.boundingBox())!, (await page.locator('[data-app-state]').boundingBox())!].map((b) => [Math.round(b.x), Math.round(b.y), Math.round(b.width)]);
  await expect(page.locator('[data-app-arrange-start]')).toHaveCount(0);
  await expect(page.locator('[data-app-page="-1"]')).toBeDisabled();
  const one = await position();
  await next.click();
  await expect(page.locator('[data-app-page="-1"]')).toBeEnabled();
  expect(await position()).toEqual(one);
  // 2, 4 or 6 tiles per size on one sheet: bar and „Weiter“ do not jump.
  for (const size of ['2', '4', '6']) {
    await page.evaluate((g) => localStorage.setItem('navigator-sprechhilfe-kachelgroesse', g), size);
    await page.goto('/de/');
    expect((await position())[1], size).toEqual(one[1]);
  }
});

test('New tile in the tile management, also reachable via „Meine Kacheln“ in the settings', async ({ page }) => {
  await page.goto('/de/help/');
  await page.getByRole('link', { name: 'Meine Kacheln' }).click();
  await expect(page.locator('[data-app-root]')).toHaveAttribute('data-app-mode', 'anordnen');
  const updated = page.locator('[data-app-tile-new]');
  await expect(updated).toBeVisible();
  // “Neue Kachel” can lie where “Meine Kacheln” was tapped; within a second that counts as a double tap.
  await page.waitForTimeout(1000);
  await updated.click();
  await page.locator('#app-new-sentence').fill('Mein Garten');
  await page.locator('[data-app-new] [type="submit"]').click();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.locator('.app-arrange-tile', { hasText: 'Mein Garten' })).toBeVisible();
  await done(page);
  await expect(updated).toBeHidden();
  await expect(page.locator('.app-actions [data-app-tile-new]')).toHaveCount(0);
});

test('Tapping the title above the tiles goes back to the first page', async ({ page }) => {
  await page.goto('/de/');
  await closeFirstUse(page);
  const state = page.locator('[data-app-start] [data-app-state]');
  await page.locator('[data-app-start] [data-app-page="1"]').click();
  await expect(state).toHaveText(/^2 von/);
  await page.getByRole('heading', { level: 1 }).click();
  await expect(state).toHaveText(/^1 von/);
});

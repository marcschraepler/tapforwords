import type { Locator, Page } from '@playwright/test';
import { test, expect, closeFirstUse, thirst, tileManager } from './helpers';

const PAUSES = [150, 300, 500, 900];
const DRAWING = 'navigator-sprechhilfe-zeichnung';

/** Two taps on the same spot, whatever lies there by then. */
async function doubleTap(page: Page, target: Locator, pause: number): Promise<void> {
  const b = (await target.boundingBox())!;
  const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
  await page.mouse.click(x, y);
  await page.waitForTimeout(pause);
  await page.mouse.click(x, y);
}

const settled = (page: Page) => page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));

for (const pause of PAUSES) {
  test(`Double tap ${pause} ms on “Zurück” of the large view only closes it`, async ({ page }) => {
    await page.goto('/de/');
    await thirst(page).click();
    await page.waitForTimeout(1100);
    // Every spot of the wide button: “Schreiben” and “Zeichnen” lie underneath.
    for (const part of [0.25, 0.75]) {
      if (!(await page.locator('[data-app-large]').isVisible())) {
        await page.waitForTimeout(1100);
        await thirst(page).click();
        await page.waitForTimeout(1100);
      }
      const b = (await page.locator('[data-app-close]').boundingBox())!;
      const [x, y] = [b.x + b.width * part, b.y + b.height / 2];
      await page.mouse.click(x, y);
      await page.waitForTimeout(pause);
      await page.mouse.click(x, y);
      await page.waitForTimeout(400);
      await expect(page.locator('[data-app-large]')).toBeHidden();
      await expect(page).toHaveURL(/\/de\/$/);
    }
  });

  test(`Double tap ${pause} ms on “Fertig” only leaves the tile management`, async ({ page }) => {
    await page.goto('/de/');
    await tileManager(page);
    await doubleTap(page, page.locator('[data-app-arrange-done]'), pause);
    await page.waitForTimeout(400);
    await expect(page.locator('[data-app-root]')).not.toHaveAttribute('data-app-mode', 'anordnen');
    await expect(page).toHaveURL(/\/de\/$/);
    await expect(page.locator('[data-app-large]')).toBeHidden();
  });

  test(`Double tap ${pause} ms on “Zeichnen” keeps every stroke of the stored drawing`, async ({ page }) => {
    for (const [width, height] of [[390, 844], [844, 390]] as const) {
      await page.setViewportSize({ width, height });
      await page.goto('/de/draw/');
      await page.evaluate((k) => localStorage.removeItem(k), DRAWING);
      await page.reload();
      const canvas = page.locator('[data-app-canvas]');
      await expect.poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.height)).toBeGreaterThan(150);
      for (const y of [60, 120]) {
        const r = (await canvas.boundingBox())!;
        await page.mouse.move(r.x + 150, r.y + y);
        await page.mouse.down();
        await page.mouse.move(r.x + 250, r.y + y, { steps: 4 });
        await page.mouse.up();
      }
      const strokes = () => page.evaluate((k) => (JSON.parse(localStorage.getItem(k) ?? '{}') as { striche?: unknown[] }).striche?.length ?? 0, DRAWING);
      await expect.poll(strokes).toBe(2);
      await page.goto('/de/');
      await doubleTap(page, page.locator('[data-app-draw-link]'), pause);
      await page.waitForTimeout(500);
      await expect(page).toHaveURL(/\/de\/draw\/$/);
      expect(await strokes()).toBe(2);
      await expect(page.locator('[data-app-draw-back]')).toHaveAttribute('aria-disabled', 'false');
    }
  });

  test(`Double tap ${pause} ms on “Schreiben” only opens writing`, async ({ page }) => {
    await page.goto('/de/');
    await doubleTap(page, page.locator('.app-action[href*="write"]'), pause);
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(/\/de\/write\/(#schreiben)?$/);
    await expect(page.locator('[data-app-board="schreiben"]')).toBeVisible();
    await expect(page.locator('[data-app-large]')).toBeHidden();
    await expect(page.locator('[data-app-empty]')).toBeHidden();
    await expect(page.locator('[data-app-keys-toggle]')).toHaveAttribute('aria-expanded', 'false');
  });
}

test('A long second press is measured from its start', async ({ page }) => {
  await page.goto('/de/');
  await thirst(page).click();
  await page.waitForTimeout(1100);
  const b = (await page.locator('[data-app-close]').boundingBox())!;
  await page.mouse.click(b.x + b.width * 0.25, b.y + b.height / 2);
  await page.waitForTimeout(500);
  await page.mouse.down();
  await page.waitForTimeout(900);
  await page.mouse.up();
  await page.waitForTimeout(300);
  await expect(page).toHaveURL(/\/de\/$/);
});

test('Repeating on purpose stays immediate: paging, double letters, neighbouring keys', async ({ page }) => {
  await page.goto('/de/');
  await closeFirstUse(page);
  await page.waitForTimeout(1100);
  const next = (await page.locator('[data-app-page="1"]').boundingBox())!;
  for (let i = 0; i < 2; i++) await page.mouse.click(next.x + next.width / 2, next.y + next.height / 2);
  await expect(page.locator('[data-app-state]')).toHaveText(/^3 /);

  await page.goto('/de/write/');
  await page.locator('[data-app-keys-toggle]').click();
  await settled(page);
  await page.setViewportSize({ width: 320, height: 568 });
  for (const key of ['N', 'N', 'M']) await page.locator('[data-app-key]:visible').filter({ hasText: new RegExp(`^${key}$`, 'i') }).first().click();
  expect((await page.locator('[data-app-field]').inputValue()).toLowerCase()).toBe('nnm');
});

test('A deliberate tap elsewhere right after closing works', async ({ page }) => {
  await page.goto('/de/');
  await thirst(page).click();
  await page.waitForTimeout(700);
  await page.locator('[data-app-close]').click();
  await page.locator('.app-yn .app-yes').click();
  await expect(page.locator('[data-app-large-text]')).toHaveText(/Ja/);
});

// The large view puts Back at the top left and “Read again” at the bottom, right where tiles, card and answers were.
for (const [width, height] of [[390, 844], [320, 568], [844, 390]] as const)
  test(`${width}×${height}: a double tap that opens the large view neither closes nor edits`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const target of ['[data-app-start] li:not([data-app-hidden]) .app-tile', '.app-yes', '.app-yn button:last-child']) {
      for (const pause of [150, 500]) {
        await page.goto('/de/');
        await doubleTap(page, page.locator(target).first(), pause);
        await page.waitForTimeout(400);
        await expect(page.locator('[data-app-large]'), `${target} ${pause}`).toBeVisible();
        await expect(page).toHaveURL(/\/de\/$/);
      }
    }
  });

test('Large view: Back comes first and lies at the top, “Read again” comes last across the width', async ({ page }) => {
  for (const [width, height] of [[390, 844], [844, 390]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/de/');
    await thirst(page).click();
    const buttons = page.locator('[data-app-large] button:visible');
    await expect(buttons.first()).toHaveAttribute('data-app-close', '');
    const back = (await buttons.first().boundingBox())!;
    const replay = (await buttons.last().boundingBox())!;
    expect(back.y).toBeLessThan(40);
    expect(back.x).toBeLessThan(width / 4);
    expect(replay.y + replay.height).toBeGreaterThan(height * 0.85);
    // Wide screens cap the button at a comfortable width.
    expect(replay.width).toBeGreaterThan(Math.min(width * 0.85, 560));
    await expect(page.locator('[data-app-large]')).toContainText('Ich habe Durst.');
  }
});

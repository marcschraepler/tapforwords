import type { Page } from '@playwright/test';
import { test, expect } from './helpers';

const PATHS = ['/de/', '/', '/fr/', '/it/', '/sv/', '/es/', '/pt/', '/nl/', '/pl/', '/tr/', '/uk/', '/ru/', '/zh/'];
const SIZE = 'navigator-sprechhilfe-kachelgroesse';

/** Every tile on every sheet whose label sticks out of the tile, is cut or lies partly under the fixed bar at the bottom. */
async function clippedLabels(page: Page): Promise<string[]> {
  const found: string[] = [];
  const next = page.locator('[data-app-start] [data-app-page="1"]');
  for (let sheet = 1; ; sheet++) {
    const clipped = await page.evaluate(() => {
      const bar = document.querySelector('.app-actions')!.getBoundingClientRect();
      const free = bar.width > innerWidth / 2 ? bar.top : innerHeight;
      // Small phones may scroll the last row; then it must become fully visible.
      window.scrollTo(0, document.documentElement.scrollHeight);
      const out = [...document.querySelectorAll<HTMLElement>('[data-app-start] [data-app-tiles] > li:not([data-app-off]):not([data-app-hidden])')].flatMap((li) => {
        const tile = li.querySelector('.app-tile')!.getBoundingClientRect();
        const word = li.querySelector<HTMLElement>('.app-word')!;
        const range = document.createRange();
        range.selectNodeContents(word);
        const w = range.getBoundingClientRect();
        const cut = w.height === 0 || w.top < tile.top - 0.5 || w.bottom > tile.bottom + 0.5 || w.left < tile.left - 0.5 || w.right > tile.right + 0.5 || word.scrollHeight > word.clientHeight + 2;
        return cut || w.bottom > free + 0.5 ? [`${word.textContent!.trim()} (${Math.round(w.bottom - tile.bottom)} px)`] : [];
      });
      window.scrollTo(0, 0);
      return out;
    });
    found.push(...clipped.map((c) => `${sheet}: ${c}`));
    if (!(await next.isEnabled())) return found;
    await next.evaluate((b: HTMLElement) => b.click());
  }
}

for (const [width, height] of [[320, 454], [320, 568], [375, 553], [375, 667], [390, 664], [568, 320], [667, 331], [844, 340], [768, 1024]] as const) {
  test(`${width}×${height}: every tile label is complete in all languages and sizes`, async ({ page }) => {
    test.setTimeout(90_000);
    const wrong: string[] = [];
    for (const path of PATHS) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      for (const size of ['standard', 'gross', 'sehr-gross']) {
        await page.evaluate(([k, s]) => localStorage.setItem(k!, s!), [SIZE, size]);
        await page.setViewportSize({ width, height });
        await page.reload();
        await page.evaluate(() => document.fonts.ready);
        wrong.push(...(await clippedLabels(page)).map((w) => `${path} ${size} ${w}`));
      }
    }
    expect(wrong).toEqual([]);
  });
}

for (const [width, height] of [[375, 553], [320, 568]] as const) test(`${width}×${height}: no tile label lies under the bottom bar before scrolling`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  for (const path of PATHS) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const hidden = await page.evaluate(() => {
      const top = document.querySelector('.app-actions')!.getBoundingClientRect().top;
      return [...document.querySelectorAll<HTMLElement>('[data-app-start] [data-app-tiles] > li:not([data-app-off]):not([data-app-hidden]) .app-word')].filter((w) => w.getBoundingClientRect().bottom > top + 0.5).map((w) => w.textContent!.trim());
    });
    expect(hidden, path).toEqual([]);
  }
});

for (const [width, height] of [[390, 844], [375, 667], [768, 1024]] as const) {
  test(`${width}×${height}: larger tiles show clearly larger pictures`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/de/');
    const drawn = async (size: string) => {
      await page.evaluate(([k, s]) => localStorage.setItem(k!, s!), [SIZE, size]);
      await page.reload();
      return page.locator('[data-app-start] [data-app-tiles] > li:not([data-app-off]) .app-image').first().evaluate((e) => {
        const r = e.getBoundingClientRect();
        return Math.min(r.width, r.height);
      });
    };
    const standard = await drawn('standard');
    const large = await drawn('gross');
    const largest = await drawn('sehr-gross');
    // The standard picture itself grew by about a quarter with the compact header, so the step is smaller than it was.
    expect.soft(large / standard).toBeGreaterThanOrEqual(1.2);
    // Both sizes have two rows, so the height of the screen limits their pictures alike; the largest one gains in text.
    expect.soft(largest).toBeGreaterThanOrEqual(large - 1);
  });
}

test('“Ja”, “Nein” and “Weiß nicht” show their symbol in the large view, in every language and position', async ({ page }) => {
  for (const [width, height] of [[390, 844], [320, 454], [667, 331]] as const) {
    await page.setViewportSize({ width, height });
    for (const path of width === 390 ? PATHS : ['/de/', '/fr/']) {
      await page.goto(path);
      for (const kind of ['yes', 'no', 'white']) {
        const button = page.locator(`.app-yn .app-${kind}`);
        const icon = await button.locator('use').getAttribute('href');
        await button.evaluate((b: HTMLElement) => b.click());
        const sign = page.locator('[data-app-large-sign] svg');
        await expect(sign.locator('use')).toHaveAttribute('href', icon!);
        await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
        const s = (await sign.boundingBox())!;
        const t = (await page.locator('[data-app-large-text]').boundingBox())!;
        const b = (await page.locator('.app-large-buttons').boundingBox())!;
        expect(s.height).toBeGreaterThan(60);
        expect(Math.max(s.y + s.height, t.y + t.height)).toBeLessThanOrEqual(b.y + 1);
        await page.locator('[data-app-close]').evaluate((c: HTMLElement) => c.click());
      }
      await page.locator('[data-app-start] .app-tile').first().evaluate((b: HTMLElement) => b.click());
      await expect(page.locator('[data-app-large-sign]')).toBeHidden();
      await page.keyboard.press('Escape');
    }
  }
});

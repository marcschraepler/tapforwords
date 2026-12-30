import { expect, tileManager, offlineReady, PNG, test } from './helpers';
import type { Page } from '@playwright/test';

const KEY = 'navigator-sprechhilfe-darstellung';
const DARK = 'rgb(18, 24, 32)';
const reason = (page: Page) => page.locator('.app').evaluate((e) => getComputedStyle(e).backgroundColor);
const choose = (page: Page, choice: string) => page.addInitScript(([k, w]) => localStorage.getItem(k!) ?? localStorage.setItem(k!, w!), [KEY, choice]);

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test('choice in the settings applies immediately, everywhere and after reloading', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/de/help/');
  const light = await reason(page);
  expect(light).not.toBe(DARK);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(() => reason(page)).toBe(DARK);
  const line = page.getByRole('link', { name: /^Darstellung/ });
  await expect(line).toContainText('Wie mein Gerät');
  await line.click();
  await page.getByRole('radio', { name: 'Dunkel' }).click();
  await expect(page.getByRole('radio', { name: 'Dunkel' })).toHaveAttribute('aria-checked', 'true');
  await expect(page).toHaveURL(/\/help\/appearance\/$/);
  expect(await reason(page)).toBe(DARK);
  await page.locator('a.app-back').click();
  await expect(page).toHaveURL(/\/de\/help\/$/);
  await expect(page.getByRole('link', { name: /^Darstellung/ })).toContainText('Dunkel');
  expect(await reason(page)).toBe(DARK);
  for (const path of ['/de/', '/de/write/', '/fr/', '/de/my-card/']) {
    await page.goto(path);
    expect(await reason(page), path).toBe(DARK);
  }
  await page.goto('/de/help/appearance/');
  await page.getByRole('radio', { name: 'Hell' }).click();
  expect(await reason(page)).toBe(light);
});

test('„Wie mein Gerät“ follows the device without reloading', async ({ page }) => {
  await choose(page, 'system');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/de/');
  expect(await reason(page)).not.toBe(DARK);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(() => reason(page)).toBe(DARK);
  await page.emulateMedia({ colorScheme: 'light' });
  await expect.poll(() => reason(page)).not.toBe(DARK);
});

test('selection by keyboard', async ({ page }) => {
  await page.goto('/de/help/appearance/');
  await page.getByRole('radio', { name: 'Hell' }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: 'Dunkel' })).toBeFocused();
  await expect(page.getByRole('radio', { name: 'Dunkel' })).toHaveAttribute('aria-checked', 'true');
  expect(await reason(page)).toBe(DARK);
});

test('the page is already dark on first paint', async ({ page }) => {
  await choose(page, 'dunkel');
  await page.addInitScript(() => {
    const w = window as unknown as { first?: boolean };
    new MutationObserver((_, o) => {
      if (!document.body) return;
      w.first = document.documentElement.classList.contains('dark');
      o.disconnect();
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto('/de/');
  expect(await page.evaluate(() => (window as unknown as { first?: boolean }).first)).toBe(true);
});

for (const [width, height] of [[320, 568], [390, 844], [667, 375], [768, 1024]] as const) {
  test(`tiles are in exactly the same place in dark as in light (${width}×${height})`, async ({ page }) => {
    await page.setViewportSize({ width: width, height: height });
    // Choosing an appearance ends the first-use line; without it the light board would have it and the dark one not.
    await page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-erstinfo', 'gesehen'));
    await page.goto('/de/');
    const position = async () => {
      // Where Apple's font is missing, the web font arrives late and changes the width of the words.
      await page.evaluate(async () => { await document.fonts.ready; });
      return page.locator('.app-tile:visible, .app-yn-button, .app-tile:visible .app-word, .app-action').evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return [e.textContent!.trim(), r.x, r.y, r.width, r.height].map((z) => (typeof z === 'number' ? Math.round(z) : z)); }));
    };
    const light = await position();
    expect(light.length).toBeGreaterThan(10);
    await page.evaluate((k) => localStorage.setItem(k, 'dunkel'), KEY);
    await page.reload();
    expect(await reason(page)).toBe(DARK);
    expect(await position()).toEqual(light);
  });
}

test('images and photos keep their colours', async ({ page }) => {
  await choose(page, 'dunkel');
  await page.goto('/de/');
  const image = page.locator('.app-tile .app-image:visible').first();
  expect(await image.evaluate((e) => { const s = getComputedStyle(e); return [s.filter, s.mixBlendMode, s.opacity, s.backgroundColor]; })).toEqual(['none', 'normal', '1', 'rgb(255, 255, 255)']);
  await tileManager(page);
  // “Neue Kachel” can lie where “Meine Startseite” was tapped; within a second that counts as a double tap.
  await page.waitForTimeout(1000);
  await page.getByRole('button', { name: 'Neue Kachel' }).click();
  await page.locator('#app-new-sentence').fill('Mein Garten');
  await page.locator('input[type=file]').first().setInputFiles(PNG);
  const photo = page.locator('[data-app-root] dialog[open] img:visible').first();
  await expect(photo).toBeVisible();
  expect(await photo.evaluate((e) => { const s = getComputedStyle(e); return [s.filter, s.mixBlendMode, s.opacity]; })).toEqual(['none', 'normal', '1']);
});

test('printing is always light', async ({ page }) => {
  const colours = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.sh, .sh *, body')].filter((e) => e.getClientRects().length).map((e) => { const s = getComputedStyle(e); return [e.tagName, s.color, s.backgroundColor, s.borderTopColor].join(' '); }),
    );
  for (const path of ['/de/help/print-board/', '/de/my-card/print/', '/de/']) {
    await page.goto(path);
    await page.evaluate((k) => localStorage.removeItem(k), KEY);
    await page.reload();
    await page.emulateMedia({ media: 'print' });
    const light = await colours();
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(255, 255, 255)');
    await page.evaluate((k) => localStorage.setItem(k, 'dunkel'), KEY);
    await page.reload();
    expect(await page.locator('html').getAttribute('class')).toContain('dark');
    // With E2E_SLOW the reload drops the print mode.
    await page.emulateMedia({ media: 'print' });
    expect(await page.evaluate(() => matchMedia('print').matches)).toBe(true);
    expect(await colours(), path).toEqual(light);
    await page.emulateMedia({ media: 'screen' });
  }
});

test('the lock screen image is the same in both appearances', async ({ page }) => {
  const card = { kopf: 'aphasie', eigen: '', schwer: [], bitten: ['zeit'], eigeneBitte: '', dank: false, name: 'Erika Muster', kontaktName: '', kontaktTelefon: '', aufSperrbild: true };
  await page.addInitScript((k) => localStorage.setItem('navigator-sprechhilfe-karte', JSON.stringify(k)), card);
  const image = async () => {
    await page.goto('/de/aphasia-card/');
    const link = page.locator('a[data-app-image-save]');
    await expect(link).toHaveAttribute('href', /^blob:/);
    return link.evaluate(async (a) => {
      const b = await crypto.subtle.digest('SHA-256', await (await fetch((a as HTMLAnchorElement).href)).arrayBuffer());
      return [...new Uint8Array(b)].join();
    });
  };
  const light = await image();
  await page.evaluate((k) => localStorage.setItem(k, 'dunkel'), KEY);
  expect(await image()).toBe(light);
});

test('the appearance stays selectable offline', async ({ page, context }) => {
  await page.goto('/de/');
  await offlineReady(page);
  await context.setOffline(true);
  await page.goto('/de/help/appearance/');
  await page.getByRole('radio', { name: 'Dunkel' }).click();
  await page.goto('/de/');
  expect(await reason(page)).toBe(DARK);
  await context.setOffline(false);
});

test.describe('on desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 }, hasTouch: false, isMobile: false });
  test('the page around the phone frame and the editorial pages turn dark with the app', async ({ page }) => {
    await page.goto('/de/');
    const website = () => page.evaluate(() => [document.body, document.querySelector('header')!, document.querySelector('footer')!].map((e) => { const s = getComputedStyle(e); return [s.color, s.backgroundColor]; }));
    const before = await website();
    await page.evaluate((k) => localStorage.setItem(k, 'dunkel'), KEY);
    await page.reload();
    expect(await reason(page)).toBe(DARK);
    const after = await website();
    for (const [i, [, background]] of after.entries()) expect(background, `part ${i}`).not.toBe(before[i]![1]);
    expect(await page.locator('html').evaluate((e) => getComputedStyle(e).colorScheme)).toBe('dark');
    await page.getByRole('link', { name: 'Über die App' }).first().click();
    await expect(page).toHaveURL(/about/);
    expect(await page.locator('html').evaluate((e) => [e.classList.contains('dark'), getComputedStyle(e).colorScheme])).toEqual([true, 'dark']);
  });
});

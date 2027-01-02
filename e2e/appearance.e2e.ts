import { expect, tileManager, offlineReady, PNG, test } from './helpers';
import type { Page } from '@playwright/test';

const KEY = 'navigator-sprechhilfe-darstellung';
const DARK = 'rgb(18, 24, 32)';
const LARGER = 'navigator-sprechhilfe-grosse-schrift';
const CONTRAST = 'navigator-sprechhilfe-hoher-kontrast';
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

test('larger text and high contrast apply at once, everywhere, after reloading, and can be undone', async ({ page }) => {
  const look = () => page.evaluate(() => [getComputedStyle(document.documentElement).fontSize, getComputedStyle(document.querySelector('.app')!).color]);
  await page.goto('/de/help/appearance/');
  const before = await look();
  const [larger, contrast] = ['Größere Schrift', 'Hoher Kontrast'].map((name) => page.getByRole('switch', { name }));
  await expect(larger!).toHaveAttribute('aria-checked', 'false');
  await larger!.click();
  await expect(larger!).toHaveAttribute('aria-checked', 'true');
  expect(await look()).toEqual(['20px', before[1]]);
  await contrast!.focus();
  await page.keyboard.press('Space');
  await expect(contrast!).toHaveAttribute('aria-checked', 'true');
  expect(await look()).toEqual(['20px', 'rgb(0, 0, 0)']);
  // The larger rows have moved: within a second a tap close to the last one counts as a double tap.
  await page.waitForTimeout(1000);
  await page.getByRole('radio', { name: 'Dunkel' }).click();
  expect(await look()).toEqual(['20px', 'rgb(255, 255, 255)']);
  await page.locator('a.app-back').click();
  await expect(page).toHaveURL(/\/de\/help\/$/);
  expect(await look()).toEqual(['20px', 'rgb(255, 255, 255)']);
  await expect(page.getByRole('link', { name: /^Darstellung/ })).toContainText('Dunkel');
  await page.goto('/de/help/appearance/');
  await page.getByRole('radio', { name: 'Wie mein Gerät' }).click();
  await larger!.click();
  await contrast!.click();
  expect(await look()).toEqual(before);
  expect(await page.evaluate((keys) => keys.map((k) => localStorage.getItem(k)), [LARGER, CONTRAST, KEY])).toEqual([null, null, null]);
});

test('example texts in empty fields are readable, in light and dark, with and without high contrast', async ({ page }) => {
  for (const contrast of [false, true]) {
    await page.goto('/de/help/appearance/');
    if (contrast) await page.getByRole('switch', { name: 'Hoher Kontrast' }).click();
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      for (const [path, field] of [['/de/', '#app-new-sentence'], ['/de/read/', '#app-readfield'], ['/de/write/', '#app-writefield']] as const) {
        await page.goto(path);
        const ratio = await page.locator(field).evaluate((e) => {
          const canvas = document.createElement('canvas').getContext('2d')!;
          const draw = (...colors: string[]) => {
            for (const c of colors) {
              canvas.fillStyle = c;
              canvas.fillRect(0, 0, 1, 1);
            }
            const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
            return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
          };
          const ground = getComputedStyle(e).backgroundColor;
          const text = getComputedStyle(e, '::placeholder');
          if (text.opacity !== '1') return 0;
          const [low, high] = [draw(ground), draw(ground, text.color)].sort((a, b) => a - b);
          return (high! + 0.05) / (low! + 0.05);
        });
        expect(ratio, `${path} ${colorScheme} ${contrast}`).toBeGreaterThanOrEqual(contrast ? 7 : 4.5);
      }
    }
  }
});

for (const [width, height] of [[320, 568], [360, 640], [390, 844], [667, 375], [768, 1024]] as const) {
  test(`larger text and high contrast leave every control of the board in its place (${width}×${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-erstinfo', 'gesehen'));
    for (const base of ['/', '/de/', '/fr/', '/it/', '/es/', '/pt/', '/nl/', '/sv/', '/pl/', '/tr/', '/uk/', '/ru/', '/zh/']) {
      await page.goto(base);
      const position = async () => {
        await page.evaluate(async () => { await document.fonts.ready; });
        return page.locator('.app-tile:visible, .app-yn-button, .app-header-action, .app-action, .app-paging button:visible').evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return [e.textContent!.trim(), ...[r.x, r.y, r.width, r.height].map(Math.round)]; }));
      };
      const word = () => page.locator('.app-tile:visible .app-word').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
      const [before, size] = [await position(), await word()];
      expect(before.length).toBeGreaterThan(10);
      await page.evaluate((keys) => keys.forEach((k) => localStorage.setItem(k, 'an')), [LARGER, CONTRAST]);
      await page.reload();
      await expect(page.locator('html')).toHaveClass(/app-larger-text/);
      expect(await position(), base).toEqual(before);
      expect(await word(), base).toBeGreaterThanOrEqual(size);
      await page.evaluate((keys) => keys.forEach((k) => localStorage.removeItem(k)), [LARGER, CONTRAST]);
    }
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
      [...document.querySelectorAll('.sh, .sh *, body')].filter((e) => e.getClientRects().length).map((e) => { const s = getComputedStyle(e); return [e.tagName, s.color, s.backgroundColor, s.borderTopColor, s.fontSize].join(' '); }),
    );
  for (const path of ['/de/help/print-board/', '/de/my-card/print/', '/de/']) {
    await page.goto(path);
    await page.evaluate((keys) => keys.forEach((k) => localStorage.removeItem(k)), [KEY, LARGER, CONTRAST]);
    await page.reload();
    await page.emulateMedia({ media: 'print' });
    const light = await colours();
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(255, 255, 255)');
    await page.evaluate(([k, l, c]) => (localStorage.setItem(k!, 'dunkel'), localStorage.setItem(l!, 'an'), localStorage.setItem(c!, 'an')), [KEY, LARGER, CONTRAST]);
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
  await page.evaluate(([k, l, c]) => (localStorage.setItem(k!, 'dunkel'), localStorage.setItem(l!, 'an'), localStorage.setItem(c!, 'an')), [KEY, LARGER, CONTRAST]);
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

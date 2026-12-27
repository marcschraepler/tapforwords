import { expect, PNG, test, newTile, done } from './helpers';
import type { Page } from '@playwright/test';

const ORDER = 'navigator-sprechhilfe-ordnung';
const shown = (page: Page) => page.locator('[data-app-start] [data-app-tiles] > li:not([data-app-off]):not([data-app-hidden])');
const uids = (page: Page) => shown(page).evaluateAll((l) => l.map((li) => (li as HTMLElement).dataset.appId!));
const state = (page: Page) => page.locator('[data-app-start] .app-state');

/** Arrangement from the time with a separate page: one own tile after the 18 bundled ones. */
const OLD_ARRANGEMENT = (key: string) => {
  const r = [...document.querySelectorAll<HTMLElement>('[data-app-start] [data-app-tiles] > li:not([data-app-default-off])')].map((li) => li.dataset.appId!);
  let h = 0x811c9dc5;
  for (const z of 'Maman') h = Math.imul(h ^ z.charCodeAt(0), 0x01000193);
  localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(['Maman']));
  localStorage.setItem(key, JSON.stringify({ tafel: { r: [...r, `s:${(h >>> 0).toString(36)}`], aus: [] } }));
};
const alt = async (page: Page, path: string) => {
  await page.goto(path);
  await page.evaluate(OLD_ARRANGEMENT, ORDER);
  await page.reload();
};

for (const [path, name] of [['/fr/', 'fr'], ['/de/', 'de']] as const)
  test(`${name}: old arrangement moves up, a new photo is at the end and is shown`, async ({ page }) => {
    await alt(page, path);
    await expect(state(page)).toContainText('4');
    const first = await uids(page);
    await page.locator('[data-app-start] [data-app-page="1"]').click();
    await expect(state(page)).toContainText('2');
    const second = await uids(page);
    expect(second).toHaveLength(6);
    expect(second[0]).toMatch(/^s:/);

    await newTile(page);
    await page.locator('[data-app-image-add]').click();
    await page.locator('[data-app-photo-choice]').setInputFiles(PNG);
    await expect(page.locator('[data-app-image-change]')).toBeVisible();
    await page.locator('[data-app-save]').click();
    const overview = page.locator('.app-overview ul');
    await expect(overview.last().locator('[data-uid^="f:"]')).toBeFocused();
    expect(await overview.evaluateAll((l) => l.map((u) => u.children.length))).toEqual([6, 6, 6, 2]);
    await done(page);
    await page.reload();
    expect(await uids(page)).toEqual(first);
    for (let i = 0; i < 3; i++) await page.locator('[data-app-start] [data-app-page="1"]').click();
    expect((await uids(page)).at(-1)).toMatch(/^f:/);
  });

test('tiles stored elsewhere while the photos are still loading appear and keep their place', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('photos-fast')) return;
    const open = indexedDB.open.bind(indexedDB);
    indexedDB.open = (...args) => {
      const request = open(...args);
      let handler: IDBOpenDBRequest['onsuccess'] = null;
      Object.defineProperty(request, 'onsuccess', { get: () => handler, set: (f) => (handler = f) });
      const release = new Promise<void>((resolve) => window.addEventListener('test-photos', () => resolve(), { once: true }));
      request.addEventListener('success', (e) => void release.then(() => handler?.call(request, e)));
      return request;
    };
  });
  await page.goto('/fr/');
  await page.evaluate(OLD_ARRANGEMENT, ORDER);
  await page.evaluate(() => {
    sessionStorage.setItem('photos-fast', '1');
    window.dispatchEvent(new Event('test-photos'));
  });
  // The second load asks for the photos again.
  await expect(async () => {
    await page.evaluate(() => window.dispatchEvent(new Event('test-photos')));
    expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).tafel.fest, ORDER)).toBe(true);
  }).toPass();
  await expect(page.locator('[data-app-start] [data-app-own="satz"]')).toHaveCount(1);
  await page.reload();
  await expect(state(page)).toContainText('4');
  await page.locator('[data-app-start] [data-app-page="1"]').click();
  await expect(state(page)).toContainText('2');
  expect((await uids(page))[0]).toMatch(/^s:/);
});

test('the three sizes share the same sequence', async ({ page }) => {
  await alt(page, '/fr/');
  const follow: string[][] = [];
  for (const size of ['standard', 'gross', 'sehr-gross']) {
    await page.evaluate((g) => localStorage.setItem('navigator-sprechhilfe-kachelgroesse', g), size);
    await page.reload();
    const all: string[] = [];
    for (;;) {
      all.push(...(await uids(page)));
      const next = page.locator('[data-app-start] [data-app-page="1"]');
      if (await next.isDisabled()) break;
      await next.click();
    }
    follow.push(all);
  }
  expect(follow[0]).toHaveLength(19);
  expect(follow[1]).toEqual(follow[0]);
  expect(follow[2]).toEqual(follow[0]);
});

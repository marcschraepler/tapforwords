import type { Page } from '@playwright/test';
import { test, expect, offlineReady } from './helpers';

const visible = (page: Page) => page.locator('[data-app-start] [data-app-tiles] > li:not([data-app-hidden])');
const askFullReset = async (page: Page, path = '/de/help/reset/') => {
  await page.goto(path);
  await page.locator('[data-app-full]').click();
  await expect(page.locator('[data-app-full-title]')).toBeFocused();
};
/** Own tile, photo, settings, chosen language and the offline copies of two languages. */
async function used(page: Page): Promise<void> {
  await page.goto('/fr/');
  await offlineReady(page);
  await page.goto('/de/');
  await offlineReady(page);
  expect(await visible(page).count()).toBe(18);
  await page.evaluate(async () => {
    localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(['Mein Testsatz.']));
    localStorage.setItem('navigator-sprechhilfe-darstellung', 'dunkel');
    localStorage.setItem('navigator-sprechhilfe-themen', '{"v":1,"topics":[{"id":"t:garten","name":"Mein Garten","symbol":"thema","tiles":["durst"]}]}');
    localStorage.setItem('navigator-sprechhilfe-kachelgroesse', 'gross');
    document.cookie = 'sh_lang=fr; Path=/; Max-Age=1000';
    await new Promise<void>((done, error) => {
      const request = indexedDB.open('navigator-sprechhilfe-fotos', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('fotos', { keyPath: 'id' });
      request.onerror = () => error(request.error);
      request.onsuccess = () => {
        const tx = request.result.transaction('fotos', 'readwrite');
        tx.objectStore('fotos').put({ id: 'a', text: 'Foto', erstellt: 1, bild: new Blob(['x'], { type: 'image/webp' }) });
        tx.oncomplete = () => (request.result.close(), done());
      };
    });
  });
}
const photos = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((done) => {
        const request = indexedDB.open('navigator-sprechhilfe-fotos', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('fotos', { keyPath: 'id' });
        request.onsuccess = () => {
          const count = request.result.transaction('fotos').objectStore('fotos').count();
          count.onsuccess = () => (request.result.close(), done(count.result));
        };
      }),
  );

test.describe('on a device set to German', () => {
  test.use({ locale: 'de-DE' });

  test('the app starts like on the first visit, in the language of the device', async ({ page }) => {
    await used(page);
    // From the French pages: the language of the device counts, not the one used last.
    await askFullReset(page, '/fr/help/reset/');
    await page.waitForTimeout(900);
    await page.locator('[data-app-full-delete]').click();
    await expect(page).toHaveURL(/\/de\/$/);
    await expect(visible(page)).toHaveCount(6);
    expect(await photos(page)).toBe(0);
    const left = await page.evaluate(() => ({ keys: Object.keys(localStorage), cookie: document.cookie, dark: localStorage.getItem('navigator-sprechhilfe-darstellung') }));
    expect(left.cookie).not.toContain('sh_lang');
    expect(left.dark).toBeNull();
    expect(left.keys).not.toContain('navigator-sprechhilfe-saetze');
    expect(left.keys).not.toContain('navigator-sprechhilfe-kachelgroesse');
    // Only the worker of the page now open comes back, and with it the six stay.
    await offlineReady(page);
    expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).map((r) => new URL(r.scope).pathname))).toEqual(['/de/']);
    await page.reload();
    await expect(visible(page)).toHaveCount(6);
  });
});

test('another open window does not bring the 18 tiles back', async ({ page, context }) => {
  await used(page);
  const other = await context.newPage();
  await other.goto('/de/');
  await offlineReady(other);
  await askFullReset(page);
  await page.waitForTimeout(900);
  await page.locator('[data-app-full-delete]').click();
  await expect(page).not.toHaveURL(/reset/);
  await page.goto('/de/');
  await expect(visible(page)).toHaveCount(6);
});

test('without a network nothing is deleted', async ({ page, request }) => {
  await used(page);
  await askFullReset(page);
  await page.waitForTimeout(900);
  await request.post('/__stoerung', { data: { aus: true } });
  await page.locator('[data-app-full-delete]').click();
  await expect(page.locator('[data-app-full-message]')).toHaveText('Dafür brauchen Sie Internet. Es wurde nichts gelöscht.');
  await expect(page.locator('[data-app-full]')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('navigator-sprechhilfe-saetze'))).toContain('Mein Testsatz.');
  expect(await photos(page)).toBe(1);
  expect(await page.evaluate(async () => (await caches.keys()).length)).toBeGreaterThan(0);
});

test('a double tap does not delete, and “Behalten” leads back', async ({ page }) => {
  await used(page);
  await askFullReset(page);
  await page.locator('[data-app-full-delete]').evaluate((b: HTMLElement) => b.click());
  await expect(page.locator('[data-app-full-confirm]')).toBeVisible();
  // “Behalten” lies where the first button was: within a second a tap there counts as a double tap.
  await page.waitForTimeout(1000);
  await page.locator('[data-app-full-keep]').click();
  await expect(page.locator('[data-app-full]')).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem('navigator-sprechhilfe-saetze'))).toContain('Mein Testsatz.');
});

test('a photo storage that fails is reported and leaves texts and settings', async ({ page }) => {
  await used(page);
  await askFullReset(page);
  await page.waitForTimeout(900);
  await page.evaluate(() => {
    IDBObjectStore.prototype.clear = () => {
      throw new Error('broken');
    };
  });
  await page.locator('[data-app-full-delete]').click();
  await expect(page.locator('[data-app-full-message]')).toHaveText('Es konnte nicht alles gelöscht werden. Bitte noch einmal.');
  expect(await page.evaluate(() => localStorage.getItem('navigator-sprechhilfe-saetze'))).toContain('Mein Testsatz.');
});

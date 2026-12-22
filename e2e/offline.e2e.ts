import type { APIRequestContext, Page } from '@playwright/test';
import { test, expect, offlineReady, designed, thirst, close } from './helpers';

test('1 tap a tile: large, spoken once, focus returns', async ({ page }) => {
  await page.goto('/de/');
  await thirst(page).click();
  await expect(page.locator('[data-app-large-text]')).toHaveText('Ich habe Durst.');
  await close(page);
  await expect(thirst(page)).toBeFocused();
  expect(await page.evaluate(() => (window as unknown as { spoken: string[] }).spoken)).toEqual(['Ich habe Durst.']);
});

test('2 offline after the first visit', async ({ page, request }) => {
  await page.goto('/de/');
  await offlineReady(page);
  await request.post('/__stoerung', { data: { aus: true } });
  for (const path of ['/de/', '/de/write/', '/de/my-card/']) await designed(page, path);
});

test('3 a disrupted update leaves the app usable', async ({ page, request }) => {
  await page.goto('/de/');
  await offlineReady(page);
  await request.post('/__stoerung', { data: { astro503: true, worker: 'neu' } });
  await page.evaluate(async () => {
    const r = await navigator.serviceWorker.ready;
    await r.update().catch(() => undefined);
    const updated = r.installing ?? r.waiting;
    if (updated) await new Promise<void>((done) => updated.addEventListener('statechange', () => ['activated', 'redundant'].includes(updated.state) && done()));
  });
  await request.post('/__stoerung', { data: { aus: true } });
  for (const path of ['/de/', '/de/write/']) await designed(page, path);
  await request.post('/__stoerung', { data: { worker: 'neu' } });
  await page.goto('/de/');
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).filter((n) => n.endsWith('-neu')).length)).toBe(1);
});

test('4 server error shows the saved page', async ({ page, request }) => {
  await page.goto('/de/');
  await offlineReady(page);
  await request.post('/__stoerung', { data: { page503: true } });
  await page.reload();
  await expect(thirst(page)).toBeVisible();
});

/** The stored board must be styled and must react: a tap opens the large view. */
async function usableOffline(page: Page, request: APIRequestContext): Promise<void> {
  await request.post('/__stoerung', { data: { aus: true } });
  await designed(page, '/de/');
  await thirst(page).click();
  await expect(page.locator('[data-app-large-text]')).toHaveText('Ich habe Durst.');
}

// Between a deployment and the complete download of the new version, only the old version may be used offline.
for (const [name, fault] of Object.entries({
  'its files cannot be loaded': { deployed: true, worker: 'neu', abort: ['/_astro/', 'sw.js'] },
  'the page is slow and the installation fails': { deployed: true, worker: 'neu', slow: '/de/', abort: ['/de/draw/'] },
  'only the installation fails': { deployed: true, worker: 'neu', abort: ['/de/draw/'] },
  'a foreign page answers in its place': { foreign: true },
}))
  test(`5 new version, ${name}: the old one stays usable offline`, async ({ page, request }) => {
    await page.goto('/de/');
    await offlineReady(page);
    await request.post('/__stoerung', { data: fault });
    await page.goto('/de/', { waitUntil: 'commit' });
    // The slow page arrives after 4 s, when the stored one is already showing.
    await page.waitForTimeout(5000);
    await usableOffline(page, request);
  });

test('6 a failing help page does not prevent offline use and is added later', async ({ page, request }) => {
  await request.post('/__stoerung', { data: { abort: ['/de/help/licences/'] } });
  await page.goto('/de/');
  await offlineReady(page);
  await request.post('/__stoerung', { data: { aus: true } });
  for (const path of ['/de/', '/de/write/', '/de/draw/', '/de/my-card/']) await designed(page, path);
  await request.post('/__stoerung', { data: {} });
  await page.goto('/de/');
  await expect.poll(() => page.evaluate(async () => (await caches.match('/de/help/licences/')) !== undefined)).toBe(true);
  await request.post('/__stoerung', { data: { aus: true } });
  await designed(page, '/de/help/licences/');
});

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

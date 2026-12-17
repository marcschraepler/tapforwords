import { test, expect, offlineBereit, gestaltet, durst, schliesse } from './hilfen';

test('1 Kachel antippen: groß, einmal gesprochen, Fokus kehrt zurück', async ({ page }) => {
  await page.goto('/de/');
  await durst(page).click();
  await expect(page.locator('[data-sh-gross-text]')).toHaveText('Ich habe Durst.');
  await schliesse(page);
  await expect(durst(page)).toBeFocused();
  expect(await page.evaluate(() => (window as unknown as { gesprochen: string[] }).gesprochen)).toEqual(['Ich habe Durst.']);
});

test('2 ohne Netz nach dem ersten Besuch', async ({ page, request }) => {
  await page.goto('/de/');
  await offlineBereit(page);
  await request.post('/__stoerung', { data: { aus: true } });
  for (const pfad of ['/de/', '/de/write/', '/de/my-card/']) await gestaltet(page, pfad);
});

test('3 ein gestörtes Update lässt die App nutzbar', async ({ page, request }) => {
  await page.goto('/de/');
  await offlineBereit(page);
  await request.post('/__stoerung', { data: { astro503: true, worker: 'neu' } });
  await page.evaluate(async () => {
    const r = await navigator.serviceWorker.ready;
    await r.update().catch(() => undefined);
    const neu = r.installing ?? r.waiting;
    if (neu) await new Promise<void>((fertig) => neu.addEventListener('statechange', () => ['activated', 'redundant'].includes(neu.state) && fertig()));
  });
  await request.post('/__stoerung', { data: { aus: true } });
  for (const pfad of ['/de/', '/de/write/']) await gestaltet(page, pfad);
  await request.post('/__stoerung', { data: { worker: 'neu' } });
  await page.goto('/de/');
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).filter((n) => n.endsWith('-neu')).length)).toBe(1);
});

test('4 Serverfehler zeigt die gespeicherte Seite', async ({ page, request }) => {
  await page.goto('/de/');
  await offlineBereit(page);
  await request.post('/__stoerung', { data: { seiten503: true } });
  await page.reload();
  await expect(durst(page)).toBeVisible();
});

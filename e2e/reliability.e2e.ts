import type { Page } from '@playwright/test';
import { test, expect, offlineReady, thirst, designed, closeFirstUse, newTile, PNG } from './helpers';

const KEYS = ['karte', 'saetze', 'satzbilder', 'einstellungen', 'tempo', 'stimme', 'geschlecht', 'entwurf', 'ansicht', 'ordnung', 'kacheln', 'rueckkehr', 'zeichnung', 'neuer-satz', 'haptik', 'kachelgroesse', 'darstellung', 'erstinfo'].map((k) => `navigator-sprechhilfe-${k}`);

/** A new version whose worker arrives while everything else is answered by someone else. */
const update = (page: Page) =>
  page.evaluate(async () => {
    const r = await navigator.serviceWorker.ready;
    await r.update().catch(() => undefined);
    const updated = r.installing ?? r.waiting;
    if (updated) await new Promise<void>((done) => updated.addEventListener('statechange', () => ['activated', 'redundant'].includes(updated.state) && done()));
  });

test('changing pages in the app does not wait for a network that never answers', async ({ page, request }) => {
  await page.goto('/de/');
  await offlineReady(page);
  await request.post('/__stoerung', { data: { hang: ['/de/write/', '/de/draw/'] } });
  await page.locator('.app-action[href*="write"]').click();
  await expect(page.locator('[data-app-field]')).toBeVisible({ timeout: 6000 });
});

test('a server error while changing pages shows the stored page', async ({ page, request }) => {
  await page.goto('/de/');
  await offlineReady(page);
  await request.post('/__stoerung', { data: { page503: true } });
  await page.locator('.app-action[href*="write"]').click();
  await expect(page.locator('[data-app-field]')).toBeVisible({ timeout: 6000 });
});

test('a foreign page answering in place of every file never becomes the new version', async ({ page, request }) => {
  await page.goto('/de/');
  await offlineReady(page);
  await request.post('/__stoerung', { data: { intercepted: true, worker: 'neu' } });
  await update(page);
  await request.post('/__stoerung', { data: { aus: true } });
  for (const path of ['/de/', '/de/write/', '/de/draw/']) await designed(page, path);
  await designed(page, '/de/');
  await thirst(page).click();
  await expect(page.locator('[data-app-large-text]')).toHaveText('Ich habe Durst.');
});

test('a foreign answer to a file or a recording is not kept', async ({ page, request }) => {
  await page.goto('/de/');
  await offlineReady(page);
  await request.post('/__stoerung', { data: { intercepted: true } });
  const kept = await page.evaluate(async () => {
    const paths = ['/_astro/missing.js', '/sprechhilfe-bilder/missing.webp'];
    for (const p of paths) await fetch(p).then((r) => r.text(), () => undefined);
    await new Promise((done) => setTimeout(done, 500));
    return Promise.all(paths.map(async (p) => (await caches.match(p)) !== undefined));
  });
  expect(kept).toEqual([false, false]);
});

test('recordings answered by a foreign page are fetched again', async ({ page, request }) => {
  const kept = () =>
    page.evaluate(async () => {
      const cache = await caches.open('sh-stimmen-de');
      const all = await Promise.all((await cache.keys()).map((k) => cache.match(k)));
      return { all: all.length, foreign: all.filter((r) => r!.headers.get('content-type')?.includes('html')).length };
    });
  await request.post('/__stoerung', { data: { intercepted: ['/sprechhilfe-audio/'] } });
  const answered = page.waitForResponse((r) => r.url().includes('/sprechhilfe-audio/'));
  await page.goto('/de/');
  await answered;
  await page.waitForLoadState('networkidle');
  expect((await kept()).foreign).toBe(0);
  await request.post('/__stoerung', { data: {} });
  await page.reload();
  await expect.poll(async () => (await kept()).all).toBeGreaterThan(50);
  expect((await kept()).foreign).toBe(0);
});

test('first visit: one help page that never arrives does not hold up offline use', async ({ page, request }) => {
  await request.post('/__stoerung', { data: { hang: ['/de/help/licences/'] } });
  await page.goto('/de/');
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 25_000 });
  await request.post('/__stoerung', { data: { aus: true } });
  for (const path of ['/de/', '/de/write/', '/de/draw/', '/de/my-card/', '/de/aphasia-card/']) await designed(page, path);
});

test('damaged entries in storage never stop a page from working', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`${page.url()} ${e.message}`));
  await page.goto('/de/');
  for (const value of ['', '{', 'null', '[]', '{}', '5', '"x"', '[null]', '[{}]', '{"a":null}', '{"v":1}', '{"v":2,"striche":5}']) {
    await page.evaluate(([keys, v]) => {
      for (const k of keys) {
        localStorage.setItem(k, v);
        sessionStorage.setItem(k, v);
      }
    }, [KEYS, value] as const);
    for (const path of ['/de/', '/de/write/', '/de/draw/', '/de/my-card/', '/de/my-card/edit/', '/de/help/reset/', '/de/help/backup/']) {
      const n = errors.length;
      const answer = await page.goto(path);
      if (answer?.status() !== 200) continue;
      await page.waitForTimeout(100);
      if (errors.length > n) errors[errors.length - 1] += ` <= ${value}`;
    }
    await page.goto('/de/');
    await thirst(page).click({ timeout: 3000 }).catch(() => errors.push(`board dead <= ${value}`));
  }
  expect(errors).toEqual([]);
});

test('double tap on “Nochmal sagen” does not silence what it started', async ({ page }) => {
  await page.addInitScript(() => {
    const synth = window.speechSynthesis;
    synth.speak = (a) => {
      (window as unknown as { spoken: string[] }).spoken.push(a.text);
      setTimeout(() => a.onstart?.({} as SpeechSynthesisEvent), 20);
      const end = setTimeout(() => a.onend?.({} as SpeechSynthesisEvent), 2500);
      synth.cancel = () => {
        clearTimeout(end);
        (window as unknown as { cut: number }).cut = ((window as unknown as { cut?: number }).cut ?? 0) + 1;
      };
    };
  });
  await page.goto('/de/');
  await thirst(page).click();
  const replay = page.locator('[data-app-replay]');
  await page.waitForTimeout(3000);
  for (const pause of [150, 300, 500]) {
    await page.evaluate(() => ((window as unknown as { cut: number }).cut = 0));
    await replay.click();
    await page.evaluate(() => ((window as unknown as { cut: number }).cut = 0));
    await page.waitForTimeout(pause);
    await replay.click();
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => (window as unknown as { cut: number }).cut), `${pause} ms`).toBe(0);
    await page.waitForTimeout(2800);
  }
});

test('a mouse that presses inside the sheet and lets go outside does not close it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/de/');
  await newTile(page);
  const sheet = page.locator('dialog[open]');
  await expect(sheet).toBeVisible();
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
  const field = (await page.locator('#app-new-sentence').boundingBox())!;
  const box = (await sheet.boundingBox())!;
  const outside = [box.x - 60, field.y + 15] as const;
  await page.mouse.move(field.x + 60, field.y + 15);
  await page.mouse.down();
  await page.mouse.move(...outside, { steps: 5 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  await expect(sheet).toBeVisible();
  // Pressing and letting go beside it is still the way out.
  await page.mouse.click(...outside);
  await expect(sheet).toBeHidden();
});

test('sliding off a control before letting go does nothing', async ({ page }) => {
  await page.goto('/de/');
  await closeFirstUse(page);
  for (const target of ['[data-app-start] li:not([data-app-hidden]) .app-tile', '[data-app-page="1"]', '.app-yes', '.app-action[href*="write"]', '[data-app-draw-link]', '[data-app-settings-link]']) {
    const b = (await page.locator(target).first().boundingBox())!;
    const state = await page.locator('[data-app-state]').textContent();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2, b.y > 400 ? b.y - 90 : b.y + b.height + 90, { steps: 4 });
    await page.mouse.up();
    await page.waitForTimeout(150);
    await expect(page.locator('[data-app-large]'), target).toBeHidden();
    await expect(page).toHaveURL(/\/de\/$/);
    expect(await page.locator('[data-app-state]').textContent()).toBe(state);
  }
});

test('an update of the app keeps tiles, photo, card, settings and the drawing on a photo', async ({ page, request }) => {
  await page.goto('/de/');
  await offlineReady(page);
  await newTile(page);
  await page.locator('#app-new-sentence').fill('Mein Hund');
  await page.locator('[data-app-image-add]').click();
  const [tilePhoto] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-app-photo-new]').click()]);
  await tilePhoto.setFiles(PNG);
  await page.locator('[data-app-new] [type="submit"]').click();
  await expect(page.locator('[data-app-tiles] > li[data-app-own="foto"]')).toHaveCount(1);
  await page.evaluate(() => {
    localStorage.setItem('navigator-sprechhilfe-tempo', 'langsam');
    localStorage.setItem('navigator-sprechhilfe-darstellung', 'dunkel');
  });
  await page.goto('/de/draw/');
  const [drawPhoto] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-app-draw-photo]').click()]);
  await drawPhoto.setFiles(PNG);
  await expect(page.locator('[data-app-draw-photo-label]')).toHaveText('Foto wechseln');
  const b = (await page.locator('[data-app-canvas]').boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 40, b.y + b.height / 2, { steps: 4 });
  await page.mouse.up();
  const inventory = () =>
    page.evaluate(async () => {
      const count = (name: string, store: string) =>
        new Promise<number>((ok) => {
          const o = indexedDB.open(name);
          o.onsuccess = () => {
            const all = o.result.transaction(store).objectStore(store).count();
            all.onsuccess = () => {
              o.result.close();
              ok(all.result);
            };
          };
        });
      return { local: Object.fromEntries(Object.entries(localStorage).sort()), photos: await count('navigator-sprechhilfe-fotos', 'fotos'), drawing: await count('tap-for-words-drawing', 'photos') };
    });
  await expect.poll(async () => (await inventory()).drawing).toBe(1);
  await expect.poll(async () => (await inventory()).local['navigator-sprechhilfe-zeichnung'] ?? '').toContain('"foto"');
  const before = await inventory();
  await request.post('/__stoerung', { data: { deployed: true, worker: 'neu' } });
  await update(page);
  await page.goto('/de/draw/');
  await expect(page.locator('[data-app-draw-photo-label]')).toHaveText('Foto wechseln');
  expect(await inventory()).toEqual(before);
  await request.post('/__stoerung', { data: { aus: true } });
  await designed(page, '/de/draw/');
  await expect(page.locator('[data-app-draw-photo-label]')).toHaveText('Foto wechseln');
  await designed(page, '/de/');
  await expect(page.locator('[data-app-tiles] > li[data-app-own="foto"]')).toHaveCount(1);
});

test('turning the device during a stroke keeps drawing usable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/de/draw/');
  const c = page.locator('[data-app-canvas]');
  const b = (await c.boundingBox())!;
  await page.mouse.move(b.x + 100, b.y + 100);
  await page.mouse.down();
  await page.mouse.move(b.x + 150, b.y + 100, { steps: 4 });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(300);
  await page.mouse.move(b.x + 180, b.y + 60, { steps: 4 });
  await page.mouse.up();
  const strokes = () => page.evaluate(() => (JSON.parse(localStorage.getItem('navigator-sprechhilfe-zeichnung') ?? '{}') as { striche?: unknown[] }).striche?.length ?? 0);
  expect(await strokes()).toBe(1);
  const b2 = (await c.boundingBox())!;
  await page.mouse.click(b2.x + 60, b2.y + 60);
  expect(await strokes()).toBe(2);
});

test('first visit by keyboard: the note gives way when the focus reaches a button under it', async ({ page }) => {
  await page.goto('/de/');
  await expect(page.locator('[data-app-firstuse]')).toBeVisible();
  const next = page.locator('[data-app-page="1"]');
  for (let i = 0; i < 40 && !(await next.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(next).toBeFocused();
  await expect(page.locator('[data-app-firstuse]')).toBeHidden();
});

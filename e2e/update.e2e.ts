import type { APIRequestContext, Page } from '@playwright/test';
import { PNG, designed, expect, newTile, offlineReady, test } from './helpers';
import { LANGUAGES, appContent } from '../src/lib/app';
import { UPDATE_TEXTS } from '../src/lib/update-texts';

const area = (page: Page) => page.locator('[data-app-update]');
const title = (page: Page) => page.locator('[data-app-update-title]');
const now = (page: Page) => page.locator('[data-app-update-now]');
const check = (page: Page) => page.locator('[data-app-update-check]');
const fault = (request: APIRequestContext, data: object) => request.post('/__stoerung', { data });
const own = async (request: APIRequestContext) => (await (await request.get('/build.json')).json()) as { build: string; version: string };
const mark = (page: Page) => page.evaluate(() => void ((window as unknown as { kept: boolean }).kept = true));
/** The app discards a second tap close to the first one within a second. */
const apart = (page: Page) => page.waitForTimeout(1100);
const reloaded = (page: Page) => page.evaluate(() => !(window as unknown as { kept?: boolean }).kept);
/** Another deployment with its own build id, worker and file names. */
const NEXT = { deployed: true, release: { build: 'next123', version: '9.9.9' } };

test('update from the settings to the new build: tiles, photo, card and settings stay', async ({ page, request }) => {
  await page.goto('/de/');
  await offlineReady(page);
  await newTile(page);
  await page.locator('#app-new-sentence').fill('Mein Hund');
  await page.locator('[data-app-image-add]').click();
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-app-photo-new]').click()]);
  await chooser.setFiles(PNG);
  await page.locator('[data-app-new] [type="submit"]').click();
  await expect(page.locator('[data-app-tiles] > li[data-app-own="foto"]')).toHaveCount(1);
  await page.evaluate(() => {
    localStorage.setItem('navigator-sprechhilfe-tempo', 'langsam');
    localStorage.setItem('navigator-sprechhilfe-darstellung', 'dunkel');
    localStorage.setItem('navigator-sprechhilfe-karte', JSON.stringify({ v: 1, name: 'Test' }));
  });
  const kept = () =>
    page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((ok) => {
        const o = indexedDB.open('navigator-sprechhilfe-fotos');
        o.onsuccess = () => ok(o.result);
      });
      const photos = await new Promise<number>((ok) => {
        const all = db.transaction('fotos').objectStore('fotos').count();
        all.onsuccess = () => ok(all.result);
      });
      db.close();
      return { local: Object.entries(localStorage).sort(), photos };
    });

  await page.goto('/de/help/');
  const before = await kept();
  expect(before.photos).toBe(1);
  await expect(page.locator('[data-app-update-note]')).toBeHidden();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await fault(request, NEXT);
  await apart(page);
  // The app was left open: opening “About” still shows the version that is running.
  await page.locator('a[href="/de/help/about/"]').click();
  await check(page).click();
  await expect(title(page)).toHaveText('Update verfügbar');
  await expect(area(page)).toContainText('Neue Version: 9.9.9');
  await mark(page);
  await apart(page);
  await now(page).click();
  await expect(page.locator('meta[name="app-build"]')).toHaveAttribute('content', 'next123', { timeout: 25_000 });
  await expect(title(page)).toHaveText('Die App ist aktuell');
  await expect(title(page)).toBeFocused();
  await expect(area(page)).toContainText('Version 9.9.9');
  await expect(area(page)).toContainText('Update abgeschlossen.');
  expect(await kept()).toEqual(before);
  // Once: the next visit is an ordinary one, and nothing reloads again.
  await mark(page);
  await page.waitForTimeout(1500);
  expect(await reloaded(page)).toBe(false);
  await page.reload();
  await expect(title(page)).toHaveText('Die App ist aktuell');
  await expect(area(page)).not.toContainText('Update abgeschlossen.');
  await fault(request, { aus: true });
  for (const path of ['/de/', '/de/write/', '/de/help/about/']) await designed(page, path);
  await designed(page, '/de/');
  await expect(page.locator('[data-app-tiles] > li[data-app-own="foto"]')).toHaveCount(1);
});

test('settings name an available update in the row “About”, the board never does', async ({ page }) => {
  await page.route('**/build.json', (r) => r.fulfill({ json: { build: 'next123', version: '9.9.9' } }));
  await page.goto('/de/');
  await expect(page.locator('body')).not.toContainText('Update');
  await page.locator('[data-app-settings-link]').click();
  const row = page.locator('a[href="/de/help/about/"]');
  await expect(row).toContainText('Update verfügbar');
  await apart(page);
  await row.click();
  await expect(title(page)).toHaveText('Update verfügbar');
});

test('a new build of the same version is offered without two equal numbers', async ({ page, request }) => {
  const { version } = await own(request);
  await page.goto('/fr/help/about/');
  await offlineReady(page);
  await fault(request, { deployed: true, release: { build: 'preview2' } });
  await check(page).click();
  await expect(title(page)).toHaveText('Mise à jour disponible');
  await expect(page.locator('[data-app-update-versions]')).toBeHidden();
  await expect(page.locator('[data-app-update-version]')).toHaveText(`Version ${version}`);
  await apart(page);
  await now(page).click();
  await expect(page.locator('meta[name="app-build"]')).toHaveAttribute('content', 'preview2', { timeout: 25_000 });
  await expect(area(page)).toContainText('Mise à jour terminée.');
});

test('without internet it claims nothing, and looks again when the network is back', async ({ page, context }) => {
  await page.goto('/de/help/about/');
  await offlineReady(page);
  await expect(title(page)).toHaveText('Die App ist aktuell');
  await context.setOffline(true);
  await check(page).click();
  await expect(area(page)).toContainText('Stellen Sie eine Internetverbindung her');
  await expect(area(page)).not.toContainText('ist aktuell');
  await context.setOffline(false);
  await expect(title(page)).toHaveText('Die App ist aktuell');
});

test('a failed update says so and leaves the app usable offline', async ({ page, request }) => {
  await page.goto('/de/help/about/');
  await offlineReady(page);
  await fault(request, { ...NEXT, abort: ['/de/draw/'] });
  await check(page).click();
  await mark(page);
  await apart(page);
  await now(page).click();
  await expect(area(page)).toContainText('Das Update ist fehlgeschlagen.', { timeout: 25_000 });
  await expect(now(page)).toBeVisible();
  expect(await reloaded(page)).toBe(false);
  await fault(request, { aus: true });
  for (const path of ['/de/', '/de/write/', '/de/draw/']) await designed(page, path);
});

test('leaving the page during an update never reloads later', async ({ page, request }) => {
  await page.goto('/de/help/about/');
  await offlineReady(page);
  await fault(request, { release: NEXT.release, slow: '/de/draw/' });
  await check(page).click();
  await apart(page);
  await now(page).click();
  await expect(title(page)).toHaveText('Die App wird aktualisiert …');
  await apart(page);
  await page.locator('[data-app-back]').first().click();
  await expect(page).toHaveURL(/\/de\/help\/$/);
  await mark(page);
  // Only the finished download removes the previous copy; a late reload would follow it at once.
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).filter((n) => n.startsWith('sprechhilfe-')).every((n) => n.endsWith('next123'))), { timeout: 25_000 }).toBe(true);
  await page.waitForTimeout(1500);
  expect(await reloaded(page)).toBe(false);
});

test('a drawing that cannot be saved is not lost: waiting is the main choice', async ({ page, request }) => {
  await page.addInitScript(() => {
    const real = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (...a: Parameters<IDBFactory['open']>) {
      if (a[0] === 'tap-for-words-drawing') throw new DOMException('blocked', 'InvalidStateError');
      return real.apply(this, a);
    };
  });
  await page.goto('/de/draw/');
  await offlineReady(page);
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-app-draw-photo]').click()]);
  await chooser.setFiles(PNG);
  await page.waitForTimeout(1200);
  await page.locator('[data-app-back]').first().click();
  await apart(page);
  await page.locator('[data-app-settings-link]').click();
  await apart(page);
  await page.locator('a[href="/de/help/about/"]').click();
  await fault(request, NEXT);
  await apart(page);
  await check(page).click();
  await mark(page);
  await apart(page);
  await now(page).click();
  await expect(title(page)).toHaveText('Update bereit', { timeout: 25_000 });
  await expect(area(page)).toContainText('Ihre Zeichnung ist nicht gespeichert.');
  await expect(title(page)).toBeFocused();
  expect(await reloaded(page)).toBe(false);
  await apart(page);
  await page.locator('[data-app-update-later]').click();
  await expect(title(page)).toHaveText('Update verfügbar');
});

test('another open tab is not reloaded and keeps speaking once', async ({ page, context, request }) => {
  const other = await context.newPage();
  await other.goto('/de/');
  await page.goto('/de/help/about/');
  await offlineReady(page);
  await mark(other);
  await fault(request, NEXT);
  await check(page).click();
  await apart(page);
  await now(page).click();
  await expect(area(page)).toContainText('Update abgeschlossen.', { timeout: 25_000 });
  expect(await reloaded(other)).toBe(false);
  await other.locator('[data-sentence="Ich habe Durst."]').first().click();
  expect(await other.evaluate(() => (window as unknown as { spoken: string[] }).spoken)).toEqual(['Ich habe Durst.']);
});

for (const [name, stored] of [['with its stored pages', true], ['without stored pages', false]] as const)
  test(`an app left open during a deployment speaks once after changing the page, ${name}`, async ({ page, request }) => {
    const { build } = await own(request);
    await page.goto('/de/help/');
    await offlineReady(page);
    if (!stored) await page.evaluate(async () => Promise.all((await caches.keys()).map((n) => caches.delete(n))));
    await fault(request, NEXT);
    await page.locator('[data-app-back]').first().click();
    await expect(page).toHaveURL(/\/de\/$/);
    await expect(page.locator('meta[name="app-build"]')).toHaveAttribute('content', stored ? build : 'next123');
    await page.waitForLoadState('load');
    await apart(page);
    await page.locator('[data-sentence="Ich habe Durst."]').first().click();
    await expect(page.locator('[data-app-large-text]')).toHaveText('Ich habe Durst.');
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => (window as unknown as { spoken: string[] }).spoken)).toEqual(['Ich habe Durst.']);
  });

test('a page of a version without a build mark is loaded as a whole', async ({ page }) => {
  await page.goto('/de/help/');
  await offlineReady(page);
  await page.evaluate(async () => Promise.all((await caches.keys()).map((n) => caches.delete(n))));
  await page.context().route('**/de/', async (r) => {
    const response = await r.fetch();
    await r.fulfill({ response, body: (await response.text()).replace(/<meta name="app-build"[^>]*>/, '') });
  });
  await mark(page);
  await page.locator('[data-app-back]').first().click();
  await expect(page).toHaveURL(/\/de\/$/);
  await expect.poll(() => reloaded(page)).toBe(true);
});

test('the card held out stays without its tools when a deployment makes the page load as a whole', async ({ page, request }) => {
  const heldOut = async (build: string) => {
    await expect(page.locator('meta[name="app-build"]')).toHaveAttribute('content', build);
    await expect(page).toHaveURL(/\/de\/my-card\/$/);
    await expect(page.locator('[data-app-root]')).not.toHaveAttribute('data-app-entry');
  };
  const forget = () => page.evaluate(async () => Promise.all((await caches.keys()).map((n) => caches.delete(n))));
  await page.goto('/de/');
  await offlineReady(page);
  await forget();
  await fault(request, NEXT);
  await page.locator('[data-app-card]').first().click();
  await heldOut('next123');
  await page.waitForLoadState('load');
  await page.evaluate(() => document.body.append(Object.assign(document.createElement('a'), { href: '/de/help/', id: 'away', textContent: 'away' })));
  await page.evaluate(() => document.getElementById('away')!.click());
  await expect(page).toHaveURL(/\/de\/help\/$/);
  await forget();
  await fault(request, { deployed: true, release: { build: 'later456', version: '9.9.10' } });
  await page.goBack({ waitUntil: 'commit' });
  await heldOut('later456');
});

test('version details by keyboard, with a copy of technical facts only', async ({ page, context, request }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const { build, version } = await own(request);
  await page.goto('/de/');
  await page.evaluate(() => localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify([{ id: 'x', text: 'Geheimer Satz' }])));
  await page.goto('/de/help/about/');
  await offlineReady(page);
  await expect(title(page)).toHaveText('Die App ist aktuell');
  const open = page.locator('[data-app-open="version"]');
  await open.focus();
  await page.keyboard.press('Enter');
  const sheet = page.locator('dialog[data-app-name="version"]');
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText(`Aktiv (${build})`);
  await sheet.locator('[data-app-update-copy]').focus();
  await page.keyboard.press('Enter');
  await expect(sheet).toContainText('Text kopiert.');
  expect((await page.evaluate(() => navigator.clipboard.readText())).split('\n')).toEqual([
    'Tap for Words', `Running version: ${version}`, `Running build: ${build}`, `Latest version: ${version}`, `Latest build: ${build}`, 'Environment: local', `Service worker: active (${build})`, 'Language: de', 'Connection: online',
  ]);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(open).toBeFocused();
});

test('every language shows each state completely, also on a small phone with large text', async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 320, height: 640 });
  let latest: object | null = null;
  await page.route('**/build.json', async (r) => (latest ? r.fulfill({ json: latest }) : r.continue()));
  for (const language of LANGUAGES) {
    const t = UPDATE_TEXTS[language];
    latest = null;
    await page.goto(appContent(language).pfade.info);
    await page.addStyleTag({ content: 'html{font-size:200%!important}' });
    await expect(title(page)).toHaveText(t.upToDate);
    const fits = async (state: string) => {
      const wide = await area(page).evaluate((root) => [...root.querySelectorAll<HTMLElement>('h2, p, dt, dd, button')].filter((e) => e.offsetParent && (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' || e.getBoundingClientRect().right > innerWidth)).map((e) => e.textContent!.trim()));
      expect(wide, `${language} ${state}`).toEqual([]);
    };
    await fits('current');
    latest = { build: 'next123', version: '9.9.9' };
    await check(page).click();
    await expect(title(page)).toHaveText(t.available);
    await expect(now(page)).toHaveText(t.now);
    await fits('available');
    // “Version details” may now lie where “check” was: a tap there within a second counts as a trembling double tap (stray-tap.ts).
    await page.waitForTimeout(1000);
    await page.locator('[data-app-open="version"]').click();
    await expect(page.locator('dialog[data-app-name="version"]')).toBeVisible();
    await fits('details');
  }
});

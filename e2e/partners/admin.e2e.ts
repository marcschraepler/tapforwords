/** The internal administration from the first draft to the end of a partner (docs/partners/management.md). */
import { readFileSync } from 'node:fs';
import { strFromU8, unzipSync } from 'fflate';
import jsQR from 'jsqr';
import sharp from 'sharp';
import type { Locator, Page } from '@playwright/test';
import { test as base, expect, offlineReady } from '../helpers';
import { partnerPort } from '../ports';
import { APP_BASES, LANGUAGES } from '../../src/lib/bases';
import { PARTNER_TEXTS } from '../../src/lib/partner-texts';

const test = base.extend({
  // eslint-disable-next-line no-empty-pattern
  baseURL: async ({}, use, info) => use(`http://localhost:${partnerPort(info.parallelIndex)}`),
});
test.use({ viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false });

const LOGO = 'src/data/partners/demo-bruecke.svg';
const unique = (name: string) => `${name} ${Math.random().toString(36).replace(/[^a-z]/g, '').slice(0, 6)}`;
const slug = (name: string) => name.toLowerCase().replaceAll(' ', '-');
const notice = (page: Page) => page.locator('.app-partner-about:visible, .app-column .app-partner:visible');
const frame = (page: Page) => page.frameLocator('iframe');

const tab = (page: Page | Locator, language: string) => page.getByRole('tab', { name: language });

/** The preview stands in a tab of its own beside the editor. */
async function openPreview(page: Page) {
  const [shown] = await Promise.all([page.context().waitForEvent('page'), page.getByRole('button', { name: 'Open preview' }).click()]);
  await expect(shown.getByRole('heading', { name: /^Preview: / })).toBeVisible();
  return shown;
}
const state = (page: Page) => page.locator('.head .status');

async function signIn(page: Page) {
  await page.goto('/__access');
  await expect(page.getByRole('heading', { name: 'Manage partners' })).toBeVisible();
}
async function fill(page: Page, name: string) {
  await page.getByRole('link', { name: 'New partner' }).click();
  await page.getByLabel('Organisation name').fill(name);
  await expect(page.getByLabel('Partner ID')).toHaveValue(slug(name));
  await page.locator('#logo').setInputFiles(LOGO);
  await expect(page.locator('img.logo')).toHaveAttribute('src', /^data:image\/png/);
}
async function publish(page: Page, name: string) {
  await signIn(page);
  await fill(page, name);
  const shown = await openPreview(page);
  await shown.getByLabel(/agreed in writing/).check();
  await shown.getByRole('button', { name: 'Publish' }).click();
  await expect(shown.locator('.share-code svg')).toBeVisible();
  const address = shown.url();
  await shown.close();
  await page.goto(address);
  await expect(page.locator('.share-code svg')).toBeVisible();
}

test('from the first draft to the end, without a build', async ({ page, browser, request, baseURL }) => {
  test.slow();
  const name = unique('Netzwerk');
  const id = slug(name);
  await signIn(page);
  await fill(page, name);
  await page.getByLabel('English', { exact: true }).fill('Help with conversations.');
  await tab(page, 'Deutsch').click();
  await page.getByLabel('Deutsch', { exact: true }).fill('Hilfen für Gespräche.');
  await tab(page, 'Français').click();
  await page.getByLabel('Français', { exact: true }).fill('Des aides pour parler.');
  await page.getByLabel('Communication board in the sharing kit').selectOption('hospital');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(state(page)).toHaveText('Draft saved');
  await expect(page).toHaveURL(/#\/\d+$/);

  // Nobody sees a draft, neither through the interface nor through the link.
  expect((await request.get(`/api/partner/${id}`)).status()).toBe(404);
  const visitor = await browser.newPage({ baseURL, viewport: { width: 1280, height: 900 } });
  await visitor.goto(`/de/?partner=${id}`);
  await expect(visitor.locator('.app-column')).toBeVisible();
  await expect(notice(visitor)).toHaveCount(0);

  const shown = await openPreview(page);
  await expect(frame(shown).locator('.app-column .app-partner')).toContainText(name);
  await shown.getByRole('button', { name: 'Mobile' }).click();
  await expect(frame(shown).locator('.app-partner-about')).toContainText('Help with conversations.');
  await shown.getByLabel('Language').selectOption('de');
  await expect(frame(shown).locator('.app-partner-about')).toContainText('Hilfen für Gespräche.');
  await shown.getByLabel('Language').selectOption('fr');
  await expect(frame(shown).locator('.app-partner-about')).toContainText('Des aides pour parler.');
  await shown.getByLabel('Language').selectOption('it');
  await expect(frame(shown).locator('.app-partner-about')).toContainText(PARTNER_TEXTS.it.independent);
  await shown.getByLabel('Language').selectOption('de');
  await shown.getByRole('button', { name: 'Print' }).click();
  await expect(frame(shown).locator('.board-sheet .app-partner')).toContainText(name);
  await expect(frame(shown).locator('.app-column')).toBeHidden();
  await shown.getByRole('button', { name: 'Publish' }).click();
  await expect(shown.getByRole('alert')).toContainText('written consent');
  expect((await request.get(`/api/partner/${id}`)).status()).toBe(404);
  await shown.getByLabel(/agreed in writing/).check();
  await shown.getByRole('button', { name: 'Publish' }).click();

  // One link for every country: it leads on to the language of the device and takes the partner along.
  const campaign = (medium: string) => `&utm_source=partner&utm_medium=${medium}&utm_campaign=distribution`;
  const worldwide = `${baseURL}/?partner=${id}${campaign('referral')}`;
  await expect(shown.locator('#share-address')).toHaveText(worldwide);
  await expect(shown.locator('.share-code svg')).toHaveAttribute('aria-label', `Preview QR code: ${worldwide}`);
  for (const [locale, path, text] of [['de-AT', '/de/', 'Hilfen für Gespräche.'], ['es-MX', '/es/', ''], ['ja-JP', '/', 'Help with conversations.'], ['en-US', '/', 'Help with conversations.']] as const) {
    const abroad = await browser.newPage({ baseURL, locale, viewport: { width: 1280, height: 900 } });
    await abroad.goto(worldwide);
    await expect(notice(abroad), locale).toContainText(name);
    await expect(abroad, locale).toHaveURL(`${baseURL}${path}`);
    await abroad.goto(`${path}help/about/`);
    await expect(notice(abroad).first(), locale).toContainText(name);
    await expect(abroad.locator('.app-partner-about [data-app-partner-introduction]').first(), locale).toHaveText(text);
    await abroad.close();
  }

  const link = `${baseURL}/de/?partner=${id}${campaign('email')}`;
  await shown.getByLabel('Language').selectOption('de');
  await shown.getByLabel('Distribution channel').selectOption('newsletter');
  await expect(shown.locator('#share-address')).toHaveText(link);
  const [download] = await Promise.all([shown.waitForEvent('download'), shown.getByRole('link', { name: 'Download preview QR code' }).click()]);
  const { data, info } = await sharp(await download.path()).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  expect(info.width).toBeGreaterThanOrEqual(1000);
  expect(jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data).toBe(link);

  await visitor.goto(link);
  await expect(notice(visitor)).toContainText(name);
  await expect(visitor).toHaveURL(`${baseURL}/de/`);
  await visitor.goto('/fr/help/about/');
  await expect(notice(visitor).first()).toContainText('Des aides pour parler.');
  await visitor.goto('/de/boards/hospital/');
  await visitor.emulateMedia({ media: 'print' });
  await expect(visitor.locator('.board-sheet .app-partner')).toContainText(name);
  await visitor.emulateMedia({ media: null });
  await visitor.goto('/de/');
  await offlineReady(visitor);
  await request.post('/__stoerung', { data: { aus: true } });
  await visitor.goto('/de/help/about/');
  await expect(notice(visitor).first()).toContainText('Hilfen für Gespräche.');
  await request.post('/__stoerung', { data: {} });

  // A change stays a draft until it is published. The editor is still open and knows of the publication.
  await expect(state(page)).toHaveText('Active');
  await expect(page.getByLabel('Partner ID')).toHaveAttribute('readonly');
  await page.getByLabel('Organisation name').fill(`${name} neu`);
  await expect(state(page)).toHaveText('Active, unsaved changes');
  await page.getByRole('button', { name: 'Open preview' }).click();
  await expect(state(page)).toHaveText('Active, unpublished changes');
  await expect(frame(shown).locator('.app-column .app-partner')).toContainText(`${name} neu`);
  expect(page.context().pages()).toHaveLength(2);
  expect((await (await request.get(`/api/partner/${id}`)).json()).name).toBe(name);
  await shown.getByRole('button', { name: 'Publish changes' }).click();
  await expect(shown.getByRole('heading', { name: `${name} neu` })).toBeVisible();
  await visitor.goto(link);
  await expect(notice(visitor)).toContainText(`${name} neu`);

  await shown.getByRole('button', { name: 'Deactivate partner' }).click();
  await shown.getByRole('button', { name: 'Cancel' }).click();
  expect((await request.get(`/api/partner/${id}`)).status()).toBe(200);
  await shown.getByRole('button', { name: 'Deactivate partner' }).click();
  await shown.getByRole('button', { name: 'Deactivate', exact: true }).click();
  await expect(shown.getByRole('heading', { name: 'Manage partners' })).toBeVisible();
  await visitor.goto(link);
  await expect(notice(visitor)).toHaveCount(0);
  await expect.poll(() => visitor.evaluate(() => localStorage.getItem('tfw-partner'))).toBeNull();
  await visitor.close();
});

test('a draft and an ended partner can be deleted, an active one only after it was deactivated', async ({ page, request }) => {
  const row = (name: string) => page.locator('.list li').filter({ hasText: name });
  const remove = page.getByRole('button', { name: 'Delete partner' });
  await signIn(page);
  const draft = unique('Entwurf');
  await fill(page, draft);
  await expect(remove).toBeHidden();
  await page.getByRole('button', { name: 'Save draft' }).click();
  await page.getByLabel('Organisation name').fill(`${draft} neu`);
  await remove.click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(remove).toBeFocused();
  await remove.click();
  await expect(page.getByRole('dialog')).toContainText(`Delete ${draft}?`);
  await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Manage partners' })).toBeVisible();
  await expect(row(draft)).toHaveCount(0);

  const name = unique('Ende');
  await publish(page, name);
  await page.getByRole('link', { name: 'Edit' }).click();
  await expect(state(page)).toHaveText('Active');
  await expect(remove).toBeHidden();
  await page.getByRole('link', { name: 'sharing kit' }).click();
  await page.getByRole('button', { name: 'Deactivate partner' }).click();
  await page.getByRole('button', { name: 'Deactivate', exact: true }).click();
  await page.getByRole('link', { name: `Edit ${name}` }).click();
  await remove.click();
  await expect(page.getByRole('dialog')).toContainText('keep leading to the neutral app');
  await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Manage partners' })).toBeVisible();
  await expect(row(name)).toHaveCount(0);
  expect((await request.get(`/api/partner/${slug(name)}`)).status()).toBe(404);
});

test('nobody gets in without signing in, and the page itself says nothing', async ({ page, request }) => {
  for (const path of ['/intern/partner/', '/intern/api/partners', '/intern/api/export', '/intern/partner/preview/1/de/']) expect((await request.get(path, { headers: { 'Cf-Access-Jwt-Assertion': 'a.b.c' } })).status(), path).toBe(403);
  for (const path of ['/%69ntern/partner/', '/intern%2Fpartner/', '/%69ntern/api/partners']) expect((await request.get(path)).status(), path).toBe(404);
  await signIn(page);
  await page.goto('/__access?out');
  expect((await page.goto('/intern/partner/'))!.status()).toBe(403);
});

test('the preview leaves the partner and the data of this browser alone', async ({ page }) => {
  await page.goto('/de/?partner=demo-paroles');
  await expect(notice(page)).toContainText('Paroles');
  await signIn(page);
  const before = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
  await page.getByRole('link', { name: 'Edit Brücke Kommunikation' }).click();
  const shown = await openPreview(page);
  await expect(frame(shown).locator('.app-column .app-partner')).toContainText('Brücke');
  // The same shorter page as for visitors.
  await expect(frame(shown).locator('.app-site-try')).toHaveCount(1);
  await expect(frame(shown).locator('a[href="/background/"]:visible, a[href="/de/background/"]:visible')).toHaveCount(0);
  await shown.getByRole('button', { name: 'Mobile' }).click();
  await frame(shown).getByRole('button', { name: PARTNER_TEXTS.de.remove }).click();
  await expect(frame(shown).locator('.app-partner-about')).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))).toBe(before);
  await page.goto('/de/');
  await expect(notice(page)).toContainText('Paroles');
});

test('the page alone opens in a full window, and survives reloading', async ({ page, context }) => {
  const id = slug(unique('verein'));
  const name = 'Verein für Schlaganfall und Aphasie Bewältigung Nord';
  await signIn(page);
  await page.getByRole('link', { name: 'New partner' }).click();
  await page.getByLabel('Organisation name').fill(name);
  await page.getByLabel('Partner ID').fill(id);
  await page.locator('#logo').setInputFiles(LOGO);
  await expect(page.locator('img.logo')).toHaveAttribute('src', /^data:image\/png/);
  const shown = await openPreview(page);
  await shown.locator('#preview-language').selectOption('de');
  const open = async () => {
    const [tab] = await Promise.all([context.waitForEvent('page'), shown.getByRole('link', { name: 'Open in new tab' }).click()]);
    await tab.waitForLoadState();
    return tab;
  };
  const tab = await open();
  const line = tab.locator('.app-column .app-partner');
  await expect(line).toContainText(name);
  await expect(tab).toHaveURL(/\/intern\/partner\/preview\/\d+\/de\/\?/);
  await tab.reload();
  await expect(line).toContainText(name);
  await tab.close();

  await shown.getByRole('button', { name: 'Mobile' }).click();
  const about = await open();
  await expect(about.locator('.app-partner-about')).toContainText(name);
});


test('the actions stay in sight, and the preview follows the editor', async ({ page }) => {
  test.slow();
  const id = slug(unique('leiste'));
  const name = 'Verein für Schlaganfall und Aphasie Bewältigung Nord';
  const save = page.getByRole('button', { name: 'Save draft' });
  const look = page.getByRole('button', { name: 'Open preview' });
  const tabs = () => page.context().pages().length;
  await signIn(page);
  await page.getByRole('link', { name: 'New partner' }).click();
  await expect(state(page)).toHaveText('Not saved yet');

  // A mistake is named here, and no tab opens for it.
  await look.click();
  await expect(page.getByLabel('Organisation name')).toBeFocused();
  expect(tabs()).toBe(1);

  await page.getByLabel('Organisation name').fill(name);
  await page.getByLabel('Partner ID').fill(id);
  await expect(page.locator('.head h1')).toHaveText(name);
  await expect(state(page)).toHaveText('Unsaved changes');
  // Nor does one stay when the server refuses.
  await page.route('**/intern/api/partners', (route) => (route.request().method() === 'POST' ? route.fulfill({ status: 500, json: { error: 'Broken.' } }) : route.continue()));
  await look.click();
  await expect(page.getByRole('alert')).toHaveText('Broken.');
  await expect.poll(tabs).toBe(1);
  await expect(state(page)).toHaveText('Unsaved changes');
  await page.unroute('**/intern/api/partners');

  const shown = await openPreview(page);
  await expect(page).toHaveURL(/#\/\d+$/);
  await expect(state(page)).toHaveText('Draft saved');
  await expect(page.locator('[role=alert]:visible')).toHaveCount(0);
  await shown.getByRole('button', { name: 'Mobile' }).click();
  await shown.locator('#preview-language').selectOption('de');
  const about = frame(shown).locator('.app-partner-about');
  await expect(about).toContainText(name);

  // From far down in the form: same tab, same view, and the editor stays where it was. Saving alone is enough, too.
  await tab(page, 'Deutsch').click();
  await page.getByLabel('Deutsch', { exact: true }).fill('Hilfe für Gespräche.');
  await page.getByLabel('Show the partner logo').scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  const place = await page.evaluate(() => scrollY);
  expect(place).toBeGreaterThan(200);
  await expect(look).toBeInViewport({ ratio: 1 });
  await look.click();
  await expect(about).toContainText('Hilfe für Gespräche.');
  expect(tabs()).toBe(2);
  expect(await page.evaluate(() => scrollY)).toBe(place);
  await expect(tab(page, 'Deutsch')).toHaveAttribute('aria-selected', 'true');
  await page.locator('#logo').setInputFiles(LOGO);
  await expect(state(page)).toHaveText('Unsaved changes');
  await save.click();
  await expect(about.locator('img')).toHaveAttribute('src', /^data:image\/png/);
  await page.getByRole('button', { name: 'Add Website' }).click();
  await page.getByRole('dialog').getByLabel('URL').fill('https://a.example/');
  await page.getByRole('dialog').getByRole('button', { name: 'Apply' }).click();
  await look.click();
  await expect(about.locator('li a')).toHaveCount(1);

  // What could not be saved is not passed off as the latest.
  await page.route('**/intern/api/partners/*', (route) => (route.request().method() === 'PUT' ? route.abort() : route.continue()));
  await page.getByLabel('Organisation name').fill(`${name} 2`);
  await look.click();
  await expect(page.getByRole('alert')).toContainText('No connection');
  await expect(shown.getByRole('alert')).toContainText('could not be saved');
  await page.unroute('**/intern/api/partners/*');
  await look.click();
  await expect(about).toContainText(`${name} 2`);
  await expect(shown.getByRole('alert')).toHaveCount(0);

  // Back in the editor, a tab is enough.
  // The window can be gone before the click is reported as done; that it closes is what counts.
  await Promise.all([shown.waitForEvent('close'), shown.getByRole('link', { name: 'Back to editing' }).click().catch((e: Error) => { if (!/has been closed/.test(e.message)) throw e; })]);
  // Where new tabs are blocked, a link does it.
  await page.evaluate(() => (window.open = () => null));
  await look.click();
  const [late] = await Promise.all([page.context().waitForEvent('page'), page.getByRole('link', { name: 'Open the preview' }).click()]);
  await expect(late.getByRole('heading', { name: /^Preview: / })).toBeVisible();
  await late.close();

  // No field disappears under the header when it is reached by keyboard, on any width.
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 700 });
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    const last = page.getByLabel('Show the partner logo');
    await last.focus();
    for (let n = 0; n < 24; n++) {
      await page.keyboard.press('Shift+Tab');
      const hidden = await page.evaluate(() => {
        const at = document.activeElement!;
        return !at.closest('.head') && at.id !== 'logo' && at !== document.body && at.getBoundingClientRect().top < document.querySelector('.head')!.getBoundingClientRect().bottom ? at.outerHTML.slice(0, 120) : '';
      });
      expect(hidden, String(width)).toBe('');
    }
    expect(await page.locator('.head').evaluate((e) => e.getBoundingClientRect().height), String(width)).toBeLessThan(190);
  }
});

test('all views share one header, and all of it stays while scrolling', async ({ page }) => {
  await signIn(page);
  const head = page.locator('.head');
  const brand = head.getByRole('link', { name: 'Tap for Words Internal' });
  const key = (await page.getByRole('link', { name: 'Edit Brücke Kommunikation' }).getAttribute('href'))!;
  const views = [
    ['#/', 'Manage partners', null, ['New partner']],
    [key, 'Brücke Kommunikation', 'Partners', ['Save draft', 'Open preview']],
    [`${key}/preview`, 'Preview: Brücke Kommunikation', 'Edit partner', []],
    [`${key}/share`, 'Brücke Kommunikation', 'Partners', []],
  ] as const;
  for (const [width, height] of [[1280, 600], [390, 700], [320, 700]] as const) {
    await page.setViewportSize({ width, height });
    const places = new Set<string>();
    for (const [hash, title, back, actions] of views) {
      await page.evaluate((to) => (location.hash = to), hash);
      const heading = head.getByRole('heading', { name: title, exact: true });
      // The page scrolls to the top after each change of view and then focuses the heading; scrolling earlier would be undone.
      await expect(heading).toBeFocused();
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(head.locator('.head-actions > *')).toHaveText([...actions]);
      await expect(head.locator('#head-back a')).toHaveText(back ? [`‹ ${back}`] : []);
      await page.evaluate(() => {
        document.querySelector('main')!.style.minHeight = '200vh';
        scrollTo(0, document.documentElement.scrollHeight);
      });
      expect(await page.evaluate(() => scrollY)).toBeGreaterThan(200);
      const box = (await head.boundingBox())!;
      expect([box.x, box.y, box.width], hash).toEqual([0, 0, width]);
      for (const part of [brand, heading, ...(back ? [head.locator('#head-back a')] : []), ...actions.map((name) => head.getByText(name, { exact: true }))]) await expect(part).toBeInViewport({ ratio: 1 });
      places.add(JSON.stringify([await brand.boundingBox(), (await heading.boundingBox())!.x]));
      expect(await page.evaluate(() => document.documentElement.scrollWidth), hash).toBe(width);
    }
    expect(places.size, String(width)).toBe(1);
  }
});

test('the empty margin of a logo is cut off, transparent or white, but not white lettering', async ({ page }) => {
  await signIn(page);
  await page.getByRole('link', { name: 'New partner' }).click();
  const mark = '<rect x="100" y="80" width="200" height="40" fill="#17665b"/>';
  const white = '<rect x="50" y="80" width="50" height="40" fill="#fff"/>';
  for (const [inner, ratio] of [[mark, 5], [`<rect width="400" height="200" fill="#fff"/>${mark}`, 5], [white + mark, 6.25]] as const) {
    await page.locator('#logo').setInputFiles({ name: 'x.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200">${inner}</svg>`) });
    await expect.poll(() => page.locator('img.logo').evaluate((i: HTMLImageElement) => Math.round((i.naturalWidth / i.naturalHeight) * 10) / 10)).toBeCloseTo(ratio, 0);
    await expect(page.locator('img.logo')).toHaveJSProperty('naturalWidth', 512);
  }
});

test('mistakes are named at their field, and unsaved work is not lost by accident', async ({ page }) => {
  await signIn(page);
  await page.getByRole('link', { name: 'New partner' }).click();
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByLabel('Organisation name')).toBeFocused();
  await expect(page.getByLabel('Organisation name')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#error-name')).toBeVisible();

  await page.getByLabel('Organisation name').fill('Brücke');
  await page.getByLabel('Partner ID').fill('demo-bruecke');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.locator('#error-id')).toContainText('already taken');

  await page.locator('#logo').setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') });
  await expect(page.locator('#error-logo')).toContainText('cannot be opened as a picture');
  await Promise.all([page.waitForEvent('dialog').then((d) => d.dismiss()), page.getByRole('link', { name: '‹ Partners' }).click()]);
  await expect(page.getByLabel('Organisation name')).toHaveValue('Brücke');
  await Promise.all([page.waitForEvent('dialog').then((d) => d.accept()), page.getByRole('link', { name: '‹ Partners' }).click()]);
  await expect(page.getByRole('heading', { name: 'Manage partners' })).toBeVisible();
});

test('English stands first, and a partner of one country keeps its language', async ({ page }) => {
  await signIn(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.getByRole('link', { name: 'New partner' }).click();
  await expect(page.getByLabel('Language of the app link')).toHaveValue('en');
  await expect(page.locator('#language option').first()).toHaveAttribute('value', 'en');
  await expect(page.getByLabel('English', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: '‹ Partners' }).click();

  await page.getByRole('link', { name: 'Edit Paroles Ensemble' }).click();
  await expect(page.getByLabel('Language of the app link')).toHaveValue('fr');
  await expect(tab(page, 'Français')).toHaveAttribute('aria-selected', 'true');
  // A mistake in a language that is not open is opened and reached.
  await page.getByLabel('Français', { exact: true }).fill('<b>');
  await tab(page, 'Deutsch').click();
  await expect(page.getByLabel('Language of the app link')).toHaveValue('fr');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByLabel('Français', { exact: true })).toBeFocused();
  await expect(page.locator('#error-intro')).toBeVisible();
  await tab(page, 'Deutsch').click();
  await expect(page.locator('#error-intro')).toBeHidden();
  await expect(tab(page, 'Français')).toHaveAccessibleName('FR, Français, text available, needs correction');
  await Promise.all([page.waitForEvent('dialog').then((d) => d.accept()), page.getByRole('link', { name: '‹ Partners' }).click()]);
  await page.getByRole('link', { name: 'Sharing kit: Paroles Ensemble' }).click();
  await expect(page.getByLabel('Language')).toHaveValue('fr');
  await expect(page.locator('#share-address')).toContainText('/fr/?partner=demo-paroles');
});

test('a partner with a German introduction only', async ({ page, browser, baseURL }) => {
  test.slow();
  const name = unique('Verein');
  const text = 'Wir unterstützen Menschen nach einem Schlaganfall und ihre Angehörigen.';
  await signIn(page);
  await fill(page, name);
  await expect(page.getByRole('tab')).toHaveCount(LANGUAGES.length);
  await expect(tab(page, 'English')).toHaveAttribute('aria-selected', 'true');
  await page.getByLabel('Language of the app link').selectOption('de');
  await expect(tab(page, 'English')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText(`0 of ${LANGUAGES.length} languages completed`)).toBeVisible();

  await tab(page, 'Deutsch').click();
  await page.getByLabel('Deutsch', { exact: true }).fill(text);
  await expect(page.getByText(`${text.length} of 160 characters`)).toBeVisible();
  // Spaces alone are no text.
  await tab(page, 'Italiano').click();
  await page.getByLabel('Italiano', { exact: true }).fill('   ');
  await expect(page.getByText(`1 of ${LANGUAGES.length} languages completed`)).toBeVisible();
  await expect(tab(page, 'Italiano')).toHaveAccessibleName('IT, Italiano');

  // By keyboard: one stop for all languages, arrows between them, and the text stays.
  await tab(page, 'English').click();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('tab').last()).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(tab(page, 'English')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(tab(page, 'Deutsch')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Deutsch', { exact: true })).toBeFocused();
  await expect(page.getByLabel('Deutsch', { exact: true })).toHaveValue(text);

  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page).toHaveURL(/#\/\d+$/);
  await page.reload();
  await expect(tab(page, 'Deutsch')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByLabel('Deutsch', { exact: true })).toHaveValue(text);
  await expect(page.getByText(`1 of ${LANGUAGES.length} languages completed`)).toBeVisible();

  const shown = await openPreview(page);
  await shown.getByRole('button', { name: 'Mobile' }).click();
  await expect(frame(shown).locator('.app-partner-about')).toContainText(text);
  await shown.locator('#preview-language').selectOption('en');
  await expect(frame(shown).locator('.app-partner-about')).toContainText(name);
  await expect(frame(shown).locator('.app-partner-about')).not.toContainText(text);
  await shown.getByLabel(/agreed in writing/).check();
  await shown.getByRole('button', { name: 'Publish' }).click();
  await expect(shown.locator('.share-code svg')).toBeVisible();

  const visitor = await browser.newPage({ baseURL });
  await visitor.goto(`/de/help/about/?partner=${slug(name)}`);
  await expect(visitor.locator('.app-partner-about:visible')).toContainText(text);
  for (const base of ['/', '/fr/']) {
    await visitor.goto(`${base}help/about/`);
    await expect(visitor.locator('.app-partner-about:visible')).toContainText(name);
    await expect(visitor.locator('.app-partner-about:visible')).not.toContainText(text);
    await expect(visitor.locator('.app-partner-about:visible [data-app-partner-introduction]')).toBeHidden();
  }
  await visitor.close();

  // Emptied, the language has no version any more.
  await expect(state(page)).toHaveText('Active');
  await page.getByLabel('Deutsch', { exact: true }).fill('');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(state(page)).toHaveText('Active, unpublished changes');
  await expect(page.getByText(`0 of ${LANGUAGES.length} languages completed`)).toBeVisible();
});

test('an existing partner keeps its texts in all languages', async ({ page }) => {
  await signIn(page);
  await page.getByRole('link', { name: 'Edit Brücke Kommunikation' }).click();
  const key = page.url().split('/').pop();
  const draft = () => page.evaluate(async (k) => JSON.stringify((await (await fetch(`/intern/api/partners/${k}`)).json()).draft.introductions), key);
  const before = await draft();
  const filled = Object.keys(JSON.parse(before)).length;
  expect(filled).toBeGreaterThan(1);
  await expect(page.getByText(`${filled} of ${LANGUAGES.length} languages completed`)).toBeVisible();
  for (const one of await page.getByRole('tab').all()) await one.click();
  await Promise.all([page.waitForResponse((r) => r.request().method() === 'PUT' && r.ok()), page.getByRole('button', { name: 'Save draft' }).click()]);
  await expect(state(page)).toHaveText('Active');
  expect(JSON.parse(await draft())).toEqual(JSON.parse(before));
});

test('links of the organisation: entered, sorted, looked at, published, and gone again', async ({ page, browser, baseURL }) => {
  test.slow();
  const name = unique('Linkverein');
  const dialog = page.getByRole('dialog');
  const button = (text: string) => page.getByRole('button', { name: text, exact: true });
  const apply = dialog.getByRole('button', { name: 'Apply' });
  const add = button('+ Add link');
  const rows = page.locator('.link-rows').nth(1).locator('li');
  await signIn(page);
  await fill(page, name);
  await expect(page.getByText('0 of 5', { exact: true })).toBeVisible();
  await expect(page.getByText('Not set')).toHaveCount(3);

  // One address, by keyboard. A wrong one is named at once, and the dialog gives the focus back.
  await button('Add Website').focus();
  await page.keyboard.press('Enter');
  await expect(dialog.getByRole('heading')).toHaveText('Website');
  await expect(dialog.getByRole('tab')).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Remove link' })).toHaveCount(0);
  await expect(dialog.getByLabel('URL')).toBeFocused();
  await page.keyboard.type('http://a.example');
  await page.keyboard.press('Enter');
  await expect(dialog.getByLabel('URL')).toHaveAttribute('aria-invalid', 'true');
  await expect(dialog.getByText(/starts with https/)).toBeVisible();
  await dialog.getByLabel('URL').fill('https://a.example/');
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(button('Edit Website')).toBeFocused();

  for (const [path, label, de] of [['gruppen', 'Groups', 'Gruppen'], ['beratung', 'Beratung', '']] as const) {
    await add.click();
    await dialog.getByLabel('URL').fill(`https://a.example/${path}`);
    await dialog.getByLabel('Label', { exact: true }).fill(label);
    await expect(dialog.getByRole('tab').first()).toBeHidden();
    if (de) {
      await dialog.getByText('Different labels by language').click();
      await tab(dialog, 'Deutsch').click();
      await dialog.getByLabel('Label: Deutsch').fill(de);
      await tab(dialog, 'English').click();
      await expect(dialog.getByLabel('Label: English')).toHaveValue('');
      await tab(dialog, 'Deutsch').click();
      await expect(dialog.getByLabel('Label: Deutsch')).toHaveValue(de);
    }
    await apply.click();
    await expect(add).toBeFocused();
  }
  await expect(rows).toHaveText([/Groups.*a\.example\/gruppen/, /Beratung.*a\.example\/beratung/]);
  await expect(page.getByRole('tab')).toHaveCount(LANGUAGES.length);

  // At the end of the list the other arrow takes over.
  await button('Move Beratung up').focus();
  await page.keyboard.press('Enter');
  await expect(rows).toHaveText([/Beratung/, /Groups/]);
  await expect(button('Move Beratung down')).toBeFocused();

  // A label is needed; a mistake in a language that is not open is opened.
  await add.click();
  await dialog.getByLabel('URL').fill('https://a.example/x');
  await apply.click();
  await expect(dialog.getByText(/^Please enter a label of up to/)).toBeVisible();
  await expect(dialog.getByLabel('Label', { exact: true })).toBeFocused();
  await dialog.getByLabel('Label', { exact: true }).fill('Groupes');
  await dialog.getByText('Different labels by language').click();
  await tab(dialog, 'Français').click();
  await dialog.getByLabel('Label: Français').fill('<b>');
  await tab(dialog, 'Deutsch').click();
  await apply.click();
  await expect(dialog.getByLabel('Label: Français')).toBeFocused();
  await dialog.getByLabel('Label: Français').fill('');
  await apply.click();
  for (let n = 4; n <= 5; n++) {
    await add.click();
    await dialog.getByLabel('URL').fill('https://a.example/y');
    await dialog.getByLabel('Label', { exact: true }).fill(`More ${n}`);
    await apply.click();
  }
  await expect(add).toBeDisabled();
  await expect(button('Edit More 5')).toBeFocused();
  for (const text of ['More 5', 'More 4', 'Groupes']) {
    await button(`Edit ${text}`).click();
    await dialog.getByRole('button', { name: 'Remove link' }).click();
  }
  await expect(button('Edit Groups')).toBeFocused();
  await expect(page.getByText('2 of 5', { exact: true })).toBeVisible();

  await button('Save draft').click();
  await expect(state(page)).toHaveText('Draft saved');
  await expect(page).toHaveURL(/#\/\d+$/);

  // Nothing of a dialog that was left stays, and the form counts as unchanged.
  for (const leave of ['Cancel', 'Escape']) {
    await button('Edit Groups').click();
    await dialog.getByLabel('URL').fill('https://b.example/');
    await dialog.getByLabel('Label', { exact: true }).fill('Other');
    await (leave === 'Cancel' ? dialog.getByRole('button', { name: leave }).click() : page.keyboard.press(leave));
    await expect(button('Edit Groups')).toBeFocused();
  }
  await page.reload();
  await expect(rows).toHaveText([/Beratung.*a\.example\/beratung/, /Groups.*a\.example\/gruppen/]);
  await button('Edit Groups').click();
  await expect(tab(dialog, 'Deutsch')).toHaveAccessibleName('DE, Deutsch, text available');
  await dialog.getByRole('button', { name: 'Cancel' }).click();

  // What only the server refuses stands at its link.
  await page.route('**/intern/api/partners/*', (route) => (route.request().method() === 'PUT' ? route.fulfill({ status: 422, json: { error: 'Please check.', problems: [{ field: 'linkUrl', index: 1, text: 'Not this one.' }] } }) : route.continue()));
  await button('Save draft').click();
  await expect(rows.nth(1)).toContainText('Not this one.');
  await expect(button('Edit Groups')).toBeFocused();
  await page.unroute('**/intern/api/partners/*');
  await button('Edit Groups').click();
  await expect(dialog.getByText('Not this one.')).toBeVisible();
  await apply.click();
  await expect(rows.nth(1)).not.toContainText('Not this one.');

  const shown = await openPreview(page);
  await shown.getByRole('button', { name: 'Mobile' }).click();
  await shown.locator('#preview-language').selectOption('de');
  await expect(frame(shown).locator('.app-partner-about li a')).toHaveText([/^\s*Website der Organisation/, /^\s*Beratung/, /^\s*Gruppen/]);
  await shown.locator('#preview-language').selectOption('en');
  await expect(frame(shown).locator('.app-partner-about li a')).toHaveText([/^\s*Organisation website/, /^\s*Beratung/, /^\s*Groups/]);
  await shown.getByLabel(/agreed in writing/).check();
  await shown.getByRole('button', { name: 'Publish' }).click();
  await expect(shown.locator('.share-code svg')).toBeVisible();

  const visitor = await browser.newPage({ baseURL });
  await visitor.goto(`/de/help/about/?partner=${slug(name)}`);
  await expect(visitor.locator('.app-partner-about li a')).toHaveCount(3);

  // A change stays a draft until it is published.
  await expect(state(page)).toHaveText('Active');
  await button('Edit Beratung').click();
  await dialog.getByRole('button', { name: 'Remove link' }).click();
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(state(page)).toHaveText('Active, unpublished changes');
  await visitor.evaluate(() => localStorage.removeItem('tfw-partner'));
  await visitor.goto(`/de/help/about/?partner=${slug(name)}`);
  await expect(visitor.locator('.app-partner-about li a')).toHaveCount(3);
  await visitor.close();
});

test('two windows do not overwrite each other', async ({ page, context }) => {
  const name = unique('Zwei');
  await signIn(page);
  await fill(page, name);
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page).toHaveURL(/#\/\d+$/);
  await expect(page.getByRole('heading', { name })).toBeVisible();
  const second = await context.newPage();
  await second.goto(page.url());
  await second.getByLabel('Organisation name').fill(`${name} b`);
  await second.getByRole('button', { name: 'Save draft' }).click();
  await expect(state(second)).toHaveText('Draft saved');
  await page.getByLabel('Organisation name').fill(`${name} a`);
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByRole('alert')).toContainText('changed in another window');
});

test('the page to print is one sheet with a readable code', async ({ page, baseURL }) => {
  const name = unique('Print');
  await page.addInitScript(() => (window.print = () => undefined));
  await publish(page, name);
  for (const language of LANGUAGES) {
    await page.getByLabel('Language').selectOption(language);
    const short = `${baseURL}${APP_BASES[language]}?partner=${slug(name)}`;
    await expect(page.locator('#share-address')).toContainText(short);
    await page.getByRole('button', { name: 'Open: Printable sharing sheet' }).click();
    await expect(page.locator('.handout')).toHaveAttribute('lang', language);
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.handout')).toContainText(name);
    await expect(page.locator('.handout-code > span')).toHaveText(short.replace('http://', ''));
    const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1');
    expect(pdf.match(/\/Type\s*\/Page\b(?!s)/g), language).toHaveLength(1);
    const { data, info } = await sharp(await page.locator('.handout-code svg').screenshot()).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    expect(jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data).toBe(`${short}&utm_source=partner&utm_medium=print&utm_campaign=distribution`);
    await page.emulateMedia({ media: null });
  }
});

test('the kit as one file works without the administration', async ({ page, browser, baseURL }) => {
  await signIn(page);
  await page.getByRole('link', { name: 'Sharing kit: Brücke Kommunikation' }).click();
  await page.getByLabel('Language').selectOption('uk');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download sharing kit' }).click()]);
  expect(download.suggestedFilename()).toBe('preview-tap-for-words-demo-bruecke-uk-sharing-kit.zip');
  const files = unzipSync(readFileSync(await download.path()));
  const text = (name: string) => strFromU8(files[name]!);
  expect(text('README.txt')).toContain('PREVIEW');
  for (const [name, path] of [['qr-code.png', ''], ['qr-code-communication-board.png', 'boards/hospital/']] as const) {
    const { data, info } = await sharp(files[name]).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    expect(jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data).toBe(`${baseURL}/uk/${path}?partner=demo-bruecke&utm_source=partner&utm_medium=print&utm_campaign=distribution`);
  }
  const outside = await browser.newPage();
  const asked: string[] = [];
  outside.on('request', (r) => /^(https?|file):/.test(r.url()) && asked.push(r.url()));
  await outside.setContent(text('sharing-sheet.html'));
  await expect(outside.locator('.handout h1')).toBeVisible();
  expect(await outside.locator('img').evaluateAll((all) => all.every((i) => (i as HTMLImageElement).naturalWidth > 0))).toBe(true);
  expect((await outside.pdf({ preferCSSPageSize: true })).toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g)).toHaveLength(1);
  expect(asked).toEqual([]);
  await outside.close();
});

test('works by keyboard, fits from 320 px, and every target is large enough', async ({ page }) => {
  await signIn(page);
  await page.getByRole('link', { name: 'Edit Brücke Kommunikation' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Organisation name')).toBeVisible();
  const key = page.url().match(/#\/(\d+)/)![1];
  for (const width of [320, 390, 768, 1280])
    for (const path of ['', 'new', key, `${key}/preview`, `${key}/share`]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/intern/partner/#/${path}`);
      await page.reload();
      await expect(page.locator('h1')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width} ${path}`).toBeLessThanOrEqual(width);
      const small = await page.evaluate(() => [...document.querySelectorAll('main :is(button, .button, select, input[type=text], textarea)')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().height < 44).map((e) => e.textContent));
      expect(small, `${width} ${path}`).toEqual([]);
      const unnamed = await page.evaluate(() => [...document.querySelectorAll<HTMLInputElement>('main :is(input, select, textarea)')].filter((e) => !e.labels?.length && !e.ariaLabel).map((e) => e.id));
      expect(unnamed).toEqual([]);
      for (const closed of await page.locator('details:not([open]) > summary').all()) await closed.click();
      if (path === key && width >= 390) expect(await page.locator('.link-rows li').evaluateAll((all) => all.every((li) => li.querySelector('.button')!.getBoundingClientRect().left > li.querySelector('.link-words')!.getBoundingClientRect().left)), `${width}: one row each`).toBe(true);
      if (path === key) await page.getByRole('button', { name: 'Edit Support services' }).or(page.getByRole('button', { name: 'Edit Beratungsangebote' })).click();
      if (width > 320) continue;
      await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
      const wide = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().right)} ${e.children.length ? '' : e.textContent}`));
      expect(wide, `${width} ${path}, text 200 %`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width} ${path}, text 200 %`).toBeLessThanOrEqual(width);
    }
});

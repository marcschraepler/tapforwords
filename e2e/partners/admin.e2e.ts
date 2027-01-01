/** The internal administration from the first draft to the end of a partner (docs/partners/management.md). */
import jsQR from 'jsqr';
import sharp from 'sharp';
import type { Page } from '@playwright/test';
import { test as base, expect, offlineReady } from '../helpers';
import { partnerPort } from '../ports';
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

async function signIn(page: Page) {
  await page.goto('/__access');
  await expect(page.getByRole('heading', { name: 'Partner verwalten' })).toBeVisible();
}
async function fill(page: Page, name: string) {
  await page.getByRole('link', { name: 'Neuer Partner' }).click();
  await page.getByLabel('Organisationsname').fill(name);
  await expect(page.getByLabel('Partner-ID')).toHaveValue(slug(name));
  await page.locator('#logo').setInputFiles(LOGO);
  await expect(page.locator('img.logo')).toHaveAttribute('src', /^data:image\/png/);
}
async function publish(page: Page, name: string) {
  await signIn(page);
  await fill(page, name);
  await page.getByRole('button', { name: 'Vorschau öffnen' }).click();
  await page.getByRole('button', { name: 'Veröffentlichen' }).click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
  await expect(page.locator('#international .share-code svg')).toBeVisible();
}

test('from the first draft to the end, without a build', async ({ page, browser, request, baseURL }) => {
  test.slow();
  const name = unique('Netzwerk');
  const id = slug(name);
  await signIn(page);
  await fill(page, name);
  await page.getByLabel('English', { exact: true }).fill('Help with conversations.');
  await expect(page.getByLabel('Weitere Sprache')).toBeHidden();
  await page.getByText('Übersetzungen: noch keine').click();
  await page.getByLabel('Weitere Sprache').selectOption('de');
  await page.getByLabel('Deutsch', { exact: true }).fill('Hilfen für Gespräche.');
  await page.getByLabel('Weitere Sprache').selectOption('fr');
  await page.getByLabel('Français', { exact: true }).fill('Des aides pour parler.');
  await page.getByLabel('Öffentliche Kommunikationstafel').selectOption('hospital');
  await page.getByRole('button', { name: 'Entwurf speichern' }).click();
  await expect(page.getByText('Entwurf gespeichert.')).toBeVisible();
  await expect(page).toHaveURL(/#\/\d+$/);

  // Nobody sees a draft, neither through the interface nor through the link.
  expect((await request.get(`/api/partner/${id}`)).status()).toBe(404);
  const visitor = await browser.newPage({ baseURL, viewport: { width: 1280, height: 900 } });
  await visitor.goto(`/de/?partner=${id}`);
  await expect(visitor.locator('.app-column')).toBeVisible();
  await expect(notice(visitor)).toHaveCount(0);

  await page.getByRole('button', { name: 'Vorschau öffnen' }).click();
  await expect(frame(page).locator('.app-column .app-partner')).toContainText(name);
  await page.getByRole('button', { name: 'Mobil' }).click();
  await expect(frame(page).locator('.app-partner-about')).toContainText('Help with conversations.');
  await page.getByLabel('Sprache').selectOption('de');
  await expect(frame(page).locator('.app-partner-about')).toContainText('Hilfen für Gespräche.');
  await page.getByLabel('Sprache').selectOption('fr');
  await expect(frame(page).locator('.app-partner-about')).toContainText('Des aides pour parler.');
  await page.getByLabel('Sprache').selectOption('it');
  await expect(frame(page).locator('.app-partner-about')).toContainText(PARTNER_TEXTS.it.independent);
  await page.getByLabel('Sprache').selectOption('de');
  await page.getByRole('button', { name: 'Druck' }).click();
  await expect(frame(page).locator('.board-sheet .app-partner')).toContainText(name);
  await expect(frame(page).locator('.app-column')).toBeHidden();
  await page.getByRole('button', { name: 'Veröffentlichen' }).click();

  // One link for every country: it leads on to the language of the device and takes the partner along.
  const worldwide = `${baseURL}/?partner=${id}`;
  await expect(page.locator('#international .address')).toContainText(worldwide);
  await expect(page.locator('#international .share-code svg')).toHaveAttribute('aria-label', `QR-Code: ${worldwide}`);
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

  const link = `${baseURL}/de/?partner=${id}`;
  await page.getByLabel('Sprache').selectOption('de');
  await expect(page.locator('#single .address').first()).toContainText(link);
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#single').getByRole('link', { name: 'QR-Code herunterladen' }).click()]);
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

  // A change stays a draft until it is published.
  await page.getByRole('link', { name: 'Bearbeiten' }).click();
  await expect(page.getByLabel('Partner-ID')).toHaveAttribute('readonly');
  await page.getByLabel('Organisationsname').fill(`${name} neu`);
  await page.getByRole('button', { name: 'Vorschau öffnen' }).click();
  await expect(frame(page).locator('.app-column .app-partner')).toContainText(`${name} neu`);
  expect((await (await request.get(`/api/partner/${id}`)).json()).name).toBe(name);
  await page.getByRole('button', { name: 'Änderungen veröffentlichen' }).click();
  await expect(page.getByRole('heading', { name: `${name} neu` })).toBeVisible();
  await visitor.goto(link);
  await expect(notice(visitor)).toContainText(`${name} neu`);

  await page.getByRole('button', { name: 'Partner deaktivieren' }).click();
  await page.getByRole('button', { name: 'Abbrechen' }).click();
  expect((await request.get(`/api/partner/${id}`)).status()).toBe(200);
  await page.getByRole('button', { name: 'Partner deaktivieren' }).click();
  await page.getByRole('button', { name: 'Deaktivieren', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Partner verwalten' })).toBeVisible();
  await visitor.goto(link);
  await expect(notice(visitor)).toHaveCount(0);
  await expect.poll(() => visitor.evaluate(() => localStorage.getItem('tfw-partner'))).toBeNull();
  await visitor.close();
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
  await page.getByRole('link', { name: 'Brücke Kommunikation bearbeiten' }).click();
  await page.getByRole('button', { name: 'Vorschau öffnen' }).click();
  await expect(frame(page).locator('.app-column .app-partner')).toContainText('Brücke');
  await page.getByRole('button', { name: 'Mobil' }).click();
  await frame(page).getByRole('button', { name: PARTNER_TEXTS.de.remove }).click();
  await expect(frame(page).locator('.app-partner-about')).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))).toBe(before);
  await page.goto('/de/');
  await expect(notice(page)).toContainText('Paroles');
});

test('mistakes are named at their field, and unsaved work is not lost by accident', async ({ page }) => {
  await signIn(page);
  await page.getByRole('link', { name: 'Neuer Partner' }).click();
  await page.getByRole('button', { name: 'Entwurf speichern' }).click();
  await expect(page.getByLabel('Organisationsname')).toBeFocused();
  await expect(page.getByLabel('Organisationsname')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#error-name')).toBeVisible();

  await page.getByLabel('Organisationsname').fill('Brücke');
  await page.getByLabel('Partner-ID').fill('demo-bruecke');
  await page.getByRole('button', { name: 'Entwurf speichern' }).click();
  await expect(page.locator('#error-id')).toContainText('schon vergeben');

  await page.locator('#logo').setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') });
  await expect(page.locator('#error-logo')).toContainText('nicht als Bild');
  await Promise.all([page.waitForEvent('dialog').then((d) => d.dismiss()), page.getByRole('link', { name: '‹ Partner' }).click()]);
  await expect(page.getByLabel('Organisationsname')).toHaveValue('Brücke');
  await Promise.all([page.waitForEvent('dialog').then((d) => d.accept()), page.getByRole('link', { name: '‹ Partner' }).click()]);
  await expect(page.getByRole('heading', { name: 'Partner verwalten' })).toBeVisible();
});

test('English stands first, and a partner of one country keeps its language', async ({ page }) => {
  await signIn(page);
  await page.getByRole('link', { name: 'Neuer Partner' }).click();
  await expect(page.getByLabel('Link für die Weitergabe')).toHaveValue('en');
  await expect(page.locator('#language option').first()).toHaveAttribute('value', 'en');
  await expect(page.getByLabel('English', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: '‹ Partner' }).click();

  await page.getByRole('link', { name: 'Paroles Ensemble bearbeiten' }).click();
  await expect(page.getByLabel('Link für die Weitergabe')).toHaveValue('fr');
  // A mistake in a closed translation is opened and reached.
  await page.locator('summary').click();
  await page.getByLabel('Français', { exact: true }).fill('<b>');
  await page.locator('summary').click();
  await expect(page.getByLabel('Français', { exact: true })).toBeHidden();
  await page.getByRole('button', { name: 'Entwurf speichern' }).click();
  await expect(page.getByLabel('Français', { exact: true })).toBeFocused();
  await expect(page.locator('#error-introductions-fr')).toBeVisible();
  await Promise.all([page.waitForEvent('dialog').then((d) => d.accept()), page.getByRole('link', { name: '‹ Partner' }).click()]);
  await page.getByRole('link', { name: 'Weitergabe: Paroles Ensemble' }).click();
  await expect(page.locator('main section').first()).toHaveAttribute('id', 'single');
  await expect(page.locator('#single .address').first()).toContainText('/fr/?partner=demo-paroles');
});

test('two windows do not overwrite each other', async ({ page, context }) => {
  const name = unique('Zwei');
  await signIn(page);
  await fill(page, name);
  await page.getByRole('button', { name: 'Entwurf speichern' }).click();
  await expect(page).toHaveURL(/#\/\d+$/);
  await expect(page.getByRole('heading', { name: 'Partner bearbeiten' })).toBeVisible();
  const second = await context.newPage();
  await second.goto(page.url());
  await second.getByLabel('Organisationsname').fill(`${name} b`);
  await second.getByRole('button', { name: 'Entwurf speichern' }).click();
  await expect(second.getByText('Entwurf gespeichert.')).toBeVisible();
  await page.getByLabel('Organisationsname').fill(`${name} a`);
  await page.getByRole('button', { name: 'Entwurf speichern' }).click();
  await expect(page.getByRole('alert')).toContainText('in einem anderen Fenster geändert');
});

test('the page to print is one sheet with a readable code', async ({ page, baseURL }) => {
  const name = unique('Druck');
  await page.addInitScript(() => (window.print = () => undefined));
  await publish(page, name);
  for (const language of ['en', 'de', 'fr', 'es', 'pt']) {
    await page.getByLabel('Sprache').selectOption(language);
    const link = `${baseURL}${language === 'en' ? '/' : `/${language}/`}?partner=${slug(name)}`;
    await expect(page.locator(`#${language === 'en' ? 'international' : 'single'} .share-code svg`)).toHaveAttribute('aria-label', `QR-Code: ${link}`);
    await expect(page.locator('#single .share-code')).toHaveCount(language === 'en' ? 0 : 1);
    await page.getByRole('button', { name: 'Druckvorlage öffnen' }).click();
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.handout')).toContainText(name);
    await expect(page.locator('.handout-code span')).toHaveText(link);
    const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1');
    expect(pdf.match(/\/Type\s*\/Page\b(?!s)/g), language).toHaveLength(1);
    const { data, info } = await sharp(await page.locator('.handout-code svg').screenshot()).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    expect(jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data).toBe(link);
    await page.emulateMedia({ media: null });
  }
  await page.getByLabel('Sprache').selectOption('pl');
  await expect(page.getByRole('button', { name: 'Druckvorlage öffnen' })).toHaveCount(0);
});

test('works by keyboard, fits from 320 px, and every target is large enough', async ({ page }) => {
  await signIn(page);
  await page.getByRole('link', { name: 'Brücke Kommunikation bearbeiten' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Organisationsname')).toBeVisible();
  const key = page.url().match(/#\/(\d+)/)![1];
  for (const width of [320, 390, 768, 1280])
    for (const path of ['', 'neu', key, `${key}/vorschau`, `${key}/weitergabe`]) {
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
      if (width > 320) continue;
      await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
      const wide = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().right)} ${e.children.length ? '' : e.textContent}`));
      expect(wide, `${width} ${path}, text 200 %`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width} ${path}, text 200 %`).toBeLessThanOrEqual(width);
    }
});

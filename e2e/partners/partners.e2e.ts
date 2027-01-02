/** What visitors see of a partner (docs/partners/profiles.md), with the real functions and a database: `npm run build` first. */
import jsQR from 'jsqr';
import sharp from 'sharp';
import type { Locator, Page } from '@playwright/test';
import { test as base, expect, offlineReady } from '../helpers';
import { partnerPort } from '../ports';
import { LANGUAGES, APP_BASES } from '../../src/lib/bases';
import { PARTNER_TEXTS } from '../../src/lib/partner-texts';
import { homeCapabilities, PUBLIC_TEXTS } from '../../src/lib/public-texts';
import { siteTexts } from '../../src/lib/site-shell';
import { STORY_TEXTS } from '../../src/lib/story-texts';
import { WEB_TEXTS } from '../../src/lib/web-texts';

const test = base.extend({
  // eslint-disable-next-line no-empty-pattern
  baseURL: async ({}, use, info) => use(`http://localhost:${partnerPort(info.parallelIndex)}`),
});

// The column beside the phone frame needs a computer's width.
test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });

const notice = (page: Page) => page.locator('.app-partner-about:visible, .app-column .app-partner:visible');
const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tfw-partner') ?? 'null')?.profile.id ?? null);
const everythingElse = (page: Page) => page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => k !== 'tfw-partner').sort()));

async function decoded(code: Locator): Promise<string | undefined> {
  const { data, info } = await sharp(await code.screenshot()).resize({ width: 600 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data;
}

test('a link shows name, logo and mark of the partner, and the neutral app has none of it', async ({ page, baseURL }) => {
  const asked: string[] = [];
  page.on('request', (r) => /^\/(?!_astro\/).*partner/.test(new URL(r.url()).pathname) && asked.push(r.url()));
  await page.goto('/de/');
  await expect(page.locator('.app-column')).toBeVisible();
  await expect(notice(page)).toHaveCount(0);
  expect(asked).toEqual([]);

  await page.goto('/de/?utm_source=x&partner=demo-bruecke#top');
  await expect(notice(page)).toContainText('Brücke Kommunikation');
  await expect(notice(page)).toContainText(`${PARTNER_TEXTS.de.by} · ${PARTNER_TEXTS.de.example}`);
  await expect.poll(() => notice(page).locator('img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  await expect(page).toHaveURL(`${baseURL}/de/?utm_source=x#top`);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://tapforwords.app/de/');
});

test('stays on the way through the app, in another language, after going back and after a reload', async ({ page }) => {
  await page.goto('/de/?partner=demo-bruecke');
  await notice(page).getByRole('link', { name: /^Mehr dazu/ }).click();
  await expect(page).toHaveURL(/\/de\/help\/about\//);
  await expect(page.locator('.app-partner-about:visible')).toContainText('Kommunikationshilfen für den Alltag entdecken.');
  await page.goBack();
  await expect(page).toHaveURL(/\/de\/$/);
  await expect(page.locator('.app-partner-about:visible')).toHaveCount(0);
  await expect(notice(page)).toContainText('Brücke');
  await page.goto('/fr/help/about/');
  await expect(page.locator('.app-partner-about:visible')).toContainText('Découvrir des aides');
  await page.reload();
  await expect(page.locator('.app-partner-about:visible')).toHaveCount(1);
  // No introduction in Italian: left out, not shown in another language.
  await page.goto('/it/help/about/');
  await expect(page.locator('.app-partner-about:visible')).toContainText(PARTNER_TEXTS.it.independent);
  await expect(page.locator('.app-partner-about:visible')).not.toContainText(/Alltag|quotidien|everyday/);
});

test('link and codes lead to the same page with the partner, and are neutral again afterwards', async ({ page, baseURL }) => {
  await page.goto('/de/boards/hospital/');
  const code = page.locator('.app-column [data-app-qr]');
  const copy = page.locator('.app-column [data-app-copy]');
  const neutral = [await code.innerHTML(), await copy.getAttribute('data-app-copy')];
  await page.goto('/de/boards/hospital/?partner=demo-bruecke');
  await expect.poll(() => code.innerHTML()).not.toBe(neutral[0]);
  const target = `${baseURL}/de/boards/hospital/?partner=demo-bruecke`;
  expect(await decoded(code)).toBe(target);
  await expect(copy).toHaveAttribute('data-app-copy', target);

  await page.emulateMedia({ media: 'print' });
  const sheet = page.locator('[data-app-board-sheet]');
  await expect(sheet.locator('.app-partner:visible')).toContainText('Brücke Kommunikation');
  expect(await decoded(sheet.locator('[data-app-qr]'))).toBe(target);
  await page.emulateMedia({ media: null });

  await page.goto('/de/boards/hospital/?partner=none');
  await expect(notice(page)).toHaveCount(0);
  expect([await code.innerHTML(), await copy.getAttribute('data-app-copy')]).toEqual(neutral);
});

test('beside the start page the partner stands above the headline, goes along with code and link, and the introduction leaves the column bright', async ({ page, baseURL }) => {
  await page.goto('/build.json');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/de/?partner=demo-bruecke');
  await expect(notice(page)).toContainText('Brücke Kommunikation');
  const column = page.locator('.app-column');
  expect((await notice(page).boundingBox())!.y).toBeLessThan((await column.locator('.app-column-title').boundingBox())!.y);
  await expect(column.locator('.app-column-capabilities li')).toHaveText(homeCapabilities('de', true));
  await expect(column.locator('.app-column-professionals')).toBeHidden();
  const code = new URL((await decoded(column.locator('[data-app-qr]')))!);
  expect([code.origin + code.pathname, code.searchParams.get('partner')]).toEqual([`${baseURL}/de/`, 'demo-bruecke']);
  await expect(column.locator('[data-app-copy]')).toHaveAttribute('data-app-copy', /\/de\/\?partner=demo-bruecke$/);
  // The line of the partner pushes nothing out of a common laptop window.
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(column.locator('.app-column-code')).toBeInViewport({ ratio: 1 });
  // As without a partner: neither the visit nor “Try it” opens the introduction, its link does.
  const intro = page.locator('[data-app-firstuse]');
  await expect(intro).toBeHidden();
  await page.locator('.app-site-try').click();
  await expect(page.locator('[data-app-root]')).toBeFocused();
  await expect(intro).toBeHidden();
  const link = column.locator('[data-app-firstuse-open]');
  for (let time = 0; time < 2; time++) {
    await link.click();
    await expect(intro).toBeVisible();
    await expect(intro).not.toContainText('Brücke');
    await page.keyboard.press('Escape');
    await expect(link).toBeFocused();
  }
  await page.mouse.move(0, 0);
  await link.blur();
  const before = await column.screenshot();
  await link.evaluate((b: HTMLElement) => b.click());
  await expect(intro).toBeVisible();
  expect((await column.screenshot()).equals(before)).toBe(true);
});

test.describe('introduction on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('a partner neither holds it back nor brings it again', async ({ page }) => {
    await page.goto('/build.json');
    await page.evaluate(() => localStorage.clear());
    await page.goto('/de/?partner=demo-bruecke');
    const intro = page.locator('[data-app-firstuse]');
    await expect(intro).toBeVisible();
    await expect.poll(() => stored(page)).toBe('demo-bruecke');
    await page.locator('[data-app-firstuse-start]').click();
    await expect(intro).toBeHidden();
    for (const address of ['/de/', '/de/?partner=demo-paroles', '/de/?partner=none']) {
      await page.goto(address);
      await expect(page.locator('[data-app-start] .app-tile').first()).toBeVisible();
      await page.waitForTimeout(300);
      await expect(intro, address).toBeHidden();
    }
  });
});

test('the printed board stays on one page and nothing leaves it', async ({ page }) => {
  for (const address of ['/de/boards/hospital/?partner=demo-bruecke', '/ru/boards/home/?partner=demo-paroles', '/fr/boards/travel/']) {
    await page.goto(address);
    await expect(page.locator('.app-column .app-partner:visible')).toHaveCount(1);
    await page.emulateMedia({ media: 'print' });
    const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1');
    expect(pdf.match(/\/Type\s*\/Page\b(?!s)/g), address).toHaveLength(1);
    await page.emulateMedia({ media: null });
  }
});

test('the button prints the board', async ({ page }) => {
  await page.addInitScript(() => Object.assign(window, { printed: 0, print: () => (window as unknown as { printed: number }).printed++ }));
  await page.goto('/de/boards/hospital/?partner=demo-bruecke');
  await page.getByRole('button', { name: PARTNER_TEXTS.de.print }).click();
  expect(await page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);
});

test('removing it by keyboard says so, keeps everything else, and nothing brings it back', async ({ page }) => {
  await page.goto('/de/help/about/');
  const before = await everythingElse(page);
  await page.goto('/de/help/about/?partner=demo-bruecke');
  await expect(page.locator('.app-partner-about:visible')).toHaveCount(1);
  expect(await everythingElse(page)).toBe(before);
  await page.getByRole('button', { name: PARTNER_TEXTS.de.remove }).press('Enter');
  await expect(page.locator('[data-app-partner-status]')).toBeFocused();
  await expect(page.locator('[data-app-partner-status]')).toHaveText(PARTNER_TEXTS.de.removed);
  await expect(notice(page)).toHaveCount(0);
  expect(await stored(page)).toBeNull();
  expect(await everythingElse(page)).toBe(before);
  await page.reload();
  await page.goBack();
  await expect(notice(page)).toHaveCount(0);
});

test('an invalid link is neutral for this visit and leaves the stored partner alone', async ({ page }) => {
  await page.goto('/de/?partner=demo-bruecke');
  await expect(notice(page)).toHaveCount(1);
  for (const value of ['', 'unknown', '%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E', 'demo-bruecke&partner=demo-paroles']) {
    await page.goto(`/de/?partner=${value}`);
    await expect(page.locator('.app-column')).toBeVisible();
    await expect(notice(page), value).toHaveCount(0);
    expect(await stored(page)).toBe('demo-bruecke');
  }
});

test('two windows agree', async ({ page, context }) => {
  await page.goto('/de/?partner=demo-bruecke');
  const second = await context.newPage();
  await second.goto('/de/?partner=demo-paroles');
  await expect(notice(page)).toContainText('Paroles Ensemble');
  await second.goto('/de/?partner=none');
  await expect(notice(page)).toHaveCount(0);
});

test('works without storage', async ({ page }) => {
  await page.addInitScript(() => {
    for (const name of ['getItem', 'setItem', 'removeItem'] as const) Storage.prototype[name] = () => { throw new DOMException('blocked', 'SecurityError'); };
  });
  await page.goto('/de/help/about/?partner=demo-bruecke');
  await expect(page.locator('.app-partner-about:visible')).toContainText('Brücke');
  await page.getByRole('button', { name: PARTNER_TEXTS.de.remove }).click();
  await expect(notice(page)).toHaveCount(0);
});

test('offline, the notice and its logo are there', async ({ page, request }) => {
  await page.goto('/de/?partner=demo-bruecke');
  await expect(notice(page)).toHaveCount(1);
  await offlineReady(page);
  await request.post('/__stoerung', { data: { aus: true } });
  await page.goto('/de/help/about/');
  await expect.poll(() => page.locator('.app-partner-about:visible img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
});

test('beside the phone frame it is a box on the start page and no higher than the logo elsewhere, and without links it leads nowhere but to “About the app”', async ({ page }) => {
  for (const id of ['demo-bruecke', 'demo-paroles']) {
    await page.goto(`/de/?partner=${id}`);
    await expect(notice(page)).toHaveCount(1);
    const box = (await notice(page).boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(88);
    expect(box.height).toBeLessThanOrEqual(100);
    expect(Math.round(box.width)).toBe(Math.round((await page.locator('.app-column').boundingBox())!.width));
    await expect(notice(page)).toHaveCSS('border-top-style', 'solid');
    if (id !== 'demo-bruecke') for (const link of await page.locator('.app-column [data-app-partner-website]').all()) await expect(link).not.toHaveAttribute('href');
    await page.goto('/de/write/');
    await expect(notice(page)).toHaveCount(1);
    expect((await notice(page).boundingBox())!.height).toBeLessThanOrEqual(57);
    await expect(notice(page)).toHaveCSS('border-top-width', '0px');
    await page.goto('/de/help/about/');
    await expect(page.locator('.app-partner-about:visible')).toContainText(PARTNER_TEXTS.de.demo);
    if (id === 'demo-bruecke') continue;
    await expect(page.locator('.app-partner-about a[href], .app-partner-about :is(ul, .app-partner-legal):visible')).toHaveCount(0);
    await expect(page.locator('.app-column [data-app-partner-website]')).not.toHaveAttribute('href');
  }
});

test.describe('pages of the organisation', () => {
  const rows = (page: Page) => page.locator('.app-partner-about:visible li a');
  const first = (texts: string[]) => texts.map((t) => new RegExp(`^\\s*${t}`));

  test('logo and name lead to its website, “More about this” stays in the app', async ({ page, context }) => {
    const sent: (string | undefined)[] = [];
    await context.route('https://bruecke.example/**', async (route) => {
      sent.push((await route.request().allHeaders()).referer);
      await route.fulfill({ contentType: 'text/html', body: '<title>x</title>' });
    });
    await page.goto('/de/?partner=demo-bruecke');
    const site = notice(page).getByRole('link', { name: 'Brücke Kommunikation (öffnet in neuem Fenster)', exact: true });
    await expect(site).toHaveAttribute('href', 'https://bruecke.example/');
    await expect(site).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(site.locator('svg')).toHaveCount(0);
    expect(sent).toEqual([]);
    // The logo is the same link for the mouse only; the space around both, up to the border, is none.
    await expect(notice(page).getByRole('link')).toHaveCount(2);
    expect(await notice(page).locator('a').evaluateAll((all) => all.map((a) => (a as HTMLElement).tabIndex))).toEqual([-1, 0, 0]);
    const frame = (await notice(page).boundingBox())!;
    const linked = (x: number, y: number) => page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)!.closest('a') !== null, [x, y]);
    for (const [x, y] of [[frame.x + 6, frame.y + 6], [frame.x + 6, frame.y + frame.height / 2], [frame.x + frame.width * 0.7, frame.y + frame.height / 2], [frame.x + frame.width - 6, frame.y + frame.height - 6]] as const) expect(await linked(x, y), `${x - frame.x}, ${y - frame.y}`).toBe(false);
    const logo = (await notice(page).locator('img').boundingBox())!;
    const [opened] = await Promise.all([context.waitForEvent('page'), page.mouse.click(logo.x + logo.width / 2, logo.y + logo.height / 2)]);
    await opened.waitForLoadState();
    expect(opened.url()).toBe('https://bruecke.example/');
    expect(await opened.evaluate(() => [document.referrer, window.opener])).toEqual(['', null]);
    expect(sent[0]).toBeUndefined();
    await opened.close();
    await notice(page).getByRole('link', { name: /^Mehr dazu/ }).click();
    await expect(page).toHaveURL(/\/de\/help\/about\/#partner$/);
  });

  test('stand in their order and in the language of the app, and follow language, partner and end', async ({ page }) => {
    const asked: string[] = [];
    page.on('request', (r) => r.url().includes('.example') && asked.push(r.url()));
    await page.goto('/de/help/about/?partner=demo-bruecke');
    await expect(rows(page)).toHaveText(first(['Website der Organisation', 'Beratungsangebote', 'Selbsthilfegruppen', 'Informationen für Angehörige']));
    const legal = page.locator('.app-partner-about:visible .app-partner-legal a');
    await expect(legal).toHaveText(first(['Impressum der Organisation', 'Datenschutz der Organisation']));
    await expect(page.locator('[data-app-settings] a[href="/de/legal-notice/"], [data-app-settings] a[href*="privacy"]')).toHaveCount(2);
    for (const a of await page.locator('.app-partner-about:visible a').all()) {
      expect((await a.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await expect(a).toHaveAttribute('rel', 'noopener noreferrer');
      await expect(a).toHaveAttribute('target', '_blank');
      // The symbol is really there, in the copied rows too.
      expect(await a.locator('svg').last().evaluate((e: SVGSVGElement) => e.getBBox().width)).toBeGreaterThan(0);
    }
    await page.goto('/fr/help/about/');
    await expect(rows(page)).toHaveText(first(['Site de l’organisation', 'Services d’accompagnement', 'Groupes d’entraide', 'Information for families']));
    await page.goto('/it/help/about/');
    await expect(rows(page)).toHaveText(first(['Sito dell’organizzazione', 'Support services', 'Self-help groups', 'Information for families']));
    // A label in another language is announced as such.
    await expect(rows(page).filter({ hasText: 'Support services' }).locator('[lang="en"]')).toHaveText('Support services');
    await expect(rows(page).filter({ hasText: 'Sito' }).locator('[lang]')).toHaveCount(0);
    await page.goto('/de/help/about/?partner=demo-paroles');
    await expect(page.locator('.app-partner-about')).toContainText('Paroles');
    await expect(page.locator('.app-partner-about a[href]')).toHaveCount(0);
    await page.goto('/de/help/about/?partner=demo-bruecke');
    await expect(rows(page)).toHaveCount(4);
    await page.evaluate(() => {
      const entry = JSON.parse(localStorage.getItem('tfw-partner')!);
      entry.profile.links.additional = [{ url: 'https://bruecke.example/gruppen/', labels: { fr: 'Groupes' } }, { url: 'https://bruecke.example/a/', label: 'Advice', labels: { fr: 'Conseil' } }, { url: 'https://bruecke.example/b/', label: 'Home', labels: { de: 'Startseite' } }];
      localStorage.setItem('tfw-partner', JSON.stringify(entry));
    });
    await page.goto('/de/help/about/');
    await expect(rows(page)).toHaveText(first(['Website der Organisation', 'Groupes', 'Advice', 'Startseite']));
    await page.locator('[data-app-partner-remove]').click();
    await expect(page.locator('.app-partner-about a:visible')).toHaveCount(0);
    expect(asked).toEqual([]);
  });

  test('wrong addresses and markup from outside do nothing', async ({ page }) => {
    page.on('dialog', () => { throw new Error('script ran'); });
    const good = { url: 'https://a.example', labels: { de: '<img src=x onerror=alert(1)>' } };
    await page.route('**/api/partner/netz', (route) => route.fulfill({ json: { ...profile, links: { additional: [good] } } }));
    await page.goto('/de/help/about/?partner=netz');
    await expect(rows(page)).toContainText('<img src=x');
    await expect(rows(page).locator('img')).toHaveCount(0);
    // Changed on the device, past every check, and no server to put it right.
    await page.unroute('**/api/partner/netz');
    await page.route('**/api/partner/netz', (route) => route.abort());
    await page.evaluate(() => {
      const entry = JSON.parse(localStorage.getItem('tfw-partner')!);
      entry.profile.links = { website: 'javascript:alert(1)', legalNotice: 'data:text/html,x', additional: [{ url: 'http://a.example', labels: { de: 'x' } }] };
      localStorage.setItem('tfw-partner', JSON.stringify(entry));
    });
    await page.reload();
    await expect(page.locator('#partner-name')).toHaveText('Netzwerk');
    await expect(page.locator('.app-partner a[href^="java"], .app-partner-about a[href]')).toHaveCount(0);
  });

  test('long labels and names fit, in the dark too', async ({ page }) => {
    const long = { ...profile, name: 'Österreichischer Verein für Schlaganfall und Aphasiebewältig', links: { website: 'https://a.example', legalNotice: 'https://a.example', privacyPolicy: 'https://a.example', additional: Array(5).fill({ url: 'https://a.example', labels: { de: 'Informationsveranstaltungen für Angehörige und Interessierte' } }) } };
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.route('**/api/partner/netz', (route) => route.fulfill({ json: long }));
    await page.goto('/de/?partner=netz');
    await expect(notice(page)).toContainText('Verein');
    expect(await notice(page).evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
    for (const [width, font] of [[320, 100], [390, 200], [1280, 100]] as const) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/de/help/about/');
      await page.addStyleTag({ content: `html { font-size: ${font}% !important }` });
      await expect(rows(page)).toHaveCount(6);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width} ${font}`).toBeLessThanOrEqual(width);
      const wide = await page.locator('.app-partner-about:visible').evaluate((el) => [el, ...el.querySelectorAll('*')].filter((e) => !e.closest('svg, .sr-only') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.className || e.tagName));
      expect(wide, `${width} ${font}`).toEqual([]);
    }
  });
});

test('the logo fills its place, square or wide, with every length of name and in every language', async ({ page }) => {
  test.slow();
  const logo = async (width: number, height: number) => `data:image/png;base64,${(await sharp({ create: { width, height, channels: 3, background: '#17665b' } }).png().toBuffer()).toString('base64')}`;
  const cases = [
    { name: 'Netzwerk', logo: await logo(300, 300), width: 56 },
    { name: 'Österreichischer Verein für Schlaganfall und Aphasiebewältig', logo: await logo(450, 150), width: 168 },
  ];
  await page.goto('/de/?partner=demo-bruecke');
  await expect(notice(page)).toContainText('Brücke');
  for (const { width: logoWidth, ...profile } of cases) {
    await page.evaluate((to) => {
      const entry = JSON.parse(localStorage.getItem('tfw-partner')!);
      Object.assign(entry.profile, { id: 'netz', ...to });
      localStorage.setItem('tfw-partner', JSON.stringify(entry));
    }, profile);
    for (const language of LANGUAGES)
      for (const width of [1280, 1600]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(APP_BASES[language]);
        const where = `${language} ${width} ${profile.name}`;
        await expect(notice(page)).toContainText(profile.name);
        await expect.poll(async () => Math.round((await notice(page).locator('img').boundingBox())!.width), { message: where }).toBe(logoWidth);
        expect((await notice(page).locator('img').boundingBox())!.height, where).toBe(56);
        expect(await notice(page).evaluate((e) => e.scrollWidth <= e.clientWidth), where).toBe(true);
        // Up to three lines of name with “More about this” below; a long name is shown whole, not cut.
        expect((await notice(page).boundingBox())!.height, where).toBeLessThanOrEqual(170);
      }
  }
});

test('in the dark appearance a logo stands on white, so that dark lettering can be seen', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  for (const path of ['/de/?partner=demo-bruecke', '/de/help/about/']) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expect(notice(page).locator('img').first()).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  }
});

test('nothing stands on the phone’s home, the card or the large view', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ['/de/?partner=demo-bruecke', '/de/my-card/', '/de/write/', '/de/boards/hospital/']) {
    await page.goto(path);
    await expect(page.locator('[data-app-root]')).toBeVisible();
    await expect(page.locator('.app-partner:visible')).toHaveCount(0);
  }
});

test.describe('fits in every language', () => {
  for (const language of LANGUAGES)
    test(language, async ({ page }) => {
      for (const [width, font] of [[320, 100], [390, 150], [390, 200], [768, 100], [1280, 100]] as const) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`${APP_BASES[language]}help/about/?partner=demo-bruecke`);
        await page.addStyleTag({ content: `html { font-size: ${font}% !important }` });
        const about = page.locator('.app-partner-about:visible');
        await expect(about).toHaveCount(1);
        const wide = await about.evaluate((el) => [el, ...el.querySelectorAll('*')].filter((e) => !e.closest('svg, .sr-only') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && !e.classList.contains('app-full')).map((e) => e.className || e.tagName));
        expect(wide, `${language} ${width} ${font} %`).toEqual([]);
        const button = await page.locator('.app-partner-about:visible [data-app-partner-remove]').boundingBox();
        expect(button!.height).toBeGreaterThanOrEqual(44);
      }
    });
});

const profile = { id: 'netz', name: 'Netzwerk', logo: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', introductions: {}, publicPrint: true, revision: 1 };
const age = (page: Page, hours: number) => page.evaluate((ms) => {
  const entry = JSON.parse(localStorage.getItem('tfw-partner')!);
  localStorage.setItem('tfw-partner', JSON.stringify({ ...entry, checked: Date.now() - ms }));
}, hours * 3_600_000);

test('without an answer the app is neutral and works, and the link is carried out when the network returns', async ({ page, request }) => {
  for (const fault of [{ broken: ['/api/partner'] }, { abort: ['/api/partner'] }, { intercepted: ['/api/partner'] }]) {
    await request.post('/__stoerung', { data: fault });
    await page.goto('/de/?partner=demo-bruecke');
    await expect(page.locator('.app-column .app-partner')).toBeHidden();
    await expect(page.locator('[data-app-root] button:visible').first()).toBeEnabled();
    await expect(page).toHaveURL(/partner=demo-bruecke/);
    expect(await stored(page)).toBeNull();
    await request.post('/__stoerung', { data: {} });
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(notice(page)).toContainText('Brücke');
    await expect(page).not.toHaveURL(/partner=/);
    await page.goto('/de/?partner=none');
  }
});

test('a server that never answers holds nothing up', async ({ page, request }) => {
  await request.post('/__stoerung', { data: { hang: ['/api/partner'] } });
  await page.goto('/de/?partner=demo-bruecke', { waitUntil: 'load' });
  await page.locator('.app-column').getByRole('link').first().click();
  await expect(page).not.toHaveURL(/\/de\/\?/);
  await request.post('/__stoerung', { data: {} });
});

test('the partner on the device shows at once, is asked for again after an hour, and a change or its end arrives', async ({ page }) => {
  let answer: { status: number; json: unknown } = { status: 200, json: profile };
  let asked = 0;
  await page.route('**/api/partner/netz', (route) => (asked++, route.fulfill(answer)));
  await page.goto('/de/?partner=netz');
  await expect(notice(page)).toContainText('Netzwerk');
  await page.goto('/de/help/about/');
  await expect(notice(page).first()).toContainText('Netzwerk');
  expect(asked).toBe(1);

  answer = { status: 200, json: { ...profile, name: 'Netzwerk Neu', revision: 2 } };
  await age(page, 2);
  await page.reload();
  await expect(notice(page).first()).toContainText('Netzwerk Neu');
  expect(asked).toBe(2);

  for (const nothing of [{ status: 503, json: {} }, { status: 404, json: { error: 'something else' } }, { status: 200, json: { id: 'netz' } }]) {
    answer = nothing;
    await age(page, 2);
    await Promise.all([page.waitForResponse('**/api/partner/netz'), page.reload()]);
    await expect(notice(page).first()).toContainText('Netzwerk Neu');
    expect(await stored(page)).toBe('netz');
  }

  const before = await everythingElse(page);
  answer = { status: 404, json: { error: 'unknown-partner' } };
  await age(page, 2);
  await page.reload();
  await expect(notice(page)).toHaveCount(0);
  expect(await stored(page)).toBeNull();
  expect(await everythingElse(page)).toBe(before);
});

test('without a partner the start page has neither the box nor room for it', async ({ page }) => {
  await page.goto('/de/');
  await expect(page.locator('.app-column .app-partner')).toBeHidden();
  const [column, title] = await Promise.all(['.app-column', '.app-column-title'].map((part) => page.locator(part).boundingBox()));
  expect(title!.y).toBe(column!.y);
});

test('nothing moves when the notice appears', async ({ page }) => {
  await page.route('**/api/partner/demo-bruecke', async (route) => {
    await new Promise((done) => setTimeout(done, 800));
    await route.continue();
  });
  await page.goto('/de/?partner=demo-bruecke');
  const title = page.locator('.app-column-title');
  const before = (await title.boundingBox())!.y;
  await expect(notice(page)).toBeVisible();
  expect(Math.abs((await title.boundingBox())!.y - before)).toBeLessThanOrEqual(1);
});

test('only what came from the partner is text: markup does nothing', async ({ page }) => {
  await page.route('**/api/partner/netz', (route) => route.fulfill({ json: { ...profile, name: '<img src=x onerror=alert(1)>' } }));
  page.on('dialog', () => { throw new Error('script ran'); });
  await page.goto('/de/help/about/?partner=netz');
  await expect(page.locator('#partner-name')).toHaveText('<img src=x onerror=alert(1)>');
  await expect(page.locator('#partner-name img')).toHaveCount(0);
});

test('Safari on the iPhone gets the partner into the home-screen address, and there it counts once', async ({ browser, page, baseURL }) => {
  await expect(page.locator('link[rel="manifest"]')).toHaveCount(0);
  await page.goto('/de/?partner=demo-bruecke');
  await expect(notice(page)).toHaveCount(1);
  // Everywhere else the installed app shares the storage.
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/de/manifest.webmanifest');

  const phone = await browser.newPage({ baseURL });
  await phone.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: location.search.includes('von=startbildschirm') }));
  // Safari takes the first manifest it meets while reading the page, so the partner's must stand before the neutral one.
  await phone.goto('/de/?partner=demo-bruecke');
  const links = phone.locator('link[rel="manifest"]');
  const neutralLink = '/de/manifest.webmanifest';
  const partnerLink = '/api/partner-manifest?language=de&partner=demo-bruecke';
  const addresses = () => links.evaluateAll((all) => all.map((l) => l.getAttribute('href')));
  expect(await addresses()).toEqual([partnerLink, neutralLink]);
  await expect(phone).not.toHaveURL(/partner=/);
  await phone.reload();
  expect(await addresses()).toEqual([partnerLink, neutralLink]);
  const made = await (await phone.request.get(partnerLink)).json();
  const neutral = await (await phone.request.get('/de/manifest.webmanifest')).json();
  expect({ ...made, start_url: neutral.start_url }).toEqual(neutral);
  await phone.goto('/de/help/about/');
  await phone.locator('[data-app-partner-remove]').click();
  await expect.poll(() => stored(phone)).toBeNull();
  for (const path of ['/de/help/about/', '/de/?partner=none', '/de/?partner=A"b', '/de/?partner=a&partner=b']) {
    await phone.goto(path);
    expect(await addresses(), path).toEqual([neutralLink]);
  }
  await phone.close();

  const app = await browser.newPage({ baseURL, viewport: { width: 1280, height: 800 } });
  await app.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  await app.goto(made.start_url);
  await expect(notice(app)).toContainText('Brücke');
  await app.goto('/de/help/about/');
  await app.locator('[data-app-partner-remove]').click();
  await app.goto(made.start_url);
  await expect(app.locator('.app-column')).toBeVisible();
  await expect(notice(app)).toHaveCount(0);
  await app.close();
});

/** Who got the app from an organisation sees less of the website around it, never less of the app (docs/partners/profiles.md). */
test.describe('the shorter website', () => {
  const professionals = (page: Page, language: (typeof LANGUAGES)[number] = 'de') => page.locator(`a[href="${siteTexts(language).pfade.forschung}"]:visible`);
  const headings = (page: Page) => page.locator('.us-welt :is(h1, h2):visible').allInnerTexts();
  /** Everything in the article that the Tab key reaches, with all sections open. */
  const reached = async (page: Page) => {
    await page.locator('details[data-site-disclosure]').evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)));
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    const seen: string[] = [];
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Tab');
      const now = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        return el === document.body ? null : { target: el.getAttribute('href') ?? el.id ?? el.tagName, visible: el.checkVisibility({ visibilityProperty: true }), last: Boolean(el.closest('.app-site-footer')) };
      });
      if (!now || now.last) break;
      expect(now.visible, now.target).toBe(true);
      seen.push(now.target);
    }
    return seen;
  };

  test('beside the app the way to the page for professionals is missing, everything else stays', async ({ page }) => {
    const rows = page.locator('.app-column-rows a:visible');
    for (const path of ['', 'write/', 'draw/', 'my-card/', 'boards/hospital/']) {
      await page.goto(`/de/${path}?partner=none`);
      await expect(page.locator('.app-site-nav a:visible'), path).toHaveCount(2);
      const neutral = { rows: await rows.allInnerTexts(), links: await professionals(page).count() };
      expect(neutral.links, path).toBe(path.startsWith('boards') ? 1 : 2);
      await page.goto(`/de/${path}?partner=demo-bruecke`);
      await expect(notice(page), path).toHaveCount(1);
      await expect(professionals(page), path).toHaveCount(0);
      await expect(page.locator('.app-site-nav a:visible'), path).toHaveCount(1);
      await expect(page.locator('.app-site-try'), path).toBeVisible();
      await expect(page.locator('[data-app-languagechoice-desktop-button]'), path).toBeVisible();
      expect(await rows.allInnerTexts(), path).toEqual(neutral.rows);
    }
  });

  test('“About the app” keeps what users and families need, in every language', async ({ page }) => {
    test.slow();
    await page.goto('/?partner=none');
    for (const language of LANGUAGES) {
      const address = siteTexts(language).pfade.ueber;
      const t = PUBLIC_TEXTS[language];
      const story = STORY_TEXTS[language];
      await page.goto(`${address}?partner=none`);
      const neutral = await headings(page);
      expect(neutral, language).toEqual(expect.arrayContaining([story.sections[1]![0], story.title, t.about.families]));
      await page.goto(`${address}?partner=demo-bruecke`);
      await expect(professionals(page, language), language).toHaveCount(0);
      const gone = [story.sections[1]![0], story.title];
      expect(await headings(page), language).toEqual(neutral.filter((h) => !gone.includes(h)).map((h) => (h === t.about.families ? t.professionals.families : h)));

      await page.locator('#us-begleitung > summary').click();
      const families = page.locator('#us-begleitung');
      const [forFamilies, forAssociations] = WEB_TEXTS[language].ueber.gruppen;
      await expect(families.getByText(forFamilies)).toBeVisible();
      await expect(families.getByText(forAssociations)).toBeHidden();
      await expect(families.locator('a:visible')).toHaveCount(3);
      await expect(page.locator(`.us-welt a[href="${siteTexts(language).pfade.kontakt}"]:visible`)).toHaveText(story.share);
      await expect(page.locator('.us-welt a[href^="https://github.com/"]:visible')).toHaveCount(1);
    }
  });

  test('nothing hidden is reached by keyboard, and no gap or second line stays behind', async ({ page }) => {
    await page.goto('/de/about/?partner=demo-bruecke');
    await expect(professionals(page)).toHaveCount(0);
    const withPartner = await reached(page);
    expect(withPartner).not.toContain('/de/background/');
    expect(withPartner.filter((t) => t === '/de/contact/')).toHaveLength(1);
    const start = (await page.locator('.us-welt-start').boundingBox())!;
    const details = (await page.locator('.us-welt-details').boundingBox())!;
    expect(details.y - start.y - start.height).toBeLessThanOrEqual(32);
    expect(await page.locator('.us-welt-start').evaluate((el) => getComputedStyle(el).borderBottomWidth)).toBe('0px');
    await page.goto('/de/about/?partner=none');
    const neutral = await reached(page);
    expect(neutral.filter((t) => t === '/de/background/')).toHaveLength(2);
    expect(neutral.filter((t) => t === '/de/contact/')).toHaveLength(1);
  });

  test('the page for professionals opens as before, complete', async ({ page }) => {
    await page.goto('/de/background/?partner=none');
    const text = await page.locator('article').innerText();
    await page.goto('/de/background/?partner=demo-bruecke');
    await expect(professionals(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/de\/background\/$/);
    expect(await page.locator('article').innerText()).toBe(text);
  });

  test('stays from page to page, in another language, going back, and ends with the notice', async ({ page }) => {
    await page.goto('/de/?partner=demo-bruecke');
    await expect(notice(page)).toHaveCount(1);
    await page.evaluate(() => Object.assign(window, { sameVisit: true }));
    await page.locator('.app-site-nav a:visible').click();
    await expect(page).toHaveURL(/\/de\/about\/$/);
    await expect(page.locator('#us-geschichte')).toBeHidden();
    await page.locator('[data-app-languagechoice-desktop-button]').click();
    await page.locator('a[data-app-language="fr"]').click();
    await expect(page).toHaveURL(/\/fr\/about\/$/);
    await expect(professionals(page, 'fr')).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(/\/de\/about\/$/);
    await expect(page.locator('#us-geschichte')).toBeHidden();

    await page.goto('/de/help/about/');
    await page.getByRole('button', { name: PARTNER_TEXTS.de.remove }).click();
    await expect(professionals(page).first()).toBeVisible();
    await page.locator('.app-site-nav a:visible').first().click();
    await expect(page).toHaveURL(/\/de\/about\/$/);
    await expect(page.locator('#us-geschichte')).toBeVisible();
    await expect(page.locator('.us-welt-after')).toBeHidden();
  });

  test('follows the partner, not the address: invalid, unanswered, ended, another window', async ({ page, context, request }) => {
    const story = page.locator('#us-geschichte');
    for (const value of ['', 'unknown', 'demo-bruecke&partner=demo-paroles']) {
      await page.goto(`/de/about/?partner=${value}`);
      await expect(story, value).toBeVisible();
    }
    await request.post('/__stoerung', { data: { broken: ['/api/partner'] } });
    await page.goto('/de/about/?partner=demo-bruecke');
    await expect(story).toBeVisible();
    await request.post('/__stoerung', { data: {} });
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(story).toBeHidden();

    const second = await context.newPage();
    await second.goto('/de/?partner=none');
    await expect(story).toBeVisible();
    await second.goto('/de/?partner=demo-paroles');
    await expect(story).toBeHidden();

    await age(page, 2);
    await page.route('**/api/partner/demo-paroles', (route) => route.fulfill({ status: 404, json: { error: 'unknown-partner' } }));
    await page.reload();
    await expect(story).toBeVisible();
    expect(await stored(page)).toBeNull();
  });

  test('offline it stays with the partner on the device', async ({ page, request }) => {
    await page.goto('/de/?partner=demo-bruecke');
    await expect(notice(page)).toHaveCount(1);
    await offlineReady(page);
    await request.post('/__stoerung', { data: { aus: true } });
    await page.goto('/de/');
    await expect(notice(page)).toHaveCount(1);
    await expect(professionals(page)).toHaveCount(0);
  });
});

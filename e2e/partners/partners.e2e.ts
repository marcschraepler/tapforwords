/** Partner profiles in the preview build (docs/partners/profiles.md): `npm run build:preview` first. */
import jsQR from 'jsqr';
import sharp from 'sharp';
import type { Locator, Page } from '@playwright/test';
import { test as base, expect, offlineReady } from '../helpers';
import { previewPort } from '../ports';
import { LANGUAGES, APP_BASES } from '../../src/lib/bases';
import { PARTNER_TEXTS } from '../../src/lib/partner-texts';

const test = base.extend({
  // eslint-disable-next-line no-empty-pattern
  baseURL: async ({}, use, info) => use(`http://localhost:${previewPort(info.parallelIndex)}`),
});

// The column beside the phone frame needs a computer's width.
test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });

const notice = (page: Page) => page.locator('.app-partner-about:visible, .app-column .app-partner:visible');
const stored = (page: Page) => page.evaluate(() => localStorage.getItem('tfw-partner'));
const everythingElse = (page: Page) => page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => k !== 'tfw-partner').sort()));

async function decoded(code: Locator): Promise<string | undefined> {
  const { data, info } = await sharp(await code.screenshot()).resize({ width: 600 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data;
}

test('a link shows name, logo and mark of the partner, and the neutral app has none of it', async ({ page, baseURL }) => {
  const logos: string[] = [];
  page.on('request', (r) => r.url().includes('/partner/') && logos.push(r.url()));
  await page.goto('/de/');
  await expect(page.locator('.app-column')).toBeVisible();
  await expect(notice(page)).toHaveCount(0);
  expect(logos).toEqual([]);

  await page.goto('/de/?utm_source=x&partner=demo-bruecke#top');
  await expect(notice(page)).toContainText('Brücke Kommunikation');
  await expect(notice(page)).toContainText(`(${PARTNER_TEXTS.de.example})`);
  await expect.poll(() => notice(page).locator('img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  await expect(page).toHaveURL(`${baseURL}/de/?utm_source=x#top`);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://tapforwords.app/de/');
});

test('stays on the way through the app, in another language, after going back and after a reload', async ({ page }) => {
  await page.goto('/de/?partner=demo-bruecke');
  await notice(page).getByRole('link').click();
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
  await offlineReady(page);
  await request.post('/__stoerung', { data: { aus: true } });
  await page.goto('/de/help/about/');
  await expect.poll(() => page.locator('.app-partner-about:visible img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
});

test('beside the phone frame it is one quiet line, and “About the app” recommends nothing', async ({ page }) => {
  for (const id of ['demo-bruecke', 'demo-paroles']) {
    await page.goto(`/de/?partner=${id}`);
    await expect(notice(page)).toHaveCount(1);
    expect((await notice(page).boundingBox())!.height).toBeLessThanOrEqual(48);
    await page.goto('/de/help/about/');
    await expect(page.locator('.app-partner-about:visible')).toContainText(PARTNER_TEXTS.de.demo);
    await expect(page.locator('.app-partner-about:visible a')).toHaveCount(0);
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
        await page.goto(`${APP_BASES[language]}help/about/?partner=demo-paroles`);
        await page.addStyleTag({ content: `html { font-size: ${font}% !important }` });
        const about = page.locator('.app-partner-about:visible');
        await expect(about).toHaveCount(1);
        const wide = await about.evaluate((el) => [el, ...el.querySelectorAll('*')].filter((e) => !e.closest('svg') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && !e.classList.contains('app-full')).map((e) => e.className || e.tagName));
        expect(wide, `${language} ${width} ${font} %`).toEqual([]);
        const button = await page.locator('.app-partner-about:visible [data-app-partner-remove]').boundingBox();
        expect(button!.height).toBeGreaterThanOrEqual(44);
      }
    });
});

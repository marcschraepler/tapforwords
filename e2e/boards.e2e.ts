import type { Page } from '@playwright/test';
import { test, expect, close, designed, offlineReady, spoken } from './helpers';
import { layoutFaults, show, type View } from './layout-audit';

const LANGUAGES = ['de', 'en', 'fr', 'it', 'es', 'pt', 'nl', 'sv', 'pl', 'tr', 'uk', 'ru', 'zh'];
const base = (language: string) => (language === 'en' ? '/' : `/${language}/`);
const BOARDS = ['hospital', 'doctor', 'pharmacy', 'office', 'home', 'travel'];
const HOSPITAL = ['Aufstehen', 'Erklären', 'Kalt', 'Warm', 'Hilfe', 'Toilette', 'Durst', 'Schmerzen', 'Hunger'];

const shown = (page: Page) => page.locator('[data-app-tiles] > li:not([data-app-off]):not([data-app-hidden])');
const words = async (page: Page) => (await shown(page).locator('.app-word').allTextContents()).map((w) => w.replace(/\u00ad/g, '').trim());
const state = (page: Page) => page.locator('[data-app-state]');
const next = (page: Page) => page.locator('[data-app-page="1"]');
const back = (page: Page) => page.locator('[data-app-back]');
/** The app swallows a second tap for a moment after a page change. */
const pause = (page: Page) => page.waitForTimeout(1100);
const size = (page: Page, value: string) => page.addInitScript((g) => localStorage.setItem('navigator-sprechhilfe-kachelgroesse', g), value);

test('A board speaks and shows its sentence like the personal one', async ({ page }) => {
  await page.goto('/de/boards/hospital/');
  await page.locator('[data-sentence="Bitte helfen Sie mir beim Aufstehen."]').first().click();
  await expect(page.locator('[data-app-large-text]')).toHaveText('Bitte helfen Sie mir beim Aufstehen.');
  await expect(page.locator('[data-app-large-edit]')).toBeHidden();
  await close(page);
  await expect(page.locator('[data-sentence="Bitte helfen Sie mir beim Aufstehen."]').first()).toBeFocused();
  expect(await spoken(page)).toEqual(['Bitte helfen Sie mir beim Aufstehen.']);
});

for (const [value, per] of [['standard', 6], ['gross', 4], ['sehr-gross', 2]] as const)
  test(`Tile size ${value}: ${per} at a time, all nine reachable in order`, async ({ page }) => {
    if (value !== 'standard') await size(page, value);
    await page.goto('/de/boards/hospital/');
    const pages = Math.ceil(9 / per);
    const seen: string[] = [];
    for (let n = 1; n <= pages; n++) {
      await expect(state(page)).toHaveText(`${n} von ${pages}`);
      const now = await words(page);
      expect(now).toHaveLength(Math.min(per, 9 - seen.length));
      seen.push(...now);
      if (n < pages) await next(page).click();
    }
    expect(seen).toEqual(HOSPITAL);
    await expect(next(page)).toBeDisabled();
  });

for (const value of ['standard', 'gross', 'sehr-gross'])
  test(`Tile size ${value}: the pictures are in their place before the app has loaded`, async ({ page }) => {
    if (value !== 'standard') await size(page, value);
    const places = () => shown(page).evaluateAll((all) => all.map((li) => Object.values(li.getBoundingClientRect().toJSON() as Record<string, number>).map(Math.round)));
    await page.route(/\/_astro\/.*\.js/, (route) => route.abort());
    await page.goto('/de/boards/hospital/');
    const early = await places();
    await expect(state(page)).toHaveText('');
    await page.unroute(/\/_astro\/.*\.js/);
    await page.reload();
    await expect(state(page)).toHaveText(/^1 von/);
    expect(early).toEqual(await places());
  });

test('With blocked session storage a board speaks, and Write leads back to it', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'sessionStorage', { get: () => { throw new DOMException('blocked', 'SecurityError'); } }));
  await page.goto('/de/boards/hospital/');
  await expect(state(page)).toHaveText(/^1 von/);
  await shown(page).first().locator('.app-tile').click();
  await expect(page.locator('[data-app-large-text]')).toHaveText('Bitte helfen Sie mir beim Aufstehen.');
  await pause(page);
  await page.locator('[data-app-close]').click();
  await pause(page);
  await page.locator('[data-app-write-link]').click();
  await expect(page).toHaveURL(/\/de\/write\/$/);
  await pause(page);
  await back(page).click();
  await expect(page).toHaveURL(/\/boards\/hospital\/$/);
});

test('The whole way there and back keeps every page', async ({ page }) => {
  await size(page, 'gross');
  await page.goto('/de/');
  await next(page).click();
  await next(page).click();
  await expect(state(page)).toHaveText(/^3 von/);
  await page.locator('[data-app-boards-link]').click();
  await expect(page).toHaveURL(/\/de\/boards\/$/);
  await pause(page);
  await page.locator('.app-boards a').first().click();
  await expect(page).toHaveURL(/\/hospital\/$/);
  await pause(page);
  await next(page).click();
  await expect(state(page)).toHaveText('2 von 3');
  for (const tool of ['draw', 'write']) {
    await page.locator(`[data-app-${tool}-link]`).click();
    await expect(page).toHaveURL(new RegExp(`/de/${tool}/$`));
    await pause(page);
    await expect(back(page)).toHaveAttribute('href', '/de/boards/hospital/');
    await back(page).click();
    await expect(page).toHaveURL(/\/hospital\/$/);
    await expect(state(page)).toHaveText('2 von 3');
    await expect(page.locator(`[data-app-${tool}-link]`)).toBeFocused();
    await pause(page);
  }
  await back(page).click();
  await expect(page).toHaveURL(/\/de\/boards\/$/);
  await expect(page.locator('.app-boards a').first()).toBeFocused();
  await pause(page);
  await back(page).click();
  await expect(page).toHaveURL(/\/de\/$/);
  await expect(state(page)).toHaveText(/^3 von/);
});

test('Settings opened from a topic lead back to it, also after a look around, and to the start page from there', async ({ page }) => {
  await size(page, 'gross');
  const settings = page.locator('[data-app-settings-link]');
  await page.goto('/de/boards/hospital/');
  await next(page).click();
  await expect(state(page)).toHaveText('2 von 3');
  await settings.click();
  await expect(page).toHaveURL(/\/de\/help\/$/);
  await pause(page);
  await back(page).click();
  await expect(page).toHaveURL(/\/hospital\/$/);
  await expect(state(page)).toHaveText('2 von 3');
  await pause(page);
  await settings.click();
  await pause(page);
  for (const row of ['a[href$="/help/sound/"]', 'a[href$="#kacheln-anordnen"]', 'a[href$="/help/my-topics/"]']) {
    await page.locator(`[data-app-settings] ${row}`).click();
    await pause(page);
    await page.locator('[data-app-back]:visible, [data-app-arrange-leave]:visible').click();
    await expect(page).toHaveURL(/\/de\/help\/$/);
    await pause(page);
  }
  await back(page).click();
  await expect(page).toHaveURL(/\/hospital\/$/);
  await expect(state(page)).toHaveText('2 von 3');
  await page.goto('/de/');
  await settings.click();
  await pause(page);
  await expect(back(page)).toHaveAttribute('href', '/de/');
  await back(page).click();
  await expect(page).toHaveURL(/\/de\/$/);
});

test('A shared link leads back to the selection and then to the personal board', async ({ page }) => {
  await page.goto('/de/boards/travel/');
  await back(page).click();
  await expect(page).toHaveURL(/\/de\/boards\/$/);
  await pause(page);
  await back(page).click();
  await expect(page).toHaveURL(/\/de\/$/);
});

test('Printing: settings, “Tafeln drucken”, “Startseite drucken”, and “Zurück” one step at a time', async ({ page }) => {
  await page.goto('/de/help/');
  await page.getByRole('link', { name: 'Tafeln drucken', exact: true }).click();
  await expect(page).toHaveURL(/\/boards\/print\/$/);
  await pause(page);
  // The files themselves are made and checked with the full build; the browser tests in CI run without them.
  await expect(page.locator('.app-boards-print a')).toHaveCount(BOARDS.length);
  await expect(page.locator('.app-boards-print a').first()).toHaveAttribute('href', /^\/.*\.pdf$/);
  await page.getByRole('link', { name: 'Startseite drucken', exact: true }).click();
  await expect(page).toHaveURL(/\/help\/print-board\/$/);
  await expect(page.locator('[data-app-board-print]')).toBeVisible();
  for (const address of [/\/boards\/print\/$/, /\/de\/help\/$/, /\/de\/$/]) {
    await pause(page);
    await back(page).click();
    await expect(page).toHaveURL(address);
  }
});

test('Drawing opened from the personal board still leads there; an address cannot redirect “Zurück”', async ({ page }) => {
  await page.goto('/de/');
  await page.locator('[data-app-draw-link]').click();
  await expect(page).toHaveURL(/\/de\/draw\/$/);
  await expect(back(page)).toHaveAttribute('href', '/de/');
  await page.evaluate(() => sessionStorage.setItem('sh-seite-vorher', 'https://example.com/'));
  await page.goto('/de/draw/?back=https://example.com/#https://example.com/');
  await expect(back(page)).toHaveAttribute('href', '/de/');
});

for (const wait of [150, 300, 500])
  test(`Double tap ${wait} ms on “Themen” opens the selection only`, async ({ page }) => {
    await page.goto('/de/');
    await pause(page);
    const box = (await page.locator('[data-app-boards-link]').boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.click(x, y);
    await page.waitForTimeout(wait);
    await page.mouse.click(x, y);
    await page.waitForTimeout(600);
    await expect(page).toHaveURL(/\/de\/boards\/$/);
  });

test('Own order, hidden and own tiles stay on the personal board and stay as they are', async ({ page }) => {
  await page.goto('/de/');
  const before = await page.evaluate(() => {
    const ids = [...document.querySelectorAll<HTMLElement>('[data-app-tiles] > li[data-app-id]')].map((li) => li.dataset.appId!);
    const turned = [...ids].reverse();
    // Without `fest` the personal board, still loading its photos, migrates the order after `before` was read.
    localStorage.setItem('navigator-sprechhilfe-ordnung', JSON.stringify({ tafel: { r: turned, aus: ['durst', 'hilfe'], fest: true } }));
    localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(['Mein eigener Testsatz.']));
    return { ...localStorage };
  });
  await page.goto('/de/boards/hospital/');
  expect(await words(page)).toEqual(HOSPITAL.slice(0, 6));
  await expect(page.getByText('Mein eigener Testsatz.')).toHaveCount(0);
  await next(page).click();
  await shown(page).first().locator('button').click();
  await close(page);
  await page.goto('/de/boards/');
  await expect(page.getByText('Mein eigener Testsatz.')).toHaveCount(0);
  const after = await page.evaluate(() => ({ ...localStorage }));
  for (const key of ['navigator-sprechhilfe-ordnung', 'navigator-sprechhilfe-saetze']) expect(after[key]).toBe(before[key]);
});

test('A sentence changed on the personal board stays as it was on the ready-made one', async ({ page }) => {
  await page.goto('/de/');
  await page.locator('[data-sentence="Ich habe Durst."]').first().click();
  await pause(page);
  await page.locator('[data-app-large-edit]').click();
  await page.locator('#app-new-sentence').fill('Bitte ein Glas Wasser.');
  await page.locator('[data-app-save]').click();
  await expect(page.locator('[data-app-start] [data-sentence="Bitte ein Glas Wasser."]')).toHaveCount(1);
  await page.goto('/de/boards/hospital/');
  await expect(page.locator('[data-app-tiles] [data-sentence="Ich habe Durst."]')).toHaveCount(1);
  await expect(page.getByText('Bitte ein Glas Wasser.')).toHaveCount(0);
});

test('Printing a board puts all nine phrases on one A4 page, whatever page is open', async ({ page }) => {
  await size(page, 'sehr-gross');
  await page.goto('/de/boards/hospital/');
  await page.emulateMedia({ media: 'print' });
  const sheet = page.locator('[data-app-board-sheet]');
  await expect(sheet).toBeVisible();
  await expect(page.locator('[data-app-tiles]')).toBeHidden();
  for (const word of HOSPITAL) await expect(sheet.getByText(word, { exact: true }).first()).toBeVisible();
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1');
  expect(pdf.match(/\/Type\s*\/Page\b(?!s)/g)).toHaveLength(1);
  await page.emulateMedia({ media: 'screen' });
  await expect(sheet).toBeHidden();
});

test('Offline after the first visit: selection, all boards and the PDF list', async ({ page, request }) => {
  await page.goto('/de/');
  await offlineReady(page);
  await request.post('/__stoerung', { data: { aus: true } });
  for (const path of ['', ...BOARDS.map((b) => `${b}/`), 'print/']) await designed(page, `/de/boards/${path}`);
  await page.goto('/de/boards/hospital/');
  await page.locator('[data-sentence="Bitte helfen Sie mir beim Aufstehen."]').first().click();
  await expect(page.locator('[data-app-large-text]')).toHaveText('Bitte helfen Sie mir beim Aufstehen.');
});

test('A board that could not be stored says so offline, never shows another one, and is added later', async ({ page, request }) => {
  await request.post('/__stoerung', { data: { abort: ['/de/boards/office/'] } });
  await page.goto('/de/');
  await offlineReady(page);
  await request.post('/__stoerung', { data: { aus: true } });
  await designed(page, '/de/boards/home/');
  await page.goto('/de/boards/office/');
  await expect(page.locator('[data-app-tiles]')).toHaveCount(0);
  await page.getByRole('link', { name: 'Startseite', exact: true }).click();
  await expect(page.locator('[data-app-start]')).toBeVisible();
  await request.post('/__stoerung', { data: {} });
  await page.goto('/de/');
  await expect.poll(() => page.evaluate(async () => (await caches.match('/de/boards/office/')) !== undefined)).toBe(true);
  await request.post('/__stoerung', { data: { aus: true } });
  await designed(page, '/de/boards/office/');
});

test('A scanned code on a new device opens the board, and the next time without a network too', async ({ page, request }) => {
  await page.goto('/de/boards/doctor/');
  await offlineReady(page);
  await request.post('/__stoerung', { data: { aus: true } });
  await designed(page, '/de/boards/doctor/');
  await page.locator('[data-sentence="Ich verstehe nicht."]').first().click();
  await expect(page.locator('[data-app-large-text]')).toHaveText('Ich verstehe nicht.');
});

test('A PDF that cannot be fetched leaves the app as it is', async ({ page, request, context }) => {
  await page.goto('/de/boards/print/');
  await offlineReady(page);
  await request.post('/__stoerung', { data: { aus: true } });
  const [tab] = await Promise.all([context.waitForEvent('page'), page.locator('.app-boards-print a').first().click()]);
  await tab.close();
  await expect(page).toHaveURL(/\/de\/boards\/print\/$/);
  await pause(page);
  await back(page).click();
  await expect(page.locator('[data-app-settings]')).toBeVisible();
});

test.describe('on a device set to German', () => {
  test.use({ locale: 'de-DE' });
  test('an English link stays English', async ({ page }) => {
    await page.goto('/boards/hospital/');
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(/localhost:\d+\/boards\/hospital\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await back(page).click();
    await expect(page).toHaveURL(/localhost:\d+\/boards\/$/);
  });
});

test('On a computer, code, address and copied link lead to this very board', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/fr/boards/office/');
  await expect(page.locator('.app-column-address')).toHaveText('tapforwords.app/fr/boards/office');
  await page.locator('[data-app-copy]').click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('https://tapforwords.app/fr/boards/office/');
  await expect(page.locator('.app-site-language-menu a[data-app-language="sv"]')).toHaveAttribute('href', '/sv/boards/office/');
});

test('Browser “Back”, reload and two tabs keep to their own board', async ({ page, context }) => {
  await page.goto('/de/boards/');
  await page.locator('.app-boards a').nth(1).click();
  await expect(page).toHaveURL(/\/doctor\/$/);
  const second = await context.newPage();
  await second.goto('/de/boards/travel/');
  await pause(page);
  await page.locator('[data-app-write-link]').click();
  await expect(page).toHaveURL(/\/write\/$/);
  await second.locator('[data-app-write-link]').click();
  await expect(back(second)).toHaveAttribute('href', '/de/boards/travel/');
  await page.reload();
  await page.goBack();
  await expect(page).toHaveURL(/\/doctor\/$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/de\/boards\/$/);
});

const VIEWS: View[] = [
  { width: 320, height: 568 },
  { width: 320, height: 568, text: 200, wide: true },
  { width: 390, height: 844, dark: true },
  { width: 667, height: 375 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
];
for (const language of LANGUAGES)
  test(`Settings in ${language}: printing is a group of its own between “My data” and “Help”`, async ({ page }) => {
    const print = `${base(language)}boards/print/`;
    await page.goto(`${base(language)}help/`);
    const groups = page.locator('[data-app-settings]').getByRole('list');
    await expect(groups).toHaveCount(5);
    const sizes = await groups.evaluateAll((all) => all.map((g) => g.querySelectorAll('a').length));
    expect(sizes).toEqual([3, 3, 1, 1, 2]);
    const links = page.locator('[data-app-settings] a');
    const order = await links.evaluateAll((all) => all.map((a) => a.getAttribute('href')));
    expect(order.indexOf(print)).toBe(7);
    const faults: string[] = [];
    for (const view of [...VIEWS.slice(0, 3), { width: 390, height: 844 }]) {
      await show(page, view);
      for (const fault of await layoutFaults(page)) faults.push(`${view.width}×${view.height}${view.text ? ` ${view.text} %` : ''}${view.dark ? ' dark' : ''}: ${fault}`);
      // Same treatment as the other group with a single row.
      const [data, own] = await Promise.all([2, 3].map((i) => groups.nth(i).evaluate((g) => {
        const [c, box, row] = [getComputedStyle(g), g.getBoundingClientRect(), g.querySelector('a')!.getBoundingClientRect()];
        return [c.backgroundColor, c.borderRadius, c.marginTop, Math.round(box.left), Math.round(box.width), row.height >= 44];
      })));
      expect(own).toEqual(data);
    }
    expect(faults).toEqual([]);
    await links.nth(6).focus();
    await page.keyboard.press('Tab');
    await expect(links.nth(7)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`${print}$`));
    await pause(page);
    await back(page).click();
    await expect(page.locator('[data-app-settings]')).toBeVisible();
  });

for (const language of LANGUAGES)
  test(`Layout in ${language}: nothing cut, covered or too small`, async ({ page }) => {
    test.slow();
    const faults: string[] = [];
    for (const path of ['', 'hospital/', 'doctor/', 'office/', 'print/']) {
      await page.goto(`${base(language)}boards/${path}`);
      for (const view of VIEWS) {
        await show(page, view);
        for (const fault of await layoutFaults(page)) faults.push(`${path || 'selection'} ${view.width}×${view.height}${view.text ? ` ${view.text} %` : ''}: ${fault}`);
      }
    }
    // The header of the personal board got one more link.
    await page.goto(base(language));
    for (const view of VIEWS.slice(0, 2)) {
      await show(page, view);
      for (const fault of await layoutFaults(page)) faults.push(`personal board ${view.width}${view.text ? ` ${view.text} %` : ''}: ${fault}`);
    }
    expect(faults).toEqual([]);
  });

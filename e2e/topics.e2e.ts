import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { test, expect, close, designed, offlineReady, PNG, restore, spoken, tileManager } from './helpers';
import { PRESET_IDS, PRESETS } from '../src/lib/topics';
import { layoutFaults, show, type View } from './layout-audit';

const LANGUAGES = ['de', 'en', 'fr', 'it', 'es', 'pt', 'nl', 'sv', 'pl', 'tr', 'uk', 'ru', 'zh'];
const base = (language: string) => (language === 'en' ? '/' : `/${language}/`);
const KEY = 'navigator-sprechhilfe-themen';
const MANAGE = '/de/help/my-topics/';
const SIX = ['Krankenhaus und Pflege', 'Beim Arzt', 'Apotheke und Einkauf', 'Amt und Krankenkasse', 'Zuhause und Familie', 'Unterwegs'];

const clean = (all: string[]) => all.map((w) => w.replace(/\u00ad/g, '').replace(/\s+/g, ' ').trim());
/** A second tap on the same spot within a second counts as a stray one, also between the views of one page. */
const pause = (page: Page) => page.waitForTimeout(1100);
const title = (page: Page) => page.locator('.app-title');
const back = (page: Page) => page.locator('[data-app-back]');
const main = (page: Page) => page.locator('[data-topics-main]');
const undo = (page: Page) => page.locator('[data-topics-undo]');
const alarm = (page: Page) => page.locator('dialog[data-topic-alarm]');
const listed = async (page: Page) => clean(await page.locator('[data-app-topics] > li').allTextContents());
const tileNames = async (page: Page) => clean(await page.locator('[data-tiles] .app-topic-label').allTextContents());
const shown = (page: Page) => page.locator('[data-app-tiles] > li:not([data-app-off]):not([data-app-hidden])');
const words = async (page: Page) => clean(await shown(page).locator('.app-word, .app-sentencetext, .app-phototext').allTextContents());
const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null') as { topics: { id: string; on?: boolean; name?: string; photo?: string; tiles?: string[]; off?: string[] }[]; order?: string[] } | null, KEY);
/** Prepares what an earlier visit left behind; later page changes keep what the app has stored since. */
async function given(page: Page, values: Record<string, unknown>, path: string): Promise<void> {
  await page.goto('/build.json');
  await page.evaluate((v) => Object.entries(v).forEach(([k, x]) => localStorage.setItem(k, typeof x === 'string' ? x : JSON.stringify(x))), values);
  await page.goto(path);
}
const garden = (tiles = ['durst', 'freude']) => ({ v: 1, topics: [{ id: 't:garten', name: 'Mein Garten', symbol: 'thema', tiles }] });
const add = async (page: Page, group: string, names: string[]) => {
  await page.locator('[data-open-add]').click();
  await pause(page);
  await page.locator(`[data-group="${group}"]`).click();
  await pause(page);
  for (const name of names) await page.locator('[data-group-list] label').filter({ hasText: name }).first().click();
  await main(page).click();
};
/** “Übernehmen” leads back to the list, “Fertig” there stores everything and leaves. */
const apply = async (page: Page) => {
  await main(page).click();
  await expect(title(page)).toHaveText('Meine Themen');
  await expect(main(page)).toHaveText('Fertig');
  await pause(page);
};
const save = async (page: Page) => {
  await expect(title(page)).toHaveText('Meine Themen');
  await main(page).click();
  await expect(page).not.toHaveURL(/my-topics/);
};
const own = (page: Page) => page.locator('[data-topics] [data-topic^="t:"]');
const order = async (page: Page) => clean(await page.locator('[data-topics] .app-topic-open .app-topic-label').allTextContents());
/** The grip of a topic or of a tile in the view that is open. */
const grip = (page: Page, id: string) => page.locator(`section:not([hidden]) > :is([data-topics], [data-tiles]) [data-swap="${id}"]`);
const itemOf = (page: Page, id: string) => grip(page, id).locator('xpath=ancestor-or-self::*[@data-swap-item]');
const middle = async (page: Page, id: string, part = grip(page, id)) => {
  const r = (await part.boundingBox())!;
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
};
const swapped = (all: string[], a: string, b: string) => all.map((k) => (k === a ? b : k === b ? a : k));
const drag = async (page: Page, from: { x: number; y: number }, to: { x: number; y: number }) => {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
};

test.describe('Topics', () => {
  test('without changes: the six public boards, nothing stored', async ({ page }) => {
    await page.goto('/de/boards/');
    expect(await listed(page)).toEqual(SIX);
    expect(await page.locator('[data-app-topics] a').evaluateAll((all) => all.map((a) => a.getAttribute('href')))).toEqual(['hospital', 'doctor', 'pharmacy', 'office', 'home', 'travel'].map((b) => `/de/boards/${b}/`));
    expect(await stored(page)).toBeNull();
    await expect(page.locator('.app :is([role="switch"], input[type="search"])')).toHaveCount(0);
  });

  test('damaged settings: the standard topics stay usable', async ({ page }) => {
    for (const broken of ['{', '[]', '{"v":1,"topics":7}', 'null']) {
      await given(page, { [KEY]: broken }, '/de/boards/');
      expect(await listed(page)).toEqual(SIX);
    }
  });

  test('blocked storage: the standard topics stay usable, and saving says that it failed', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('blocked', 'SecurityError'); } }));
    await page.goto('/de/boards/');
    expect(await listed(page)).toEqual(SIX);
    await page.goto(MANAGE);
    await page.locator('[data-topic-switch="travel"]').click();
    await main(page).click();
    await expect(page.locator('[data-topics-error]')).toBeVisible();
    await expect(page.locator('[data-topic-switch="travel"]')).toHaveAttribute('aria-checked', 'false');
  });

  test('all topics hidden: a short text says where to find them', async ({ page }) => {
    await given(page, { [KEY]: { v: 1, topics: ['hospital', 'doctor', 'pharmacy', 'office', 'home', 'travel'].map((id) => ({ id, on: false })) } }, '/de/boards/');
    await expect(page.locator('[data-app-no-topics]')).toBeVisible();
    await expect(page.locator('[data-app-topics]')).toBeHidden();
    await expect(page.locator('[data-app-no-topics]')).toContainText('Meine Themen');
  });

  test('an own topic speaks, pages, and Write, Draw and Settings lead back to it', async ({ page }) => {
    await given(page, { [KEY]: garden(['durst', 'freude', 'hunger', 'muede', 'angst', 'traurig', 'hilfe', 'gibt-es-nicht']) }, '/de/boards/');
    expect(await listed(page)).toEqual([...SIX, 'Mein Garten']);
    await page.getByRole('link', { name: 'Mein Garten' }).click();
    await expect(title(page)).toHaveText('Mein Garten');
    expect(await words(page)).toEqual(['Durst', 'Freude', 'Hunger', 'Müde', 'Angst', 'Traurig']);
    await pause(page);
    await page.locator('[data-app-page="1"]').click();
    expect(await words(page)).toEqual(['Hilfe']);
    await shown(page).first().locator('.app-tile').click();
    await expect(page.locator('[data-app-large-text]')).toHaveText('Ich brauche bitte Hilfe.');
    await close(page);
    expect(await spoken(page)).toEqual(['Ich brauche bitte Hilfe.']);
    await expect(page.locator('.app-yn-button').first()).toBeVisible();
    for (const [link, address] of [['[data-app-write-link]', /\/write\//], ['[data-app-settings-link]', /\/help\/$/], ['.app-actions a[href*="draw"]', /\/draw\//]] as const) {
      await pause(page);
      await page.locator(link).first().click();
      await expect(page).toHaveURL(address);
      await pause(page);
      await back(page).click();
      await expect(title(page)).toHaveText('Mein Garten');
      expect(await words(page)).toEqual(['Hilfe']);
    }
    await pause(page);
    await back(page).click();
    await expect(page).toHaveURL(/\/de\/boards\/$/);
  });

  for (const [value, per] of [['standard', 6], ['gross', 4], ['sehr-gross', 2]] as const)
    test(`Tile size ${value}: an own topic shows ${per} at a time`, async ({ page }) => {
      const tiles = ['durst', 'freude', 'hunger', 'muede', 'angst', 'traurig', 'hilfe'];
      await given(page, { [KEY]: garden(tiles), 'navigator-sprechhilfe-kachelgroesse': value }, '/de/boards/mine/#t:garten');
      const pages = Math.ceil(tiles.length / per);
      await expect(page.locator('[data-app-state]')).toHaveText(`1 von ${pages}`);
      await expect(shown(page)).toHaveCount(per);
    });

  test('a changed topic opens privately, the public board stays as it is', async ({ page }) => {
    await given(page, { [KEY]: { v: 1, topics: [{ id: 'home', tiles: ['traurig', 'durst'] }] }, 'navigator-sprechhilfe-kacheln': { traurig: { w: 'Geheim', s: 'Mein Geheimnis.' } } }, '/de/boards/');
    await page.getByRole('link', { name: 'Zuhause und Familie' }).click();
    await expect(page).toHaveURL(/\/boards\/mine\/#home$/);
    expect(await words(page)).toEqual(['Geheim', 'Durst']);
    await expect(page.locator('[data-app-boardsheet], a[href$=".pdf"]')).toHaveCount(0);
    await expect(page).toHaveTitle(/^(?!.*(Geheim|Zuhause)).*Tap for Words$/);
    await page.goto('/de/boards/home/');
    expect((await words(page))[1]).toBe('Traurig');
    await expect(page.locator('body')).not.toContainText('Geheim');
  });

  test('works offline', async ({ page, request }) => {
    await given(page, { [KEY]: garden() }, '/de/');
    await offlineReady(page);
    await request.post('/__stoerung', { data: { aus: true } });
    await designed(page, '/de/boards/');
    await page.getByRole('link', { name: 'Mein Garten' }).click();
    await expect(shown(page)).toHaveCount(2);
    expect(await words(page)).toEqual(['Durst', 'Freude']);
    await designed(page, MANAGE);
    await page.locator('[data-topic="t:garten"]').click();
    expect(await tileNames(page)).toEqual(['Durst', 'Freude']);
  });
});

test.describe('My topics', () => {
  test('is one tap away in the settings and leads back there; the home page does not change', async ({ page }) => {
    await page.goto('/de/');
    const home = await words(page);
    const order = await page.evaluate(() => localStorage.getItem('navigator-sprechhilfe-ordnung'));
    const entry = page.locator('[data-app-settings] a[href$="/my-topics/"]');
    await page.locator('[data-app-settings-link]').click();
    for (const leave of [() => back(page).click(), () => page.goBack()]) {
      await pause(page);
      await entry.click();
      await expect(title(page)).toHaveText('Meine Themen');
      await expect(back(page)).toHaveText('Zurück');
      await pause(page);
      await leave();
      await expect(page).toHaveURL(/\/de\/help\/$/);
      await expect(entry).toBeFocused();
    }
    await pause(page);
    await entry.click();
    await pause(page);
    await page.locator('[data-topic-switch="travel"]').click();
    await pause(page);
    await page.locator('[data-topic-switch="food"]').click();
    expect(await stored(page)).toBeNull();
    await main(page).click();
    await expect(page).toHaveURL(/\/de\/help\/$/);
    await expect(entry).toBeFocused();
    await pause(page);
    await back(page).click();
    await expect(page).toHaveURL(/\/de\/$/);
    await expect.poll(() => words(page)).toEqual(home);
    expect(await page.evaluate(() => localStorage.getItem('navigator-sprechhilfe-ordnung'))).toBe(order);
    await page.goto('/de/boards/');
    expect(await listed(page)).toEqual([...SIX.slice(0, 5), 'Essen und Trinken']);
  });

  test('opened by its address, “Back” leads to the settings and from there to the board', async ({ page }) => {
    await page.goto(MANAGE);
    await back(page).click();
    await expect(page).toHaveURL(/\/de\/help\/$/);
    await pause(page);
    await back(page).click();
    await expect(page).toHaveURL(/\/de\/$/);
  });

  test('hide, swap, remove and undo; the order on the board is the one shown', async ({ page }) => {
    await page.goto(MANAGE);
    await page.locator('[data-topic="home"]').click();
    const before = await tileNames(page);
    await page.locator('[data-tile-switch="traurig"]').click();
    await grip(page, 'freude').click();
    await grip(page, 'angst').click();
    await expect(grip(page, 'freude')).toBeFocused();
    expect((await tileNames(page)).slice(0, 3)).toEqual(['Angst', 'Traurig', 'Freude']);
    expect(await tileNames(page)).toEqual(swapped(before, 'Freude', 'Angst'));
    await pause(page);
    await page.locator('[data-tile="freude"]').click();
    await expect(page.locator('.app-topic-actions button')).toHaveText(['Aus dem Thema entfernen']);
    await page.locator('[data-remove]').click();
    expect(await tileNames(page)).not.toContain('Freude');
    await undo(page).click();
    expect(await tileNames(page)).toEqual(swapped(before, 'Freude', 'Angst'));
    await apply(page);
    expect(await stored(page)).toBeNull();
    await save(page);
    await page.goto('/de/boards/mine/#home');
    expect((await words(page)).slice(0, 2)).toEqual(['Angst', 'Freude']);
    await page.goto(MANAGE);
    await page.locator('[data-topic="home"]').click();
    await pause(page);
    await page.locator('[data-topic-reset]').click();
    expect(await tileNames(page)).toEqual(before);
    await apply(page);
    await save(page);
    await page.goto('/de/boards/');
    await expect(page.getByRole('link', { name: 'Zuhause und Familie' })).toHaveAttribute('href', '/de/boards/home/');
  });

  test('hiding and showing a topic keeps the order inside', async ({ page }) => {
    await given(page, { [KEY]: { v: 1, topics: [{ id: 'home', tiles: ['traurig', 'durst', 'freude'] }] } }, MANAGE);
    for (const checked of ['false', 'true']) {
      await page.locator('[data-topic-switch="home"]').click();
      await expect(page.locator('[data-topic-switch="home"]')).toHaveAttribute('aria-checked', checked);
    }
    await page.locator('[data-topic="home"]').click();
    expect(await tileNames(page)).toEqual(['Traurig', 'Durst', 'Freude']);
  });

  test('create, rename and delete an own topic', async ({ page }) => {
    await page.goto(MANAGE);
    await page.locator('[data-create]').click();
    await expect(title(page)).toHaveText('Neues Thema');
    await main(page).click();
    await expect(page.locator('[data-name-error]')).toBeVisible();
    await expect(page.locator('#app-topic-name')).toBeFocused();
    await page.locator('#app-topic-name').fill('  Mein   Garten ');
    await page.locator('[data-open-image]').click();
    await pause(page);
    await page.locator('[data-open-symbol]').click();
    await pause(page);
    await page.locator('[data-topic-symbol="freude"]').click();
    await expect(page.locator('[data-open-image]')).toBeFocused();
    await apply(page);
    // Without tiles it is kept, but it is no board yet.
    await expect(own(page)).toContainText('Noch keine Kacheln');
    await expect(own(page)).toBeFocused();
    await save(page);
    await page.goto('/de/boards/');
    expect(await listed(page)).toEqual(SIX);
    await page.goto(MANAGE);
    await own(page).click();
    await add(page, 'beduerfnisse', ['Durst', 'Hunger']);
    expect(await tileNames(page)).toEqual(['Durst', 'Hunger']);
    // Already there: shown as present, cannot be added twice.
    await page.locator('[data-open-add]').click();
    await page.locator('#app-topic-search').fill('dúrst');
    await expect(page.locator('[data-results] input')).toBeDisabled();
    await expect(page.locator('[data-results] input')).toBeChecked();
    await page.locator('#app-topic-search').fill('xyzxyz');
    await expect(page.locator('[data-nothing]')).toBeVisible();
    await back(page).click();
    await page.locator('#app-topic-name').fill('Balkon');
    await apply(page);
    await save(page);
    await page.goto('/de/boards/');
    expect(await listed(page)).toEqual([...SIX, 'Balkon']);
    await page.goto(MANAGE);
    await own(page).click();
    await page.locator('[data-topic-delete]').click();
    await page.waitForTimeout(700);
    await alarm(page).locator('[data-alarm-yes]').click();
    await expect(own(page)).toHaveCount(0);
    await expect(page.locator('[data-topic="feelings"]')).toBeFocused();
    await undo(page).click();
    await expect(own(page)).toHaveCount(1);
    await undo(page).click({ force: true });
    await save(page);
    expect((await stored(page))!.topics.find((x) => x.name === 'Balkon')!.tiles).toEqual(['durst', 'hunger']);
  });

  test('an own topic takes a photo instead of a symbol, everywhere it is shown; undo and a symbol replace it', async ({ page }) => {
    const photo = async () => (await stored(page))!.topics[0].photo;
    const picture = page.locator('[data-topic-image] image');
    const choose = async (file: Parameters<ReturnType<Page['locator']>['setInputFiles']>[0]) => {
      await pause(page);
      await page.locator('[data-open-image]').click();
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), pause(page).then(() => page.locator('[data-topic-gallery]').click())]);
      await chooser.setFiles(file as string);
    };
    await given(page, { [KEY]: garden() }, MANAGE);
    await page.locator('[data-topic="t:garten"]').click();
    await choose({ name: 'x.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('no picture') });
    await expect(page.locator('[data-photo-error]')).toBeVisible();
    await expect(picture).toHaveAttribute('href', /thema/);
    await choose(PNG);
    await expect(picture).toHaveAttribute('href', /^data:image\/jpeg/);
    await expect(page.locator('[data-photo-error]')).toBeHidden();
    await expect(page.locator('[data-photo-loading]')).toBeHidden();
    await undo(page).click();
    await expect(picture).toHaveAttribute('href', /thema/);
    await choose(PNG);
    await expect(picture).toHaveAttribute('href', /^data:/);
    // Leaving without saving asks, and nothing is stored.
    await back(page).click();
    await expect(alarm(page)).toBeVisible();
    await page.waitForTimeout(700);
    await alarm(page).locator('[data-alarm-stay]').click();
    expect(await photo()).toBeUndefined();
    await apply(page);
    await expect(own(page).locator('image')).toHaveAttribute('href', /^data:/);
    expect(await photo()).toBeUndefined();
    await save(page);
    expect(await photo()).toMatch(/^data:image\/jpeg;base64,/);
    await page.goto('/de/boards/');
    await expect(page.locator('[data-app-topic="t:garten"] image')).toHaveAttribute('href', /^data:/);
    await page.goto(MANAGE);
    await page.locator('[data-topic="t:garten"]').click();
    await pause(page);
    await page.locator('[data-open-image]').click();
    await pause(page);
    await page.locator('[data-open-symbol]').click();
    await expect(page.locator('[data-topic-symbol][aria-pressed="true"]')).toHaveCount(0);
    await pause(page);
    await page.locator('[data-topic-symbol="freude"]').click();
    await apply(page);
    await save(page);
    expect(await photo()).toBeUndefined();
  });

  test('the camera is offered on touch devices only', async ({ page, browser, baseURL }) => {
    const open = async (p: Page) => {
      await given(p, { [KEY]: garden() }, `${baseURL}${MANAGE}`);
      await p.locator('[data-topic="t:garten"]').click();
      await p.locator('[data-open-image]').click();
      await expect(p.locator('[data-topic-gallery]')).toBeVisible();
    };
    await open(page);
    const touch = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
    await expect(page.locator('[data-topic-camera]')).toBeVisible({ visible: touch });
    const phone = await browser.newContext({ baseURL, hasTouch: !touch, isMobile: !touch });
    const other = await phone.newPage();
    await open(other);
    await expect(other.locator('[data-topic-camera]')).toBeVisible({ visible: !touch });
    await phone.close();
  });

  test('unsaved changes: Back, browser back and Escape ask first', async ({ page }) => {
    await page.goto('/de/help/');
    await page.goto(MANAGE);
    await page.locator('[data-topic="home"]').click();
    // Nothing changed: no question.
    await page.goBack();
    await expect(title(page)).toHaveText('Meine Themen');
    await page.locator('[data-topic="home"]').click();
    await page.locator('[data-tile-switch="traurig"]').click();
    for (const leave of [() => back(page).click(), () => page.goBack(), () => page.keyboard.press('Escape')]) {
      await leave();
      await expect(alarm(page)).toBeVisible();
      await page.waitForTimeout(700);
      await alarm(page).locator('[data-alarm-stay]').click();
      await expect(title(page)).toHaveText('Zuhause und Familie');
    }
    await page.goBack();
    await page.waitForTimeout(700);
    await alarm(page).locator('[data-alarm-yes]').click();
    await expect(title(page)).toHaveText('Meine Themen');
    expect(await stored(page)).toBeNull();
    await page.locator('[data-topic-switch="home"]').click();
    await page.goBack();
    await page.waitForTimeout(700);
    await alarm(page).locator('[data-alarm-yes]').click();
    await expect(page).not.toHaveURL(/my-topics/);
    expect(await stored(page)).toBeNull();
  });

  test('a new tile is created with the usual editor and stands in the topic and on the home page', async ({ page }) => {
    await given(page, { [KEY]: garden() }, MANAGE);
    await page.locator('[data-topic="t:garten"]').click();
    await page.locator('[data-open-add]').click();
    await page.locator('[data-app-tile-new]').click();
    await page.locator('#app-new-sentence').fill('Ich will gießen.');
    await page.locator('[data-app-new] [type="submit"]').click();
    await expect(title(page)).toHaveText('Mein Garten');
    await expect.poll(async () => (await tileNames(page)).length).toBe(3);
    await apply(page);
    await save(page);
    await page.goto('/de/boards/mine/#t:garten');
    await expect(shown(page)).toHaveCount(3);
    await shown(page).last().locator('.app-tile').click();
    await expect(page.locator('[data-app-large-text]')).toHaveText('Ich will gießen.');
    await page.goto('/de/');
    await expect(page.locator('[data-app-start] li[data-app-own="satz"]')).toHaveCount(1);
  });

  test('changing the text of an own tile keeps its places; deleting it removes them, and undo brings them back', async ({ page }) => {
    await given(page, { 'navigator-sprechhilfe-saetze': ['Ich will gießen.'], [KEY]: garden() }, MANAGE);
    await page.locator('[data-topic="t:garten"]').click();
    await add(page, 'own', ['gießen']);
    // In the middle, so that a changed place would be noticed.
    await pause(page);
    await page.locator('[data-tiles] [data-swap^="s:"]').click();
    await pause(page);
    await grip(page, 'freude').click();
    await apply(page);
    await save(page);
    const place = async () => (await stored(page))!.topics.find((x) => x.id === 't:garten')!.tiles!;
    const before = await place();
    expect(before.map((k) => k.slice(0, 2))).toEqual(['du', 's:', 'fr']);
    await page.goto('/de/');
    const tile = page.locator('[data-app-start] li[data-app-own="satz"] .app-tile');
    for (let i = 0; i < 6 && !(await tile.isVisible()); i++) await page.locator('[data-app-page="1"]').click();
    await tile.click();
    await page.waitForTimeout(700);
    await page.locator('[data-app-large-edit]').click();
    await page.locator('#app-new-sentence').fill('Ich will Tomaten gießen.');
    await page.locator('[data-app-new] [type="submit"]').click();
    await expect.poll(async () => (await place())[1]).not.toBe(before[1]);
    expect((await place()).map((k) => k.slice(0, 2))).toEqual(['du', 's:', 'fr']);
    await page.goto('/de/boards/mine/#t:garten');
    await expect(shown(page)).toHaveCount(3);
  });

  test('a photo with a recording is shown in the topic', async ({ page }) => {
    await page.goto('/de/');
    await tileManager(page);
    await page.locator('[data-app-tile-new]').click();
    await page.locator('#app-new-sentence').fill('Mein Hund');
    await page.locator('[data-app-photo-choice]').setInputFiles(PNG);
    await page.locator('[data-app-new] [type="submit"]').click();
    await expect(page.locator('[data-app-tiles] > li[data-app-own="foto"]')).toHaveCount(1);
    await page.goto(MANAGE);
    await page.locator('[data-topic="home"]').click();
    await pause(page);
    await add(page, 'own', ['Mein Hund']);
    await pause(page);
    await apply(page);
    await save(page);
    await page.goto('/de/boards/mine/#home');
    await page.locator('[data-app-page="1"]').click();
    await expect(shown(page).last().locator('img')).toBeVisible();
    // Restored on another device together with its photo.
    await page.goto('/de/help/backup/');
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-app-backup-save]').click()]);
    await expect(page.locator('[data-app-backup-message]')).toContainText('Themen');
    const file = await download.path();
    await page.evaluate(() => (localStorage.clear(), new Promise((r) => (indexedDB.deleteDatabase('navigator-sprechhilfe-fotos').onsuccess = r))));
    await page.goto('/de/help/backup/');
    await restore(page, file);
    await expect(page.locator('[data-app-backup-message]')).toContainText('Ihre Themen sind geladen.');
    await page.goto('/de/boards/mine/#home');
    await page.locator('[data-app-page="1"]').click();
    await expect(shown(page).last().locator('img')).toBeVisible();
  });

  test('two windows: nothing is overwritten without a word', async ({ page, context }) => {
    await given(page, { [KEY]: garden() }, MANAGE);
    const other = await context.newPage();
    await other.goto(MANAGE);
    await page.locator('[data-topic="t:garten"]').click();
    await page.locator('[data-tile-switch="durst"]').click();
    await other.locator('[data-topic="t:garten"]').click();
    await add(other, 'beduerfnisse', ['Hunger']);
    await pause(other);
    await apply(other);
    await save(other);
    await apply(page);
    await main(page).click();
    await expect(page.locator('[data-topics-error]')).toBeVisible();
    await expect(undo(page)).toHaveAttribute('aria-disabled', 'false');
    expect((await stored(page))!.topics[0].tiles).toEqual(['durst', 'freude', 'hunger']);
    // Another topic is no conflict: both changes are kept.
    await other.bringToFront();
    await other.goto(MANAGE);
    await other.locator('[data-topic-switch="travel"]').click();
    await page.bringToFront();
    await pause(page);
    await save(page);
    expect((await stored(page))!.topics[0].off).toEqual(['durst']);
    await other.bringToFront();
    await main(other).click();
    await expect.poll(async () => (await stored(page))!.topics.map((x) => x.id).sort()).toEqual(['t:garten', 'travel']);
  });

  test('keyboard alone is enough', async ({ page }) => {
    await page.goto(MANAGE);
    await page.locator('[data-topic="home"]').focus();
    await page.keyboard.press('Enter');
    await expect(title(page)).toBeFocused();
    // Grip, tile, switch: the order in which they stand.
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Freude: Position ändern' })).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-tile="freude"]')).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    await expect(page.getByRole('switch', { name: 'Freude: Anzeigen' })).toHaveAttribute('aria-checked', 'false');
    await expect(page.getByRole('switch', { name: 'Freude: Anzeigen' })).toBeFocused();
    await main(page).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-topic="home"]')).toBeFocused();
  });
});

test.describe('One list of all topics', () => {
  const START = [...SIX, 'Gespräche und Wünsche', 'Essen und Trinken', 'Freizeit und Interessen', 'Gefühle und Wohlbefinden'];

  test('ready-made and own topics stand in one list, “New topic” above it; name and switch do different things', async ({ page }) => {
    await given(page, { [KEY]: { v: 1, topics: garden().topics, order: ['t:garten', 'food'] } }, MANAGE);
    await expect(page.locator('[data-view="list"] .app-topic-list')).toHaveCount(1);
    await expect(page.locator('[data-view="list"] h2')).toHaveText(['Themen']);
    await expect(page.locator('[data-view="list"] .app-button')).toHaveCount(0);
    await expect(page.locator('[data-topics] [data-swap]')).toHaveCount(START.length + 1);
    expect(await order(page)).toEqual(['Mein Garten', 'Essen und Trinken', ...START.filter((n) => n !== 'Essen und Trinken')]);
    await expect(page.locator('[data-create]')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('[data-topics] [role="switch"]').first()).toHaveText('');
    await page.getByRole('switch', { name: 'Mein Garten: Anzeigen' }).click();
    await expect(title(page)).toHaveText('Meine Themen');
    await expect(page.locator('[data-topic-switch="t:garten"]')).toHaveAttribute('aria-checked', 'false');
    await page.locator('[data-topic="t:garten"]').click();
    await expect(title(page)).toHaveText('Mein Garten');
    await expect(page.locator('[data-view="topic"]').getByRole('switch', { name: 'Mein Garten: Anzeigen' })).toHaveCount(0);
  });

  test('two grips one after the other swap two topics: undo, leaving and saving; “Topics” shows the same order', async ({ page }) => {
    await given(page, { [KEY]: garden() }, MANAGE);
    const home = await page.evaluate(() => localStorage.getItem('navigator-sprechhilfe-ordnung'));
    const before = [...START, 'Mein Garten'];
    const after = swapped(before, 'Mein Garten', START[0]);
    const swap = async () => {
      await pause(page);
      await grip(page, 't:garten').click();
      await pause(page);
      await grip(page, 'hospital').click();
      expect(await order(page)).toEqual(after);
    };
    const hint = page.locator('[data-topics-hint] span');
    await expect(hint).toHaveText('Tippen Sie nacheinander auf die sechs Punkte zweier Themen, um ihre Plätze zu tauschen.');
    await grip(page, 't:garten').click();
    await expect(grip(page, 't:garten')).toHaveAttribute('aria-pressed', 'true');
    await expect(hint).toHaveText('Tippen Sie jetzt bei der zweiten Zeile auf die sechs Punkte.');
    // The switch keeps its job, and the choice stays.
    await page.locator('[data-topic-switch="doctor"]').click();
    expect(await order(page)).toEqual(before);
    await grip(page, 't:garten').click();
    await expect(page.locator('[data-topics] [aria-pressed="true"]')).toHaveCount(0);
    await swap();
    await expect(title(page)).toHaveText('Meine Themen');
    await undo(page).click();
    expect(await order(page)).toEqual(before);
    await expect(page.locator('[data-topic-switch="doctor"]')).toHaveAttribute('aria-checked', 'false');
    await swap();
    // Another view and back: nothing is lost, and nothing is stored yet.
    await pause(page);
    await page.locator('[data-topic="hospital"]').click();
    await back(page).click();
    expect(await order(page)).toEqual(after);
    expect(await stored(page)).toEqual(garden());
    await save(page);
    await page.goto('/de/boards/');
    expect(await listed(page)).toEqual(['Mein Garten', 'Apotheke und Einkauf', 'Amt und Krankenkasse', 'Zuhause und Familie', 'Unterwegs', 'Krankenhaus und Pflege']);
    await expect(page.locator('.app :is([data-swap], [role="switch"])')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('navigator-sprechhilfe-ordnung'))).toBe(home);
    // Shown again, a topic stands in its own place.
    await page.goto(MANAGE);
    expect(await order(page)).toEqual(after);
    await page.locator('[data-topic-switch="doctor"]').click();
    await save(page);
    await page.goto('/de/boards/');
    expect((await listed(page)).slice(0, 2)).toEqual(['Mein Garten', 'Beim Arzt']);
    // Leaving without “Done” drops a swap.
    await page.goto(MANAGE);
    await grip(page, 'doctor').click();
    await pause(page);
    await grip(page, 'food').click();
    expect(await order(page)).not.toEqual(after);
    await back(page).click();
    await page.waitForTimeout(700);
    await alarm(page).locator('[data-alarm-yes]').click();
    await expect(page).not.toHaveURL(/my-topics/);
    await page.goto(MANAGE);
    expect(await order(page)).toEqual(after);
  });

  test('mouse: a grip dragged onto another row swaps the two; name and switch cannot be dragged', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 960 });
    await page.goto(MANAGE);
    const [from, to] = [await middle(page, 'hospital'), await middle(page, 'office')];
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    // Anywhere on the other row is enough.
    await page.mouse.move(to.x + 120, to.y, { steps: 8 });
    await expect(itemOf(page, 'office')).toHaveAttribute('data-app-target', '');
    // Escape ends dragging and leaves the page alone.
    await page.keyboard.press('Escape');
    await page.mouse.up();
    expect(await order(page)).toEqual(START);
    for (const part of ['[data-topic="hospital"]', '[data-topic-switch="hospital"]']) {
      const at = await middle(page, 'hospital', page.locator(part));
      await drag(page, at, { x: at.x, y: to.y });
      expect(await order(page)).toEqual(START);
    }
    await drag(page, from, to);
    expect(await order(page)).toEqual(swapped(START, SIX[0], SIX[3]));
    await expect(page.locator('.app-arrange-shadow, [data-app-chosen], [data-app-target]')).toHaveCount(0);
    await expect(title(page)).toHaveText('Meine Themen');
  });

  for (const [view, ids, names] of [['list', ['pharmacy', 'office'], order], ['topic', ['kalt', 'warm'], tileNames]] as const)
    test(`finger, ${view}: hold a grip and drag to swap; a swipe across the grips scrolls and swaps nothing`, async ({ browser, baseURL }) => {
      const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true });
      const page = await context.newPage();
      await page.goto(MANAGE);
      if (view === 'topic') await page.locator('[data-topic="hospital"]').click();
      await pause(page);
      const before = await names(page);
      const cdp = await context.newCDPSession(page);
      const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', p?: { x: number; y: number }) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
      const move = async (from: { x: number; y: number }, to: { x: number; y: number }) => {
        for (let i = 1; i <= 10; i++) await send('touchMove', { x: from.x, y: from.y + ((to.y - from.y) * i) / 10 });
        await send('touchEnd');
      };
      const y = () => page.evaluate(() => Math.max(scrollY, document.querySelector('[data-app-root]')!.scrollTop));
      const [a, b] = ids;
      const start = await middle(page, a);
      await send('touchStart', start);
      await move(start, { x: start.x, y: start.y - 150 });
      await expect.poll(y).toBeGreaterThan(50);
      expect(await names(page)).toEqual(before);
      await expect(page.locator('[data-app-chosen]')).toHaveCount(0);
      await pause(page);
      await grip(page, a).evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const [from, to] = [await middle(page, a), await middle(page, b)];
      await send('touchStart', from);
      await expect(page.locator('.app-arrange-shadow')).toBeVisible();
      await move(from, to);
      await expect.poll(() => names(page)).toEqual(swapped(before, before[2], before[3]));
      await context.close();
    });

  for (const [size, per] of [['standard', 6], ['gross', 4], ['sehr-gross', 2]] as const)
    test(`tiles of a topic, ${per} on a page: swapped across pages, hidden and unknown ones keep their place, also after saving`, async ({ page }) => {
      const tiles = ['durst', 'neu-in-version-9', 'freude', 'hunger', 'muede', 'angst', 'traurig', 'hilfe', 'schmerzen'];
      await given(page, { [KEY]: { v: 1, topics: [{ id: 't:garten', name: 'Mein Garten', symbol: 'thema', tiles, off: ['hunger'] }] }, 'navigator-sprechhilfe-kachelgroesse': size }, MANAGE);
      await page.locator('[data-topic="t:garten"]').click();
      await expect(page.locator('[data-tiles] h3')).toHaveCount(Math.ceil(7 / per));
      await pause(page);
      await grip(page, 'schmerzen').click();
      await pause(page);
      await grip(page, 'durst').click();
      await expect(page.locator('[data-tiles] [data-swap]').first()).toHaveAttribute('data-swap', 'schmerzen');
      await apply(page);
      await save(page);
      const after = swapped(tiles, 'schmerzen', 'durst');
      expect((await stored(page))!.topics[0]).toMatchObject({ tiles: after, off: ['hunger'] });
      await page.goto('/de/boards/mine/#t:garten');
      expect((await words(page))[0]).toBe('Schmerzen');
      await expect(page.locator('[data-swap]')).toHaveCount(0);
      await page.goto(MANAGE);
      await page.locator('[data-topic="t:garten"]').click();
      expect(await page.locator('[data-tiles] [data-swap]').evaluateAll((all) => all.map((e) => (e as HTMLElement).dataset.swap))).toEqual(after.filter((k) => k !== 'neu-in-version-9'));
      await expect(page.locator('[data-tile-switch="hunger"]')).toHaveAttribute('aria-checked', 'false');
    });

  test('swapping with the keyboard alone', async ({ page }) => {
    await page.goto(MANAGE);
    await page.locator('[data-open-sets]').focus();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Krankenhaus und Pflege: Position ändern' })).toBeFocused();
    await page.keyboard.press('Space');
    await expect(grip(page, 'hospital')).toHaveAttribute('aria-pressed', 'true');
    for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
    await expect(grip(page, 'pharmacy')).toBeFocused();
    await page.keyboard.press('Enter');
    expect(await order(page)).toEqual(swapped(START, SIX[0], SIX[2]));
    await expect(grip(page, 'hospital')).toBeFocused();
    await expect(page.locator('[data-app-sr-status], [role="status"]').filter({ hasText: 'Getauscht: „Krankenhaus und Pflege“ und „Apotheke und Einkauf“' })).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(alarm(page)).toBeVisible();
    await expect(alarm(page)).toContainText('Ihre Änderungen an den Themen werden nicht gespeichert. Ihre Kacheln bleiben erhalten.');
  });

  for (const [width, height] of [[320, 568], [390, 844]])
    test(`${width} px with enlarged text: the buttons at the bottom leave room for the topics`, async ({ page }) => {
      for (const path of [MANAGE, '/help/my-topics/', '/ru/help/my-topics/', '/fr/help/my-topics/'])
        for (const text of [125, 150, 200]) {
          await page.goto(path);
          await show(page, { width, height, text });
          for (const view of ['list', 'topic']) {
            if (view === 'topic') await page.locator('[data-topic="hospital"]').click();
            const covered = () => page.locator('[data-topics-footer]').evaluate((el) => (getComputedStyle(el).position === 'static' ? 0 : (el as HTMLElement).offsetHeight / innerHeight));
            await expect.poll(covered, `${path} ${text} % ${view}`).toBeLessThan(0.25);
            for (const button of await page.locator('[data-topics-footer] button').all()) expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(48);
            await page.locator(`[data-view="${view}"] [data-swap]`).last().focus();
            await expect(page.locator(':focus')).toBeInViewport({ ratio: 0.9 });
            await main(page).focus();
            // Enlarged text gives fractions of a pixel.
            await expect(main(page)).toBeInViewport({ ratio: 0.99 });
          }
        }
    });

  test('one draft: views are taken over, only “Done” stores; leaving a view drops only that view', async ({ page }) => {
    await page.goto('/de/help/');
    await page.goto(MANAGE);
    await page.locator('[data-topic-switch="travel"]').click();
    await page.locator('[data-topic="home"]').click();
    await page.locator('[data-tile-switch="traurig"]').click();
    await apply(page);
    expect(await stored(page)).toBeNull();
    await page.locator('[data-topic="doctor"]').click();
    await page.locator('[data-tile-switch]').first().click();
    await page.goBack();
    await page.waitForTimeout(700);
    await alarm(page).locator('[data-alarm-yes]').click();
    await expect(title(page)).toHaveText('Meine Themen');
    await expect(page.locator('[data-topic-switch="travel"]')).toHaveAttribute('aria-checked', 'false');
    // A new topic that is left is gone, too.
    await page.locator('[data-create]').click();
    await back(page).click();
    await expect(own(page)).toHaveCount(0);
    await undo(page).click();
    await page.locator('[data-topic="home"]').click();
    await expect(page.locator('[data-tile-switch="traurig"]')).toHaveAttribute('aria-checked', 'true');
    await pause(page);
    await back(page).click();
    await page.locator('[data-topic="home"]').click();
    await page.locator('[data-tile-switch="traurig"]').click();
    await apply(page);
    await save(page);
    expect((await stored(page))!.topics.map((x) => x.id).sort()).toEqual(['home', 'travel']);
  });

  test('a new tile is stored at once and stays when its topic is dropped', async ({ page }) => {
    await given(page, { [KEY]: garden() }, MANAGE);
    await page.locator('[data-topic="t:garten"]').click();
    await page.locator('[data-open-add]').click();
    await page.locator('[data-app-tile-new]').click();
    await page.locator('#app-new-sentence').fill('Ich will gießen.');
    await page.locator('[data-app-new] [type="submit"]').click();
    await expect.poll(async () => (await tileNames(page)).length).toBe(3);
    await apply(page);
    await back(page).click();
    await expect(alarm(page)).toContainText('Ihre Kacheln bleiben erhalten.');
    await page.waitForTimeout(700);
    await alarm(page).locator('[data-alarm-yes]').click();
    await expect(page).not.toHaveURL(/my-topics/);
    expect(await stored(page)).toEqual(garden());
    expect(await page.evaluate(() => localStorage.getItem('navigator-sprechhilfe-saetze'))).toContain('gießen');
  });

  test('a changed standard tile looks and sounds the same in an unchanged topic; the public board does not know it', async ({ page }) => {
    await given(page, { 'navigator-sprechhilfe-kacheln': { traurig: { w: 'Betrübt', s: 'Ich bin betrübt.', b: 'angst' } } }, '/de/boards/');
    const address = (name: string) => page.getByRole('link', { name }).getAttribute('href');
    expect(await address('Zuhause und Familie')).toBe('/de/boards/mine/#home');
    expect(await address('Unterwegs')).toBe('/de/boards/travel/');
    await page.getByRole('link', { name: 'Zuhause und Familie' }).click();
    await expect(title(page)).toHaveText('Zuhause');
    expect((await words(page))[1]).toBe('Betrübt');
    const tile = shown(page).nth(1);
    await expect(tile.locator('image')).toHaveAttribute('href', /\/angst\./);
    await tile.locator('.app-tile').click();
    await expect(page.locator('[data-app-large-text]')).toHaveText('Ich bin betrübt.');
    await close(page);
    expect(await spoken(page)).toEqual(['Ich bin betrübt.']);
    await pause(page);
    await page.locator('[data-app-write-link]').first().click();
    await expect(page).toHaveURL(/\/write\//);
    await pause(page);
    await back(page).click();
    await expect(title(page)).toHaveText('Zuhause');
    await page.goto('/de/boards/home/');
    expect((await words(page))[1]).toBe('Traurig');
    await expect(page.locator('body')).not.toContainText('etrübt');
    expect(await stored(page)).toBeNull();
  });
});

test.describe('Templates', () => {
  const visible = (page: Page) => page.locator('[data-topics] [role="switch"][aria-checked="true"]').evaluateAll((all) => all.map((b) => (b as HTMLElement).dataset.topicSwitch!));
  const ids = (page: Page) => page.locator('[data-topics] [data-topic]').evaluateAll((all) => all.map((b) => (b as HTMLElement).dataset.topic!));
  const toggle = (page: Page, id: string) => page.locator(`[data-topic-switch="${id}"]`);
  const choose = async (page: Page, id: string) => {
    await page.locator('[data-open-sets]').click();
    await expect(title(page)).toHaveText('Vorlagen');
    await pause(page);
    await page.locator(`[data-preset="${id}"]`).click();
    await expect(title(page)).toHaveText('Meine Themen');
    await pause(page);
  };
  const photo = `data:image/png;base64,${readFileSync(PNG).toString('base64')}`;
  /** Everything a template must leave alone: a sorted list, a changed topic, own topics (one hidden, one with a photo). */
  const ORDER = ['travel', 't:garten', 'home', 'hospital', 'feelings', 'doctor', 't:enkel', 'pharmacy', 'office', 'conversation', 'food', 'leisure'];
  const MINE = {
    v: 1,
    topics: [{ id: 'home', tiles: ['traurig', 'durst', 'freude'], off: ['durst'] }, { ...garden().topics[0], photo }, { id: 't:enkel', on: false, name: 'Enkel', symbol: 'freude', tiles: ['freude'] }],
    order: ORDER,
  };
  const FIRST = ['travel', 't:garten', 'home', 'hospital', 'doctor', 'pharmacy', 'office'];
  const inOrder = (all: readonly string[]) => ORDER.filter((id) => all.includes(id));

  test('each one leads straight back to the one list and changes only which ready-made topics are shown', async ({ page }) => {
    await given(page, { [KEY]: MINE }, MANAGE);
    await page.locator('[data-open-sets]').click();
    await expect(page.locator('[data-preset]')).toHaveCount(4);
    await expect(page.locator('[data-view="sets"]')).toContainText('Wählen Sie eine Vorlage. Danach können Sie Ihre Themen anpassen.');
    await expect(page.locator('[data-view="sets"] input')).toHaveCount(0);
    await expect(page.locator('[data-topics-footer]')).toBeHidden();
    // Looking at them and going back changes nothing.
    await back(page).click();
    await expect(page.locator('[data-open-sets]')).toBeFocused();
    expect(await visible(page)).toEqual(FIRST);
    await expect(undo(page)).toHaveAttribute('aria-disabled', 'true');
    await pause(page);

    for (const id of PRESET_IDS) {
      await choose(page, id);
      expect(await visible(page), id).toEqual(inOrder([...PRESETS[id], 't:garten']));
      expect(await ids(page), id).toEqual(ORDER);
      await expect(page.locator('[data-open-sets]')).toBeFocused();
      await expect(page.locator('[data-app-announcement]').filter({ hasText: 'wurde übernommen.' })).toHaveCount(1);
      expect(await stored(page)).toEqual(MINE);
    }
    // Each of them was one step.
    for (const id of [...PRESET_IDS].reverse().slice(1)) {
      await undo(page).click();
      expect(await visible(page), id).toEqual(inOrder([...PRESETS[id], 't:garten']));
    }
    await undo(page).click();
    expect(await visible(page)).toEqual(FIRST);
    await expect(undo(page)).toHaveAttribute('aria-disabled', 'true');
  });

  test('afterwards the list is edited as always, and “Undo” goes back step by step', async ({ page }) => {
    await given(page, { [KEY]: MINE }, MANAGE);
    await toggle(page, 'travel').click();
    await choose(page, 'home');
    const applied = await visible(page);
    // The same selection again is no step of its own.
    await choose(page, 'home');
    await toggle(page, 'doctor').click();
    await toggle(page, 'food').click();
    await grip(page, 't:garten').click();
    await grip(page, 'feelings').click();
    const tapped = swapped(ORDER, 't:garten', 'feelings');
    expect(await ids(page)).toEqual(tapped);
    await grip(page, 'hospital').focus();
    await page.keyboard.press('Space');
    await grip(page, 't:garten').focus();
    await page.keyboard.press('Enter');
    const typed = swapped(tapped, 'hospital', 't:garten');
    expect(await ids(page)).toEqual(typed);
    await grip(page, 'travel').scrollIntoViewIfNeeded();
    await drag(page, await middle(page, 'travel'), await middle(page, 'home'));
    expect(await ids(page)).toEqual(swapped(typed, 'travel', 'home'));

    await undo(page).click();
    expect(await ids(page)).toEqual(typed);
    await undo(page).click();
    expect(await ids(page)).toEqual(tapped);
    await undo(page).click();
    expect(await ids(page)).toEqual(ORDER);
    await expect(toggle(page, 'food')).toHaveAttribute('aria-checked', 'false');
    await undo(page).click();
    await undo(page).click();
    expect(await visible(page)).toEqual(applied);
    await undo(page).click();
    expect(await visible(page)).toEqual(FIRST.filter((id) => id !== 'travel'));
    await undo(page).click();
    expect(await visible(page)).toEqual(FIRST);
    await expect(undo(page)).toHaveAttribute('aria-disabled', 'true');
    expect(await stored(page)).toEqual(MINE);
  });

  test('only “Done” stores: leaving drops the choice, saving keeps it after a reload and touches nothing else', async ({ page }) => {
    await given(page, { [KEY]: MINE, 'navigator-sprechhilfe-kachelgroesse': 'gross', 'navigator-sprechhilfe-tempo': 'slow', 'navigator-sprechhilfe-einstellungen': 'gesehen' }, '/de/');
    const home = await words(page);
    const others = () => page.evaluate((k) => Object.fromEntries(Object.entries(localStorage).filter(([x]) => x !== k)), KEY);
    const rest = await others();
    await page.goto(MANAGE);
    await choose(page, 'home');
    await page.goBack();
    await expect(alarm(page)).toBeVisible();
    await pause(page);
    await alarm(page).locator('[data-alarm-yes]').click();
    await expect(page).not.toHaveURL(/my-topics/);
    expect(await stored(page)).toEqual(MINE);

    await page.goto(MANAGE);
    await choose(page, 'home');
    // Contents of a topic can still be changed before saving.
    await page.locator('[data-topic="food"]').click();
    await pause(page);
    await page.locator('[data-tile-switch="durst"]').click();
    await apply(page);
    await toggle(page, 'leisure').click();
    await save(page);
    await page.goto(MANAGE);
    expect(await visible(page)).toEqual(inOrder(['t:garten', 'home', 'conversation', 'food', 'feelings']));
    expect(await ids(page)).toEqual(ORDER);
    const now = (await stored(page))!;
    for (const topic of MINE.topics) expect(now.topics.find((x) => x.id === topic.id)).toEqual(topic);
    expect(now.topics.find((x) => x.id === 'food')!.off).toEqual(['durst']);
    expect(await others()).toEqual(rest);
    await page.goto('/de/boards/');
    expect(await listed(page)).toEqual(['Mein Garten', 'Zuhause und Familie', 'Gefühle und Wohlbefinden', 'Gespräche und Wünsche', 'Essen und Trinken']);
    await page.goto('/de/');
    expect(await words(page)).toEqual(home);
  });

  test('two windows: a template does not overwrite a topic the other window has changed', async ({ page, context }) => {
    await page.goto(MANAGE);
    await choose(page, 'home');
    const other = await context.newPage();
    await other.goto(MANAGE);
    await other.locator('[data-topic="travel"]').click();
    await pause(other);
    await other.locator('[data-tile-switch]').first().click();
    await apply(other);
    await save(other);
    const theirs = await stored(other);
    await main(page).click();
    await expect(page.locator('[data-topics-error]')).toContainText('in einem anderen Fenster geändert');
    expect(await stored(page)).toEqual(theirs);
  });
});

test.describe('Backup and reset', () => {
  const file = (content: object) => ({ name: 'sicherung.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ art: 'sprechhilfe-sicherung', version: 1, erstellt: '2026-12-01T00:00:00.000Z', saetze: [], fotos: [], ...content })) });

  test('an older backup leaves the topics alone; a new one brings its own and keeps the others', async ({ page }) => {
    await given(page, { [KEY]: garden() }, '/de/help/backup/');
    await restore(page, file({ saetze: ['Moin!'] }));
    await expect(page.locator('[data-app-backup-message]')).toBeVisible();
    expect(await stored(page)).toEqual(garden());
    await restore(page, file({ themen: { v: 1, topics: [{ id: 'travel', on: false }, { id: 't:enkel', name: 'Enkel', symbol: 'freude', tiles: ['freude', 'neu-in-version-9'] }] } }));
    await expect(page.locator('[data-app-backup-message]')).toContainText('Ihre Themen sind geladen.');
    expect((await stored(page))!.topics.map((x) => x.id).sort()).toEqual(['t:enkel', 't:garten', 'travel']);
    await page.goto('/de/boards/mine/#t:enkel');
    expect(await words(page)).toEqual(['Freude']);
  });

  test('“Delete own data” removes own topics and keeps which topics are shown', async ({ page }) => {
    await given(page, { [KEY]: { v: 1, topics: [{ id: 'travel', on: false }, ...garden().topics] } }, '/de/help/reset/');
    await page.locator('[data-app-reset-custom]').click();
    await expect(page.locator('[data-app-reset-topics]')).toHaveText('1');
    await page.waitForTimeout(900);
    await page.locator('[data-app-reset-delete]').click();
    await expect(page.locator('[data-app-reset-message]')).toBeVisible();
    expect((await stored(page))!.topics).toEqual([{ id: 'travel', on: false }]);
  });

  test('“Reset home page” does not touch the topics', async ({ page }) => {
    await given(page, { [KEY]: garden(), 'navigator-sprechhilfe-ordnung': { tafel: { r: ['durst', 'hilfe'], aus: ['toilette'] } } }, '/de/');
    await tileManager(page);
    await page.locator('[data-app-reset-home]').click();
    await page.locator('[data-app-arrange-done]').click();
    await expect(page.locator('[data-app-root]')).not.toHaveAttribute('data-app-mode', 'anordnen');
    expect(await stored(page)).toEqual(garden());
  });
});

const VIEWS: View[] = [
  { width: 320, height: 568 },
  { width: 360, height: 740, inter: true },
  { width: 390, height: 844, inter: true },
  { width: 430, height: 932 },
  { width: 390, height: 844, text: 150 },
  { width: 320, height: 568, text: 200, wide: true },
  { width: 390, height: 844, dark: true },
  { width: 667, height: 375 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
];
for (const language of LANGUAGES)
  test(`Every view fits the screen: ${language}`, async ({ page }) => {
    test.slow();
    const faults: string[] = [];
    const look = async (name: string) => {
      for (const view of VIEWS) {
        await show(page, view);
        for (const fault of await layoutFaults(page)) faults.push(`${name} ${view.width}×${view.height}${view.text ? ` ${view.text} %` : ''}${view.dark ? ' dark' : ''}: ${fault}`);
      }
      await show(page, { width: 390, height: 844 });
    };
    await given(page, { [KEY]: { v: 1, topics: [{ id: 't:leer', on: true, name: 'Rehabilitationsklinik', symbol: 'thema', tiles: [] }, { id: 't:lang', on: true, name: 'Meine Lieblingsfilme und Fernsehserien am Wochenende', symbol: 'thema', tiles: ['durst'] }] } }, `${base(language)}help/my-topics/`);
    await look('list');
    await grip(page, 't:leer').click();
    await look('list, first topic chosen');
    await page.locator('[data-topic="hospital"]').click();
    await grip(page, 'kalt').click();
    await page.locator('[data-tile]').first().click();
    await look('topic');
    await page.locator('[data-open-add]').click();
    await look('add');
    await page.locator('[data-group="verstaendigung"], [data-group]').nth(2).click();
    await look('group');
    await back(page).click();
    await back(page).click();
    await back(page).click();
    await page.locator('[data-open-sets]').click();
    await look('sets');
    await pause(page);
    await page.locator('[data-preset="home"]').click();
    await expect(page.locator('[data-view="list"]')).toBeVisible();
    await look('applied');
    await page.locator('[data-create]').click();
    await main(page).click();
    await look('new topic');
    await page.locator('[data-open-image]').click();
    await look('image');
    await pause(page);
    await page.locator('[data-open-symbol]').click();
    await look('symbol');
    await page.goto(`${base(language)}boards/`);
    await look('topics');
    await page.goto(`${base(language)}boards/mine/#conversation`);
    await look('board');
    expect(faults).toEqual([]);
  });

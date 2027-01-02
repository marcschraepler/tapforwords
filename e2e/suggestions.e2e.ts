/** The experiment “Suggest frequent tiles” (docs/suggestions.md). It exists only in the preview build: `npm run test:e2e:suggestions`. */
import type { Page } from '@playwright/test';
import { close, done, expect, offlineReady, spoken, test, tileManager } from './helpers';
import { layoutFaults, show, type View } from './layout-audit';

test.skip(process.env.E2E_WEB_DIST !== 'dist-preview', 'only in the preview build');

const KEY = 'navigator-sprechhilfe-vorschlaege';
const LANGUAGES = ['de', 'en', 'fr', 'it', 'es', 'pt', 'nl', 'sv', 'pl', 'tr', 'uk', 'ru', 'zh'];
const DAY = 86_400_000;
const GLASSES = 'vorlage-brille';
const PAUSE = 'vorlage-pause';

const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / DAY);
const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null') as { used: Record<string, [number, number]>; declined: string[] } | null, KEY);
const seed = (page: Page, used: Record<string, [number, number]>, declined: string[] = []) =>
  page.addInitScript(([k, v]) => sessionStorage.getItem('seeded') ?? (sessionStorage.setItem('seeded', '1'), localStorage.setItem(k!, v!)), [KEY, JSON.stringify({ used, declined })]);

const toggle = (page: Page) => page.locator('[data-app-suggest-switch]');
const offer = (page: Page) => page.locator('[data-app-suggest-tile]');
const add = (page: Page) => page.locator('[data-app-suggest-add]');
const decline = (page: Page) => page.locator('[data-app-suggest-decline]');
const undo = (page: Page) => page.locator('[data-app-arrange-back]');
const draft = (page: Page) => page.locator('.app-arrange-tile').evaluateAll((all) => all.map((k) => (k as HTMLElement).dataset.uid!));
const board = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-app-start] [data-app-tiles] > li[data-app-id]:not([data-app-hidden])')].map((li) => li.dataset.appId!));
/** Second taps within a second at the same place are discarded (stray-tap.ts). */
const pause = (page: Page) => page.waitForTimeout(1050);

async function open(page: Page, path = '/de/') {
  await page.goto(path);
  await tileManager(page);
}

/** A tile on a public board, tapped like in a conversation. */
async function use(page: Page, id: string, times = 1) {
  const tile = page.locator(`[data-app-tiles] > li[data-app-id="${id}"] .app-tile`).first();
  for (let i = 0; i < times; i++) {
    await tile.evaluate((e: HTMLElement) => e.click());
    await expect(page.locator('dialog.app-large[open]')).toBeVisible();
    await close(page);
  }
}

test('is off until somebody switches it on, and then counts nothing', async ({ page }) => {
  await page.goto('/de/boards/home/');
  const id = await page.locator('[data-app-tiles] > li[data-app-id]').last().getAttribute('data-app-id');
  await use(page, id!);
  expect(await stored(page)).toBeNull();
  await open(page);
  await expect(toggle(page)).toHaveAttribute('aria-checked', 'false');
  await expect(toggle(page)).toHaveAccessibleName('Häufige Kacheln vorschlagen');
  await expect(toggle(page)).toHaveAccessibleDescription(/behalten ihren Platz/);
  await expect(offer(page)).toBeHidden();
});

test('stands between the size and the tiles, and nowhere on the board', async ({ page }) => {
  await page.goto('/de/');
  await expect(page.locator('[data-app-suggest]')).toBeHidden();
  await tileManager(page);
  const y = async (s: string) => (await page.locator(s).first().boundingBox())!.y;
  expect(await y('[data-app-customize-size]')).toBeLessThan(await y('[data-app-suggest]'));
  expect(await y('[data-app-suggest]')).toBeLessThan(await y('.app-arrange-text'));
  expect(await y('.app-arrange-text')).toBeLessThan(await y('.app-overview'));
  await page.locator('[data-app-arrange-leave]').click();
  await expect(page.locator('[data-app-suggest]:visible')).toHaveCount(0);
});

test('switched on, it learns over three days and suggests the tile, which then stands at the end', async ({ page }) => {
  await open(page);
  const before = await draft(page);
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute('aria-checked', 'true');
  expect(await stored(page)).toBeNull();
  await done(page);
  expect(await stored(page)).toEqual({ used: {}, declined: [] });

  await page.goto('/de/boards/home/');
  const onHome = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-app-tiles] > li[data-app-id]')].map((li) => li.dataset.appId!));
  const id = onHome.find((k) => !before.includes(k))!;
  const start = Date.now();
  for (let day = 0; day < 3; day++) {
    await page.clock.setFixedTime(start + day * DAY);
    await page.goto('/de/boards/home/');
    await use(page, id, 2);
    expect((await stored(page))!.used[id]![0]).toBe(day + 1);
  }
  await open(page);
  await expect(offer(page)).toBeVisible();
  const word = (await page.locator('[data-app-suggest-word]').innerText()).trim();
  await expect(add(page)).toHaveAccessibleName(new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  await add(page).click();
  await expect(offer(page)).toBeHidden();
  expect(await draft(page)).toEqual([...before, id]);
  await expect(page.locator(`.app-arrange-tile[data-uid="${id}"]`)).toBeFocused();
  await done(page);
  expect(await board(page)).toEqual([...before, id]);
  await page.reload();
  expect(await board(page)).toEqual([...before, id]);
  expect((await stored(page))!.used).toEqual({});
});

test('a tile of the home page is spoken as always and not counted', async ({ page }) => {
  await seed(page, {});
  await page.goto('/de/');
  await page.locator('[data-app-tiles] > li[data-app-id="hilfe"] .app-tile').click();
  await expect.poll(() => spoken(page)).toHaveLength(1);
  expect((await stored(page))!.used).toEqual({});
});

test('declined stays declined, the next one follows, and no tile moves', async ({ page }) => {
  await seed(page, { [GLASSES]: [5, today()], [PAUSE]: [3, today()] });
  await open(page);
  const before = await draft(page);
  const first = await page.locator('[data-app-suggest-word]').innerText();
  await decline(page).click();
  await expect(page.locator('[data-app-suggest-word]')).not.toHaveText(first);
  await expect(offer(page)).toBeFocused();
  await pause(page);
  await decline(page).click();
  await expect(offer(page)).toBeHidden();
  await expect(toggle(page)).toBeFocused();
  expect(await draft(page)).toEqual(before);
  await done(page);
  expect(await stored(page)).toEqual({ used: {}, declined: expect.arrayContaining([GLASSES, PAUSE]) as string[] });
  await tileManager(page);
  await expect(offer(page)).toBeHidden();
});

test('“Rückgängig” takes back each answer and the switch; leaving without “Fertig” changes nothing', async ({ page }) => {
  await seed(page, { [GLASSES]: [5, today()] });
  await open(page);
  const before = await draft(page);
  const state = await stored(page);
  await add(page).click();
  expect(await draft(page)).toEqual([...before, GLASSES]);
  await undo(page).click();
  expect(await draft(page)).toEqual(before);
  await expect(offer(page)).toBeVisible();
  await pause(page);
  await decline(page).click();
  await undo(page).click();
  await expect(offer(page)).toBeVisible();
  await pause(page);
  await toggle(page).click();
  await expect(offer(page)).toBeHidden();
  await undo(page).click();
  await expect(toggle(page)).toHaveAttribute('aria-checked', 'true');
  await expect(toggle(page)).toBeFocused();
  await expect(undo(page)).toHaveAttribute('aria-disabled', 'true');
  await pause(page);
  await add(page).click();
  await page.locator('[data-app-arrange-leave]').click();
  await expect(page.locator('dialog[data-app-alarm][open]')).toBeVisible();
  await page.waitForTimeout(700);
  await page.locator('[data-app-alarm-yes]').click();
  await page.goto('/de/');
  expect(await board(page)).toEqual(before);
  expect(await stored(page)).toEqual(state);
});

for (const [size, name] of [['', 6], ['gross', 4], ['sehr-gross', 2]] as const) {
  test(`${name} tiles per page: added tile can be swapped in the same draft, all others stay`, async ({ page }) => {
    await seed(page, { [GLASSES]: [3, today()] });
    await open(page);
    if (size) await page.locator(`[data-app-size-choice="${size}"]`).click();
    const before = await draft(page);
    await add(page).click();
    await page.locator(`.app-arrange-tile[data-uid="${GLASSES}"]`).click();
    await page.locator(`.app-arrange-tile[data-uid="${before[0]}"]`).click();
    const expected = [GLASSES, ...before.slice(1), before[0]!];
    expect(await draft(page)).toEqual(expected);
    await done(page);
    expect(await board(page)).toEqual(expected);
    await page.reload();
    expect(await board(page)).toEqual(expected);
  });
}

test('switching off deletes what was counted; the tiles stay', async ({ page }) => {
  await seed(page, { [GLASSES]: [5, today()] }, [PAUSE]);
  await open(page);
  await add(page).click();
  await toggle(page).click();
  await done(page);
  expect(await stored(page)).toBeNull();
  expect(await board(page)).toContain(GLASSES);
});

test('“Eigene Daten löschen” deletes the counts, also when there is nothing else', async ({ page }) => {
  await seed(page, { [GLASSES]: [5, today()] });
  await page.goto('/de/help/reset/');
  await page.locator('[data-app-reset-custom]').click();
  await page.waitForTimeout(1500);
  await page.locator('[data-app-reset-delete]').click();
  await expect.poll(() => stored(page)).toBeNull();
});

test('a full storage changes nothing and says so', async ({ page }) => {
  await seed(page, { [GLASSES]: [5, today()] });
  await open(page);
  const state = await stored(page);
  await add(page).click();
  await page.evaluate(() => {
    const put = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === 'navigator-sprechhilfe-ordnung') throw new DOMException('', 'QuotaExceededError');
      put.call(this, k, v);
    };
  });
  await page.locator('[data-app-arrange-done]').click();
  await expect(page.locator('[data-app-saveerror]')).toBeVisible();
  expect(await stored(page)).toEqual(state);
});

test('works offline', async ({ page, context }) => {
  await seed(page, { [GLASSES]: [3, today()] });
  await page.goto('/de/');
  await offlineReady(page);
  await context.setOffline(true);
  await open(page);
  await add(page).click();
  await done(page);
  expect(await board(page)).toContain(GLASSES);
});

const VIEWS: View[] = [
  { width: 320, height: 568 },
  { width: 320, height: 568, text: 200, inter: true },
  { width: 390, height: 844, text: 150, larger: true, inter: true },
  { width: 390, height: 844, dark: true },
  { width: 667, height: 375 },
  { width: 1280, height: 800 },
];
for (const language of LANGUAGES) {
  test(`${language}: switch and suggestion fit`, async ({ page }) => {
    await seed(page, { [GLASSES]: [3, today()] });
    await open(page, language === 'en' ? '/' : `/${language}/`);
    await expect(offer(page)).toBeVisible();
    for (const view of VIEWS) {
      await show(page, view);
      expect.soft(await layoutFaults(page), `${view.width} ${view.text ?? 100}`).toEqual([]);
    }
  });
}

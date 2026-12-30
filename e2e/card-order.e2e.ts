import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { test, expect, restore } from './helpers';
import { layoutFaults, show } from './layout-audit';

const LANGUAGES = ['de', 'en', 'fr', 'it', 'es', 'pt', 'nl', 'sv', 'pl', 'tr', 'uk', 'ru', 'zh'];
const KEY = 'navigator-sprechhilfe-karte';
const EDIT = '/de/my-card/edit/';
const MAIN = ['zeit', 'langsam', 'jaNein', 'aufschreiben', 'zeigen', 'direkt'];
const MORE = ['kurzeSaetze', 'verstehenPruefen', 'hilfeNutzen', 'tempo'];
const DIFFICULT = ['verstehenSchnell', 'zahlen', 'woerter', 'aussprechen', 'schreiben', 'lesen'];
const TEXT: Record<string, string> = { zeit: 'Mir Zeit zum Antworten lassen', langsam: 'Langsam und deutlich sprechen', jaNein: 'Mir Ja- oder Nein-Fragen stellen' };
const CARD = { kopf: 'aphasie', eigen: '', schwer: ['zahlen', 'lesen'], bitten: ['zeit', 'langsam', 'jaNein'], eigeneBitte: '', dank: false, name: 'Erika Muster', kontaktName: '', kontaktTelefon: '', aufSperrbild: false };

type Stored = typeof CARD & { sperrWahl?: string[]; order?: { bitten?: string[]; schwer?: string[] } };
const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null') as Stored | null, KEY);
async function given(page: Page, path: string, card: object | null = CARD): Promise<void> {
  await page.goto('/build.json');
  await page.evaluate(([k, v]) => (v ? localStorage.setItem(k, v) : localStorage.removeItem(k)), [KEY, card && JSON.stringify(card)] as const);
  await page.goto(path);
}
/** A second tap on nearly the same spot within a second counts as a stray one. */
const pause = (page: Page) => page.waitForTimeout(1100);
const lists = (page: Page) => page.locator('[data-app-card-sort]');
const order = (page: Page, list = 0) => lists(page).nth(list).locator('input').evaluateAll((all) => all.map((x) => (x as HTMLInputElement).value));
const ticked = (page: Page, list = 0) => lists(page).nth(list).locator('input:checked').evaluateAll((all) => all.map((x) => (x as HTMLInputElement).value));
const grip = (page: Page, id: string) => page.locator(`[data-swap="${id}"]`);
const middle = async (page: Page, selector: string) => {
  const r = (await page.locator(selector).boundingBox())!;
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
};
const swapped = (all: string[], a: string, b: string) => all.map((k) => (k === a ? b : k === b ? a : k));
const requests = (page: Page) => page.locator('[data-app-card-preview] [data-sk="bitten"] li').allTextContents();
const clean = (all: string[]) => all.map((x) => x.trim());
async function openMore(page: Page, ...groups: number[]): Promise<void> {
  await page.locator('[data-app-card-open-more]').click();
  for (const n of groups) {
    await pause(page);
    await page.locator('[data-app-card-group] h2 button').nth(n).click();
  }
  await pause(page);
}

test('without an own order everything stands as before and nothing is stored', async ({ page }) => {
  await given(page, EDIT, null);
  expect([await order(page, 0), await order(page, 1), await order(page, 2)]).toEqual([MAIN, MORE, DIFFICULT]);
  expect(await stored(page)).toBeNull();
  await page.locator('input[value="direkt"]').check();
  expect(await stored(page)).not.toHaveProperty('order');
});

test('tapping two grips swaps these two only, is saved at once and can be swapped back', async ({ page }) => {
  await given(page, EDIT);
  const hint = page.locator('[data-app-card-sort-hint] span').first();
  await grip(page, 'zeit').click();
  await expect(grip(page, 'zeit')).toHaveAttribute('aria-pressed', 'true');
  await expect(hint).toHaveText('Tippen Sie jetzt bei der zweiten Zeile auf die sechs Punkte.');
  await grip(page, 'zeigen').click();
  // One of them is ticked, the other is not: both keep their tick or its absence.
  expect(await order(page)).toEqual(swapped(MAIN, 'zeit', 'zeigen'));
  expect((await ticked(page)).sort()).toEqual(['jaNein', 'langsam', 'zeit']);
  await expect(hint).toHaveText('Tippen Sie nacheinander auf die sechs Punkte zweier Aussagen, um ihre Plätze zu tauschen.');
  await expect(page.locator('[data-app-card-status]')).not.toBeEmpty();
  expect(await stored(page)).toMatchObject({ bitten: ['langsam', 'jaNein', 'zeit'], name: 'Erika Muster', aufSperrbild: false, order: { bitten: [...swapped(MAIN, 'zeit', 'zeigen'), ...MORE] } });
  expect(await stored(page)).not.toHaveProperty('sperrWahl');
  await page.reload();
  expect(await order(page)).toEqual(swapped(MAIN, 'zeit', 'zeigen'));
  await pause(page);
  await grip(page, 'zeigen').click();
  await grip(page, 'zeit').click();
  expect(await order(page)).toEqual(MAIN);
  expect(await stored(page)).toEqual(CARD);
});

test('tapping the same grip again clears the choice and changes nothing', async ({ page }) => {
  await given(page, EDIT);
  await grip(page, 'zeit').click();
  await pause(page);
  await grip(page, 'zeit').click();
  await expect(grip(page, 'zeit')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[data-app-chosen]')).toHaveCount(0);
  expect(await order(page)).toEqual(MAIN);
  expect(await stored(page)).toEqual(CARD);
});

test('ticking never moves anything, and a grip never ticks', async ({ page }) => {
  await given(page, EDIT, { ...CARD, order: { bitten: [...swapped(MAIN, 'zeit', 'jaNein'), ...MORE] } });
  const now = swapped(MAIN, 'zeit', 'jaNein');
  expect(await order(page)).toEqual(now);
  for (const change of ['uncheck', 'check'] as const) {
    await page.locator('input[value="jaNein"]')[change]();
    expect(await order(page)).toEqual(now);
    await pause(page);
  }
  expect((await stored(page))!.bitten).toEqual(['jaNein', 'langsam', 'zeit']);
  // The words switch as well, and so does the switch itself.
  await expect(page.getByRole('switch', { name: 'Direkt mit mir sprechen' })).not.toBeChecked();
  await page.locator('[data-swap-item] label').filter({ hasText: 'Direkt mit mir' }).click();
  await expect(page.locator('input[value="direkt"]')).toBeChecked();
  await grip(page, 'direkt').click();
  await expect(page.locator('input[value="direkt"]')).toBeChecked();
  expect(await page.locator('label button, button input, button button, label label').count()).toBe(0);
});

test('the same list as “My topics”: no gaps, the same row height, switch on the right', async ({ page }) => {
  const rows = async (selector: string) => {
    const all = await page.locator(selector).evaluateAll((list) =>
      list.slice(0, 5).map((row) => {
        const [r, track] = [row, row.querySelector('.app-switch-track')!].map((el) => el.getBoundingClientRect());
        return { top: r.top, bottom: r.bottom, right: r.right - track.right, height: r.height };
      }),
    );
    all.slice(1).forEach((r, i) => expect(Math.abs(r.top - all[i].bottom)).toBeLessThan(1));
    return all[0];
  };
  await given(page, EDIT);
  const card = await rows('[data-app-card-sort="bitten"] [data-swap-item]:visible');
  const colour = (value: string) => page.locator(`input[value="${value}"] + .app-switch-track`).evaluate((el) => getComputedStyle(el).backgroundColor);
  // The switches fade into their colour after loading.
  await expect.poll(async () => (await colour('zeit')) !== (await colour('direkt'))).toBe(true);
  await page.goto('/de/help/my-topics/');
  await expect(page.locator('[data-topics] .app-topic-row').first()).toBeVisible();
  const topic = await rows('[data-topics] .app-topic-row');
  expect(Math.abs(card.height - topic.height)).toBeLessThanOrEqual(1);
  expect(Math.abs(card.right - topic.right)).toBeLessThanOrEqual(1);
});

test('further requests and difficulties are arranged within their group; a choice does not reach into another one', async ({ page }) => {
  await given(page, EDIT);
  await grip(page, 'zeit').click();
  await openMore(page, 0, 1);
  await expect(page.locator('[data-app-chosen]')).toHaveCount(0);
  await grip(page, 'tempo').click();
  await pause(page);
  await grip(page, 'lesen').click();
  await expect(page.locator('[data-app-chosen]')).toHaveCount(1);
  await pause(page);
  await grip(page, 'zahlen').click();
  expect(await order(page, 1)).toEqual(MORE);
  expect(await order(page, 2)).toEqual(swapped(DIFFICULT, 'zahlen', 'lesen'));
  await pause(page);
  await grip(page, 'tempo').click();
  await pause(page);
  await grip(page, 'kurzeSaetze').click();
  expect(await order(page, 1)).toEqual(swapped(MORE, 'tempo', 'kurzeSaetze'));
  expect(await order(page, 0)).toEqual(MAIN);
  expect(await stored(page)).toMatchObject({ schwer: ['lesen', 'zahlen'], order: { bitten: [...MAIN, ...swapped(MORE, 'tempo', 'kurzeSaetze')], schwer: swapped(DIFFICULT, 'zahlen', 'lesen') } });
  // The own request keeps its place below.
  const field = await page.locator('[name="eigeneBitte"]').boundingBox();
  expect(field!.y).toBeGreaterThan((await grip(page, 'kurzeSaetze').boundingBox())!.y);
});

test('mouse: a grip dragged onto another row swaps; words cannot be dragged, Escape changes nothing', async ({ page }) => {
  await given(page, EDIT);
  const [from, to] = [await middle(page, '[data-swap="zeit"]'), await middle(page, '[data-swap="aufschreiben"]')];
  const drag = async (at: { x: number; y: number }, drop = true) => {
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    await page.mouse.move(at.x + 60, to.y, { steps: 8 });
    if (!drop) await page.keyboard.press('Escape');
    await page.mouse.up();
  };
  await drag(await middle(page, '[data-swap-item]:has([data-swap="zeit"]) .skb-words'));
  expect(await order(page)).toEqual(MAIN);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x + 60, to.y, { steps: 8 });
  await expect(page.locator('[data-swap-item][data-app-target] [data-swap="aufschreiben"]')).toHaveCount(1);
  await page.mouse.up();
  expect(await order(page)).toEqual(swapped(MAIN, 'zeit', 'aufschreiben'));
  await expect(page.locator('.app-arrange-shadow, [data-app-chosen], [data-app-target]')).toHaveCount(0);
  expect((await stored(page))!.bitten.sort()).toEqual([...CARD.bitten].sort());
  // Going on with the keyboard: the very first press counts.
  await expect(grip(page, 'zeit')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(grip(page, 'zeit')).toHaveAttribute('aria-pressed', 'true');
});

test('finger: hold and drag swaps; a swipe across the grips scrolls and swaps nothing', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await given(page, EDIT);
  await pause(page);
  const cdp = await context.newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', p?: { x: number; y: number }) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  const move = async (from: { x: number; y: number }, to: { x: number; y: number }) => {
    for (let i = 1; i <= 10; i++) await send('touchMove', { x: from.x, y: from.y + ((to.y - from.y) * i) / 10 });
    await send('touchEnd');
  };
  const start = await middle(page, '[data-swap="jaNein"]');
  await send('touchStart', start);
  await move(start, { x: start.x, y: start.y - 150 });
  await expect.poll(() => page.evaluate(() => Math.max(scrollY, document.querySelector('[data-app-root]')!.scrollTop))).toBeGreaterThan(50);
  expect(await order(page)).toEqual(MAIN);
  await pause(page);
  await grip(page, 'zeit').evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const [a, b] = [await middle(page, '[data-swap="zeit"]'), await middle(page, '[data-swap="jaNein"]')];
  await send('touchStart', a);
  await expect(page.locator('.app-arrange-shadow')).toBeVisible();
  await move(a, b);
  await expect.poll(() => order(page)).toEqual(swapped(MAIN, 'zeit', 'jaNein'));
  expect((await ticked(page)).sort()).toEqual([...CARD.bitten].sort());
  await context.close();
});

test('keyboard and screen reader: named grips, announced swap, focus stays with the first one', async ({ page }) => {
  await given(page, EDIT);
  const first = page.getByRole('button', { name: 'Mir Zeit zum Antworten lassen: Position ändern' });
  await first.focus();
  await page.keyboard.press('Enter');
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  // Grip, switch, next grip.
  await page.keyboard.press('Tab');
  await expect(page.locator('input[value="zeit"]')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(grip(page, 'langsam')).toBeFocused();
  await page.keyboard.press('Space');
  expect(await order(page)).toEqual(swapped(MAIN, 'zeit', 'langsam'));
  await expect(first).toBeFocused();
  await expect(page.locator('[aria-live], [role="status"]').filter({ hasText: 'Getauscht: „Mir Zeit zum Antworten lassen“ und „Langsam und deutlich sprechen“' })).toHaveCount(1);
});

test('card, print, PDF, lock screen and emergency text follow the order; the card has no grips', async ({ page }) => {
  await given(page, EDIT);
  await grip(page, 'zeit').click();
  await grip(page, 'jaNein').click();
  const expected = [TEXT.jaNein, TEXT.langsam, TEXT.zeit];
  await page.goto('/de/my-card/');
  expect(clean(await requests(page))).toEqual(expected);
  await expect(page.locator('[data-swap]')).toHaveCount(0);

  await page.goto('/de/aphasia-card/');
  await expect(page.locator('[data-app-lock-list] input').first()).toBeAttached();
  const picks = await page.locator('[data-app-lock-list] input').evaluateAll((all) => all.map((x) => (x as HTMLInputElement).value));
  expect(picks.filter((x) => MAIN.includes(x))).toEqual(['jaNein', 'langsam', 'zeit']);
  const alt = page.locator('[data-app-lockscreen]');
  await expect(alt).toHaveAttribute('alt', /Fragen/);
  const words = (await alt.getAttribute('alt'))!;
  expect(expected.map((x) => words.indexOf(x))).toEqual(expected.map((x) => words.indexOf(x)).sort((x, y) => x - y));
  expect(words).not.toContain('Erika');
  const lines = (await page.locator('[data-app-emergency-text]').textContent())!.split('\n');
  expect(lines[1]).toMatch(/Ja|Nein/);
  expect(lines[3]).toMatch(/Zeit/);

  await page.goto('/de/my-card/print/');
  expect(clean(await page.locator('.skd-card:not([hidden]) [data-sk="bitten"] li').allTextContents()).slice(0, 3)).toEqual(expected);
  const waiting = page.waitForEvent('download');
  await page.locator('[data-app-card-pdf]').click();
  const pdf = await getDocument({ data: new Uint8Array(readFileSync(await (await waiting).path())) }).promise;
  const text = (await (await pdf.getPage(1)).getTextContent()).items.map((i) => ('str' in i ? i.str : '')).join(' ').replace(/\s+/g, ' ');
  const at = ['Nein-Fragen', 'Langsam', 'Mir Zeit'].map((x) => text.indexOf(x));
  expect(at.every((n) => n >= 0), text).toBe(true);
  expect(at).toEqual([...at].sort((x, y) => x - y));
});

test('a selection made for the lock screen stays the same after sorting', async ({ page }) => {
  await given(page, EDIT, { ...CARD, bitten: ['zeit', 'langsam', 'jaNein', 'aufschreiben'], sperrWahl: ['zeit', 'jaNein'] });
  await grip(page, 'zeit').click();
  await grip(page, 'aufschreiben').click();
  expect([...(await stored(page))!.sperrWahl!].sort()).toEqual(['jaNein', 'zeit']);
  await page.goto('/de/aphasia-card/');
  await expect(page.locator('[data-app-lock-list] input').first()).toBeAttached();
  expect((await page.locator('[data-app-lock-list] input:checked').evaluateAll((all) => all.map((x) => (x as HTMLInputElement).value))).sort()).toEqual(['jaNein', 'zeit']);
});

test('backup and restore carry the order', async ({ page }) => {
  await given(page, EDIT);
  await grip(page, 'zeit').click();
  await grip(page, 'direkt').click();
  const card = await stored(page);
  await page.goto('/de/help/backup/');
  const waiting = page.waitForEvent('download');
  await page.locator('[data-app-backup-save]').click();
  const file = await (await waiting).path();
  await page.evaluate((k) => localStorage.removeItem(k), KEY);
  await restore(page, { name: 'backup.json', mimeType: 'application/json', buffer: readFileSync(file) });
  await expect.poll(() => stored(page)).toEqual(card);
  await page.goto(EDIT);
  expect(await order(page)).toEqual(swapped(MAIN, 'zeit', 'direkt'));
});

test('a swap that cannot be saved says so and stays on the page', async ({ page }) => {
  await given(page, EDIT);
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await grip(page, 'zeit').click();
  await grip(page, 'direkt').click();
  await expect(page.locator('[data-app-card-error]')).toBeVisible();
  expect(await order(page)).toEqual(swapped(MAIN, 'zeit', 'direkt'));
  expect(await stored(page)).toEqual(CARD);
});

// Zooming a desktop browser to 200 % halves its window; enlarged text on phones and tablets scales the letters instead.
const VIEWS = [
  ['phone', 390, 844, 100],
  ['phone', 390, 844, 200],
  ['small phone', 320, 640, 100],
  ['small phone', 320, 640, 200],
  ['tablet', 820, 1180, 100],
  ['tablet', 820, 1180, 200],
  ['desktop', 1280, 800, 100],
  ['desktop at 200 %', 640, 400, 100],
] as const;
for (const [name, width, height, text] of VIEWS)
  for (const half of [0, 1])
    test(`all languages, light and dark: nothing overlaps while arranging (${name}, ${text} %, ${half + 1} of 2)`, async ({ page }) => {
      test.slow();
      await page.setViewportSize({ width, height });
      for (const language of LANGUAGES.filter((_, i) => i % 2 === half)) {
        const dark = LANGUAGES.indexOf(language) % 4 > 1;
        await page.emulateMedia({ colorScheme: dark ? 'dark' : 'light' });
        await page.goto(`${language === 'en' ? '' : `/${language}`}/my-card/edit/`);
        await show(page, { width, height, text, dark });
        await grip(page, 'zeit').click();
        const small = await page.locator('[data-swap]:visible').evaluateAll((all) => all.filter((el) => el.clientWidth < 44 || el.clientHeight < 44).length);
        expect(small, language).toBe(0);
        const over = await page.locator('[data-swap-item]:visible').evaluateAll((rows) =>
          rows.filter((row) => {
            const [g, l] = [...row.children].map((el) => el.getBoundingClientRect());
            const words = row.querySelector('.skb-words')!;
            return g.right > l.left + 1 || l.right > row.getBoundingClientRect().right + 1 || words.scrollWidth > words.clientWidth + 1;
          }).length,
        );
        expect(over, language).toBe(0);
        expect(await layoutFaults(page), language).toEqual([]);
      }
    });

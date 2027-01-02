import type { Page } from '@playwright/test';
import { test, expect, done, tileManager, toBoard } from './helpers';

const sequence = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-app-start] [data-app-tiles] > li[data-app-id]:not([data-app-hidden])')].map((li) => li.dataset.appId ?? ''));
const swapped = (r: string[], a: string, b: string) => r.map((k) => (k === a ? b : k === b ? a : k));

/** Provisional order in the overview; the board itself only changes with “Fertig”. */
const draft = (page: Page) => page.locator('.app-arrange-tile').evaluateAll((all) => all.map((k) => (k as HTMLElement).dataset.uid ?? ''));

// The preview build has one card more above the tiles (docs/suggestions.md). Without this room Playwright scrolls between two
// quick taps, both land on the same spot of the screen, and the app rightly discards the second as a double tap.
const MORE = process.env.E2E_WEB_DIST ? 160 : 0;
test.use({ viewport: { width: 390, height: 844 + MORE } });

const tile = (page: Page, id: string) => page.locator(`.app-arrange-tile[data-uid="${id}"]`);
const sh = (page: Page) => page.locator('[data-app-root]');
const leave = (page: Page) => page.locator('[data-app-arrange-leave]');
const question = (page: Page) => page.locator('dialog[data-app-alarm][open]');
/** The question ignores the first moments after opening, so that no second tap slips through. */
const answer = async (page: Page, which: 'yes' | 'stay') => {
  await expect(question(page)).toBeVisible();
  await page.waitForTimeout(700);
  await page.locator(`[data-app-alarm-${which}]`).click();
};

async function middle(page: Page, id: string) {
  const r = (await tile(page, id).boundingBox())!;
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
}

async function open(page: Page) {
  await page.goto('/de/');
  await tileManager(page);
  await expect(sh(page)).toHaveAttribute('data-app-mode', 'anordnen');
}

/** Real touches via the DevTools protocol: only they scroll and trigger `pointercancel` like a finger. */
async function finger(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', p?: { x: number; y: number }) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  return {
    from: (p: { x: number; y: number }) => send('touchStart', p),
    on: () => send('touchEnd'),
    after: async (from: { x: number; y: number }, until: { x: number; y: number }) => {
      for (let i = 1; i <= 10; i++) await send('touchMove', { x: from.x + ((until.x - from.x) * i) / 10, y: from.y + ((until.y - from.y) * i) / 10 });
    },
  };
}

/** The large view ignores taps in the first moments so that the tap on the tile does not carry through. */
async function openSheet(page: Page, id: string) {
  await page.locator(`[data-app-tiles] > li[data-app-id="${id}"] .app-tile`).click();
  await expect(page.locator('dialog.app-large[open]')).toBeVisible();
  await page.waitForTimeout(700);
  await page.locator('[data-app-large-edit]').click();
  await expect(page.locator('dialog.app-sheet[open]')).toBeVisible();
}

test('Mouse: dragging swaps only two places, after “Fertig” it stays, also after reloading', async ({ page }) => {
  // Both tiles, on page 1 and page 2, have to be on the screen at once.
  await page.setViewportSize({ width: 390, height: 960 });
  await open(page);
  const before = await sequence(page);
  expect(before).toHaveLength(18);
  const [a, b] = [before[7], before[0]];
  const [from, until] = [await middle(page, a), await middle(page, b)];
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(until.x, until.y, { steps: 8 });
  await expect(tile(page, b)).toHaveAttribute('data-app-target', '');
  await page.mouse.up();
  const expected = swapped(before, a, b);
  expect(await draft(page)).toEqual(expected);
  expect(await sequence(page)).toEqual(before);
  await expect(tile(page, a)).toHaveAttribute('aria-pressed', 'false');
  await done(page);
  await expect(sh(page)).not.toHaveAttribute('data-app-mode', 'anordnen');
  expect(await sequence(page)).toEqual(expected);
  await page.reload();
  expect(await sequence(page)).toEqual(expected);
});

test('Finger: hold, drag from page 3 to page 1, the view scrolls along at the edge', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 + MORE });
  await open(page);
  const before = await sequence(page);
  const [a, b] = [before[16], before[1]];
  await tile(page, a).scrollIntoViewIfNeeded();
  const f = await finger(page);
  const from = await middle(page, a);
  await f.from(from);
  await expect(page.locator('.app-arrange-shadow')).toBeVisible();
  const top = { x: 280, y: (await page.locator('header.app-bar').boundingBox())!.height + 8 };
  await f.after(from, top);
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(0);
  await f.after(top, await middle(page, b));
  await expect(tile(page, b)).toHaveAttribute('data-app-target', '');
  await f.on();
  expect(await draft(page)).toEqual(swapped(before, a, b));
});

test('Finger: a quick swipe scrolls and moves nothing, a slow tap selects', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await open(page);
  const before = await sequence(page);
  const f = await finger(page);
  const from = await middle(page, before[4]);
  await f.from(from);
  await f.after(from, { x: from.x, y: from.y - 200 });
  await f.on();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50);
  expect(await draft(page)).toEqual(before);
  // The page glides on after the swipe, further on a fast machine than on a slow one: without the glide the tile lies under “Fertig”.
  await page.evaluate(async () => {
    for (let still = 0, y = -1; still < 20; y = window.scrollY) {
      await new Promise((r) => requestAnimationFrame(r));
      still = window.scrollY === y ? still + 1 : 0;
    }
  });
  await tile(page, before[9]).evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await f.from(await middle(page, before[9]));
  await page.waitForTimeout(900);
  await f.on();
  await expect(tile(page, before[9])).toHaveAttribute('aria-pressed', 'true');
});

test('Tapping: two tiles swap immediately, “Rückgängig” takes back each step', async ({ page }) => {
  await open(page);
  const before = await sequence(page);
  await tile(page, 'hilfe').click();
  // Scrolling to the next tile puts it where the last tap was; within a second that counts as a stray second tap.
  await page.waitForTimeout(1000);
  await tile(page, before[12]).click();
  const once = swapped(before, 'hilfe', before[12]);
  expect(await draft(page)).toEqual(once);
  await page.waitForTimeout(1000);
  await tile(page, 'durst').click();
  await tile(page, 'toilette').click();
  await page.locator('[data-app-arrange-back]').click();
  expect(await draft(page)).toEqual(once);
  await page.locator('[data-app-arrange-back]').click();
  expect(await draft(page)).toEqual(before);
  await page.locator('[data-app-arrange-done]').click();
  await expect(page).toHaveURL(/\/de\/help\/$/);
  // Like after every other settings page, the focus is back on the entry that led there.
  await expect(page.locator('[data-app-settings] a[href$="#kacheln-anordnen"]')).toBeFocused();
});

test('From the sheet: back asks, discards the changes, leads to the board and does not reload it', async ({ page }) => {
  await page.goto('/de/');
  await page.evaluate(() => ((window as unknown as { __marke: number }).__marke = 1));
  const before = await sequence(page);
  await openSheet(page, 'hilfe');
  await page.locator('[data-app-position]').click();
  await expect(tile(page, 'hilfe')).toHaveAttribute('aria-pressed', 'true');
  await tile(page, 'durst').click();
  expect(await draft(page)).not.toEqual(before);
  await page.goBack();
  await answer(page, 'yes');
  await expect(sh(page)).not.toHaveAttribute('data-app-mode', 'anordnen');
  await expect(page).toHaveURL(/\/de\/$/);
  expect(await sequence(page)).toEqual(before);
  expect(await page.evaluate(() => (window as unknown as { __marke?: number }).__marke)).toBe(1);
});

test('From the sheet: tile is preselected, after “Fertig” the board shows it in the new place', async ({ page }) => {
  await page.goto('/de/');
  await openSheet(page, 'hilfe');
  await page.locator('[data-app-position]').click();
  await expect(tile(page, 'hilfe')).toHaveAttribute('aria-pressed', 'true');
  const before = await sequence(page);
  await tile(page, before[13]).click();
  await done(page);
  await expect(sh(page)).not.toHaveAttribute('data-app-mode', 'anordnen');
  expect((await sequence(page)).indexOf('hilfe')).toBe(13);
  await expect(page.locator('[data-app-tiles] > li[data-app-id="hilfe"] .app-tile')).toBeFocused();
});

test('Keyboard only: select, swap, Escape asks, then discards', async ({ page }) => {
  await open(page);
  await tile(page, 'hilfe').focus();
  await page.keyboard.press('Enter');
  await tile(page, 'durst').focus();
  await page.keyboard.press('Enter');
  expect((await draft(page)).indexOf('durst')).toBe(0);
  await expect(tile(page, 'hilfe')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(question(page)).toBeVisible();
  await page.waitForTimeout(700);
  await page.locator('[data-app-alarm-yes]').focus();
  await page.keyboard.press('Enter');
  await toBoard(page);
  expect((await sequence(page)).indexOf('hilfe')).toBe(0);
});

for (const [width, height] of [[320, 568], [375, 812], [667, 375], [768, 1024], [1440, 900]] as const)
  for (const path of ['/de/', '/pl/'])
    test(`${width}×${height} ${path}: nothing sticks out sideways, buttons are on screen`, async ({ page }) => {
      await page.setViewportSize({ width: width, height: height });
      await page.goto(path);
      // In landscape the paging row sits below the tiles and scrolls along.
      if (height > 400) await expect(page.locator('[data-app-settings-link]')).toBeInViewport({ ratio: 1 });
      await tileManager(page);
      await expect(page.locator('.app-arrange-tile')).toHaveCount(18);
      const toWide = await page.evaluate(() =>
        [...document.querySelectorAll('.app-arrange-tile, .app-arrange, .app-arrange button, .app-arrange-word')].filter((e) => e.scrollWidth > e.clientWidth + 1).length,
      );
      expect(toWide).toBe(0);
      await expect(page.locator('[data-app-arrange-done]')).toBeInViewport({ ratio: 1 });
    });

for (const width of [320, 360, 375])
  test(`${width} px: no word breaks in the middle, in any language`, async ({ page }) => {
    await page.setViewportSize({ width: width, height: 812 });
    for (const path of ['/de/', '/', '/fr/', '/it/', '/es/', '/pt/', '/nl/', '/sv/', '/pl/', '/tr/', '/uk/', '/ru/', '/zh/']) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      await tileManager(page);
      await expect(page.locator('.app-arrange-tile')).toHaveCount(18);
      const broken = await page.locator('.app-arrange-word').evaluateAll((all) =>
        all.flatMap((el) => {
          const text = el.firstChild as Text;
          return [...text.data.matchAll(/\S+/g)].filter((word) => {
            const area = document.createRange();
            area.setStart(text, word.index);
            area.setEnd(text, word.index + word[0].length);
            return new Set([...area.getClientRects()].map((r) => Math.round(r.top))).size > 1;
          }).map((word) => word[0]);
        }),
      );
      expect(broken, path).toEqual([]);
    }
  });

for (const width of [320, 360, 375, 430])
  for (const size of ['standard', 'gross'])
    test(`${width} px, ${size}: page number between two equally wide buttons on the outer tile edges, page 1 with disabled “Previous” and without slider; nothing jumps`, async ({ page }) => {
      await page.setViewportSize({ width: width, height: 812 });
      await page.addInitScript((g) => localStorage.setItem('navigator-sprechhilfe-kachelgroesse', g), size);
      for (const path of ['/de/', '/', '/fr/', '/it/', '/es/', '/pt/', '/nl/', '/sv/', '/pl/', '/tr/', '/uk/', '/ru/', '/zh/']) {
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        const bar = page.locator('[data-app-start] [data-app-paging]');
        expect(await bar.locator('button:visible').count(), path).toBe(2);
        await expect(page.locator('[data-app-arrange-start], .app-pagegroup'), path).toHaveCount(0);
        await expect(page.locator('[data-app-start] [data-app-page="-1"]'), path).toBeDisabled();
        const position = (s: string) => page.locator(`[data-app-start] ${s}`).evaluate((e) => [Math.round(e.getBoundingClientRect().x), Math.round(e.getBoundingClientRect().y), Math.round(e.getBoundingClientRect().width)]);
        const middle = async () => page.locator('[data-app-start] .app-state').evaluate((e) => {
          const r = e.getBoundingClientRect();
          const l = e.parentElement!.getBoundingClientRect();
          return Math.round(r.left + r.width / 2 - (l.left + l.width / 2));
        });
        expect(Math.abs(await middle()), path).toBeLessThanOrEqual(1);
        const next = await position('[data-app-page="1"]');
        const state = await position('[data-app-state]');
        await page.locator('[data-app-start] [data-app-page="1"]').click();
        expect(await position('[data-app-page="1"]'), path).toEqual(next);
        expect(await position('[data-app-state]'), path).toEqual(state);
        const back = await position('[data-app-page="-1"]');
        expect(back[2], path).toBeCloseTo(next[2]!, 0);
        expect(back[1], path).toBe(next[1]);
        const tilesBottom = await page.locator('[data-app-start] [data-app-tiles]').evaluate((e) => Math.round(e.getBoundingClientRect().bottom));
        expect(back[1], path).toBeGreaterThanOrEqual(tilesBottom);
        // Outer edges are those of the first tile row.
        const columns = await page.locator('[data-app-start] .app-tiles > li:not([data-app-off])').evaluateAll((li) => {
          const r = li.map((e) => e.getBoundingClientRect()).filter((q) => q.width);
          return r.filter((q) => Math.abs(q.top - r[0]!.top) < 1).map((q) => [Math.round(q.left), Math.round(q.right)]);
        });
        const buttons = await page.locator('[data-app-start] [data-app-paging] button').evaluateAll((b) => b.map((e) => [Math.round(e.getBoundingClientRect().left), Math.round(e.getBoundingClientRect().right)]));
        expect([buttons[0]![0], buttons.at(-1)![1]], path).toEqual([columns[0]![0], columns.at(-1)![1]]);
        const probleme = await page.locator('[data-app-start] [data-app-paging]').evaluate((bar) => {
          const all = [...bar.querySelectorAll('button, .app-state')].filter((e) => (e as HTMLElement).offsetWidth && getComputedStyle(e).visibility !== 'hidden');
          const edge = bar.getBoundingClientRect().right + 1;
          return all.flatMap((e, i) => {
            const r = e.getBoundingClientRect();
            const hits = all.slice(i + 1).some((f) => {
              const q = f.getBoundingClientRect();
              return r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1;
            });
            return hits || r.right > edge || e.scrollWidth > e.clientWidth + 1 ? [e.textContent!.trim()] : [];
          });
        });
        expect(probleme, path).toEqual([]);
      }
    });

test('Only one page: “Anpassen” stays reachable, paging is absent', async ({ page }) => {
  await page.goto('/de/');
  const all = await sequence(page);
  await page.evaluate((r) => localStorage.setItem('navigator-sprechhilfe-ordnung', JSON.stringify({ tafel: { r, aus: r.slice(4) } })), all);
  await page.reload();
  await expect(page.locator('[data-app-start] [data-app-page="1"]')).toBeHidden();
  await tileManager(page);
  await expect(page.locator('.app-overview h2')).toHaveText(['Startseite']);
  await expect(page.locator('[data-app-paging]')).toBeHidden();
});

test('Hidden tiles are brought back in tile management, even when all are hidden', async ({ page }) => {
  await open(page);
  await leave(page).click();
  await toBoard(page);
  await page.evaluate(() => {
    const ids = [...document.querySelectorAll<HTMLElement>('[data-app-start] [data-app-tiles] > li[data-app-id]')].map((li) => li.dataset.appId);
    localStorage.setItem('navigator-sprechhilfe-ordnung', JSON.stringify({ tafel: { r: ids, aus: ids } }));
  });
  await page.reload();
  await tileManager(page);
  const retrieve = page.locator('[data-app-arrange-hidden]');
  await retrieve.click();
  await page.locator('[data-app-unhide]').first().click();
  await page.locator('[data-app-hidden-close]').click();
  await expect(page.locator('.app-arrange-tile')).toHaveCount(1);
  await expect(retrieve).toBeVisible();
});

test('The hint changes after the first tap without tiles shifting', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page);
  const notice = page.locator('[data-app-arrange-text]');
  await expect(notice).toHaveText('Tippen Sie nacheinander auf die sechs Punkte zweier Kacheln, um ihre Plätze zu tauschen.');
  await tile(page, 'schmerzen').scrollIntoViewIfNeeded();
  const before = await middle(page, 'durst');
  await expect(page.locator('.app-paging, .app-dock, .app-header-action').filter({ visible: true })).toHaveCount(0);
  // `click()` may scroll the page on this short screen before it taps, a finger does not.
  const first = await middle(page, 'hilfe');
  await page.mouse.click(first.x, first.y);
  await expect(notice).toHaveText('Tippen Sie jetzt auf die zweite Kachel.');
  expect(await middle(page, 'durst')).toEqual(before);
});

for (const [width, height] of [[320, 568], [375, 812], [667, 375], [768, 1024]])
  for (const size of ['standard', 'sehr-gross'])
    test(`${width}×${height}, ${size}: all elements of the page navigation stay in place when paging`, async ({ page }) => {
      await page.setViewportSize({ width: width, height: height });
      await page.addInitScript((g) => {
        localStorage.setItem('navigator-sprechhilfe-kachelgroesse', g);
        localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(Array.from({ length: 6 }, (_, i) => `Eigener Satz ${i}`)));
      }, size);
      for (const path of ['/de/', '/', '/fr/', '/it/', '/es/', '/pt/', '/nl/', '/sv/', '/pl/', '/tr/', '/uk/', '/ru/', '/zh/']) {
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        const { pages, deviation, toSmall } = await page.locator('[data-app-start] [data-app-paging]').evaluate((bar) => {
          const always = ['[data-app-page="-1"]', '[data-app-page="1"]', '.app-state'];
          const next = bar.querySelector<HTMLButtonElement>('[data-app-page="1"]')!;
          const positions: Record<string, number[]>[] = [];
          const miss = (w: string) => {
            const links = bar.getBoundingClientRect();
            const r = bar.querySelector(w)!.getBoundingClientRect();
            return [r.left - links.left, r.top - links.top, r.width, r.height];
          };
          const first = Object.fromEntries(always.map((w) => [w, miss(w)]));
          for (;;) {
            positions.push(Object.fromEntries(always.map((w) => [w, miss(w)])));
            if (next.disabled) break;
            next.click();
          }
          return {
            pages: positions.length,
            deviation: always.filter((w) => positions.some((l) => l[w].some((v, i) => Math.abs(v - positions[0][w][i]) > 0.5))),
            toSmall: ['[data-app-page="-1"]', '[data-app-page="1"]'].filter((w) => first[w][2] && Math.min(first[w][2], first[w][3]) < 44),
          };
        });
        expect(pages, path).toBeGreaterThan(size === 'standard' ? 2 : 9);
        expect(deviation, path).toEqual([]);
        expect(toSmall, path).toEqual([]);
      }
    });

test('Large text and large tiles: the page navigation sticks out in no language', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    localStorage.setItem('navigator-sprechhilfe-kachelgroesse', 'gross');
    addEventListener('DOMContentLoaded', () => (document.documentElement.style.fontSize = '24px'));
  });
  for (const path of ['/de/', '/', '/fr/', '/it/', '/es/', '/pt/', '/nl/', '/sv/', '/pl/', '/tr/', '/uk/', '/ru/', '/zh/']) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const toWide = await page.locator('[data-app-start] [data-app-paging]').evaluate((bar) =>
      [bar, ...bar.querySelectorAll('*:not(svg, use, path, symbol, .sr-only)')].filter((e) => e.scrollWidth > e.clientWidth + 1).length);
    expect(toWide, path).toBe(0);
  }
});

for (const exit of ['leave', 'done', 'back-button'])
  test(`Exit “${exit}” leads to the settings and from there to the previously shown tile page`, async ({ page }) => {
    await page.goto('/de/');
    await page.locator('[data-app-start] [data-app-page="1"]').click();
    const state = page.locator('[data-app-start] [data-app-state]');
    await expect(state).toHaveText('2 von 3');
    const before = await sequence(page);
    await tileManager(page);
    await tile(page, 'hilfe').click();
    await tile(page, before[15]).click();
    if (exit === 'back-button') await page.goBack();
    else await page.locator(`[data-app-arrange-${exit}]`).click();
    if (exit !== 'done') await answer(page, 'yes');
    await expect(page).toHaveURL(/\/de\/help\/$/);
    await expect(question(page)).toHaveCount(0);
    await page.locator('[data-app-back]').click();
    await expect(page).toHaveURL(/\/de\/$/);
    await expect(state).toHaveText('2 von 3');
    const expected = exit === 'done' ? swapped(before, 'hilfe', before[15]) : before;
    expect(await sequence(page)).toEqual(expected);
    await page.reload();
    expect(await sequence(page)).toEqual(expected);
  });

for (const exit of ['leave', 'done', 'back-button', 'Escape'])
  test(`Exit “${exit}” without changes leads straight to the settings, without a question`, async ({ page }) => {
    await open(page);
    // Swapping there and back is no change.
    await tile(page, 'hilfe').click();
    await tile(page, 'durst').click();
    await page.locator('[data-app-arrange-back]').click();
    if (exit === 'back-button') await page.goBack();
    else if (exit === 'Escape') await page.keyboard.press('Escape');
    else await page.locator(`[data-app-arrange-${exit}]`).click();
    await expect(page).toHaveURL(/\/de\/help\/$/);
    await expect(question(page)).toHaveCount(0);
    await page.locator('[data-app-back]').click();
    await expect(page).toHaveURL(/\/de\/$/);
  });

for (const way of ['leave', 'back-button', 'Escape'])
  test(`“Weiter bearbeiten” after ${way} keeps the draft, and the next way out asks again`, async ({ page }) => {
    await open(page);
    const before = await draft(page);
    await tile(page, 'hilfe').click();
    await tile(page, 'durst').click();
    const go = () => (way === 'back-button' ? page.goBack() : way === 'Escape' ? page.keyboard.press('Escape') : leave(page).click());
    for (let i = 0; i < 2; i++) {
      await go();
      await answer(page, 'stay');
      await expect(question(page)).toHaveCount(0);
      expect(await draft(page)).toEqual(swapped(before, 'hilfe', 'durst'));
      // A second tap at the same place within a second counts as a double tap.
      await page.waitForTimeout(1000);
    }
    await go();
    await answer(page, 'yes');
    await expect(page).toHaveURL(/\/de\/help\/$/);
  });

test('Opened directly, “Zurück” leads to the settings and from there to the board, not back into tile management', async ({ page }) => {
  await page.goto('/de/#kacheln-anordnen');
  await expect(sh(page)).toHaveAttribute('data-app-mode', 'anordnen');
  await tile(page, 'hilfe').click();
  await tile(page, 'durst').click();
  await leave(page).click();
  await answer(page, 'yes');
  await expect(page).toHaveURL(/\/de\/help\/$/);
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/de\/$/);
  await expect(sh(page)).not.toHaveAttribute('data-app-mode', 'anordnen');
});

test('After reloading with an open draft, back still leads to the settings', async ({ page }) => {
  await open(page);
  await tile(page, 'hilfe').click();
  await tile(page, 'durst').click();
  await page.reload();
  await expect(sh(page)).toHaveAttribute('data-app-mode', 'anordnen');
  await leave(page).click();
  await expect(page).toHaveURL(/\/de\/help\/$/);
});

test('Discarding the order keeps a tile saved in the meantime', async ({ page }) => {
  await open(page);
  await tile(page, 'hilfe').click();
  await tile(page, 'durst').click();
  await page.waitForTimeout(1000);
  await page.locator('[data-app-tile-new]').click();
  await page.locator('#app-new-sentence').fill('Ich möchte meine Brille.');
  await page.locator('[data-app-save]').click();
  await expect(page.locator('dialog.app-sheet[open]')).toHaveCount(0);
  await expect(page.locator('.app-arrange-tile')).toHaveCount(19);
  await leave(page).click();
  await answer(page, 'yes');
  await toBoard(page);
  const ids = await sequence(page);
  expect(ids).toHaveLength(19);
  expect(ids.indexOf('hilfe')).toBe(0);
  await expect(page.locator('[data-sentence="Ich möchte meine Brille."]')).toHaveCount(1);
});

test('The question starts on “Weiter bearbeiten” and returns the focus', async ({ page }) => {
  await open(page);
  await tile(page, 'hilfe').click();
  await tile(page, 'durst').click();
  await page.keyboard.press('Escape');
  await expect(question(page)).toContainText('Ohne Speichern schließen?');
  expect(await question(page).locator('button').allInnerTexts()).toEqual(['Weiter bearbeiten', 'Nicht speichern']);
  expect(await question(page).evaluate((d) => d.contains(document.activeElement))).toBe(true);
  await page.waitForTimeout(700);
  await page.keyboard.press('Escape');
  await expect(question(page)).toHaveCount(0);
  await expect(sh(page)).toHaveAttribute('data-app-mode', 'anordnen');
  expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);
});

for (const [width, height, font] of [[320, 568, 16], [375, 812, 16], [390, 844, 24], [667, 375, 16]])
  test(`${width}×${height}, font size ${font}: “Zurück” collides with the heading in no language and stays visible when scrolling`, async ({ page }) => {
    await page.setViewportSize({ width: width, height: height });
    await page.addInitScript((px) => addEventListener('DOMContentLoaded', () => (document.documentElement.style.fontSize = `${px}px`)), font);
    for (const path of ['/de/', '/', '/fr/', '/it/', '/es/', '/pt/', '/nl/', '/sv/', '/pl/', '/tr/', '/uk/', '/ru/', '/zh/']) {
      await page.goto(`${path}#kacheln-anordnen`);
      await expect(sh(page)).toHaveAttribute('data-app-mode', 'anordnen');
      const button = leave(page);
      const [k, u] = [(await button.boundingBox())!, (await page.locator('.app-title').boundingBox())!];
      expect(Math.min(k.width, k.height), path).toBeGreaterThanOrEqual(44);
      // The title has its own row, as on every subpage; only phones in landscape keep it beside the way back.
      if (width < height) expect(k.y + k.height, path).toBeLessThanOrEqual(u.y + 1);
      else {
        expect(k.x + k.width, path).toBeLessThanOrEqual(u.x + 1);
        expect(Math.abs(k.y + k.height / 2 - u.y - u.height / 2), path).toBeLessThan(4);
      }
      expect(k.x + k.width, path).toBeLessThanOrEqual(width);
      expect(await page.locator('.app-title').evaluate((e) => e.scrollWidth - e.clientWidth), path).toBeLessThanOrEqual(0);
      await page.locator('.app-arrange-tile').last().scrollIntoViewIfNeeded();
      await expect(button, path).toBeInViewport({ ratio: 1 });
    }
  });

const size = (page: Page, value: string) => page.locator(`[data-app-size-choice="${value}"]`);
const visible = (page: Page) => page.locator('[data-app-tiles] > li:not([data-app-off]):not([data-app-hidden])');

test('Size and order: saved together, also after reloading; all tiles remain', async ({ page }) => {
  await open(page);
  const before = await sequence(page);
  await size(page, 'gross').click();
  await expect(page.locator('.app-overview section')).toHaveCount(5);
  await tile(page, 'hilfe').click();
  await tile(page, 'durst').click();
  await done(page);
  await expect(sh(page)).not.toHaveAttribute('data-app-mode', 'anordnen');
  for (let i = 0; i < 2; i++) {
    await expect(visible(page)).toHaveCount(4);
    await expect(page.locator('[data-app-state]')).toHaveText('1 von 5');
    await expect(page.locator('[data-app-start] [data-app-paging]')).toBeVisible();
    expect(await sequence(page)).toEqual(swapped(before, 'hilfe', 'durst'));
    await page.reload();
  }
});

for (const route of ['Zurück', 'back button', 'Escape'])
  test(`${route} discards size and order`, async ({ page }) => {
    await open(page);
    const before = await sequence(page);
    await size(page, 'sehr-gross').click();
    await tile(page, 'hilfe').click();
    await tile(page, 'durst').click();
    if (route === 'Zurück') await leave(page).click();
    else if (route === 'back button') await page.goBack();
    else await page.keyboard.press('Escape');
    await answer(page, 'yes');
    await toBoard(page);
    await expect(sh(page)).not.toHaveAttribute('data-app-mode', 'anordnen');
    await expect(visible(page)).toHaveCount(6);
    expect(await sequence(page)).toEqual(before);
    expect(await page.evaluate(() => localStorage.getItem('navigator-sprechhilfe-kachelgroesse'))).toBeNull();
  });

test('Choose size with the arrow keys; screen readers hear group, number and name', async ({ page }) => {
  await open(page);
  const group = page.getByRole('radiogroup', { name: 'Kacheln pro Seite' });
  await group.getByRole('radio', { name: '6 Standard' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(group.getByRole('radio', { name: '4 Groß' })).toBeChecked();
  await expect(group.getByRole('radio', { name: '4 Groß' })).toBeFocused();
  await expect(page.locator('.app-overview section')).toHaveCount(5);
});

test('The tiles of the overview keep their dimensions at every size', async ({ page }) => {
  for (const [width, height] of [[375, 812], [768, 1024]]) {
    await page.setViewportSize({ width: width, height: height });
    await open(page);
    const dimensions = async () => {
      const r = (await tile(page, 'hilfe').boundingBox())!;
      return [Math.round(r.width), Math.round(r.height)];
    };
    const before = await dimensions();
    for (const g of ['gross', 'sehr-gross']) {
      await size(page, g).click();
      expect(await dimensions(), g).toEqual(before);
    }
  }
});

for (const [width, height, font] of [[320, 568, 16], [375, 812, 16], [390, 844, 24], [667, 375, 16]])
  test(`${width}×${height}, font size ${font}: the size selection stays compact and readable in all languages`, async ({ page }) => {
    await page.setViewportSize({ width: width, height: height });
    await page.addInitScript((px) => addEventListener('DOMContentLoaded', () => (document.documentElement.style.fontSize = `${px}px`)), font);
    for (const path of ['/de/', '/', '/fr/', '/it/', '/es/', '/pt/', '/nl/', '/sv/', '/pl/', '/tr/', '/uk/', '/ru/', '/zh/']) {
      await page.goto(`${path}#kacheln-anordnen`);
      await expect(sh(page)).toHaveAttribute('data-app-mode', 'anordnen');
      await page.evaluate(() => document.fonts.ready);
      const buttons = await page.locator('[data-app-size-choice]').evaluateAll((all) => all.map((k) => {
        const r = k.getBoundingClientRect();
        const name = k.querySelector('.app-size-name')!;
        const lineBreak = [...name.textContent!.matchAll(/\S+/g)].some((word) => {
          const b = document.createRange();
          b.setStart(name.firstChild!, word.index);
          b.setEnd(name.firstChild!, word.index + word[0].length);
          return new Set([...b.getClientRects()].map((x) => Math.round(x.top))).size > 1;
        });
        return { top: Math.round(r.top), klein: Math.min(r.width, r.height) < 44, height: r.height, ueber: k.scrollWidth > k.clientWidth + 1 || r.right > innerWidth, break: lineBreak };
      }));
      expect(new Set(buttons.map((k) => k.top)).size, path).toBe(1);
      expect(buttons.some((k) => k.klein || k.ueber || k.break), `${path} ${JSON.stringify(buttons)}`).toBe(false);
      expect(Math.max(...buttons.map((k) => k.height)), path).toBeLessThan(font * 6);
    }
  });

for (const [width, height] of [[320, 568], [390, 844], [768, 1024]])
  test(`${width}×${height}: writing and the settings keep to the outer edges, drawing and reading lie between them`, async ({ page }) => {
    await page.setViewportSize({ width: width, height: height });
    for (const path of ['/de/', '/', '/fr/', '/pl/']) {
      await page.goto(path);
      const edges = (s: string) => page.locator(s).evaluateAll((l) => l.filter((e) => (e as HTMLElement).offsetParent).slice(0, 2).flatMap((e) => [e.getBoundingClientRect().left, e.getBoundingClientRect().right].map(Math.round)));
      const tiles = await edges('[data-app-start] .app-tile');
      const [writeLeft] = await edges('[data-app-write-link]');
      const [, gearRight] = await edges('.app-dock [data-app-settings-link]');
      const [drawLeft, drawRight] = await edges('[data-app-draw-link]');
      const [readLeft, readRight] = await edges('[data-app-read-link]');
      // On a phone the four words reach nearer to the edges than the tiles, by the same amount on both sides.
      if (width < 600) {
        expect(writeLeft, path).toBeLessThanOrEqual(tiles[0]!);
        expect(Math.abs(tiles[0]! - writeLeft! - (gearRight! - tiles[3]!)), path).toBeLessThanOrEqual(1);
      } else expect([writeLeft, gearRight], path).toEqual([tiles[0], tiles[3]]);
      for (const edge of [drawLeft, drawRight, readLeft, readRight]) {
        expect(edge, path).toBeGreaterThanOrEqual(writeLeft!);
        expect(edge, path).toBeLessThanOrEqual(gearRight!);
      }
      const gear = (await page.locator('.app-dock [data-app-settings-link]').boundingBox())!;
      expect(Math.min(gear.width, gear.height), path).toBeGreaterThanOrEqual(48);
    }
  });

test('settings opened directly: after “Fertig”, “Zurück” leads to the board and not out of the app', async ({ page }) => {
  await page.goto('/de/help/');
  await page.getByRole('link', { name: 'Meine Startseite' }).click();
  await expect(page.locator('[data-app-root]')).toHaveAttribute('data-app-mode', 'anordnen');
  await page.waitForTimeout(1000);
  await page.locator('[data-app-arrange-done]').click();
  await expect(page).toHaveURL(/\/de\/help\/$/);
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/de\/$/);
  await expect(page.locator('[data-app-start]')).toBeVisible();
});

test('“Zurück” of the phone closes the list of hidden tiles only', async ({ page }) => {
  await page.goto('/de/');
  await page.evaluate(() => localStorage.setItem('navigator-sprechhilfe-ordnung', JSON.stringify({ tafel: { r: [], aus: ['hilfe'] } })));
  await page.reload();
  await tileManager(page);
  await page.locator('[data-app-arrange-hidden]').click();
  const list = page.locator('dialog[data-app-hidden-sheet]');
  await expect(list).toBeVisible();
  await page.goBack();
  await expect(list).toBeHidden();
  await expect(page.locator('[data-app-root]')).toHaveAttribute('data-app-mode', 'anordnen');
  await page.goBack();
  await expect(page).toHaveURL(/\/de\/help\/$/);
});

test('The way named in “My Home” leads to editing: “Fertig”, start screen, tile, “Bearbeiten”', async ({ page }) => {
  await open(page);
  await expect(page.locator('[data-app-arrange-intro]')).toHaveText('Kachel auf der Startseite antippen, dann „Bearbeiten“.');
  await done(page);
  await toBoard(page);
  await openSheet(page, 'durst');
  await page.locator('#app-new-sentence').fill('Bitte ein Glas Wasser.');
  await page.locator('[data-app-save]').click();
  await expect(page.locator('[data-app-start] [data-sentence="Bitte ein Glas Wasser."]')).toHaveCount(1);
});

test('Grips stand only where something is arranged: not while communicating, on the card, in choices or on public boards', async ({ page }) => {
  for (const path of ['', 'boards/', 'boards/hospital/', 'my-card/', 'aphasia-card/', 'my-card/save/', 'my-card/print/', 'help/print-board/', 'help/']) {
    await page.goto(`/de/${path}`);
    await expect(page.locator('main').first()).toBeVisible();
    await expect(page.locator('[data-swap], .app-arrange-handle, [draggable="true"]'), path).toHaveCount(0);
  }
  await open(page);
  const tiles = page.locator('.app-arrange-tile');
  expect(await page.locator('.app-arrange-tile > .app-arrange-handle:first-child').count()).toBe(await tiles.count());
});

import { test, expect, PNG, close, done, newTile, offlineReady, pageUntil } from './helpers';
import type { Page } from '@playwright/test';

const field = (page: Page) => page.locator('#app-new-sentence');
const symbols = (page: Page) => page.locator('[data-app-symbol]:visible');

async function openSymbols(page: Page): Promise<void> {
  await newTile(page);
  await page.locator('[data-app-image-add]').click();
  await page.locator('[data-app-symbol-choice]').click();
}

/** The symbol may be behind “Weitere Bilder”. */
async function choose(page: Page, name: string): Promise<void> {
  const symbol = page.locator(`[data-app-symbol="${name}"]`);
  while (!(await symbol.isVisible())) await page.locator('[data-app-more-images]').click();
  await symbol.click();
  // The buttons of the sheet can lie where the symbol was; within a second a tap there counts as a double tap.
  await page.waitForTimeout(1000);
}

/** Records what the <audio> element is asked to play and lets every recording end at once. */
async function withoutDeviceVoice(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: undefined });
    Reflect.deleteProperty(window, 'speechSynthesis');
    const w = window as unknown as { played: string[] };
    w.played = [];
    HTMLMediaElement.prototype.play = async function (this: HTMLMediaElement) {
      const answer = await fetch(this.src);
      if (this.src.includes('/sprechhilfe-audio/')) w.played.push(`${answer.status} ${answer.headers.get('content-type')} ${new URL(this.src).pathname}`);
      this.dispatchEvent(new Event('playing'));
      setTimeout(() => this.dispatchEvent(new Event('ended')), 50);
    };
  });
}
const played = (page: Page) => page.evaluate(() => (window as unknown as { played: string[] }).played);

test('every symbol shows its word, those not on the board come first', async ({ page }) => {
  await page.goto('/de/');
  await openSymbols(page);
  await expect(symbols(page)).toHaveCount(12);
  const names = await symbols(page).evaluateAll((all) => all.map((b) => (b as HTMLElement).dataset.appSymbol));
  for (const used of ['hilfe', 'toilette', 'durst', 'schmerzen', 'traurig', 'mitreden']) expect(names).not.toContain(used);
  await expect(page.locator('[data-app-symbol="wuetend"]')).toHaveText('Wütend');
  while (await page.locator('[data-app-more-images]').isVisible()) await page.locator('[data-app-more-images]').click();
  await expect(page.locator('[data-app-symbol="durst"]')).toBeVisible();
});

test('“Ich bin müde.” without typing: saved, on the board, spoken without a device voice, also offline', async ({ page, context }) => {
  await withoutDeviceVoice(page);
  await page.goto('/de/');
  await offlineReady(page);
  await openSymbols(page);
  await choose(page, 'muede');
  await expect(field(page)).toHaveValue('Ich bin müde.');
  await page.locator('[data-app-listen]').click();
  await expect.poll(() => played(page)).toHaveLength(1);
  await page.locator('[data-app-save]').click();
  await done(page);
  // The recordings are fetched in the background for exactly this case.
  await page.waitForFunction(async () => (await (await caches.open('sh-stimmen-de')).keys()).length > 100);
  await context.setOffline(true);
  await page.reload();
  const tile = '[data-app-tiles] > li[data-app-own] .app-tile';
  await pageUntil(page, tile);
  await page.locator(tile).click();
  await expect(page.locator('[data-app-large]')).toContainText('Ich bin müde.');
  await expect.poll(() => played(page)).toHaveLength(1);
  expect((await played(page))[0]).toMatch(/^20[06] audio\/\S+ \/sprechhilfe-audio\/de\/w\//);
  await close(page);
});

test('own text is never replaced, an untouched sentence follows the next symbol', async ({ page }) => {
  await page.goto('/de/');
  await openSymbols(page);
  await choose(page, 'muede');
  await page.locator('[data-app-image-change]').click();
  await page.locator('[data-app-symbol-choice]').click();
  await choose(page, 'kalt');
  await expect(field(page)).toHaveValue('Mir ist kalt.');
  await field(page).fill('Mir ist sehr kalt.');
  await page.locator('[data-app-image-change]').click();
  await page.locator('[data-app-symbol-choice]').click();
  await choose(page, 'warm');
  await expect(field(page)).toHaveValue('Mir ist sehr kalt.');
});

test('the tile shows the word of the symbol, not the beginning of a long sentence', async ({ page }) => {
  await page.goto('/fr/');
  await openSymbols(page);
  await choose(page, 'ja-oder-nein');
  const word = await page.locator('[data-app-symbol="ja-oder-nein"]').getAttribute('data-word');
  expect((await field(page).inputValue()).length).toBeGreaterThan(30);
  await page.locator('[data-app-save]').click();
  await done(page);
  const tile = '[data-app-tiles] > li[data-app-own] .app-tile';
  await pageUntil(page, tile);
  await expect(page.locator(`${tile} .app-word`)).toHaveText(word!);
});

test('a photo instead of the symbol takes the sentence of the symbol with it, own text stays', async ({ page }) => {
  await page.goto('/de/');
  await openSymbols(page);
  await choose(page, 'muede');
  const photo = async () => {
    await page.locator('[data-app-image-change]').click();
    const [choice] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-app-photo-new]').click()]);
    await choice.setFiles(PNG);
    await expect(page.locator('[data-app-image-change]')).toBeFocused();
  };
  await photo();
  await expect(field(page)).toHaveValue('');
  await field(page).fill('Das ist Paul.');
  await photo();
  await expect(field(page)).toHaveValue('Das ist Paul.');
});

test('a symbol with two meanings only gives its word', async ({ page }) => {
  await page.goto('/de/');
  await openSymbols(page);
  await choose(page, 'rezept');
  await expect(field(page)).toHaveValue('Rezept');
});

test('the words fit on a small phone and with large text, in every language', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  for (const path of ['/de/', '/', '/fr/', '/it/', '/sv/', '/es/', '/pt/', '/nl/', '/pl/', '/tr/', '/uk/', '/ru/', '/zh/'])
    for (const size of ['100%', '200%']) {
      await page.goto(path);
      await page.addStyleTag({ content: `html { font-size: ${size} !important; }` });
      await page.evaluate(() => {
        const box = document.querySelector<HTMLElement>('[data-app-imagechoice]')!;
        box.hidden = false;
        document.querySelector<HTMLDialogElement>('[data-app-sheet]')!.showModal();
        box.querySelectorAll<HTMLElement>('[data-app-symbol]').forEach((b) => (b.hidden = false));
      });
      const cut = await page.locator('[data-app-symbol]').evaluateAll((all) =>
        all.filter((b) => b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1 || b.clientHeight < 44).map((b) => b.textContent),
      );
      expect(cut, `${path} ${size}`).toEqual([]);
    }
});

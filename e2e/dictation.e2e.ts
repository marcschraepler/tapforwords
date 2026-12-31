import type { Page } from '@playwright/test';
import { asked, dictate, dictationOf, expect, fetched, listens, misheard, newTile, pageUntil, recogniser, say, startDictation, test } from './helpers';
import { layoutFaults, show } from './layout-audit';

const WRITE = '#app-writefield';
const WORD = '#app-wordfield';
const draft = (page: Page) => page.evaluate(() => Object.values(sessionStorage).concat(Object.values(localStorage)).join('\n'));
const top = (page: Page, selector: string) => page.locator(selector).evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY));

test('without recognition on the device nothing of dictation is visible, also not with the usual one of the browser', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { webkitSpeechRecognition: unknown }).webkitSpeechRecognition = class {
      start() {
        throw new Error('must never start');
      }
    };
  });
  for (const path of ['/de/write/', '/de/help/my-topics/', '/de/my-card/edit/']) {
    const answer = await page.goto(path);
    expect(answer!.status()).toBe(200);
    await expect(page.locator('[data-app-root]')).toBeVisible();
    await page.waitForTimeout(200);
    await expect(page.locator('[data-dictation]:visible')).toHaveCount(0);
  }
});

test('a page that is only loaded never asks the browser; the control appears when a person moves, touches or types', async ({ page }) => {
  await recogniser(page, { used: false });
  for (const act of [() => page.mouse.move(120, 300), () => page.keyboard.press('Tab'), () => page.mouse.wheel(0, 40)]) {
    await page.goto('/de/write/');
    await expect(page.locator('[data-app-root]')).toBeVisible();
    // Scrolling by a program is not a person.
    await page.evaluate(() => scrollTo(0, 50));
    await page.waitForTimeout(400);
    await expect(page.locator('[data-dictation]:visible')).toHaveCount(0);
    await act();
    await expect(dictationOf(page, WRITE)).toBeVisible();
  }
});

test('the first tap fetches the language, typing goes on, and only another tap listens', async ({ page }) => {
  await recogniser(page, { pack: false });
  await page.goto('/de/write/');
  const strip = dictationOf(page, WRITE);
  const button = strip.locator('[data-dictation-toggle]');
  await button.click();
  await expect(strip.locator('[data-dictation-message]')).toHaveText('Sprache wird geladen. Das kann einige Minuten dauern.');
  await expect(button).toHaveText('Diktieren');
  await page.locator(WRITE).fill('Tee');
  await expect(strip).toHaveAttribute('data-state', 'loading');
  await fetched(page, false);
  await expect(strip.locator('[data-dictation-message]')).toContainText('nicht geklappt');
  await page.waitForTimeout(1100);
  await button.click();
  await fetched(page, true);
  await expect(strip.locator('[data-dictation-message]')).toHaveText('Fertig. Sie können jetzt diktieren.');
  expect(await listens(page)).toBe(false);
  await page.waitForTimeout(1100);
  await dictate(page, WRITE, 'bitte');
  await expect(page.locator(WRITE)).toHaveValue('Tee bitte');
});

test.describe('with recognition on the device', () => {
  test.beforeEach(({ page }) => recogniser(page));

  test('Write: words appear while speaking, land in the field and in the draft only after “Stop”, and nothing else happens', async ({ page }) => {
    await page.goto('/de/write/');
    const popups: unknown[] = [];
    page.on('popup', (p) => popups.push(p));
    const before = page.url();
    await startDictation(page, WRITE);
    await say(page, 'Ich brauche ein Glas');
    const strip = dictationOf(page, WRITE);
    await expect(strip.locator('[data-dictation-partial]')).toHaveText('Ich brauche ein Glas');
    await expect(page.locator(WRITE)).toHaveValue('');
    expect(await draft(page)).not.toContain('Glas');
    await expect(page.locator('[data-app-show]')).toHaveAttribute('aria-disabled', 'true');
    await say(page, 'Ich brauche ein Glas Wasser');
    await page.waitForTimeout(850);
    await strip.locator('[data-dictation-toggle]').click();
    await expect(page.locator(WRITE)).toHaveValue('Ich brauche ein Glas Wasser');
    await expect(page.locator('[data-app-show]')).toHaveAttribute('aria-disabled', 'false');
    expect(await draft(page)).toContain('Ich brauche ein Glas Wasser');
    // The keyboard must not open by itself.
    await expect(page.locator(WRITE)).not.toBeFocused();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    expect([page.url(), popups.length]).toEqual([before, 0]);
    expect(await asked(page)).toEqual([{ local: true, lang: 'de-DE' }]);
  });

  for (const width of [320, 390])
  test(`Write at ${width} px: the buttons below and “Stop” keep their places, and clearing can still be undone`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/de/write/');
    await expect(dictationOf(page, WRITE)).toBeVisible();
    const places = async () => [await top(page, '[data-app-show]'), await top(page, '[data-app-keys-toggle]'), await top(page, `${WRITE} >> xpath=ancestor::*[@data-dictation-field]//*[@data-dictation-toggle]`)];
    const idle = await places();
    await startDictation(page, WRITE);
    await say(page, 'Ich brauche '.repeat(12));
    expect((await places())[2]).toBe(idle[2]);
    expect(await places()).toEqual(idle);
    await page.locator('[data-dictation-cancel]:visible').click();
    await dictate(page, WRITE, 'Wasser');
    await page.locator('[data-app-clear]').click();
    const undo = await page.locator('[data-app-write-return]').boundingBox();
    const strip = await dictationOf(page, WRITE).boundingBox();
    expect(undo!.y + undo!.height).toBeLessThanOrEqual(strip!.y);
    await page.locator('[data-app-write-return-button]').click();
    await expect(page.locator(WRITE)).toHaveValue('Wasser');
  });

  test('Write: error and “Cancel” change nothing', async ({ page }) => {
    await page.goto('/de/write/');
    await page.locator(WRITE).fill('Ich brauche');
    await startDictation(page, WRITE);
    await misheard(page);
    const strip = dictationOf(page, WRITE);
    await expect(strip.locator('[data-dictation-message]')).toHaveText('Nichts verstanden. Versuchen Sie es noch einmal.');
    await expect(strip.locator('[data-dictation-toggle]')).toHaveText('Diktieren');
    await startDictation(page, WRITE);
    await say(page, 'Tee');
    await strip.locator('[data-dictation-cancel]').click();
    await expect(strip.locator('[data-dictation-toggle]')).toBeFocused();
    await expect(page.locator(WRITE)).toHaveValue('Ich brauche');
    expect(await listens(page)).toBe(false);
  });

  for (const kind of ['abc', '123']) {
    test(`Write with the large keys (${kind}): dictation stays in reach, and a key ends it`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      await page.goto('/de/write/');
      await page.locator('[data-app-keys-toggle]').click();
      await page.locator(`[data-app-keys-kind="${kind}"]`).click();
      await dictate(page, WRITE, 'Tee');
      await expect(page.locator(WRITE)).toHaveValue('Tee');
      await startDictation(page, WRITE);
      await say(page, 'Wasser');
      await page.locator(kind === 'abc' ? '[data-app-key="a"]' : '[data-app-key="1"]').first().click();
      await expect(dictationOf(page, WRITE)).toHaveAttribute('data-state', 'idle');
      await expect(page.locator(WRITE)).toHaveValue(kind === 'abc' ? /^Teea$/ : /^Tee1$/);
      await expect(page.locator('[data-app-keypad]')).toHaveCount(1);
      // The keys themselves are 41 px wide at 320 px, with and without dictation.
      expect((await layoutFaults(page)).filter((f) => !f.includes('data-app-key'))).toEqual([]);
    });
  }

  test('Write with the keyboard open: “Show and read aloud” stays above it, the text area stays usable', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/de/write/');
    await page.locator(WRITE).focus();
    await page.evaluate(() => {
      Object.defineProperty(window.visualViewport!, 'height', { configurable: true, get: () => 330 });
      window.visualViewport!.dispatchEvent(new Event('resize'));
    });
    const bottom = await page.locator('[data-app-show]').evaluate((e) => e.getBoundingClientRect().bottom);
    expect(bottom).toBeLessThanOrEqual(330);
    expect((await page.locator(WRITE).boundingBox())!.height).toBeGreaterThanOrEqual(70);
  });

  test('Find a word: only fills the field; the search still needs its own tap', async ({ page }) => {
    const popups: unknown[] = [];
    page.on('popup', (p) => popups.push(p));
    await page.goto('/de/write/#wort-finden');
    await dictate(page, WORD, 'Damit macht man Haare trocken');
    await expect(page.locator('[data-app-word-go]')).toHaveAttribute('aria-disabled', 'false');
    await expect(page.locator('#app-word-datanotice')).toBeVisible();
    await page.waitForTimeout(200);
    expect(popups).toHaveLength(0);
    await startDictation(page, WORD);
    await page.locator('[data-app-write-back]').click();
    await expect.poll(() => listens(page)).toBe(false);
    await expect(page.locator(WRITE)).toHaveValue('');
  });

  test('new tile: becomes part of the draft; closing the view ends it; the own recording stays apart', async ({ page }) => {
    await page.goto('/de/');
    await newTile(page);
    await dictate(page, '#app-new-sentence', 'Meine Brille');
    await expect(page.locator('#app-new-sentence')).toHaveValue('Meine Brille');
    await expect(page.locator('[data-app-save]')).toHaveAttribute('aria-disabled', 'false');
    await expect(page.locator('[data-app-recording-label]')).toHaveText('Eigene Stimme aufnehmen');
    expect(await draft(page)).not.toContain('Meine Brille');
    await startDictation(page, '#app-new-sentence');
    await say(page, 'falsch');
    await page.locator('[data-app-recording-open]').click();
    await expect.poll(() => listens(page)).toBe(false);
    await page.locator('[data-app-sheet-close]').click();
    await expect(page.locator('#app-new-sentence')).toHaveValue('Meine Brille');
  });

  test('existing tile: sentence and word are two fields, each with its own button', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-saetze', '["Meine Brille"]'));
    await page.goto('/de/');
    await pageUntil(page, '[data-sentence="Meine Brille"]');
    await page.locator('[data-sentence="Meine Brille"]').click();
    await page.waitForTimeout(700);
    await page.locator('[data-app-large-edit]').click();
    await expect(page.locator('#app-word')).toBeVisible();
    await page.locator('#app-word').fill('');
    await dictate(page, '#app-word', 'Brille');
    await expect(page.locator('#app-word')).toHaveValue('Brille');
    await expect(page.locator('#app-new-sentence')).toHaveValue('Meine Brille');
    expect(await layoutFaults(page)).toEqual([]);
  });

  test('my topics: name and search react as to typing', async ({ page }) => {
    await page.goto('/de/help/my-topics/');
    await page.locator('[data-create]').click();
    await dictate(page, '#app-topic-name', 'Familie');
    await expect(page.locator('#app-topic-name')).toHaveValue('Familie');
    await page.locator('[data-open-add]').click();
    await dictate(page, '#app-topic-search', 'Durst');
    await expect(page.locator('[data-results] li').first()).toBeVisible();
    await startDictation(page, '#app-topic-search');
    await page.goBack();
    await expect.poll(() => listens(page)).toBe(false);
  });

  test('my card: own request and own title are stored as when typing; names and telephone have no button', async ({ page }) => {
    await page.goto('/de/my-card/edit/');
    await expect(page.locator('.skb-person [data-dictation]')).toHaveCount(0);
    await page.locator('[data-app-card-open-more]').click();
    await page.locator('[aria-controls="skb-mehr"]').click();
    await dictate(page, '[name="eigeneBitte"]', 'Bitte warten Sie');
    await expect.poll(() => draft(page)).toContain('"eigeneBitte":"Bitte warten Sie"');
    await page.locator('[aria-controls="skb-erklaerung"]').click();
    await page.locator('[name="kopf"][value="eigen"]').check();
    await dictate(page, '[name="eigen"]', 'Ich spreche wenig');
    await expect.poll(() => draft(page)).toContain('"eigen":"Ich spreche wenig"');
    await expect(page.getByLabel('Eigene Bitte (freiwillig)')).toHaveValue('Bitte warten Sie');
  });

  test('leaving the page ends dictation', async ({ page }) => {
    await page.goto('/de/write/');
    await startDictation(page, WRITE);
    await say(page, 'Wasser');
    await page.locator('a[data-app-back]').click();
    await expect(page.locator(WRITE)).toHaveCount(0);
    expect(await listens(page)).toBe(false);
    expect(await draft(page)).not.toContain('Wasser');
  });
});

const VIEWS = [
  { width: 320, height: 568, text: 100 },
  { width: 375, height: 667, text: 100 },
  { width: 390, height: 844, text: 150 },
  { width: 390, height: 844, text: 200 },
  { width: 430, height: 932, text: 100 },
  { width: 820, height: 1180, text: 100 },
];
for (const language of ['de', 'en', 'fr', 'it', 'es', 'pt', 'nl', 'sv', 'pl', 'tr', 'uk', 'ru', 'zh']) {
  test(`${language}: dictation fits everywhere, ready, listening and with a message`, async ({ page }) => {
    test.setTimeout(120_000);
    await recogniser(page);
    const base = language === 'en' ? '' : `/${language}`;
    const faults: string[] = [];
    const look = async (where: string) => {
      for (const v of VIEWS) {
        await show(page, v);
        faults.push(...(await layoutFaults(page)).map((f) => `${where}, ${v.width} px, ${v.text} %: ${f}`));
        const small = await page.locator('[data-dictation] button:visible').evaluateAll((all) => all.map((b) => Math.round(b.getBoundingClientRect().height)).filter((h) => h < 48));
        if (small.length) faults.push(`${where}, ${v.width} px: ${small.join()} px high`);
      }
      await show(page, { width: 390, height: 844 });
    };
    const states = async (name: string, field: string) => {
      await expect(dictationOf(page, field)).toBeVisible();
      await look(`${name}, ready`);
      await startDictation(page, field);
      await say(page, 'Tee '.repeat(30));
      await look(`${name}, listening`);
      await misheardIn(field);
      await look(`${name}, message`);
    };
    const misheardIn = async (field: string) => {
      // A tap close to the last one within a second counts as a tremor in the whole app.
      await page.waitForTimeout(1000);
      await dictationOf(page, field).locator('[data-dictation-cancel]').click();
      await page.waitForTimeout(1000);
      await startDictation(page, field);
      await misheard(page);
      await expect(dictationOf(page, field)).toHaveAttribute('data-state', 'error');
    };
    await page.goto(`${base}/write/`);
    await states('write', WRITE);
    await page.goto(`${base}/write/#wort-finden`);
    await states('find a word', WORD);
    await page.goto(`${base}/help/my-topics/`);
    await page.locator('[data-create]').click();
    await states('topic', '#app-topic-name');
    await page.goto(`${base}/my-card/edit/`);
    await page.locator('[data-app-card-open-more]').click();
    await page.locator('[aria-controls="skb-mehr"]').click();
    await states('card', '[name="eigeneBitte"]');
    expect(faults).toEqual([]);
  });

  test(`${language}: fetching the language fits on the screen at every text size`, async ({ page }) => {
    test.setTimeout(120_000);
    await recogniser(page, { pack: false });
    const base = language === 'en' ? '' : `/${language}`;
    const faults: string[] = [];
    for (const [path, field] of [['write/', WRITE], ['help/my-topics/', '#app-topic-name']] as const) {
      await page.goto(`${base}/${path}`);
      if (field !== WRITE) await page.locator('[data-create]').click();
      const look = async (where: string) => {
        for (const v of VIEWS) {
          await show(page, v);
          faults.push(...(await layoutFaults(page)).map((f) => `${path}, ${where}, ${v.width} px, ${v.text} %: ${f}`));
        }
        await show(page, { width: 390, height: 844 });
      };
      const button = dictationOf(page, field).locator('[data-dictation-toggle]');
      await button.click();
      await look('loading');
      await fetched(page, false);
      await look('not loaded');
      await page.waitForTimeout(1000);
      await button.click();
      await fetched(page, true);
      await look('loaded');
      await page.evaluate(() => sessionStorage.removeItem('test-pack'));
    }
    expect(faults).toEqual([]);
  });
}

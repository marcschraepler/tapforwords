import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { test, expect, spoken } from './helpers';

const CARD = 'navigator-sprechhilfe-karte';
const FULL = { kopf: 'aphasie', eigen: '', schwer: ['woerter'], bitten: ['zeit', 'langsam', 'jaNein'], eigeneBitte: 'Bitte nicht unterbrechen.', dank: true, name: 'Erika Muster', kontaktName: 'Jo Muster', kontaktTelefon: '0171 123456', aufSperrbild: false };
const stored = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), CARD);
async function withCard(page: Page, path: string, card: object = FULL): Promise<void> {
  await page.goto('/de/help/');
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [CARD, JSON.stringify(card)]);
  await page.goto(path);
}
async function savedPdf(page: Page) {
  const waiting = page.waitForEvent('download');
  await page.locator('[data-app-card-pdf]').click();
  const download = await waiting;
  const document = await getDocument({ data: new Uint8Array(readFileSync(await download.path())) }).promise;
  const texts: string[] = [];
  for (let n = 1; n <= document.numPages; n++) texts.push((await (await document.getPage(n)).getTextContent()).items.map((i) => ('str' in i ? i.str : '')).join(' '));
  return { name: download.suggestedFilename(), pages: document.numPages, text: texts.join(' ').replace(/\s+/g, ' '), size: (await document.getPage(1)).view };
}

/** The app ignores taps for 500 ms after a view opened. */
const settle = (page: Page) => page.waitForTimeout(700);
/** A tap within a second at nearly the same place counts as the second half of a trembling double tap (stray-tap.ts). */
const apart = (page: Page) => page.waitForTimeout(1100);
const recorded = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { played: string[] };
    w.played = [];
    HTMLMediaElement.prototype.play = function () {
      w.played.push(this.src);
      setTimeout(() => this.onended?.(new Event('ended')), 20);
      return Promise.resolve();
    };
  });
const playedCount = (page: Page) => page.evaluate(() => (window as unknown as { played: string[] }).played.length);

/** From the settings to the one place where the card is changed, saved and shared. */
async function manageCard(page: Page): Promise<void> {
  await page.locator('[data-app-settings] a').first().click();
  await expect(page).toHaveURL(/\/help\/my-card\/$/);
  await apart(page);
}

/** What only the public tool shows. */
const TOOL = ['.sk-more-actions a[href$="/edit/"]', '.sk-more-actions a[href$="/save/"]', '.sk-free', '.sk-help'];
const fromBoard = async (page: Page, language = 'de') => {
  await page.goto(`/${language}/`);
  await settle(page);
  await page.locator('.app-idcard-banner').click();
  await expect(page).toHaveURL(new RegExp(`/${language}/my-card/$`));
};
const onlyTheCard = async (page: Page) => {
  await expect(page.locator('[data-app-card-read]')).toBeVisible();
  await expect(page.locator('.app-back')).toBeVisible();
  for (const part of TOOL) await expect(page.locator(part)).toBeHidden();
};

test('opened by its address the card is the whole public tool, on the first visit and with an own card', async ({ page }) => {
  await page.goto('/de/my-card/');
  await expect(page.locator('h1')).toHaveText(/Kostenloser Aphasie-Ausweis/);
  await expect(page.locator('.app-back')).toBeHidden();
  await expect(page.locator('[data-app-card-preview]')).toContainText('Ich habe eine Aphasie.');
  for (const part of ['[data-app-card-read]', '.sk-free', '.sk-help']) await expect(page.locator(part)).toBeVisible();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await settle(page);
  await page.locator('[data-app-card-read]').click();
  await expect.poll(async () => (await spoken(page)).join(' ')).toContain('Ich habe eine Aphasie.');
  expect(await page.evaluate(() => localStorage.getItem('navigator-sprechhilfe-karte'))).toBeNull();

  // Whoever comes back with a card of their own still finds the whole tool (Marc, handover V3, 27.12.2026).
  await withCard(page, '/de/my-card/');
  await expect(page.locator('[data-app-card-preview]')).toContainText('Erika Muster');
  for (const part of TOOL) await expect(page.locator(part)).toBeVisible();
});

test('the board leads straight to the card, silently, and “Back” leads to the board', async ({ page }) => {
  await withCard(page, '/de/');
  await recorded(page);
  await page.locator('.app-idcard-banner').click();
  await expect(page).toHaveURL(/\/de\/my-card\/$/);
  await onlyTheCard(page);
  expect(await playedCount(page)).toBe(0);
  await settle(page);
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/de\/$/);
});

test('held out from the board, the card stays free of tools after reloading and going back and forward, and nowhere else', async ({ page, context }) => {
  await fromBoard(page);
  await onlyTheCard(page);
  await page.reload();
  await onlyTheCard(page);
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => (document.activeElement as HTMLAnchorElement).href ?? '')).not.toMatch(/\/(edit|save)\/$/);
  }
  expect(JSON.stringify(await page.evaluate(() => history.state))).not.toMatch(/aphasie|zeit/i);
  await page.goBack();
  await expect(page).toHaveURL(/\/de\/$/);
  // The address changes before the page does.
  await expect(page.locator('.app-idcard-banner')).toBeVisible();
  await page.goForward();
  await expect(page.locator('.app-idcard-banner')).toHaveCount(0);
  await onlyTheCard(page);

  const other = await context.newPage();
  await other.goto('/de/my-card/');
  for (const part of TOOL) await expect(other.locator(part)).toBeVisible();

  // Typing the address again is a new way in, and it stays one after reloading.
  await page.goto('/de/my-card/');
  for (const part of TOOL) await expect(page.locator(part)).toBeVisible();
  await page.reload();
  for (const part of TOOL) await expect(page.locator(part)).toBeVisible();
});

test('the tools never flash up beside a card that is held out', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { seen: boolean };
    w.seen = false;
    const look = () => {
      if (document.querySelector<HTMLElement>('.sk-more-actions')?.offsetParent) w.seen = true;
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await fromBoard(page);
  await onlyTheCard(page);
  await page.reload();
  await onlyTheCard(page);
  expect(await page.evaluate(() => (window as unknown as { seen: boolean }).seen)).toBe(false);
});

test('the installed app shows only the card, however it is opened', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  await page.goto('/de/my-card/');
  await onlyTheCard(page);
});

test('without storage the public tool and the way from the board still work', async ({ page }) => {
  await page.addInitScript(() => {
    for (const name of ['localStorage', 'sessionStorage']) Object.defineProperty(window, name, { get: () => { throw new DOMException('', 'SecurityError'); } });
  });
  await page.goto('/de/my-card/');
  for (const part of TOOL) await expect(page.locator(part)).toBeVisible();
  await fromBoard(page);
  await onlyTheCard(page);
});

test('changing the public card and coming back shows the new card with all tools', async ({ page }) => {
  await withCard(page, '/de/my-card/');
  await settle(page);
  await page.locator('.sk-more-actions a[href$="/edit/"]').click();
  await expect(page).toHaveURL(/\/edit\/$/);
  await settle(page);
  await page.locator('[name="bitten"][value="direkt"]').check();
  await page.locator('[data-app-card-done]').click();
  await expect(page).toHaveURL(/\/de\/my-card\/$/);
  await expect(page.locator('[data-app-card-preview]')).toContainText('Direkt mit mir sprechen');
  for (const part of TOOL) await expect(page.locator(part)).toBeVisible();
});

test('the settings lead to “Save & share” and back, also after a look at the sheets', async ({ page }) => {
  await withCard(page, '/de/');
  await page.locator('.app-dock [data-app-settings-link]').click();
  await expect(page).toHaveURL(/\/de\/help\/$/);
  await settle(page);
  await manageCard(page);
  await page.locator('main a[href$="/my-card/save/"]').click();
  await expect(page).toHaveURL(/\/my-card\/save\/$/);
  for (const sheet of ['aphasia-card', 'my-card/print']) {
    // The row lies where “Save & share” was tapped before; a second tap there right away does not count.
    await apart(page);
    await page.locator(`main a[href$="/${sheet}/"]`).click();
    await expect(page).toHaveURL(new RegExp(`/${sheet}/$`));
    await settle(page);
    await page.locator('[data-app-back]').click();
    await expect(page).toHaveURL(/\/my-card\/save\/$/);
  }
  await page.reload();
  await settle(page);
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/de\/help\/my-card\/$/);
  await settle(page);
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/de\/help\/$/);
});

test('held out, the card fills the screen however little is on it, and longer content stays reachable', async ({ page }) => {
  test.setTimeout(120_000);
  const few = { ...FULL, schwer: [], eigeneBitte: '', dank: false, name: '', kontaktName: '', kontaktTelefon: '' };
  for (const [width, height] of [[360, 740], [390, 844], [412, 915]] as const) {
    await page.setViewportSize({ width, height });
    for (const bitten of [[], ['zeit'], ['zeit', 'langsam'], ['zeit', 'langsam', 'jaNein']]) {
      await withCard(page, '/de/', { ...few, bitten });
      await fromBoard(page);
      const card = page.locator('.sk-shown .sk-idcard');
      expect((await card.boundingBox())!.height / height, `${width}, ${bitten.length}`).toBeGreaterThan(0.65);
      await expect(page.locator('[data-app-card-read]')).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), `${width}, ${bitten.length}`).toBeLessThanOrEqual(0);
      if (!bitten.length) await expect(card.getByText('Bitte:')).toBeHidden();
    }
  }
  const all = { ...FULL, eigen: 'Mein Schlaganfall war vor drei Jahren. '.repeat(4), kopf: 'eigen', bitten: ['zeit', 'langsam', 'jaNein', 'direkt'] };
  for (const [width, height, size] of [[320, 568, '100%'], [390, 844, '200%'], [844, 390, '100%'], [768, 1024, '100%']] as const) {
    await page.setViewportSize({ width, height });
    await withCard(page, '/de/', all);
    await fromBoard(page);
    await page.evaluate((s) => (document.documentElement.style.fontSize = s), size);
    await page.waitForTimeout(200);
    const lost = await page.evaluate(() => {
      window.scrollTo(0, document.documentElement.scrollHeight);
      const card = document.querySelector('.sk-shown .sk-idcard')!.getBoundingClientRect();
      const actions = document.querySelector('[data-app-card-actions]')!.getBoundingClientRect();
      const cut = [...document.querySelectorAll<HTMLElement>('.sk-shown .sk-idcard *')].filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && (r.bottom > card.bottom + 1 || r.right > card.right + 1);
      });
      return { cut: cut.length, covered: card.bottom > actions.top + 1, wide: document.documentElement.scrollWidth > innerWidth };
    });
    expect(lost, `${width}, ${size}`).toEqual({ cut: 0, covered: false, wide: false });
  }
});

test('the six main requests come first; everything else waits in closed groups and is saved at once', async ({ page }) => {
  await withCard(page, '/de/my-card/edit/');
  await expect(page.locator('[name="bitten"]:visible')).toHaveCount(6);
  await expect(page.locator('[data-app-card-group]').first()).toBeHidden();
  await expect(page.locator('[data-app-card-more-count]')).toBeVisible();
  await page.locator('[data-app-card-open-more]').click();
  await expect(page.locator('h1')).toHaveText(/Weitere Angaben zum Ausweis/);
  const groups = page.locator('[data-app-card-group]');
  await expect(groups).toHaveCount(5);
  await expect(page.locator('[name="name"]')).toBeHidden();
  const person = groups.nth(3);
  await expect(person.locator('[data-app-card-count]')).toBeVisible();
  const button = person.locator('button').first();
  await button.press('Enter');
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(button).toBeFocused();
  await expect(page.locator('[data-app-card-status]')).toBeEmpty();
  await page.locator('[name="name"]').fill('Erika Neu');
  await expect.poll(async () => (await stored(page)).name).toBe('Erika Neu');
  await expect(page.locator('[data-app-card-status]')).not.toBeEmpty();
});

test('“More about my card” is left step by step with “Back” and completely with “Done”', async ({ page }) => {
  await withCard(page, '/de/my-card/');
  const open = async () => {
    await page.locator('.sk-more-actions a[href$="/edit/"]').click();
    await expect(page).toHaveURL(/\/edit\/$/);
    await settle(page);
    await page.locator('[data-app-card-open-more]').click();
    await expect(page.locator('[data-app-card-group]').first()).toBeVisible();
    await settle(page);
  };
  for (const back of [() => page.locator('[data-app-back]').click(), () => page.goBack()]) {
    await open();
    await back();
    await expect(page).toHaveURL(/\/edit\/$/);
    await expect(page.locator('[data-app-card-open-more]')).toBeFocused();
    await settle(page);
    await page.locator('[data-app-back]').click();
    await expect(page).toHaveURL(/\/de\/my-card\/$/);
    await settle(page);
  }
  await open();
  await apart(page);
  await page.locator('[data-app-card-done]').click();
  await expect(page).toHaveURL(/\/de\/my-card\/$/);
});

test('editing keeps the consent to name and phone on the lock screen', async ({ page }) => {
  await withCard(page, '/de/my-card/edit/', { ...FULL, aufSperrbild: true });
  await page.locator('[name="bitten"][value="direkt"]').check();
  await expect.poll(async () => (await stored(page)).bitten).toContain('direkt');
  expect(await stored(page)).toMatchObject({ aufSperrbild: true });
});

test('opened from the settings, the editor leads back to “My aphasia card”; opened from the card, to the card', async ({ page }) => {
  await withCard(page, '/de/');
  await page.locator('.app-dock [data-app-settings-link]').click();
  await expect(page).toHaveURL(/\/de\/help\/$/);
  await settle(page);
  // Exactly one row for the card, and behind it edit, voice and save.
  await expect(page.locator('[data-app-settings] a').filter({ hasText: 'Ausweis' })).toHaveCount(1);
  await manageCard(page);
  await expect(page.locator('main a.app-path-link')).toHaveText([/Ausweis bearbeiten/, /Stimme/, /Speichern & teilen/]);
  const edit = page.locator('main a[href$="/my-card/edit/"]');
  const ways = [() => page.locator('[data-app-card-done]').click(), () => page.locator('[data-app-back]').click(), () => page.goBack()];
  for (const way of ways) {
    await edit.click();
    await expect(page).toHaveURL(/\/de\/my-card\/edit\/$/);
    await settle(page);
    await way();
    await expect(page).toHaveURL(/\/de\/help\/my-card\/$/);
    await settle(page);
  }
  await edit.click();
  await expect(page).toHaveURL(/\/de\/my-card\/edit\/$/);
  await page.reload();
  await settle(page);
  await page.locator('[data-app-card-open-more]').click();
  await apart(page);
  await page.locator('[data-app-card-done]').click();
  await expect(page).toHaveURL(/\/de\/help\/my-card\/$/);
  await settle(page);
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/de\/help\/$/);
  await settle(page);
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/de\/$/);

  await page.goto('/de/my-card/');
  await page.locator('.sk-more-actions a[href$="/my-card/edit/"]').click();
  await expect(page).toHaveURL(/\/edit\/$/);
  await page.locator('[data-app-card-done]').click();
  await expect(page).toHaveURL(/\/de\/my-card\/$/);
});

test('the card is read aloud with the recordings of the chosen voice', async ({ page }) => {
  await withCard(page, '/de/');
  await page.evaluate(() => localStorage.setItem('navigator-sprechhilfe-geschlecht', 'm'));
  await page.reload();
  await recorded(page);
  await page.locator('.app-idcard-banner').click();
  await settle(page);
  await page.locator('[data-app-card-read]').click();
  // Title, explanation, one difficulty with its lead, three requests, thanks; the own request comes from the device.
  await expect.poll(() => playedCount(page)).toBe(8);
  expect(await page.evaluate(() => (window as unknown as { played: string[] }).played.every((x) => x.includes('/de/m/')))).toBe(true);
  expect(await page.evaluate(() => (window as unknown as { spoken: string[] }).spoken)).toEqual(['Bitte nicht unterbrechen.']);
});

test('the voice is chosen from “My aphasia card”, also applies to the card in another language, and “Back” returns', async ({ page }) => {
  await withCard(page, '/de/help/my-card/');
  await settle(page);
  await page.locator('main a[href$="/help/sound/"]').click();
  await settle(page);
  await page.locator('[data-app-gender="m"]').click();
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/de\/help\/my-card\/$/);
  await expect(page.locator('[data-app-gender-value]')).toHaveText('Männlich');
  await page.goto('/de/my-card/');
  await recorded(page);
  await page.locator('[data-app-cardlanguage]').selectOption('en');
  await page.locator('[data-app-card-read]').click();
  await expect.poll(() => playedCount(page)).toBe(8);
  expect(await page.evaluate(() => (window as unknown as { played: string[] }).played.every((x) => x.includes('/en/m/')))).toBe(true);
});

test('the voice settings lead back to where they were opened: editor, “My aphasia card” or settings', async ({ page }) => {
  test.slow();
  const back = () => page.locator('[data-app-back]').click();
  const at = async (path: string) => {
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await settle(page);
  };
  const voice = page.locator('main a[href$="/help/sound/"]');
  const direct = page.locator('[name="bitten"][value="direkt"]');
  await withCard(page, '/de/help/my-card/');
  await settle(page);
  await page.locator('main a[href$="/my-card/edit/"]').click();
  await at('/my-card/edit/');
  await expect(voice).toHaveCount(1);
  await direct.check();
  await voice.click();
  await at('/help/sound/');
  await page.locator('[data-app-gender="m"]').click();
  await back();
  await at('/de/my-card/edit/');
  await expect(page.locator('[data-app-gender-value]')).toHaveText('Männlich');
  await expect(direct).toBeChecked();
  // By way of “More voices” and “No sound?”, and with the back button of the browser.
  for (const next of ['/help/choose-voice/', '/help/sound-help/'])
    for (const step of [back, () => page.goBack()]) {
      await voice.click();
      await at('/help/sound/');
      await page.locator(`main a[href$="${next}"]`).click();
      await at(next);
      await step();
      await at('/help/sound/');
      await step();
      await at('/de/my-card/edit/');
    }
  // “Done” still knows where the editor was opened.
  await page.locator('[data-app-card-done]').click();
  await at('/de/help/my-card/');
  await voice.click();
  await at('/help/sound/');
  await back();
  await at('/de/help/my-card/');
  await back();
  await at('/de/help/');
  await page.locator('main a[href$="/help/sound/"]').click();
  await at('/help/sound/');
  await back();
  await at('/de/help/');
  // Opened by its address in a new tab there is nothing to go back to: the settings.
  const tab = await page.context().newPage();
  await tab.goto('/de/help/sound/');
  await settle(tab);
  await tab.locator('[data-app-back]').click();
  await expect(tab).toHaveURL(/\/de\/help\/$/);
});

for (const [width, height, size] of [[320, 568, '100%'], [320, 480, '200%'], [375, 667, '100%'], [390, 844, '200%'], [430, 932, '100%'], [844, 390, '100%']] as const)
  test(`editor at ${width} × ${height}, ${size}: every row can be scrolled clear of the bar, nothing sticks out`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height });
    for (const language of ['', 'de/', 'fr/', 'it/', 'sv/', 'es/', 'pt/', 'nl/', 'pl/', 'tr/', 'uk/', 'ru/', 'zh/']) {
      await page.goto(`/${language}my-card/edit/`);
      await page.evaluate((s) => (document.documentElement.style.fontSize = s), size);
      await page.waitForTimeout(100);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), language).toBeLessThanOrEqual(0);
      const faults = await page.locator('.skb-form :is([data-swap], a, button, .app-switch-track):visible').evaluateAll((all) =>
        all.flatMap((el) => {
          el.scrollIntoView({ block: 'center', behavior: 'instant' });
          const r = el.getBoundingClientRect();
          const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          const row = el.closest('label') ?? el;
          return row.contains(hit) && row.getBoundingClientRect().height >= 44 ? [] : [el.outerHTML.slice(0, 80)];
        }),
      );
      expect(faults, language).toEqual([]);
    }
  });

test('when saving fails, the page says so, claims nothing and does not leave with the entry', async ({ page }) => {
  await withCard(page, '/de/my-card/edit/');
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await page.locator('[name="bitten"][value="direkt"]').check();
  await expect(page.locator('[data-app-card-error]')).toBeVisible();
  await expect(page.locator('[data-app-card-status]')).toBeEmpty();
  await page.locator('[data-app-card-done]').click();
  await expect(page).toHaveURL(/my-card\/edit/);
  await expect(page.locator('[name="bitten"][value="direkt"]')).toBeChecked();
});

test('after a failed save “Back” does not discard the entry at once either', async ({ page }) => {
  await withCard(page, '/de/help/my-card/');
  await settle(page);
  await page.locator('main a[href$="/my-card/edit/"]').click();
  await expect(page).toHaveURL(/my-card\/edit/);
  await settle(page);
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await page.locator('[name="bitten"][value="direkt"]').check();
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/my-card\/edit/);
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/de\/help\/my-card\/$/);
});

test('a change in one window reaches the card in the other', async ({ page, context }) => {
  await withCard(page, '/de/my-card/');
  const other = await context.newPage();
  await other.goto('/de/my-card/edit/');
  await other.locator('[name="bitten"][value="direkt"]').check();
  await expect(page.locator('[data-app-card-preview]')).toContainText('Direkt mit mir sprechen');
});

test('the PDF holds the card in real size, without a name in the file name, and holds the contact only on request', async ({ page }) => {
  await withCard(page, '/de/my-card/print/');
  await expect(page.locator('[data-app-card-print]')).not.toContainText('Erika Muster');
  const without = await savedPdf(page);
  expect(without.text).not.toMatch(/Erika|Jo Muster|0171/);

  await page.locator('[name="kontakt"]').check();
  const pdf = await savedPdf(page);
  expect(pdf.name).not.toMatch(/Erika|Muster/);
  expect(pdf.pages).toBe(1);
  for (const text of ['Ich habe eine Aphasie.', 'Bitte nicht unterbrechen.', 'Erika Muster', '0171 123456']) expect(pdf.text).toContain(text);
  expect(await stored(page)).toMatchObject({ name: 'Erika Muster' });
});

test('two languages in one PDF: own words stay as written and the page says so', async ({ page }) => {
  await withCard(page, '/de/my-card/print/');
  await page.locator('[data-app-print-second]').click();
  await page.locator('[name="sprache2"]').selectOption('fr');
  await expect(page.locator('[data-app-print-freetext]')).toBeVisible();
  await expect(page.locator('[data-app-card-print]')).toHaveAttribute('data-large', 'true');
  await expect(page.locator('[name="format"][value="klein"]')).toBeDisabled();
  const pdf = await savedPdf(page);
  expect(pdf.text).toContain('Ich habe eine Aphasie.');
  expect(pdf.text).toContain('J’ai une aphasie.');
  expect(pdf.text.split('Bitte nicht unterbrechen.')).toHaveLength(3);
});

test('a failed PDF is reported and printing stays possible', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/de/my-card/print/');
  await page.locator('[data-app-card-pdf]').click();
  await expect(page.locator('[data-app-card-pdf-error]')).toBeVisible();
  await expect(page.locator('[data-app-print]')).toBeEnabled();
});

for (const path of ['my-card/', 'my-card/edit/', 'my-card/save/', 'my-card/print/', 'aphasia-card/'])
  test(`${path}: nothing is wider than a small screen, also with doubled text`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    for (const prefix of ['/de/', '/', '/uk/', '/pl/'])
      for (const zoom of ['100%', '200%']) {
        await withCard(page, prefix + path);
        await expect(page.locator('h1')).toBeVisible();
        await page.evaluate((size) => (document.documentElement.style.fontSize = size), zoom);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${prefix} ${zoom}`).toBeLessThanOrEqual(0);
      }
  });

test('own requests of the former card that no longer fit become own sentences instead of being cut', async ({ page }) => {
  const long = ['Erstens', 'Zweitens', 'Drittens'].map((w) => `${w} ${'bitte warten '.repeat(7)}`.trim());
  await page.goto('/de/');
  await page.evaluate(([a, b, c]) => localStorage.setItem('navigator-kommunikationskarte', JSON.stringify({ bitte1: a, bitte2: b, bitte3: c })), long);
  await page.goto('/de/my-card/');
  expect((await stored(page)).eigeneBitte).toBe(long[0]);
  expect(await page.evaluate(() => [localStorage.getItem('navigator-sprechhilfe-saetze'), localStorage.getItem('navigator-kommunikationskarte')])).toEqual([JSON.stringify(long.slice(1)), null]);
});

test('with all own sentences taken, the former card is still adopted and the rest waits', async ({ page }) => {
  const long = ['Erstens', 'Zweitens', 'Drittens'].map((w) => `${w} ${'bitte warten '.repeat(7)}`.trim());
  await page.goto('/de/');
  await page.evaluate(([a, b, c]) => {
    localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(Array.from({ length: 500 }, (_, i) => `Satz ${i}.`)));
    localStorage.setItem('navigator-kommunikationskarte', JSON.stringify({ hinweisSatz: 'Ich spreche wenig.', name: 'Erika', bitte1: a, bitte2: b, bitte3: c }));
  }, long);
  await page.goto('/de/my-card/');
  expect(await stored(page)).toMatchObject({ name: 'Erika', eigen: 'Ich spreche wenig.', eigeneBitte: long[0] });
  const waiting = () => page.evaluate(() => localStorage.getItem('navigator-kommunikationskarte'));
  expect(JSON.parse((await waiting())!)).toEqual({ waiting: long.slice(1) });
  await page.evaluate(() => localStorage.setItem('navigator-sprechhilfe-saetze', '[]'));
  await page.reload();
  expect(await waiting()).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem('navigator-sprechhilfe-saetze'))).toBe(JSON.stringify(long.slice(1)));
  expect(await stored(page)).toMatchObject({ name: 'Erika' });
});

test('the lock screen page speaks of missing room only when something is missing', async ({ page }) => {
  await page.goto('/de/aphasia-card/');
  const note = page.locator('[data-app-lock-note]');
  await expect(note).toHaveText('Wählen, was auf dem Bild steht');
  await withCard(page, '/de/aphasia-card/', { ...FULL, kopf: 'eigen', eigen: 'Ich brauche sehr viel Zeit und Ruhe. '.repeat(4).trim(), eigeneBitte: 'Bitte warten Sie wirklich lange auf meine Antwort. '.repeat(3).trim(), aufSperrbild: true });
  await expect(note).toHaveText('Nicht alles passt auf das Bild.');
});

/** Size and a few pixels of the last downloaded picture. */
async function savedImage(page: Page, tap: () => Promise<void>) {
  const waiting = page.waitForEvent('download');
  await tap();
  const download = await waiting;
  const data = readFileSync(await download.path());
  return { name: download.suggestedFilename(), width: data.readUInt32BE(16), height: data.readUInt32BE(20), data };
}
const save = '[data-app-card-image="save"]';
const share = '[data-app-card-image="share"]';
/** Records what reaches the share menu; `result` is what the menu answers. */
const withShare = (page: Page, result: 'ok' | 'AbortError' | 'NotAllowedError' | 'no files') =>
  page.addInitScript((answer) => {
    const w = window as unknown as { shared: { name: string; type: string; keys: string[] }[] };
    w.shared = [];
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => answer !== 'no files' });
    navigator.share = async (data) => {
      const file = data!.files![0]!;
      w.shared.push({ name: file.name, type: file.type, keys: Object.keys(data!) });
      if (answer !== 'ok') throw new DOMException('x', answer);
    };
  }, result);
const shared = (page: Page) => page.evaluate(() => (window as unknown as { shared: { name: string; type: string; keys: string[] }[] }).shared);

test('the default card is saved as a picture with one tap, without a dialog or leaving the page', async ({ page }) => {
  await page.goto('/de/my-card/save/');
  await settle(page);
  const image = await savedImage(page, () => page.locator(save).click());
  expect(image.name).toMatch(/\.png$/);
  expect(image.width).toBe(1200);
  expect(image.height).toBeGreaterThan(1000);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.locator('[data-app-card-image-status]')).toHaveText('Das Bild wird heruntergeladen. Sie finden es bei Ihren Downloads.');
  await expect(page).toHaveURL(/\/my-card\/save\/$/);
});

test('a card with personal details is shown first, without name and phone unless ticked; the file is what was shown', async ({ page }) => {
  await withCard(page, '/de/my-card/save/');
  await settle(page);
  await page.locator(save).click();
  const preview = page.locator('[data-app-card-image-preview]');
  await expect(preview).toBeVisible();
  const source = page.locator('[data-app-card-image-source]');
  await expect(source).toContainText('Bitte nicht unterbrechen.');
  await expect(source).not.toContainText(/Erika|Jo Muster|0171/);
  await settle(page);
  const height = () => preview.evaluate((el: HTMLImageElement) => el.naturalHeight);
  const without = await height();
  await page.locator('[data-app-card-image-contact] input').check();
  await expect.poll(height).toBeGreaterThan(without);
  await expect(source).toContainText('Erika Muster');
  const shown = await height();
  const image = await savedImage(page, () => page.locator('[data-app-card-image-go="save"]').click());
  expect(image.height).toBe(shown);
  expect(image.name).not.toMatch(/Erika|Muster/);
  await expect(page.locator('dialog[open]')).toHaveCount(0);

  await settle(page);
  await page.locator(share).click();
  await expect(page.locator('[data-app-card-image-contact] input')).not.toBeChecked();
  await expect(source).not.toContainText('Erika Muster');
});

test('the picture grows with the card, in every language, and nothing reaches its edge', async ({ page }) => {
  test.setTimeout(90_000);
  const everything = {
    ...FULL,
    schwer: ['verstehenSchnell', 'zahlen', 'woerter', 'aussprechen', 'schreiben', 'lesen'],
    bitten: ['zeit', 'langsam', 'jaNein', 'aufschreiben', 'zeigen', 'direkt', 'kurzeSaetze', 'verstehenPruefen', 'hilfeNutzen', 'tempo'],
    eigeneBitte: `Donaudampfschifffahrtsgesellschaftskapitän ${'Zeit 😀 '.repeat(15)}`.trim(),
  };
  await withCard(page, '/de/my-card/save/', everything);
  const preview = page.locator('[data-app-card-image-preview]');
  const languages = await page.locator('[data-app-cardlanguage] option').evaluateAll((all) => all.map((o) => (o as HTMLOptionElement).value));
  expect(languages).toHaveLength(13);
  await settle(page);
  let before = (await preview.getAttribute('src')) ?? '';
  for (const language of languages) {
    await page.locator('[data-app-cardlanguage]').selectOption(language);
    await expect.poll(async () => (await preview.getAttribute('src')) ?? before).not.toBe(before);
    before = (await preview.getAttribute('src')) ?? '';
    const edge = await preview.evaluate(async (el: HTMLImageElement) => {
      await el.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: el.naturalWidth, height: el.naturalHeight });
      const g = canvas.getContext('2d')!;
      g.drawImage(el, 0, 0);
      const mixed = (x: number, y: number, w: number, h: number) => {
        const { data } = g.getImageData(x, y, w, h);
        const colours = new Set<string>();
        for (let i = 0; i < data.length; i += 4) colours.add(`${data[i]},${data[i + 1]},${data[i + 2]}`);
        return colours.size;
      };
      return { height: el.naturalHeight, right: mixed(el.naturalWidth - 20, 0, 20, el.naturalHeight), bottom: mixed(0, el.naturalHeight - 20, el.naturalWidth, 20) };
    });
    expect(edge.height, language).toBeGreaterThan(2000);
    // At the right edge only the blue header, the white body and the row where they meet; at the bottom only white.
    expect(edge.right, language).toBeLessThanOrEqual(4);
    expect(edge.bottom, language).toBe(1);
  }
});

test('large text and dark mode of the device do not change the picture', async ({ page }) => {
  const size = async () => {
    await page.goto('/de/my-card/save/');
    await settle(page);
    return savedImage(page, () => page.locator(save).click());
  };
  const light = await size();
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => (document.documentElement.style.fontSize = '200%')));
  const dark = await size();
  expect([dark.width, dark.height]).toEqual([light.width, light.height]);
  expect(dark.data.equals(light.data)).toBe(true);
});

test('sharing hands over only the picture: no address, no text, no name', async ({ page }) => {
  await withShare(page, 'ok');
  await page.goto('/de/my-card/save/');
  await settle(page);
  await page.locator(share).click();
  await expect.poll(async () => (await shared(page)).length).toBe(1);
  expect((await shared(page))[0]).toMatchObject({ type: 'image/png', keys: ['files'] });
  await expect(page.locator('[data-app-card-image-error]')).toBeHidden();
});

/** Pictures only finish when `release()` is called: the slow phone. They wait for the fonts, so the fonts wait here. */
const slowPicture = (page: Page) =>
  page.addInitScript(() => {
    let go = () => {};
    const held = new Promise<void>((done) => (go = done));
    (window as unknown as { release: () => void }).release = () => go();
    Object.defineProperty(document.fonts, 'ready', { configurable: true, get: () => held });
  });
const release = (page: Page) => page.evaluate(() => (window as unknown as { release: () => void }).release());

test('a tap while the picture is still being made says so; after a long wait the page asks for another tap', async ({ page }) => {
  await withShare(page, 'ok');
  await slowPicture(page);
  await page.goto('/de/my-card/save/');
  await settle(page);
  const status = page.locator('[data-app-card-image-status]');
  await page.locator(share).click();
  await expect(status).toHaveText('Das Bild wird vorbereitet …');
  await page.evaluate(() => Object.defineProperty(navigator, 'userActivation', { configurable: true, value: { isActive: false } }));
  await release(page);
  await expect(status).toHaveText('Das Bild ist fertig. Tippen Sie noch einmal auf „Ausweis teilen“.');
  expect(await shared(page)).toHaveLength(0);
  await page.locator(share).click();
  await expect.poll(async () => (await shared(page)).length).toBe(1);
});

test('a phone number unticked while the picture is being made is not in the saved file', async ({ page }) => {
  await withCard(page, '/de/my-card/save/');
  await settle(page);
  await page.locator(save).click();
  await settle(page);
  const preview = page.locator('[data-app-card-image-preview]');
  await expect(preview).toBeVisible();
  const without = await preview.evaluate((el: HTMLImageElement) => el.naturalHeight);
  await page.evaluate(() => {
    Object.defineProperty(document.fonts, 'ready', { configurable: true, get: () => new Promise((done) => setTimeout(done, 900)) });
  });
  await page.locator('[data-app-card-image-contact] input').check();
  const image = await savedImage(page, async () => {
    await page.locator('[data-app-card-image-go="save"]').click();
    await page.locator('[data-app-card-image-contact] input').uncheck();
  });
  expect(image.height).toBe(without);
});

test('lock screen: while a new picture is being made, the old one with the name cannot be saved', async ({ page }) => {
  await withCard(page, '/de/aphasia-card/', { ...FULL, aufSperrbild: true });
  const link = page.locator('[data-app-image-save]');
  await expect(link).toHaveAttribute('href', /^blob:/);
  await settle(page);
  await page.evaluate(() => {
    HTMLImageElement.prototype.decode = () => new Promise(() => {});
  });
  await page.evaluate(() => document.querySelector<HTMLInputElement>('[data-app-lock-list] input[value="person"]')!.click());
  await expect(link).toBeHidden();
  await expect(page.locator('[data-app-image][alt*="Erika"], img[alt*="0171"]')).toHaveCount(0);
  await expect(link).toHaveAttribute('href', /^blob:/, { timeout: 15_000 });
  await expect(link).toBeVisible();
});

test('coming back to a page the browser kept does not keep the tick for name and phone', async ({ page }) => {
  const back = () => page.evaluate(() => void window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await withCard(page, '/de/my-card/print/');
  await settle(page);
  await page.locator('input[name="kontakt"]').check();
  await expect(page.locator('.skd-sheet')).toContainText('Erika Muster');
  await back();
  await expect(page.locator('input[name="kontakt"]')).not.toBeChecked();
  await expect(page.locator('.skd-sheet')).not.toContainText('Erika Muster');
  await page.goto('/de/my-card/save/');
  await settle(page);
  await page.locator(save).click();
  await settle(page);
  await page.locator('[data-app-card-image-contact] input').check();
  await back();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.locator('[data-app-card-image-source]')).not.toContainText('Erika Muster');
});

test('a consent stored without any details does not cover the first name typed later', async ({ page }) => {
  await withCard(page, '/de/my-card/edit/', { ...FULL, name: '', kontaktName: '', kontaktTelefon: '', aufSperrbild: true });
  await page.evaluate(() => {
    const field = document.querySelector<HTMLInputElement>('input[name="name"]')!;
    field.value = 'Erika Muster';
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect.poll(async () => await stored(page)).toMatchObject({ name: 'Erika Muster', aufSperrbild: false });
});

test('nothing personal leaves the device on the way through the card pages', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (r) => sent.push(decodeURIComponent(r.url()) + (r.postData() ?? '')));
  await withCard(page, '/de/my-card/');
  for (const path of ['', 'edit/', 'save/', 'print/']) {
    await page.goto(`/de/my-card/${path}`);
    await settle(page);
    if (path === 'save/') {
      await page.locator(save).click();
      await settle(page);
      await page.locator('[data-app-card-image-contact] input').check();
      const image = await savedImage(page, () => page.locator('[data-app-card-image-go="save"]').click());
      expect(image.data.toString('latin1')).not.toMatch(/Erika|0171|tEXt|iTXt/);
    }
    expect(JSON.stringify(await page.evaluate(() => [history.state, location.href, document.title]))).not.toMatch(/Erika|Jo Muster|0171|unterbrechen/);
  }
  expect(sent.length).toBeGreaterThan(20);
  expect(sent.filter((r) => /Erika|Jo Muster|0171|unterbrechen/.test(r) && !/^(blob|data):/.test(r))).toEqual([]);
});

test('saving the PDF is confirmed as a download', async ({ page }) => {
  await page.goto('/de/my-card/print/');
  await settle(page);
  await savedPdf(page);
  await expect(page.locator('[data-app-card-pdf-status]')).toHaveText('Das PDF wird heruntergeladen. Sie finden es bei Ihren Downloads.');
});

test('a cancelled share menu is no error and saves nothing', async ({ page }) => {
  await withShare(page, 'AbortError');
  let downloads = 0;
  page.on('download', () => downloads++);
  await page.goto('/de/my-card/save/');
  await settle(page);
  await page.locator(share).click();
  await expect.poll(async () => (await shared(page)).length).toBe(1);
  await page.waitForTimeout(300);
  expect(downloads).toBe(0);
  await expect(page.locator('[data-app-card-image-error]')).toBeHidden();
  await expect(page.locator('[data-app-card-image-status]')).toBeEmpty();
});

for (const reason of ['no files', 'NotAllowedError'] as const)
  test(`without a way to share (${reason}) the picture is saved and the page says so`, async ({ page }) => {
    await withShare(page, reason);
    await page.goto('/de/my-card/save/');
    await settle(page);
    expect((await savedImage(page, () => page.locator(share).click())).width).toBe(1200);
    await expect(page.locator('[data-app-card-image-status]')).toHaveText('Teilen geht hier nicht. Das Bild wird stattdessen heruntergeladen.');
  });

test('a picture that cannot be made is reported, and the next tap tries again', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    (window as unknown as { repair: () => void }).repair = () => (HTMLCanvasElement.prototype.getContext = original);
    HTMLCanvasElement.prototype.getContext = (() => null) as typeof original;
  });
  await page.goto('/de/my-card/save/');
  await settle(page);
  await page.locator(save).click();
  await expect(page.locator('[data-app-card-image-error]')).toBeVisible();
  await page.evaluate(() => (window as unknown as { repair: () => void }).repair());
  expect((await savedImage(page, () => page.locator(save).click())).width).toBe(1200);
  await expect(page.locator('[data-app-card-image-error]')).toBeHidden();
});

test('the language of the card goes along to saving, lock screen and print, and ends with leaving the card', async ({ page }) => {
  await withCard(page, '/de/my-card/');
  await page.locator('[data-app-cardlanguage]').selectOption('fr');
  await expect(page.locator('[data-app-card-preview]')).toContainText('J’ai une aphasie.');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await page.locator('.sk-more-actions a[href$="/save/"]').click();
  await expect(page.locator('[data-app-cardlanguage]')).toHaveValue('fr');
  await expect(page.locator('[data-app-card-image-source]')).toContainText('J’ai une aphasie.');
  await settle(page);
  await page.locator('.ss-list a[href$="/print/"]').click();
  await expect(page.locator('[data-app-cardlanguage]')).toHaveValue('fr');
  await settle(page);
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/save\/$/);
  await settle(page);
  await page.locator('.ss-list a[href$="/aphasia-card/"]').click();
  await expect(page.locator('[data-app-cardlanguage]')).toHaveValue('fr');
  await settle(page);
  await page.locator('[data-app-back]').click();
  await settle(page);
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/de\/my-card\/$/);
  await settle(page);
  await page.locator('.sk-help a').click();
  await expect(page).toHaveURL(/\/de\/$/);
  await settle(page);
  await page.locator('.app-idcard-banner').click();
  await expect(page.locator('[data-app-cardlanguage]')).toHaveValue('de');
});

test('the lock screen image is large text on plain blue, with name and phone only after consent', async ({ page }) => {
  await withCard(page, '/de/aphasia-card/');
  const image = page.locator('[data-app-lockscreen]');
  await expect(image).toHaveAttribute('src', /^blob:/);
  const first = await image.getAttribute('src');
  const facts = await image.evaluate(async (el: HTMLImageElement) => {
    await el.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: el.naturalWidth, height: el.naturalHeight });
    const g = canvas.getContext('2d')!;
    g.drawImage(el, 0, 0);
    const colours = (y: number, h: number) => new Set(new Uint32Array(g.getImageData(0, y, el.naturalWidth, h).data.buffer)).size;
    return { size: [el.naturalWidth, el.naturalHeight], clock: colours(0, 860), bottom: colours(2480, 316), blue: [...g.getImageData(5, 5, 1, 1).data] };
  });
  // The clock is only part of the preview; the phone draws its own.
  expect(facts).toEqual({ size: [1290, 2796], clock: 1, bottom: 1, blue: [6, 60, 112, 255] });
  await page.locator('[data-app-open="anpassen"]').click();
  await expect(page.locator('input[name="sperr"][value="person"]')).not.toBeChecked();
  await settle(page);
  await page.locator('input[name="sperr"][value="person"]').check();
  await expect.poll(async () => (await stored(page)).aufSperrbild).toBe(true);
  await expect.poll(() => image.getAttribute('src')).not.toBe(first);
});

test('recommending the tool shares only the public address', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { shared: unknown[] };
    w.shared = [];
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    navigator.share = async (data) => void w.shared.push(data);
  });
  await page.goto('/fr/my-card/');
  await settle(page);
  await page.locator('[data-app-recommend]').click();
  const all = await page.evaluate(() => (window as unknown as { shared: { text: string }[] }).shared);
  expect(all).toHaveLength(1);
  expect(all[0]!.text).toMatch(/https:\/\/tapforwords\.app\/fr\/my-card\/$/);
});

test('reading aloud ends when the card is left', async ({ page }) => {
  await withCard(page, '/de/my-card/');
  await page.evaluate(() => localStorage.setItem('navigator-sprechhilfe-geschlecht', 'm'));
  await page.reload();
  await page.evaluate(() => {
    const w = window as unknown as { audio: HTMLMediaElement[] };
    w.audio = [];
    HTMLMediaElement.prototype.play = function () {
      w.audio.push(this);
      return Promise.resolve();
    };
    HTMLMediaElement.prototype.pause = function () {
      this.dataset.paused = '1';
    };
  });
  await settle(page);
  await page.locator('[data-app-card-read]').click();
  const audio = () => page.evaluate(() => (window as unknown as { audio: HTMLMediaElement[] }).audio.map((a) => a.dataset.paused ?? ''));
  await expect.poll(async () => (await audio()).length).toBeGreaterThan(0);
  await page.evaluate(() => (window as unknown as { audio: HTMLMediaElement[] }).audio.forEach((a) => delete a.dataset.paused));
  await page.locator('.sk-more-actions a[href$="/my-card/edit/"]').click();
  await expect(page).toHaveURL(/\/edit\/$/);
  expect((await audio()).at(-1)).toBe('1');
});

test('a long explanation of one’s own still makes a lock screen picture with name and phone', async ({ page }) => {
  await withCard(page, '/de/aphasia-card/', {
    ...FULL,
    kopf: 'eigen',
    eigen: 'Ich hatte vor zwei Jahren einen Schlaganfall und habe seitdem eine Aphasie. Ich verstehe Sie gut, brauche aber viel mehr Zeit zum Sprechen und zum Antworten.',
    aufSperrbild: true,
  });
  await expect(page.locator('[data-app-lockscreen]')).toHaveAttribute('src', /^blob:/);
  await expect(page.locator('[data-app-image-error]')).toBeHidden();
});

test('retyping the name keeps the consent for the lock screen, emptying everything ends it', async ({ page }) => {
  await withCard(page, '/de/my-card/edit/', { ...FULL, kontaktName: '', kontaktTelefon: '', aufSperrbild: true });
  await page.locator('[data-app-card-open-more]').click();
  await page.locator('[data-app-card-group]').filter({ has: page.locator('[name="name"]') }).locator('button[aria-expanded]').click();
  await page.locator('[name="name"]').fill('');
  await expect.poll(async () => (await stored(page)).aufSperrbild).toBe(false);
  await page.locator('[name="name"]').fill('Erika');
  await expect.poll(async () => (await stored(page)).aufSperrbild).toBe(true);
});

test('a double tap saves the picture once', async ({ page }) => {
  await page.goto('/de/my-card/save/');
  await settle(page);
  let downloads = 0;
  page.on('download', () => downloads++);
  await page.locator(save).click();
  await expect(page.locator('[data-app-card-image-status]')).not.toBeEmpty();
  await page.locator(save).click();
  await page.waitForTimeout(500);
  expect(downloads).toBe(1);
});

test('a first visitor finds the public page again after saving', async ({ page }) => {
  await page.goto('/de/my-card/');
  await settle(page);
  await page.locator('a[href$="/my-card/save/"]:visible').first().click();
  await expect(page).toHaveURL(/\/save\/$/);
  await settle(page);
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/de\/my-card\/$/);
  await expect(page.locator('[data-app-recommend]')).toBeVisible();
});

test('on a small phone “Read aloud” is in view; in the editor the bar never covers the focus', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 560 });
  await withCard(page, '/de/my-card/');
  await expect(page.locator('[data-app-card-read]')).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/de/my-card/edit/');
  for (const size of ['100%', '150%']) {
    await page.evaluate((s) => {
      document.documentElement.style.fontSize = s;
      window.scrollTo(0, 0);
      (document.activeElement as HTMLElement).blur();
    }, size);
    await page.waitForTimeout(200);
    const covered = [];
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press('Tab');
      const hit = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        if (!el.closest('.skb-form') || el.closest('.skb-ende')) return '';
        const r = el.getBoundingClientRect();
        return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('.skb-ende') ? (el as HTMLInputElement).value || el.textContent : '';
      });
      if (hit) covered.push(hit);
    }
    expect(covered, size).toEqual([]);
  }
});

test('going back with the keyboard, the focus never hides behind the header, also with large text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/ru/my-card/edit/');
  for (const size of ['100%', '200%']) {
    await page.evaluate((s) => (document.documentElement.style.fontSize = s), size);
    await page.waitForTimeout(200);
    await page.locator('[data-app-card-done]').focus();
    const hidden = [];
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Shift+Tab');
      const hit = await page.evaluate(() => {
        const el = document.activeElement as HTMLInputElement;
        if (!el.closest('.skb-form')) return '';
        const r = el.getBoundingClientRect();
        return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('.app-bar') ? el.value || el.textContent : '';
      });
      if (hit) hidden.push(hit);
    }
    expect(hidden, size).toEqual([]);
  }
});

test('when a keyboard takes height from the page, the field being typed in stays above the bar', async ({ page }) => {
  await page.goto('/de/my-card/edit/');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-app-card-open-more]').click();
  await page.locator('[data-app-card-group] h2 button').nth(3).click();
  const field = page.locator('[name="kontaktTelefon"]');
  await field.focus();
  await page.evaluate(() => {
    const r = document.activeElement!.getBoundingClientRect();
    window.scrollBy(0, r.bottom - (document.querySelector('.skb-ende')!.getBoundingClientRect().top - 8));
  });
  await page.setViewportSize({ width: 390, height: 544 });
  await expect.poll(() => field.evaluate((el) => el.getBoundingClientRect().bottom <= document.querySelector('.skb-ende')!.getBoundingClientRect().top)).toBe(true);
});

test('saving the lock screen picture is confirmed as a download', async ({ page }) => {
  await page.goto('/de/aphasia-card/');
  await settle(page);
  const waiting = page.waitForEvent('download');
  await page.locator('[data-app-image-save]').click();
  await waiting;
  await expect(page.locator('[data-app-image-save-status]')).toHaveText('Das Bild wird heruntergeladen. Sie finden es bei Ihren Downloads.');
});

test('one request is readable at once on small phones too, not only its picture', async ({ page }) => {
  const one = { ...FULL, schwer: [], bitten: ['zeit'], eigeneBitte: '', dank: false, name: '', kontaktName: '', kontaktTelefon: '' };
  for (const [width, height] of [[320, 568], [360, 640], [375, 553], [375, 667], [390, 664]] as const) {
    await page.setViewportSize({ width, height });
    await withCard(page, '/de/', one);
    await fromBoard(page);
    const text = (await page.locator('.sk-shown .sk-idcard-list li span').boundingBox())!;
    expect(text.y + text.height, `${width} x ${height}`).toBeLessThanOrEqual((await page.locator('[data-app-card-read]').boundingBox())!.y);
  }
});

test('in the phone frame on a computer the card is no larger than the rest of the app, whatever the window size', async ({ page }) => {
  const few = { ...FULL, schwer: [], eigeneBitte: '', dank: false, name: '', kontaktName: '', kontaktTelefon: '' };
  for (const [width, height] of [[1280, 720], [1440, 900], [2560, 1440]] as const) {
    await page.setViewportSize({ width, height });
    for (const bitten of [['zeit'], ['zeit', 'langsam', 'jaNein']]) {
      await withCard(page, '/de/', { ...few, bitten });
      await fromBoard(page);
      const where = `${width} x ${height}, ${bitten.length}`;
      const size = (part: string) => page.locator(`.sk-shown ${part}`).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
      expect(await size('.sk-idcard-title'), where).toBeLessThanOrEqual(24);
      expect(await size('.sk-idcard-short'), where).toBeLessThanOrEqual(17);
      expect(await size('.sk-idcard-list li'), where).toBeLessThanOrEqual(bitten.length === 1 ? 22 : 18);
      const last = (await page.locator('.sk-shown .sk-idcard-list li').last().boundingBox())!;
      expect(last.y + last.height, where).toBeLessThanOrEqual((await page.locator('[data-app-card-read]').boundingBox())!.y);
    }
  }
});

test('another language of the app keeps the card held out', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fromBoard(page);
  await onlyTheCard(page);
  await page.locator('.app-site-language-button').click();
  await page.locator('.app-site-language-link[href="/fr/my-card/"]').click();
  await expect(page).toHaveURL(/\/fr\/my-card\/$/);
  await onlyTheCard(page);
});

test('a tap on the board before the scripts have loaded holds the card out too, and only this once', async ({ page }) => {
  await page.route('**/_astro/*.js', () => undefined);
  await page.goto('/de/', { waitUntil: 'commit' });
  await page.locator('.app-idcard-banner').click();
  await expect(page).toHaveURL(/\/de\/my-card\/$/);
  await onlyTheCard(page);
  await page.unroute('**/_astro/*.js');
  await page.reload();
  await onlyTheCard(page);
  await settle(page);
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/de\/$/);
  await page.goto('/de/my-card/');
  for (const part of TOOL) await expect(page.locator(part)).toBeVisible();
});

test('used by keyboard, “My aphasia card” leads to every task and back with a visible focus', async ({ page }) => {
  await page.goto('/de/help/my-card/');
  await settle(page);
  for (const [i, target] of ['my-card/edit', 'help/sound', 'my-card/save'].entries()) {
    const row = page.locator('main a.app-path-link').nth(i);
    await page.keyboard.press('Tab');
    await row.focus();
    // The list clips what lies outside a row, so the ring must be inside it.
    const ring = await row.evaluate((e) => ({ style: getComputedStyle(e).outlineStyle, width: parseFloat(getComputedStyle(e).outlineWidth), offset: parseFloat(getComputedStyle(e).outlineOffset) }));
    expect(ring.style).toBe('solid');
    expect(ring.offset).toBeLessThanOrEqual(-ring.width);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`/${target}/$`));
    await settle(page);
    await page.locator('[data-app-back]').click();
    await expect(page).toHaveURL(/\/help\/my-card\/$/);
    await settle(page);
  }
});

test('the hint about a short card comes only with many requests, and there is no limit', async ({ page }) => {
  await withCard(page, '/de/my-card/edit/', { ...FULL, eigeneBitte: '', bitten: ['zeit', 'langsam', 'jaNein'] });
  const hint = page.locator('[data-app-card-long]');
  await expect(hint).toBeHidden();
  const boxes = page.locator('[name="bitten"]:visible');
  for (const box of await boxes.all()) await box.check();
  await expect(hint).toBeVisible();
  await boxes.first().uncheck();
  await expect(hint).toBeHidden();
});

test('a card language chosen under “Save & share” ends on “My aphasia card”', async ({ page }) => {
  await withCard(page, '/de/help/my-card/');
  await settle(page);
  const save = page.locator('main a[href$="/my-card/save/"]');
  const language = page.locator('[data-app-cardlanguage] select, select[data-app-cardlanguage]').first();
  await save.click();
  await settle(page);
  await language.selectOption('fr');
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/de\/help\/my-card\/$/);
  await settle(page);
  await save.click();
  await expect(page).toHaveURL(/\/my-card\/save\/$/);
  await expect(language).toHaveValue('de');
});

test('“Back” in the settings never leads into the card editor', async ({ page }) => {
  await withCard(page, '/de/my-card/');
  await settle(page);
  await page.locator('.sk-more-actions a[href$="/edit/"]').click();
  await expect(page).toHaveURL(/\/edit\/$/);
  await page.goto('/de/help/');
  await settle(page);
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/de\/$/);
});

test('on a computer, code and link beside a personal card lead to the free card and say so', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  for (const language of ['', 'de/', 'fr/', 'it/', 'sv/', 'es/', 'pt/', 'nl/', 'pl/', 'tr/', 'uk/', 'ru/', 'zh/']) {
    await page.goto(`/${language}my-card/`);
    await expect(page.locator('.app-column-code'), language).toBeInViewport({ ratio: 1 });
    expect(await page.locator('.app-column').evaluate((e) => e.scrollWidth - e.clientWidth), language).toBeLessThanOrEqual(0);
  }
  const code = () => page.locator('.app-column-code svg').evaluate((e) => e.outerHTML);
  await page.goto('/de/my-card/');
  const empty = await code();
  await withCard(page, '/de/my-card/');
  const says = async () => {
    await expect(page.locator('[data-app-card-preview]')).toContainText('Erika Muster');
    await expect(page.locator('.app-column-qr-title')).toHaveText('Kostenlosen Ausweis öffnen');
    await expect(page.locator('.app-column-qr-hint')).toHaveText('Der Link enthält keine persönlichen Angaben.');
    await expect(page.locator('[data-app-copy]')).toHaveAttribute('data-app-copy', /^https:\/\/[^/?#]+\/de\/my-card\/$/);
    // The same code as without a card: nothing personal can be in it.
    expect(await code()).toBe(empty);
  };
  await says();
  await fromBoard(page);
  await onlyTheCard(page);
  await says();
  await page.reload();
  await says();
});

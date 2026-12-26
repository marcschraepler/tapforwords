import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { test, expect } from './helpers';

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

test('someone from a search sees what the card is and starts with it; someone who uses the app sees the daily actions', async ({ page }) => {
  await page.goto('/de/my-card/');
  await expect(page.locator('h1')).toHaveText(/Kostenloser Aphasie-Ausweis/);
  await expect(page.locator('.sk-start .app-button-main')).toBeVisible();
  await expect(page.locator('.app-back')).toBeHidden();
  await expect(page.locator('button.app-daily')).toBeHidden();
  await page.locator('.sk-start [data-app-card]').click();
  await expect(page.locator('dialog[data-app-large][open]')).toBeVisible();

  await withCard(page, '/de/my-card/');
  await expect(page.locator('button.app-daily')).toBeVisible();
  await expect(page.locator('.sk-start')).toBeHidden();
  await expect(page.locator('.app-back')).toBeVisible();
});

test('the editor keeps groups closed, says what is filled in and saves at once', async ({ page }) => {
  await withCard(page, '/de/my-card/edit/');
  const groups = page.locator('[data-app-card-group]');
  await expect(groups).toHaveCount(3);
  await expect(page.locator('[name="name"]')).toBeHidden();
  await expect(groups.nth(2).locator('[data-app-card-count]')).toBeVisible();
  const button = groups.nth(2).locator('button').first();
  await button.press('Enter');
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(button).toBeFocused();
  await expect(page.locator('[name="name"]')).toHaveValue('Erika Muster');
  await page.locator('[name="name"]').fill('Erika Neu');
  await expect.poll(async () => (await stored(page)).name).toBe('Erika Neu');
  await expect(page.locator('[data-app-card-status]')).not.toBeEmpty();
});

test('opened from the settings, the editor leads back there; opened from the card, to the card', async ({ page }) => {
  await withCard(page, '/de/');
  await page.locator('.app-dock [data-app-settings-link]').click();
  const row = page.locator('[data-app-settings] a').first();
  for (const way of ['[data-app-card-done]', '[data-app-back]']) {
    await expect(row).toHaveText(/Meinen Ausweis bearbeiten/);
    await row.click();
    await expect(page).toHaveURL(/\/de\/my-card\/edit\/$/);
    await page.locator(way).click();
    await expect(page).toHaveURL(/\/de\/help\/$/);
  }
  await row.click();
  await expect(page).toHaveURL(/\/de\/my-card\/edit\/$/);
  await page.reload();
  await page.locator('[data-app-card-done]').click();
  await expect(page).toHaveURL(/\/de\/help\/$/);
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/de\/$/);

  await page.goto('/de/my-card/');
  await page.locator('a.app-path-link[href$="/my-card/edit/"]').click();
  await expect(page).toHaveURL(/\/edit\/$/);
  await page.locator('[data-app-card-done]').click();
  await expect(page).toHaveURL(/\/de\/my-card\/$/);
});

test('“Edit” on the shown card opens the editor directly; it shows the voice and leads to it, lock screen and print and back', async ({ page }) => {
  await withCard(page, '/de/');
  await page.evaluate(() => localStorage.setItem('navigator-sprechhilfe-geschlecht', 'm'));
  await page.reload();
  await page.locator('.app-idcard-banner').click();
  // The app ignores the first 500 ms after opening.
  await page.waitForTimeout(700);
  await page.locator('[data-app-large-card-edit]').click();
  await expect(page).toHaveURL(/\/de\/my-card\/edit\/$/);
  await expect(page.locator('.skb-form [data-app-gender-value]')).toHaveText('Männlich');
  for (const target of ['/de/help/sound/', '/de/aphasia-card/', '/de/my-card/print/']) {
    await page.locator(`.skb-form a[href="${target}"]`).click();
    await expect(page).toHaveURL(new RegExp(`${target}$`));
    await page.locator('[data-app-back]').click();
    await expect(page).toHaveURL(/\/de\/my-card\/edit\/$/);
  }
  await page.locator('[data-app-card-done]').click();
  await expect(page).toHaveURL(/\/de\/$/);
});

test('the card is read aloud with the recordings of the chosen voice', async ({ page }) => {
  await withCard(page, '/de/');
  await page.evaluate(() => localStorage.setItem('navigator-sprechhilfe-geschlecht', 'm'));
  await page.reload();
  await page.evaluate(() => {
    const w = window as unknown as { played: string[] };
    w.played = [];
    HTMLMediaElement.prototype.play = function () {
      w.played.push(this.src);
      setTimeout(() => this.onended?.(new Event('ended')), 20);
      return Promise.resolve();
    };
  });
  await page.locator('.app-idcard-banner').click();
  await page.waitForTimeout(700);
  await page.locator('[data-app-replay]').click();
  // Title, explanation, one difficulty with its lead, three requests, thanks; the own request comes from the device.
  await expect.poll(() => page.evaluate(() => (window as unknown as { played: string[] }).played.length)).toBe(8);
  expect(await page.evaluate(() => (window as unknown as { played: string[] }).played.every((x) => x.includes('/de/m/')))).toBe(true);
  expect(await page.evaluate(() => (window as unknown as { spoken: string[] }).spoken)).toEqual(['Bitte nicht unterbrechen.']);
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
  await withCard(page, '/de/my-card/edit/');
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await page.locator('[name="bitten"][value="direkt"]').check();
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/my-card\/edit/);
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/de\/help\/$/);
});

test('a change in one window reaches the card in the other', async ({ page, context }) => {
  await withCard(page, '/de/my-card/');
  const other = await context.newPage();
  await other.goto('/de/my-card/edit/');
  await other.locator('[name="bitten"][value="direkt"]').check();
  await expect(page.locator('[data-app-card-preview]')).toContainText('Direkt mit mir sprechen');
});

test('the PDF holds the card in real size, without a name in the file name, and leaves out the contact on request', async ({ page }) => {
  await withCard(page, '/de/my-card/print/');
  const pdf = await savedPdf(page);
  expect(pdf.name).not.toMatch(/Erika|Muster/);
  expect(pdf.pages).toBe(1);
  for (const text of ['Ich habe eine Aphasie.', 'Bitte nicht unterbrechen.', 'Erika Muster', '0171 123456']) expect(pdf.text).toContain(text);

  await page.locator('[name="kontakt"]').uncheck();
  await expect(page.locator('[data-app-card-print]')).not.toContainText('Erika Muster');
  const without = await savedPdf(page);
  expect(without.text).not.toMatch(/Erika|Jo Muster|0171/);
  expect(await stored(page)).toMatchObject({ name: 'Erika Muster' });
});

test('two languages in one PDF: own words stay as written and the page says so', async ({ page }) => {
  await withCard(page, '/de/my-card/print/');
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

for (const path of ['my-card/', 'my-card/edit/', 'my-card/print/', 'aphasia-card/'])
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
  await withCard(page, '/de/aphasia-card/', { ...FULL, kopf: 'eigen', eigen: 'Ich brauche sehr viel Zeit und Ruhe. '.repeat(4).trim(), eigeneBitte: 'Bitte warten Sie wirklich lange auf meine Antwort. '.repeat(3).trim() });
  await expect(note).toHaveText('Nicht alles passt auf das Bild.');
});

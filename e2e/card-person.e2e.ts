import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { test, expect, offlineReady, restore } from './helpers';

const KEY = 'navigator-sprechhilfe-karte';
const EDIT = '/de/my-card/edit/';
const PLAIN = { kopf: 'aphasie', eigen: '', schwer: [], bitten: ['zeit', 'langsam', 'jaNein'], eigeneBitte: '', dank: false, name: '', kontaktName: '', kontaktTelefon: '', aufSperrbild: false };
const PERSON = { ...PLAIN, name: 'Maria Muster', kontaktName: 'Thomas Muster', kontaktTelefon: '+43 660 1234567' };
/** As long as the fields allow. */
const LONG = { ...PLAIN, name: 'Maximiliana-Alexandra von Hohenstaufen-Wittelsbacher zu Berg', kontaktName: 'Christoph-Sebastian Oberhollenzer-Schmiedbauernfeindinger', kontaktTelefon: '+49 (0) 1234 567890-1234 56' };
const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null') as typeof PLAIN | null, KEY);
async function given(page: Page, path: string, card: object | null): Promise<void> {
  await page.goto('/build.json');
  await page.evaluate(([k, v]) => (v ? localStorage.setItem(k, v) : localStorage.removeItem(k)), [KEY, card && JSON.stringify(card)] as const);
  await page.goto(path);
}
const card = (page: Page) => page.locator('[data-app-card-preview] .sk-idcard');

test('the three fields stand after the statements, empty and optional, and are saved while typing', async ({ page }) => {
  await given(page, EDIT, null);
  const fields = page.locator('.skb-person input');
  await expect(fields).toHaveCount(3);
  for (const [i, label] of ['Mein Name', 'Kontaktperson', 'Telefonnummer der Kontaktperson'].entries()) {
    await expect(page.getByRole('textbox', { name: label, exact: true })).toHaveValue('');
    expect(await fields.nth(i).evaluate((el: HTMLInputElement) => [el.required, el.getBoundingClientRect().height >= 44])).toEqual([false, true]);
  }
  await expect(page.locator('.skb-person')).toContainText('Alle Angaben sind freiwillig.');
  await expect(page.locator('.skb-person')).toContainText('nur auf Ihrem Gerät gespeichert');
  expect(await stored(page)).toBeNull();

  // By keyboard from field to field and on to “Done”.
  await fields.first().focus();
  await page.keyboard.type('Maria Muster');
  await page.keyboard.press('Tab');
  await page.keyboard.type('Thomas Muster');
  await page.keyboard.press('Tab');
  await page.keyboard.type('+43 660 1234567');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/edit\/$/);
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.hasAttribute('data-app-card-done'))).toBe(true);
  expect(await stored(page)).toEqual(PERSON);
  await page.reload();
  await expect(fields.nth(2)).toHaveValue('+43 660 1234567');

  // Emptied one by one, only that one goes; without any the card is the standard card again.
  await fields.nth(1).fill('');
  expect(await stored(page)).toEqual({ ...PERSON, kontaktName: '' });
  await fields.nth(0).fill('');
  await fields.nth(2).fill('');
  expect(await stored(page)).toBeNull();
});

test('an existing card keeps its statements, order and choices when a name is added', async ({ page }) => {
  const before = { ...PLAIN, bitten: ['jaNein', 'langsam', 'zeit'], schwer: ['lesen'], eigeneBitte: 'Bitte warten.', dank: true, order: { bitten: ['jaNein', 'langsam', 'zeit', 'aufschreiben', 'zeigen', 'direkt', 'kurzeSaetze', 'verstehenPruefen', 'hilfeNutzen', 'tempo'] } };
  await given(page, EDIT, before);
  await page.locator('[name="name"]').fill('Maria Muster');
  expect(await stored(page)).toEqual({ ...before, name: 'Maria Muster' });
});

test('the card shows the name in its head and the contact at the end; what is empty leaves nothing behind', async ({ page }) => {
  await given(page, '/de/my-card/', PERSON);
  const parts = ['[data-sk="titel"]', '[data-sk="name"]', '[data-sk="kurz"]', '[data-sk="bitten"]', '[data-sk="kontakt-name"]', '[data-sk-call-link]'];
  const tops: number[] = [];
  for (const part of parts) tops.push((await card(page).locator(part).boundingBox())!.y);
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
  await expect(card(page).locator('.sk-idcard-header')).toContainText('Maria Muster');
  await expect(card(page).locator('[data-sk="kontakt-label"]')).toHaveText('Meine Kontaktperson');
  await expect(card(page).getByRole('link', { name: 'Anrufen: +43 660 1234567' })).toHaveAttribute('href', 'tel:+436601234567');

  for (const [some, there, gone] of [
    [{ name: 'Maria Muster' }, ['Maria Muster'], ['Meine Kontaktperson']],
    [{ kontaktName: 'Thomas Muster' }, ['Meine Kontaktperson', 'Thomas Muster'], ['Anrufen']],
    [{ kontaktTelefon: '+43 660 1234567' }, ['Meine Kontaktperson'], ['Thomas']],
    [{}, [], ['Meine Kontaktperson', 'Anrufen']],
  ] as const) {
    await given(page, '/de/my-card/', { ...PLAIN, ...some });
    const text = await card(page).innerText();
    for (const t of there) expect(text).toContain(t);
    for (const t of gone) expect(text).not.toContain(t);
    if (!('name' in some)) await expect(card(page).locator('[data-sk="name"]')).toBeHidden();
  }
});

test('the statements come first and “Done” covers nothing at the end of the page', async ({ page }) => {
  for (const [width, height, size] of [[320, 568, '100%'], [390, 844, '100%'], [390, 844, '200%'], [1280, 800, '100%']] as const) {
    await page.setViewportSize({ width, height });
    await given(page, EDIT, PERSON);
    await page.evaluate((s) => (document.documentElement.style.fontSize = s), size);
    await expect(page.locator('[data-app-card-sort] [data-swap-item]').first()).toBeInViewport();
    const tops = await page.locator('[data-app-card-sort="bitten"]:visible, [data-app-card-open-more], .skb-person, [data-app-card-done]').evaluateAll((all) => all.map((e) => e.getBoundingClientRect().top + (e.matches('[data-app-card-done]') ? 1e5 : 0)));
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    // Each field reached by keyboard or tap stands clear of the bar, and so does the last line at the end.
    for (const name of ['name', 'kontaktName', 'kontaktTelefon']) {
      await page.locator(`[name="${name}"]`).focus();
      await expect.poll(() => page.locator(`[name="${name}"]`).evaluate((e) => { const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height - 4)); }), `${name} ${width} ${size}`).toBe(true);
    }
    const last = page.locator('.skb-person > p').last();
    await page.evaluate(() => document.querySelector('[data-app-card-auto]')!.scrollIntoView({ block: 'end', behavior: 'instant' }));
    expect((await last.boundingBox())!.y + (await last.boundingBox())!.height).toBeLessThanOrEqual((await page.locator('.skb-ende').boundingBox())!.y + 1);
  }
});

test('another language translates the labels, never what was typed', async ({ page }) => {
  await given(page, '/de/my-card/', PERSON);
  await page.locator('[data-app-cardlanguage]').selectOption('en');
  await expect(card(page).locator('[data-sk="kontakt-label"]')).toHaveText('My contact person');
  for (const text of [PERSON.name, PERSON.kontaktName]) await expect(card(page)).toContainText(text);
  await page.goto('/fr/my-card/edit/');
  await expect(page.locator('[name="kontaktTelefon"]')).toHaveValue(PERSON.kontaktTelefon);
  expect(await stored(page)).toEqual(PERSON);
});

test('wallet and large card hold long names and numbers completely, and leave nothing behind without them', async ({ page }) => {
  const pdf = async () => {
    const waiting = page.waitForEvent('download');
    await page.locator('[data-app-card-pdf]').click();
    const document = await getDocument({ data: new Uint8Array(readFileSync(await (await waiting).path())) }).promise;
    let text = '';
    for (let n = 1; n <= document.numPages; n++) text += (await (await document.getPage(n)).getTextContent()).items.map((i) => ('str' in i ? i.str : '')).join('');
    return text.replace(/\s/g, '');
  };
  for (const data of [PERSON, LONG])
    for (const format of ['klein', 'gross']) {
      await given(page, '/de/my-card/print/', data);
      await expect(page.locator('.skd-rear').first()).toBeHidden();
      await page.locator('[name="kontakt"]').check();
      await expect(page.locator('.skd-rear').first()).toBeVisible();
      await expect(page.locator('[data-app-print-contact]')).toContainText('auf dem Ausdruck zu sehen');
      await expect(page.locator(`[name="format"][value="${format}"]`)).toBeEnabled();
      await page.locator(`[name="format"][value="${format}"]`).check();
      const cut = await page.locator('.skd-card:visible').evaluateAll((all) => all.filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).length);
      expect(cut).toBe(0);
      const text = await pdf();
      for (const value of [data.name, data.kontaktName, data.kontaktTelefon]) expect(text, format).toContain(value.replace(/\s/g, ''));
    }
  await given(page, '/de/my-card/print/', PLAIN);
  await expect(page.locator('[data-app-print-contact]')).toBeHidden();
  expect(await pdf()).not.toContain('Kontaktperson');
});

test('the lock screen picture is made with the longest details and says what the tick means', async ({ page }) => {
  await given(page, '/de/aphasia-card/', { ...LONG, aufSperrbild: true });
  const image = page.locator('[data-app-lockscreen]');
  await expect(image).toHaveAttribute('src', /^blob:/);
  const alt = (await image.getAttribute('alt'))!;
  expect(alt.indexOf(LONG.name)).toBeGreaterThan(0);
  expect(alt.indexOf(LONG.name)).toBeLessThan(alt.indexOf('Meine Kontaktperson'));
  await page.locator('[data-app-open="anpassen"]').click();
  await expect(page.locator('.aw-choice:has([value="person"])')).toContainText('Diese Angaben sind dann im Bild');
});

test('backup and restore bring the details back; an older backup without them still loads', async ({ page }) => {
  await given(page, '/de/help/backup/', PERSON);
  const waiting = page.waitForEvent('download');
  await page.locator('[data-app-backup-save]').click();
  const file = JSON.parse(readFileSync(await (await waiting).path(), 'utf8')) as { karte: Record<string, unknown> };
  expect(file.karte).toEqual(PERSON);
  const load = (data: object) => restore(page, { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
  await page.evaluate((k) => localStorage.removeItem(k), KEY);
  await load(file);
  await expect.poll(() => stored(page)).toEqual(PERSON);
  const { name: _n, kontaktName: _k, kontaktTelefon: _t, ...older } = { ...PERSON, dank: true };
  await load({ ...file, karte: older });
  await expect.poll(() => stored(page)).toEqual({ ...PLAIN, dank: true });
});

test('editor and card stay whole on small screens and with large text, also with the longest details', async ({ page }) => {
  test.setTimeout(120_000);
  for (const language of ['de', 'fr', 'uk', 'zh'])
    for (const path of ['my-card/edit/', 'my-card/', 'my-card/print/', 'my-card/save/']) {
      await given(page, `/${language}/${path}`, LONG);
      for (const [width, size] of [[320, '100%'], [320, '200%'], [390, '150%'], [768, '100%'], [1280, '100%']] as const) {
        await page.setViewportSize({ width, height: 844 });
        await page.evaluate((s) => (document.documentElement.style.fontSize = s), size);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `/${language}/${path} ${width} ${size}`).toBeLessThanOrEqual(0);
      }
    }
});

test('without internet the details can be changed and are on the card', async ({ page, context }) => {
  await page.goto('/de/');
  await offlineReady(page);
  await context.setOffline(true);
  await page.goto(EDIT);
  await page.locator('[name="name"]').fill('Maria Muster');
  await page.goto('/de/my-card/');
  await expect(card(page)).toContainText('Maria Muster');
});

test('nothing of the details reaches the statistics', async ({ page }) => {
  const sent: string[] = [];
  await page.addInitScript(() => {
    const w = window as unknown as { umami: unknown; tracked: string[] };
    w.tracked = [];
    w.umami = { track: (...all: unknown[]) => void w.tracked.push(all.map((a) => (typeof a === 'function' ? String((a as (p: object) => unknown)({})) : JSON.stringify(a))).join()) };
  });
  page.on('request', (r) => sent.push(decodeURIComponent(r.url()) + (r.postData() ?? '')));
  await given(page, EDIT, null);
  await page.locator('[name="name"]').fill(PERSON.name);
  await page.locator('[name="kontaktTelefon"]').fill(PERSON.kontaktTelefon);
  await page.locator('[data-app-card-done]').click();
  await expect(card(page)).toContainText(PERSON.name);
  const tracked = await page.evaluate(() => (window as unknown as { tracked: string[] }).tracked);
  expect([...sent, ...tracked].filter((x) => /Maria|Muster|660|1234567/.test(x))).toEqual([]);
});

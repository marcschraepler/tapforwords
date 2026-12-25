import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { test, expect, PRIVATE_TAB, refuseFiles } from './helpers';

const PAGE = '/de/help/backup/';
const JPEG = `data:image/png;base64,${readFileSync('public/apple-touch-icon.png').toString('base64')}`;
const WAV = `data:audio/wav;base64,${Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(60)]).toString('base64')}`;
const photo = (id: string) => ({ id, created: 5, image: JPEG });
const file = (tiles: object[], more: object = {}) => ({ name: 'tiles.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ kind: 'tap-for-words-tiles', version: 1, tiles, ...more })) });
const sheet = (page: Page) => page.locator('[data-app-tileshare-sheet]');
const rows = (page: Page) => page.locator('[data-app-tileshare-list] > li');
const message = (page: Page) => page.locator('[data-app-tileshare-message]');
const confirm = (page: Page) => page.locator('[data-app-tileshare-confirm]');
const choose = (page: Page, tiles: object[], more: object = {}) => page.locator('[data-app-tileshare-file]').setInputFiles(file(tiles, more));

/** The state of a person who has set up their app: everything of it has to survive. */
const OWN = {
  'navigator-sprechhilfe-saetze': '["Mein Satz."]',
  'navigator-sprechhilfe-karte': JSON.stringify({ kopf: 'aphasie', eigen: '', schwer: [], bitten: ['zeit'], eigeneBitte: '', dank: false, name: 'Erika Muster', kontaktName: '', kontaktTelefon: '', aufSperrbild: false }),
  'navigator-sprechhilfe-darstellung': 'dunkel',
};
async function ready(page: Page, own: Record<string, string> = OWN): Promise<void> {
  await page.goto('/de/');
  await page.evaluate((all) => Object.entries(all).forEach(([k, v]) => localStorage.setItem(k, v)), own);
  await page.goto('/de/');
  await expect(page.locator('[data-app-start]')).toBeVisible();
}
const storage = (page: Page) => page.evaluate(() => ({ ...localStorage }) as Record<string, string>);
const board = (page: Page) => page.locator('[data-app-tiles] > li:not([data-app-hidden])').evaluateAll((all) => all.map((li) => (li as HTMLElement).dataset.appId));

test('passes on only the picked tiles, and the other device adds them at the end', async ({ page, browser, baseURL }) => {
  await ready(page, { ...OWN, 'navigator-sprechhilfe-saetze': '["Mein Satz.","Geheim."]' });
  await page.goto(PAGE);
  await choose(page, [{ text: 'Mein Hund', word: 'Bello', photo: photo('p1'), recording: WAV }]);
  await confirm(page).click();
  await expect(message(page)).toContainText('Hinzugefügt: 1.');

  await page.locator('[data-app-tileshare-give]').click();
  await expect(rows(page)).toHaveCount(3);
  await expect(rows(page).locator('input:checked')).toHaveCount(0);
  await expect(confirm(page)).toHaveAttribute('aria-disabled', 'true');
  await rows(page).filter({ hasText: 'Bello' }).locator('label').click();
  await rows(page).filter({ hasText: 'Mein Satz.' }).locator('label').click();
  await expect(confirm(page)).toHaveText('Weitergeben (2)');
  const [download] = await Promise.all([page.waitForEvent('download'), confirm(page).click()]);
  const path = await download.path();
  const text = readFileSync(path, 'utf8');
  await expect(message(page)).toContainText('Schicken Sie sie an das andere Gerät');
  for (const secret of ['Geheim', 'Erika', 'dunkel', 'ordnung']) expect(text).not.toContain(secret);
  await expect(message(page)).toContainText('„Einstellungen“, dann „Meine Daten“, dann „Kacheln hinzufügen“');

  const other = await browser.newContext({ baseURL, serviceWorkers: 'block' });
  const phone = await other.newPage();
  await ready(phone, { ...OWN, 'navigator-sprechhilfe-saetze': '["Schon da."]' });
  const before = await board(phone);
  await phone.goto(PAGE);
  const stored = await storage(phone);
  await phone.locator('[data-app-tileshare-file]').setInputFiles(path);
  await expect(rows(phone).locator('input:checked')).toHaveCount(2);
  await confirm(phone).click();
  await expect(message(phone)).toContainText('Hinzugefügt: 2.');
  const after = await storage(phone);
  for (const k of ['navigator-sprechhilfe-karte', 'navigator-sprechhilfe-darstellung']) expect(after[k]).toBe(stored[k]);
  await phone.goto('/de/');
  await expect.poll(() => board(phone)).toHaveLength(before.length + 2);
  expect((await board(phone)).slice(0, before.length)).toEqual(before);
  await other.close();
});

test('cancelling changes nothing', async ({ page }) => {
  await ready(page);
  await page.goto(PAGE);
  const before = await storage(page);
  await choose(page, [{ text: 'Neu.' }, { text: '', photo: photo('p1') }]);
  await expect(sheet(page)).toBeVisible();
  await page.locator('[data-app-tileshare-close]').click();
  await expect(sheet(page)).toBeHidden();
  await expect(page.locator('[data-app-tileshare-add]')).toBeFocused();
  expect(await storage(page)).toEqual(before);
  await choose(page, [{ text: 'Neu.' }]);
  await expect(sheet(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet(page)).toBeHidden();
  expect(await storage(page)).toEqual(before);
});

test('a tile already there is marked and never replaced; only the picked ones arrive', async ({ page }) => {
  await ready(page, { ...OWN, 'navigator-sprechhilfe-satzbilder': '{"Mein Satz.":{"w":"Meins"}}' });
  await page.goto(PAGE);
  await choose(page, [{ text: 'Mein Satz.', word: 'Fremd', recording: WAV }, { text: 'Ja bitte.' }, { text: 'Nicht das.' }]);
  await expect(rows(page).first()).toContainText('Schon vorhanden');
  await expect(rows(page).first().locator('input')).toBeDisabled();
  await rows(page).filter({ hasText: 'Nicht das.' }).locator('label').click();
  await expect(confirm(page)).toHaveText('Hinzufügen (1)');
  await confirm(page).click();
  await expect(message(page)).toContainText('Hinzugefügt: 1.');
  const s = await storage(page);
  expect(JSON.parse(s['navigator-sprechhilfe-saetze'])).toEqual(['Mein Satz.', 'Ja bitte.']);
  expect(JSON.parse(s['navigator-sprechhilfe-satzbilder'])).toEqual({ 'Mein Satz.': { w: 'Meins' } });
});

test('when space runs out, the person decides which tiles fit', async ({ page }) => {
  await ready(page, { ...OWN, 'navigator-sprechhilfe-saetze': JSON.stringify(Array.from({ length: 19 }, (_, i) => `Satz ${i}.`)) });
  await page.goto(PAGE);
  await choose(page, [{ text: 'Eins.' }, { text: 'Zwei.' }, { text: 'Foto', photo: photo('p1') }]);
  await expect(rows(page).nth(0).locator('input')).toBeChecked();
  await expect(rows(page).nth(1)).toContainText('Kein Platz mehr');
  await expect(rows(page).nth(2).locator('input')).toBeChecked();
  await rows(page).nth(0).locator('label').click();
  await rows(page).nth(1).locator('label').click();
  await expect(rows(page).nth(0)).toContainText('Kein Platz mehr');
  await confirm(page).click();
  await expect(message(page)).toContainText('Hinzugefügt: 2.');
  expect(JSON.parse((await storage(page))['navigator-sprechhilfe-saetze'])).toContain('Zwei.');
});

test('wrong files are explained, also at “Restore data”', async ({ page }) => {
  await ready(page);
  await page.goto(PAGE);
  await choose(page, [{ text: 'A.' }], { version: 9 });
  await expect(message(page)).toContainText('neueren Version');
  await choose(page, []);
  await expect(message(page)).toContainText('keine Kacheln');
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-app-backup-save]').click()]);
  await page.locator('[data-app-tileshare-file]').setInputFiles(await download.path());
  await expect(message(page)).toContainText('würde Ihre Aphasiekarte');
  await expect(message(page)).toContainText('„Daten wiederherstellen“');
  await page.locator('[data-app-backup-file]').setInputFiles(file([{ text: 'A.' }]));
  await expect(sheet(page)).toBeVisible();
  await expect(rows(page)).toHaveCount(1);
});

test('a photo that arrived while the preview was open is not replaced', async ({ page, context }) => {
  await ready(page);
  await page.goto(PAGE);
  await choose(page, [{ text: 'Fremd', photo: photo('p1') }]);
  const tab = await context.newPage();
  await tab.goto(PAGE);
  await choose(tab, [{ text: 'Eigener Hund', photo: photo('p1') }]);
  await confirm(tab).click();
  await expect(message(tab)).toContainText('Hinzugefügt: 1.');
  await confirm(page).click();
  await expect(sheet(page)).toBeHidden();
  await page.locator('[data-app-tileshare-give]').click();
  await expect(rows(page).filter({ hasText: 'Eigener Hund' })).toHaveCount(1);
  await expect(rows(page).filter({ hasText: 'Fremd' })).toHaveCount(0);
});

test('a private tab that refuses photos says so', async ({ page }) => {
  await ready(page);
  await page.goto(PAGE);
  await refuseFiles(page);
  await choose(page, [{ text: 'Hund', photo: photo('p1') }]);
  await confirm(page).click();
  await expect(message(page)).toContainText(PRIVATE_TAB);
});

test('the full backup, in contrast, replaces card, appearance and order', async ({ page, browser, baseURL }) => {
  await ready(page);
  await page.goto(PAGE);
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-app-backup-save]').click()]);
  const path = await download.path();
  const other = await browser.newContext({ baseURL, serviceWorkers: 'block' });
  const phone = await other.newPage();
  await ready(phone, { 'navigator-sprechhilfe-karte': OWN['navigator-sprechhilfe-karte'].replace('Erika Muster', 'Hans Beispiel') });
  await phone.goto(PAGE);
  await phone.locator('[data-app-backup-file]').setInputFiles(path);
  await expect(phone.locator('[data-app-backup-message]')).toBeVisible();
  const s = await storage(phone);
  expect(s['navigator-sprechhilfe-karte']).toContain('Erika Muster');
  expect(s['navigator-sprechhilfe-darstellung']).toBe('dunkel');
  await other.close();
});

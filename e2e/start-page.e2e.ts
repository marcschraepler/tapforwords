import { readFileSync } from 'node:fs';
import { test, expect, close, offlineReady, restore } from './helpers';
import type { Page } from '@playwright/test';

const SIX = ['hilfe', 'toilette', 'durst', 'schmerzen', 'verstehe', 'noch-einmal'];
const ORDER = 'navigator-sprechhilfe-ordnung';
const home = (page: Page) => page.locator('[data-app-start] [data-app-tiles] > li:not([data-app-hidden])').evaluateAll((all) => all.map((li) => (li as HTMLElement).dataset.appId));
const tile = (page: Page, id: string) => page.locator(`[data-app-tiles] > li[data-app-id="${id}"] .app-tile`);
const openTile = async (page: Page, id: string) => {
  await tile(page, id).click();
  await page.waitForTimeout(700);
};
const toHome = (page: Page) => page.locator('[data-app-to-home]');
const onHome = (page: Page) => page.locator('[data-app-on-home]');
const manage = async (page: Page) => {
  await page.goto('/de/#kacheln-anordnen');
  await expect(page.locator('[data-app-arrange-done]')).toBeVisible();
};

test.describe('first visit', () => {
  test.use({ newDevice: true });

  test('six tiles on one page, the other twelve are not listed as hidden', async ({ page }) => {
    await page.goto('/de/');
    expect(await home(page)).toEqual(SIX);
    await expect(page.locator('[data-app-start] [data-app-page="1"]')).toBeHidden();
    await offlineReady(page);
    await page.reload();
    expect(await home(page)).toEqual(SIX);
    await manage(page);
    await expect(page.locator('[data-app-arrange-hidden]')).toBeHidden();
    await expect(page.locator('[data-app-reset-home]')).toBeHidden();
  });

  test('is recognised on any page of the app and in every language', async ({ page }) => {
    await page.goto('/fr/boards/');
    await page.goto('/de/');
    expect(await home(page)).toEqual(SIX);
  });

  test('the paper board shows the same six', async ({ page }) => {
    await page.goto('/de/help/print-board/');
    await expect(page.locator('[data-app-print]')).toHaveAttribute('aria-disabled', 'false');
    await expect(page.locator('.std-feld')).toHaveCount(6);
  });

  test('has nothing to back up yet; a backup from before brings all tiles', async ({ page }) => {
    await page.goto('/de/help/backup/');
    await page.locator('[data-app-backup-save]').click();
    await expect(page.locator('[data-app-backup-message]')).toContainText('noch nichts');
    const old = { art: 'sprechhilfe-sicherung', version: 1, saetze: ['Hallo.'], fotos: [] };
    await restore(page, { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(old)) });
    await expect(page.locator('[data-app-backup-message]')).not.toContainText('noch nichts');
    await expect(page.locator('[data-app-backup-message]')).not.toHaveText('');
    await page.goto('/de/');
    await expect.poll(async () => (await home(page)).length).toBe(19);
  });
});

test('somebody who never changed anything keeps all 18 tiles', async ({ page }) => {
  await page.goto('/de/');
  await offlineReady(page);
  await page.evaluate(() => localStorage.clear());
  await page.goto('/de/');
  expect(await home(page)).toHaveLength(18);
  // The worker of the German app does not control the English one.
  await page.goto('/?von=test');
  await expect.poll(() => home(page).catch(() => [])).toHaveLength(18);
  expect(await page.evaluate((k) => localStorage.getItem(k), ORDER)).toBeNull();
});

test('the backup of a new device hides nothing on a device in use', async ({ page }) => {
  await page.goto('/de/help/backup/');
  const later = ['hunger', 'zeit', 'traurig', 'freude', 'gefaellt', 'gefaellt-nicht', 'langsamer', 'ja-oder-nein', 'nicht-das', 'entscheiden', 'mitreden', 'mit-mir-reden'];
  await page.evaluate(([k, all, aus]) => localStorage.setItem(k as string, JSON.stringify({ tafel: { r: all, aus, ein: ['aufstehen'], fest: true } })), [ORDER, [...SIX, ...later, 'aufstehen'], later] as const);
  const download = page.waitForEvent('download');
  await page.locator('[data-app-backup-save]').click();
  const file = readFileSync((await (await download).path())!);
  await page.evaluate((k) => localStorage.removeItem(k), ORDER);
  await restore(page, { name: 's.json', mimeType: 'application/json', buffer: file });
  await expect(page.locator('[data-app-backup-message]')).toContainText('Die Reihenfolge ist übernommen.');
  await page.goto('/de/');
  expect(await home(page)).toEqual([...SIX, ...later, 'aufstehen']);
});

test('a tile of a ready-made board goes to the end of the home page and stays on the board', async ({ page }) => {
  await page.goto('/de/');
  await page.evaluate(() => localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(['Mein Testsatz.'])));
  await page.goto('/de/');
  const before = await home(page);
  await page.goto('/de/boards/hospital/');
  await openTile(page, 'aufstehen');
  await expect(toHome(page)).toBeVisible();
  await expect(onHome(page)).toBeHidden();
  await expect(toHome(page)).toHaveAccessibleName('Zur Startseite hinzufügen');
  const box = (await toHome(page).boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  await toHome(page).click();
  await expect(toHome(page)).toBeHidden();
  await expect(onHome(page)).toBeVisible();
  await expect(onHome(page)).toBeFocused();
  // A second tap in the same place must not take it away again.
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(onHome(page)).toBeVisible();
  await close(page);
  await expect(tile(page, 'aufstehen')).toBeVisible();
  await openTile(page, 'aufstehen');
  await expect(onHome(page)).toBeVisible();
  await close(page);
  await page.goto('/de/');
  expect(await home(page)).toEqual([...before, 'aufstehen']);
});

test('tiles already on the home page say so, answers say nothing', async ({ page }) => {
  await page.goto('/de/boards/hospital/');
  await openTile(page, 'hilfe');
  await expect(onHome(page)).toHaveText('Auf der Startseite');
  await expect(toHome(page)).toBeHidden();
  await close(page);
  await page.locator('.app-yn-button').first().click();
  await expect(page.locator('[data-app-large]')).toHaveJSProperty('open', true);
  await expect(onHome(page)).toBeHidden();
  await expect(toHome(page)).toBeHidden();
});

test('refused storage is said and the button stays', async ({ page }) => {
  await page.goto('/de/boards/hospital/');
  await page.evaluate(() => (Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }));
  await openTile(page, 'aufstehen');
  await toHome(page).click();
  await expect(page.locator('[data-app-large]')).toContainText('Das Speichern hat nicht geklappt.');
  await expect(toHome(page)).toBeVisible();
});

test('only what somebody hid is listed, and there is no button for all tiles at once', async ({ page }) => {
  await manage(page);
  await page.locator('[data-app-reset-home]').click();
  await expect(page.locator('.app-arrange-tile')).toHaveCount(6);
  await expect(page.locator('[data-app-arrange-hidden]')).toBeHidden();
  await page.goto('/de/');
  await openTile(page, 'durst');
  await page.locator('[data-app-large-edit]').click();
  await page.locator('[data-app-hide]').click();
  await manage(page);
  await expect(page.locator('[data-app-arrange-hidden]')).toContainText('(1)');
  await page.locator('[data-app-arrange-hidden]').click();
  await expect(page.locator('[data-app-unhide]')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /^Alle (aus|ein)blenden$/ })).toHaveCount(0);
  await page.waitForTimeout(700);
  await page.locator('[data-app-unhide]').click();
  await expect(page.locator('.app-arrange-tile')).toHaveCount(6);
  await expect(page.locator('[data-app-arrange-hidden]')).toBeHidden();
});

test('reset start page: from 18 tiles to the first six, own tiles stay, undo brings the earlier page back', async ({ page }) => {
  await page.goto('/de/');
  await page.evaluate(() => localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(['Mein Testsatz.'])));
  await page.goto('/de/boards/hospital/');
  await openTile(page, 'aufstehen');
  await toHome(page).click();
  await page.goto('/de/');
  const before = await home(page);
  expect(before).toHaveLength(20);
  await manage(page);
  const reset = page.locator('[data-app-reset-home]');
  await reset.click();
  await expect(reset).toBeHidden();
  await expect(page.locator('.app-arrange-tile')).toHaveCount(7);
  await expect(page.locator('[data-app-arrange-hidden]')).toBeHidden();
  const undo = page.locator('[data-app-return-button]');
  await expect(undo).toBeFocused();
  await undo.click();
  await expect(page.locator('.app-arrange-tile')).toHaveCount(20);
  expect(await home(page)).toEqual(before);
  await reset.click();
  await page.goto('/de/');
  await page.reload();
  const after = await home(page);
  expect(after.slice(0, 6)).toEqual(SIX);
  expect(after).toHaveLength(7);
});

test('reset start page also works from an empty page and undoes a changed order', async ({ page }) => {
  await page.goto('/de/');
  await page.evaluate((key) => {
    // As left behind by “Hide all” of 1.21 and 1.22.
    const all = [...document.querySelectorAll<HTMLElement>('[data-app-start] [data-app-tiles] > li:not([data-app-hidden])')].map((li) => li.dataset.appId);
    localStorage.setItem(key, JSON.stringify({ tafel: { r: all, aus: all, fest: true } }));
  }, ORDER);
  await page.reload();
  expect(await home(page)).toEqual([]);
  await manage(page);
  await page.locator('[data-app-reset-home]').click();
  await expect(page.locator('.app-arrange-tile')).toHaveCount(6);
  await page.locator('.app-arrange-tile').nth(0).click();
  await page.locator('.app-arrange-tile').nth(1).click();
  await page.locator('[data-app-arrange-done]').click();
  // “Fertig” leads to the settings.
  await expect(page).toHaveURL(/\/de\/help\/$/);
  await manage(page);
  await page.locator('[data-app-reset-home]').click();
  await page.goto('/de/');
  expect(await home(page)).toEqual(SIX);
});

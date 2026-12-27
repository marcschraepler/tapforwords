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

  test('six tiles on one page, the other twelve can be brought back', async ({ page }) => {
    await page.goto('/de/');
    expect(await home(page)).toEqual(SIX);
    await expect(page.locator('[data-app-start] [data-app-page="1"]')).toBeHidden();
    await offlineReady(page);
    await page.reload();
    expect(await home(page)).toEqual(SIX);
    await manage(page);
    await expect(page.locator('[data-app-arrange-hidden]')).toContainText('(12)');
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
  await expect(onHome(page)).toHaveText('Auf Startseite');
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

test('hide all: own tiles stay, undo brings everything back, a single tile can be brought back', async ({ page }) => {
  await page.goto('/de/');
  await page.evaluate(() => localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(['Mein Testsatz.'])));
  await page.goto('/de/');
  const before = await home(page);
  await manage(page);
  await page.locator('[data-app-hide-all]').click();
  await expect(page.locator('[data-app-arrange-hidden]')).toContainText('(18)');
  await expect(page.locator('[data-app-hide-all]')).toBeHidden();
  await expect(page.locator('.app-arrange-tile')).toHaveCount(1);
  const undo = page.locator('[data-app-return-button]');
  await expect(undo).toBeFocused();
  await expect(undo).toBeInViewport({ ratio: 1 });
  await undo.click();
  expect(await home(page)).toEqual(before);
  await expect(page.locator('.app-arrange-tile')).toHaveCount(19);
  await page.locator('[data-app-hide-all]').click();
  await page.locator('[data-app-arrange-hidden]').click();
  await page.waitForTimeout(700);
  await page.locator('[data-app-unhide="toilette"]').click();
  await page.locator('[data-app-hidden-close]').click();
  await page.goto('/de/');
  await page.reload();
  expect((await home(page)).filter((id) => !id!.startsWith('s:'))).toEqual(['toilette']);
});

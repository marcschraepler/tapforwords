import type { Page } from '@playwright/test';
import { calls, expect, fail, test } from './helpers';

const withSentence = (page: Page) => page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(['Mein Testsatz.'])));

async function backUp(page: Page): Promise<string[]> {
  const dialogs: string[] = [];
  page.on('dialog', (d) => {
    dialogs.push(d.message());
    void d.accept();
  });
  await page.locator('[data-app-backup-save]').click();
  return dialogs;
}

const exportFiles = (files: Record<string, string>) => Object.keys(files).filter((p) => p.startsWith('ausgabe/'));

test('backup goes to the save dialog and does not stay behind', async ({ page, dateien: files }) => {
  await withSentence(page);
  await page.goto('/de/help/backup/');
  const dialogs = await backUp(page);
  await expect(page.locator('[data-app-backup-message]')).toContainText('Sicherung erstellt');
  const [save] = await calls(page, 'Save');
  expect(save!.optionen.name).toMatch(/^sprechhilfe-sicherung-.*\.json$/);
  const written = (await calls(page, 'Filesystem')).find((a) => a.method === 'writeFile' && String(a.optionen.path).startsWith('ausgabe/'))!;
  expect(Buffer.from(String(written.optionen.data), 'base64').toString()).toContain('Mein Testsatz.');
  expect(exportFiles(files)).toEqual([]);
  expect(dialogs).toEqual([]);
});

test('Abbrechen meldet nichts', async ({ page }) => {
  await withSentence(page);
  await page.goto('/de/help/backup/');
  await fail(page, 'Save.save', 'cancelled');
  const dialogs = await backUp(page);
  await expect.poll(async () => (await calls(page, 'Save')).length).toBe(1);
  await expect(page.locator('[data-app-backup-message]')).toBeHidden();
  expect(dialogs).toEqual([]);
});

test('error reports no success and opens no second dialog', async ({ page }) => {
  await withSentence(page);
  await page.goto('/de/help/backup/');
  await fail(page, 'Save.save', 'write failed');
  await backUp(page);
  await expect(page.locator('[data-app-backup-message]')).toContainText('Nicht alles konnte gespeichert werden');
  expect(await calls(page, 'Save')).toHaveLength(1);
});

test('print error is reported', async ({ page }) => {
  await page.goto('/de/my-card/print/');
  await fail(page, 'Print.print');
  const message = page.waitForEvent('dialog');
  await page.evaluate(() => void setTimeout(() => window.print(), 100));
  const dialog = await message;
  expect(dialog.message()).toBe('Drucken ist gerade nicht möglich.');
  await dialog.accept();
});

test('the card picture is reported as saved only after the save dialog confirmed it', async ({ page }) => {
  await page.goto('/de/my-card/save/');
  await page.waitForTimeout(700);
  const status = page.locator('[data-app-card-image-status]');
  await fail(page, 'Save.save', 'cancelled');
  await page.locator('[data-app-card-image="save"]').click();
  await expect.poll(async () => (await calls(page, 'Save')).length).toBe(1);
  await page.waitForTimeout(1200);
  await expect(status).toBeEmpty();
  await fail(page, 'Save.save', '');
  await page.locator('[data-app-card-image="save"]').click();
  await expect(status).toHaveText('Das Bild ist gespeichert.');
});

test('Android: “share” opens the share menu, never the dialog for saving, and claims nothing', async ({ page }) => {
  await page.goto('/de/my-card/save/');
  await page.waitForTimeout(700);
  await page.locator('[data-app-card-image="share"]').click();
  await expect.poll(async () => (await calls(page, 'Share')).length).toBe(1);
  expect(await calls(page, 'Save')).toHaveLength(0);
  await expect(page.locator('[data-app-card-image-status]')).toBeEmpty();
  await expect(page.locator('[data-app-card-image-error]')).toBeHidden();
});

test.describe('iOS', () => {
  test.use({ plattformName: 'ios', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148' });

  test('print error is reported', async ({ page }) => {
    await page.goto('/de/my-card/print/');
    await fail(page, 'Print.print');
    const message = page.waitForEvent('dialog');
    await page.evaluate(() => void setTimeout(() => window.print(), 100));
    await (await message).accept();
  });

  test('the card picture goes to the share menu and claims nothing', async ({ page }) => {
    await page.goto('/de/my-card/save/');
    await page.waitForTimeout(700);
    await page.locator('[data-app-card-image="save"]').click();
    await expect.poll(async () => (await calls(page, 'Share')).length).toBe(1);
    await expect(page.locator('[data-app-card-image-status]')).toBeEmpty();
  });
});

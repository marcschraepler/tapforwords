import type { Page } from '@playwright/test';
import { calls, expect, fail, test } from './helpers';

const withSentence = (page: Page) => page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(['Mein Testsatz.'])));

async function backUp(page: Page): Promise<string[]> {
  const dialogs: string[] = [];
  page.on('dialog', (d) => {
    dialogs.push(d.message());
    void d.accept();
  });
  await page.locator('[data-sh-sicherung-speichern]').click();
  return dialogs;
}

const exportFiles = (files: Record<string, string>) => Object.keys(files).filter((p) => p.startsWith('ausgabe/'));

test('backup goes to the save dialog and does not stay behind', async ({ page, dateien: files }) => {
  await withSentence(page);
  await page.goto('/de/help/backup/');
  const dialogs = await backUp(page);
  await expect(page.locator('[data-sh-sicherung-meldung]')).toContainText('Sicherung erstellt');
  const [save] = await calls(page, 'Speichern');
  expect(save!.optionen.name).toMatch(/^sprechhilfe-sicherung-.*\.json$/);
  const written = (await calls(page, 'Filesystem')).find((a) => a.method === 'writeFile' && String(a.optionen.path).startsWith('ausgabe/'))!;
  expect(Buffer.from(String(written.optionen.data), 'base64').toString()).toContain('Mein Testsatz.');
  expect(exportFiles(files)).toEqual([]);
  expect(dialogs).toEqual([]);
});

test('Abbrechen meldet nichts', async ({ page }) => {
  await withSentence(page);
  await page.goto('/de/help/backup/');
  await fail(page, 'Speichern.speichern', 'cancelled');
  const dialogs = await backUp(page);
  await expect.poll(async () => (await calls(page, 'Speichern')).length).toBe(1);
  await expect(page.locator('[data-sh-sicherung-meldung]')).toBeHidden();
  expect(dialogs).toEqual([]);
});

test('error reports no success and opens no second dialog', async ({ page }) => {
  await withSentence(page);
  await page.goto('/de/help/backup/');
  await fail(page, 'Speichern.speichern', 'write failed');
  await backUp(page);
  await expect(page.locator('[data-sh-sicherung-meldung]')).toContainText('Nicht alles konnte gespeichert werden');
  expect(await calls(page, 'Speichern')).toHaveLength(1);
});

test('print error is reported', async ({ page }) => {
  await page.goto('/de/my-card/print/');
  await fail(page, 'Drucken.drucken');
  const message = page.waitForEvent('dialog');
  await page.evaluate(() => void setTimeout(() => window.print(), 100));
  const dialog = await message;
  expect(dialog.message()).toBe('Drucken ist gerade nicht möglich.');
  await dialog.accept();
});

test.describe('iOS', () => {
  test.use({ plattformName: 'ios' });

  test('print error is reported', async ({ page }) => {
    await page.goto('/de/my-card/print/');
    await fail(page, 'Drucken.drucken');
    const message = page.waitForEvent('dialog');
    await page.evaluate(() => void setTimeout(() => window.print(), 100));
    await (await message).accept();
  });
});

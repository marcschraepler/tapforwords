import type { Page } from '@playwright/test';
import { aufrufe, expect, scheitere, test } from './hilfen';

const mitSatz = (page: Page) => page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(['Mein Testsatz.'])));

async function sichere(page: Page): Promise<string[]> {
  const dialoge: string[] = [];
  page.on('dialog', (d) => {
    dialoge.push(d.message());
    void d.accept();
  });
  await page.locator('[data-sh-sicherung-speichern]').click();
  return dialoge;
}

const exportDateien = (dateien: Record<string, string>) => Object.keys(dateien).filter((p) => p.startsWith('ausgabe/'));

test('Sicherung geht an den Speicherdialog und bleibt nicht liegen', async ({ page, dateien }) => {
  await mitSatz(page);
  await page.goto('/de/help/backup/');
  const dialoge = await sichere(page);
  await expect(page.locator('[data-sh-sicherung-meldung]')).toContainText('Sicherung erstellt');
  const [speichern] = await aufrufe(page, 'Speichern');
  expect(speichern!.optionen.name).toMatch(/^sprechhilfe-sicherung-.*\.json$/);
  const geschrieben = (await aufrufe(page, 'Filesystem')).find((a) => a.methode === 'writeFile' && String(a.optionen.path).startsWith('ausgabe/'))!;
  expect(Buffer.from(String(geschrieben.optionen.data), 'base64').toString()).toContain('Mein Testsatz.');
  expect(exportDateien(dateien)).toEqual([]);
  expect(dialoge).toEqual([]);
});

test('Abbrechen meldet nichts', async ({ page }) => {
  await mitSatz(page);
  await page.goto('/de/help/backup/');
  await scheitere(page, 'Speichern.speichern', 'cancelled');
  const dialoge = await sichere(page);
  await expect.poll(async () => (await aufrufe(page, 'Speichern')).length).toBe(1);
  await expect(page.locator('[data-sh-sicherung-meldung]')).toBeHidden();
  expect(dialoge).toEqual([]);
});

test('Fehler meldet keinen Erfolg und öffnet keinen zweiten Dialog', async ({ page }) => {
  await mitSatz(page);
  await page.goto('/de/help/backup/');
  await scheitere(page, 'Speichern.speichern', 'write failed');
  await sichere(page);
  await expect(page.locator('[data-sh-sicherung-meldung]')).toContainText('Nicht alles konnte gespeichert werden');
  expect(await aufrufe(page, 'Speichern')).toHaveLength(1);
});

test('Druckfehler wird gemeldet', async ({ page }) => {
  await page.goto('/de/my-card/print/');
  await scheitere(page, 'Drucken.drucken');
  const meldung = page.waitForEvent('dialog');
  await page.evaluate(() => void setTimeout(() => window.print(), 100));
  const dialog = await meldung;
  expect(dialog.message()).toBe('Drucken ist gerade nicht möglich.');
  await dialog.accept();
});

test.describe('iOS', () => {
  test.use({ plattformName: 'ios' });

  test('Druckfehler wird gemeldet', async ({ page }) => {
    await page.goto('/de/my-card/print/');
    await scheitere(page, 'Drucken.drucken');
    const meldung = page.waitForEvent('dialog');
    await page.evaluate(() => void setTimeout(() => window.print(), 100));
    await (await meldung).accept();
  });
});

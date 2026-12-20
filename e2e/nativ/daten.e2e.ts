import type { Page } from '@playwright/test';
import { blaettereBis, PNG } from '../hilfen';
import { expect, test } from './hilfen';

const fotos = (page: Page) => page.locator('[data-sh-kacheln] > li[data-sh-eigen="foto"]');

async function neueFotoKachel(page: Page, satz: string): Promise<void> {
  await page.locator('[data-sh-kachel-neu]').click();
  await page.locator('#sh-neuer-satz').fill(satz);
  await page.locator('[data-sh-foto-wahl]').setInputFiles(PNG);
  await page.locator('[data-sh-neu] [type="submit"]').click();
  await expect(fotos(page)).toHaveCount(1);
}

test('verlorener Web-Speicher samt Fotos kommt aus der Kopie zurück', async ({ page, dateien }) => {
  await page.goto('/de/');
  await neueFotoKachel(page, 'Mein Hund');
  await expect.poll(() => Object.keys(dateien).some((p) => p.startsWith('tfw-daten/foto-'))).toBe(true);
  await expect.poll(() => Object.values(dateien).join('')).toContain('"text":"Mein Hund"');

  // Eine Datei ohne Skripte, damit beim Löschen nichts von der App läuft.
  await page.goto('/bruecke.js');
  await page.evaluate(
    () =>
      new Promise<void>((fertig) => {
        localStorage.clear();
        sessionStorage.clear();
        indexedDB.deleteDatabase('navigator-sprechhilfe-fotos').onsuccess = () => fertig();
      }),
  );
  await page.goto('/de/');
  await expect(fotos(page)).toHaveCount(1);
});

test('Sicherung aus der Web-App lässt sich laden', async ({ page, browser }) => {
  const web = await browser.newContext({ baseURL: 'http://localhost:4173', serviceWorkers: 'block', acceptDownloads: true });
  await web.addInitScript(() => Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined }));
  const alt = await web.newPage();
  await alt.goto('/de/');
  await alt.evaluate(() => localStorage.setItem('navigator-sprechhilfe-saetze', '["Mein ganz eigener Satz"]'));
  await alt.reload();
  await neueFotoKachel(alt, 'Mein Hund');
  await alt.goto('/de/help/backup/');
  const [download] = await Promise.all([alt.waitForEvent('download'), alt.locator('[data-sh-sicherung-speichern]').click()]);
  const datei = await download.path();

  await page.goto('/de/help/backup/');
  await page.locator('[data-sh-sicherung-datei]').setInputFiles(datei);
  await expect(page.locator('[data-sh-sicherung-meldung]')).toBeVisible();
  await page.goto('/de/');
  await expect(page.locator('li[data-sh-eigen="satz"]')).toHaveCount(1);
  await expect(fotos(page)).toHaveCount(1);
  await web.close();
});

test('ohne Stimme und Aufnahme erscheint eine Meldung', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('navigator-sprechhilfe-saetze', '["Mein ganz eigener Satz"]');
    const w = window as unknown as { nativ: { scheitern: Record<string, string> } };
    w.nativ.scheitern['Sprachausgabe.sprechen'] = 'no voice';
  });
  await page.goto('/de/');
  await blaettereBis(page, 'li[data-sh-eigen="satz"] .sh-kachel');
  await page.locator('li[data-sh-eigen="satz"] .sh-kachel').click();
  await expect(page.getByRole('dialog').getByRole('paragraph').filter({ hasText: 'Vorlesen ist gerade nicht möglich. Bitte lesen Sie den Text.' })).toBeVisible();
});

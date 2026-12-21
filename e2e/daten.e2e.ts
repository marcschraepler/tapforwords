import { test, expect, gesprochen, schliesse, blaettereBis, PNG } from './hilfen';

const fotos = (page: import('@playwright/test').Page) => page.locator('[data-sh-kacheln] > li[data-sh-eigen="foto"]');

async function neueFotoKachel(page: import('@playwright/test').Page, satz: string): Promise<void> {
  await page.locator('[data-sh-kachel-neu]').click();
  await page.locator('#sh-neuer-satz').fill(satz);
  await page.locator('[data-sh-bild-hinzu]').click();
  const [wahl] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-sh-foto-neu]').click()]);
  await wahl.setFiles(PNG);
  await page.locator('[data-sh-neu] [type="submit"]').click();
  await expect(fotos(page)).toHaveCount(1);
}

test('5 Foto wählen und sofort speichern', async ({ page }) => {
  await page.addInitScript(() => {
    const echt = window.createImageBitmap;
    window.createImageBitmap = (async (bild: ImageBitmapSource) => {
      await new Promise((fertig) => setTimeout(fertig, 800));
      return echt(bild);
    }) as typeof createImageBitmap;
  });
  await page.goto('/de/');
  await neueFotoKachel(page, 'Mein Hund');
  await expect(page.locator('[data-sh-kacheln] > li[data-sh-eigen="satz"]')).toHaveCount(0);
  await page.locator('[data-sh-kachel-neu]').click();
  await page.waitForTimeout(1000);
  await expect(page.locator('[data-sh-aktuelles-bild] img')).toHaveCount(0);
});

test.describe('späte Stimmen', () => {
  test.use({ stimmenSpaet: true });

  test('6 eigener Satz und Foto nur mit Beschriftung werden gesprochen', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-saetze', '["Mein ganz eigener Satz"]'));
    await page.goto('/de/');
    await blaettereBis(page, 'li[data-sh-eigen="satz"] .sh-kachel');
    await page.locator('li[data-sh-eigen="satz"] .sh-kachel').click();
    await page.evaluate(() => (window as unknown as { stimmenDa: () => void }).stimmenDa());
    await expect.poll(() => gesprochen(page)).toEqual(['Mein ganz eigener Satz']);
    await schliesse(page);

    await page.evaluate(
      () =>
        new Promise<void>((fertig, fehler) => {
          const anfrage = indexedDB.open('navigator-sprechhilfe-fotos', 1);
          anfrage.onsuccess = () => {
            const tx = anfrage.result.transaction('fotos', 'readwrite');
            tx.objectStore('fotos').put({ id: 'nur-wort', bild: new Blob(['x'], { type: 'image/png' }), text: '', wort: 'Oma', erstellt: 1 });
            tx.oncomplete = () => fertig();
          };
          anfrage.onerror = () => fehler(anfrage.error);
        }),
    );
    await page.reload();
    await page.evaluate(() => (window as unknown as { stimmenDa: () => void }).stimmenDa());
    await blaettereBis(page, '[data-sh-kacheln] > li[data-sh-eigen="foto"] .sh-kachel');
    await fotos(page).locator('.sh-kachel').click();
    await expect.poll(() => gesprochen(page)).toContain('Oma');
  });
});

test('7 sichern, zurücksetzen, wiederherstellen; unlesbare Fotos werden nicht verschwiegen', async ({ page }) => {
  await page.goto('/de/');
  await page.evaluate(() => {
    localStorage.setItem('navigator-sprechhilfe-saetze', '["Mein ganz eigener Satz"]');
    localStorage.setItem('navigator-sprechhilfe-karte', JSON.stringify({ kopf: 'aphasie', eigen: '', schwer: [], bitten: ['zeit'], eigeneBitte: '', dank: false, name: 'Erika Muster', kontaktName: '', kontaktTelefon: '', aufSperrbild: false }));
  });
  await page.reload();
  // Ein Foto ohne Text muss die Sicherung genauso überstehen.
  await neueFotoKachel(page, '');

  await page.goto('/de/help/backup/');
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-sh-sicherung-speichern]').click()]);
  const datei = await download.path();

  const loesche = async () => {
    await page.goto('/de/help/reset/');
    await page.locator('[data-sh-reset-eigenes]').click();
    await page.waitForTimeout(1500);
    await page.locator('[data-sh-reset-loeschen]').click();
    await expect(page.locator('[data-sh-reset-text]')).not.toBeEmpty();
  };
  await loesche();
  await page.goto('/de/help/backup/');
  await page.locator('[data-sh-sicherung-datei]').setInputFiles(datei);
  await expect(page.locator('[data-sh-sicherung-meldung]')).toBeVisible();
  await page.goto('/de/');
  await expect(page.locator('li[data-sh-eigen="satz"]')).toHaveCount(1);
  await expect(fotos(page)).toHaveCount(1);
  expect(await page.evaluate(() => localStorage.getItem('navigator-sprechhilfe-karte'))).toContain('Erika Muster');

  await page.addInitScript(() => {
    IDBObjectStore.prototype.getAll = () => {
      throw new Error('kaputt');
    };
    IDBObjectStore.prototype.clear = () => {
      throw new Error('kaputt');
    };
  });
  await page.goto('/de/help/backup/');
  await Promise.all([page.waitForEvent('download'), page.locator('[data-sh-sicherung-speichern]').click()]);
  await expect(page.locator('[data-sh-sicherung-meldung]')).toContainText('Nicht alle Fotos');
  await loesche();
  await expect(page.locator('[data-sh-reset-text]')).not.toHaveText('Gelöscht.');
});


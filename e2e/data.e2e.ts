import { test, expect, spoken, close, pageUntil, newTile, PNG } from './helpers';

const photos = (page: import('@playwright/test').Page) => page.locator('[data-sh-kacheln] > li[data-sh-eigen="foto"]');

async function newPhotoTile(page: import('@playwright/test').Page, sentence: string): Promise<void> {
  await newTile(page);
  await page.locator('#sh-neuer-satz').fill(sentence);
  await page.locator('[data-sh-bild-hinzu]').click();
  const [choice] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-sh-foto-neu]').click()]);
  await choice.setFiles(PNG);
  await page.locator('[data-sh-neu] [type="submit"]').click();
  await expect(photos(page)).toHaveCount(1);
}

test('5 choose a photo and save immediately', async ({ page }) => {
  await page.addInitScript(() => {
    const real = window.createImageBitmap;
    window.createImageBitmap = (async (image: ImageBitmapSource) => {
      await new Promise((done) => setTimeout(done, 800));
      return real(image);
    }) as typeof createImageBitmap;
  });
  await page.goto('/de/');
  await newPhotoTile(page, 'Mein Hund');
  await expect(page.locator('[data-sh-kacheln] > li[data-sh-eigen="satz"]')).toHaveCount(0);
  await page.locator('[data-sh-kachel-neu]').click();
  await page.waitForTimeout(1000);
  await expect(page.locator('[data-sh-aktuelles-bild] img')).toHaveCount(0);
});

test.describe('late voices', () => {
  test.use({ voicesLate: true });

  test('6 own sentence and photo with caption only are spoken', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-saetze', '["Mein ganz eigener Satz"]'));
    await page.goto('/de/');
    await pageUntil(page, 'li[data-sh-eigen="satz"] .sh-kachel');
    await page.locator('li[data-sh-eigen="satz"] .sh-kachel').click();
    await page.evaluate(() => (window as unknown as { voicesThere: () => void }).voicesThere());
    await expect.poll(() => spoken(page)).toEqual(['Mein ganz eigener Satz']);
    await close(page);

    await page.evaluate(
      () =>
        new Promise<void>((done, error) => {
          const request = indexedDB.open('navigator-sprechhilfe-fotos', 1);
          request.onsuccess = () => {
            const tx = request.result.transaction('fotos', 'readwrite');
            tx.objectStore('fotos').put({ id: 'nur-wort', bild: new Blob(['x'], { type: 'image/png' }), text: '', wort: 'Oma', erstellt: 1 });
            tx.oncomplete = () => done();
          };
          request.onerror = () => error(request.error);
        }),
    );
    await page.reload();
    await page.evaluate(() => (window as unknown as { voicesThere: () => void }).voicesThere());
    await pageUntil(page, '[data-sh-kacheln] > li[data-sh-eigen="foto"] .sh-kachel');
    await photos(page).locator('.sh-kachel').click();
    await expect.poll(() => spoken(page)).toContain('Oma');
  });
});

test('7 back up, reset, restore; unreadable photos are not concealed', async ({ page }) => {
  await page.goto('/de/');
  await page.evaluate(() => {
    localStorage.setItem('navigator-sprechhilfe-saetze', '["Mein ganz eigener Satz"]');
    localStorage.setItem('navigator-sprechhilfe-karte', JSON.stringify({ kopf: 'aphasie', eigen: '', schwer: [], bitten: ['zeit'], eigeneBitte: '', dank: false, name: 'Erika Muster', kontaktName: '', kontaktTelefon: '', aufSperrbild: false }));
  });
  await page.reload();
  // A photo without text must survive the backup just the same.
  await newPhotoTile(page, '');

  await page.goto('/de/help/backup/');
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-sh-sicherung-speichern]').click()]);
  const file = await download.path();

  const removal = async () => {
    await page.goto('/de/help/reset/');
    await page.locator('[data-sh-reset-eigenes]').click();
    await page.waitForTimeout(1500);
    await page.locator('[data-sh-reset-loeschen]').click();
    await expect(page.locator('[data-sh-reset-text]')).not.toBeEmpty();
  };
  await removal();
  await page.goto('/de/help/backup/');
  await page.locator('[data-sh-sicherung-datei]').setInputFiles(file);
  await expect(page.locator('[data-sh-sicherung-meldung]')).toBeVisible();
  await page.goto('/de/');
  await expect(page.locator('li[data-sh-eigen="satz"]')).toHaveCount(1);
  await expect(photos(page)).toHaveCount(1);
  expect(await page.evaluate(() => localStorage.getItem('navigator-sprechhilfe-karte'))).toContain('Erika Muster');

  await page.addInitScript(() => {
    IDBObjectStore.prototype.getAll = () => {
      throw new Error('broken');
    };
    IDBObjectStore.prototype.clear = () => {
      throw new Error('broken');
    };
  });
  await page.goto('/de/help/backup/');
  await Promise.all([page.waitForEvent('download'), page.locator('[data-sh-sicherung-speichern]').click()]);
  await expect(page.locator('[data-sh-sicherung-meldung]')).toContainText('Nicht alle Fotos');
  await removal();
  await expect(page.locator('[data-sh-reset-text]')).not.toHaveText('Gelöscht.');
});


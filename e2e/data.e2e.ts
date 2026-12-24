import { test, expect, spoken, close, pageUntil, newTile, PNG, PRIVATE_TAB, refuseFiles } from './helpers';

const photos = (page: import('@playwright/test').Page) => page.locator('[data-app-tiles] > li[data-app-own="foto"]');

async function newPhotoTile(page: import('@playwright/test').Page, sentence: string): Promise<void> {
  await newTile(page);
  await page.locator('#app-new-sentence').fill(sentence);
  await page.locator('[data-app-image-add]').click();
  const [choice] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-app-photo-new]').click()]);
  await choice.setFiles(PNG);
  await page.locator('[data-app-new] [type="submit"]').click();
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
  await expect(page.locator('[data-app-tiles] > li[data-app-own="satz"]')).toHaveCount(0);
  await page.locator('[data-app-tile-new]').click();
  await page.waitForTimeout(1000);
  await expect(page.locator('[data-app-current-image] img')).toHaveCount(0);
});

test('a photo refused by a private tab is explained; full storage is still called full', async ({ page }) => {
  await page.goto('/de/');
  await newTile(page);
  await page.locator('#app-new-sentence').fill('Mein Hund');
  await page.locator('[data-app-image-add]').click();
  const [choice] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-app-photo-new]').click()]);
  await choice.setFiles(PNG);
  await refuseFiles(page);
  await page.locator('[data-app-save]').click();
  await expect(page.locator('[data-app-error]')).toHaveText(PRIVATE_TAB);

  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await page.locator('[data-app-save]').click();
  await expect(page.locator('[data-app-error]')).toContainText('Speicher des Geräts voll');
  await page.reload();
  await expect(photos(page)).toHaveCount(0);
});

test.describe('late voices', () => {
  test.use({ voicesLate: true });

  test('6 own sentence and photo with caption only are spoken', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-saetze', '["Mein ganz eigener Satz"]'));
    await page.goto('/de/');
    await pageUntil(page, 'li[data-app-own="satz"] .app-tile');
    await page.locator('li[data-app-own="satz"] .app-tile').click();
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
    await pageUntil(page, '[data-app-tiles] > li[data-app-own="foto"] .app-tile');
    await photos(page).locator('.app-tile').click();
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
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-app-backup-save]').click()]);
  const file = await download.path();

  const removal = async () => {
    await page.goto('/de/help/reset/');
    await page.locator('[data-app-reset-custom]').click();
    await page.waitForTimeout(1500);
    await page.locator('[data-app-reset-delete]').click();
    await expect(page.locator('[data-app-reset-text]')).not.toBeEmpty();
  };
  await removal();
  await page.goto('/de/help/backup/');
  await refuseFiles(page);
  await page.locator('[data-app-backup-file]').setInputFiles(file);
  await expect(page.locator('[data-app-backup-message]')).toContainText(PRIVATE_TAB);
  await page.reload();
  await page.locator('[data-app-backup-file]').setInputFiles(file);
  await expect(page.locator('[data-app-backup-message]')).toBeVisible();
  await page.goto('/de/');
  await expect(page.locator('li[data-app-own="satz"]')).toHaveCount(1);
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
  await Promise.all([page.waitForEvent('download'), page.locator('[data-app-backup-save]').click()]);
  await expect(page.locator('[data-app-backup-message]')).toContainText('Nicht alle Fotos');
  await removal();
  await expect(page.locator('[data-app-reset-text]')).not.toHaveText('Gelöscht.');
});


const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15';

for (const [name, userAgent, device] of [['iPhone', IPHONE, 'touch'], ['Safari on the Mac', MAC, 'mac'], ['other browsers', undefined, null]] as const)
  test.describe(`“Meine Daten” in ${name}`, () => {
    if (userAgent) test.use({ userAgent });
    test('says what can happen to the data, in every language', async ({ page }) => {
      for (const path of ['/de/', '/', '/fr/', '/it/', '/sv/', '/es/', '/pt/', '/nl/', '/pl/', '/tr/', '/uk/', '/ru/', '/zh/']) {
        await page.goto(`${path}help/backup/`);
        const info = page.locator('[data-app-data-info]');
        const { mayDelete, homeScreen } = await info.evaluate((e) => ({ ...e.dataset }));
        if (device === null) await expect(info).not.toContainText(mayDelete!);
        else await expect(info).toHaveText(device === 'touch' ? `${mayDelete} ${homeScreen}` : mayDelete!);
      }
    });
    if (device === 'touch')
      test('stays calm in the app on the home screen', async ({ page }) => {
        await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
        await page.goto('/de/help/backup/');
        await expect(page.locator('[data-app-data-info]')).toHaveText('Ihre persönlichen Kacheln, Fotos und Aufnahmen bleiben auf diesem Gerät. Sichern Sie Ihre Daten. Dann können Sie sie auf einem neuen Gerät wiederherstellen.');
      });
  });

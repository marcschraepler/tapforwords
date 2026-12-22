import { pageUntil, newTile } from '../helpers';
import { expect, test } from './helpers';

test.use({
  permissions: ['microphone'],
  launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
});

test('a lost recording comes back from the recovery copy and plays without a device voice', async ({ page, dateien: files }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { heard: string[]; native: { fail: Record<string, string> } };
    w.heard = [];
    w.native.fail['SpeechOutput.speak'] = 'no voice';
    HTMLMediaElement.prototype.play = async function (this: HTMLMediaElement) {
      if (this.src.startsWith('data:')) return;
      w.heard.push(this.src.split(':')[0]!);
      this.dispatchEvent(new Event('playing'));
      setTimeout(() => this.dispatchEvent(new Event('ended')), 50);
    };
  });
  await page.goto('/de/');
  await newTile(page);
  await page.locator('#app-new-sentence').fill('Moin!');
  await page.locator('[data-app-recording-open]').click();
  await page.locator('[data-app-record]').click();
  await expect(page.locator('[data-app-record]')).toHaveAttribute('data-running', 'true');
  await page.waitForTimeout(1300);
  await page.locator('[data-app-record]').click();
  await expect(page.locator('[data-app-recording-listen]')).toBeVisible();
  await page.locator('[data-app-sheet-close]').click();
  await page.locator('[data-app-save]').click();
  await expect.poll(() => Object.values(files).join('')).toContain('"aufnahmen":[{"uid":"s:');

  // A file without scripts, so that nothing of the app runs while deleting.
  await page.goto('/bridge.js');
  await page.evaluate(
    () =>
      new Promise<void>((done) => {
        localStorage.clear();
        sessionStorage.clear();
        indexedDB.deleteDatabase('tap-for-words-recordings').onsuccess = () => done();
      }),
  );
  await page.goto('/de/');
  await pageUntil(page, 'li[data-app-own="satz"] .app-tile');
  await page.locator('li[data-app-own="satz"] .app-tile').click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { heard: string[] }).heard)).toEqual(['blob']);
});

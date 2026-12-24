import { readFileSync } from 'node:fs';
import { test, expect, PNG, close, closeFirstUse, newTile, offlineReady, pageUntil, PRIVATE_TAB, refuseFiles } from './helpers';
import type { Page } from '@playwright/test';

test.use({
  permissions: ['microphone'],
  launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
});

const sheet = (page: Page) => page.locator('dialog[data-app-sheet]');
const field = (page: Page) => page.locator('#app-new-sentence');
const row = (page: Page) => page.locator('[data-app-recording-open]');
const recordButton = (page: Page) => page.locator('[data-app-record]');
const status = (page: Page) => page.locator('[data-app-recording-status]');
const tile = (page: Page, text: string) => `[data-app-start] [data-sentence="${text}"]`;

/** Notes what plays: `own` for a recording, the text for the voice of the device. */
async function listenIn(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { heard: string[]; broken?: boolean };
    w.heard = [];
    HTMLMediaElement.prototype.play = async function (this: HTMLMediaElement) {
      if (this.src.startsWith('data:')) return;
      if (this.src.startsWith('blob:') && w.broken) return void setTimeout(() => this.dispatchEvent(new Event('error')), 20);
      w.heard.push(this.src.startsWith('blob:') ? 'own' : 'bundled');
      this.dispatchEvent(new Event('playing'));
      setTimeout(() => this.dispatchEvent(new Event('ended')), 50);
    };
  });
}
const heard = (page: Page) => page.evaluate(() => (window as unknown as { heard: string[] }).heard);

async function record(page: Page, ms = 1300): Promise<void> {
  await recordButton(page).click();
  await expect(recordButton(page)).toHaveAttribute('data-running', 'true');
  await page.waitForTimeout(ms);
  await recordButton(page).click();
  await expect(status(page)).toHaveText('Aufnahme fertig. Bitte anhören.');
}
const back = (page: Page) => page.locator('[data-app-sheet-close]').click();
const use = (page: Page) => page.locator('[data-app-recording-confirm]').click();
const save = async (page: Page) => {
  await page.locator('[data-app-save]').click();
  await expect(sheet(page)).toBeHidden();
};
async function board(page: Page): Promise<void> {
  await page.goto('/de/');
  await expect(page.locator('[data-app-start]')).toBeVisible();
}
async function tileWithRecording(page: Page, text: string): Promise<void> {
  await page.goto('/de/');
  await newTile(page);
  await field(page).fill(text);
  await row(page).click();
  await record(page);
  await use(page);
  await save(page);
}
async function editTile(page: Page, text: string): Promise<void> {
  await pageUntil(page, tile(page, text));
  await page.locator(tile(page, text)).click();
  await page.waitForTimeout(700);
  await page.locator('[data-app-large-edit]').click();
  await expect(sheet(page)).toBeVisible();
}
const stored = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<string[]>((ok) => {
        const r = indexedDB.open('tap-for-words-recordings', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('recordings', { keyPath: 'uid' });
        r.onsuccess = () => {
          const all = r.result.transaction('recordings').objectStore('recordings').getAllKeys();
          all.onsuccess = () => {
            r.result.close();
            ok(all.result as string[]);
          };
        };
      }),
  );

test('a tile speaks with the own recording, also offline and after a restart', async ({ page, context }) => {
  await listenIn(page);
  await page.goto('/de/');
  await offlineReady(page);
  await tileWithRecording(page, 'Moin, mien Deern!');
  await context.setOffline(true);
  await board(page);
  await pageUntil(page, tile(page, 'Moin, mien Deern!'));
  await page.locator(tile(page, 'Moin, mien Deern!')).click();
  await expect.poll(() => heard(page)).toEqual(['own']);
  await page.waitForTimeout(700);
  await page.locator('[data-app-replay]').click();
  await expect.poll(() => heard(page)).toEqual(['own', 'own']);
  await close(page);
  // Every other tile keeps the usual voice.
  await page.locator('.app-yn button, .app-yn [data-sentence]').first().click();
  await expect(page.locator('[data-app-large]')).toBeVisible();
  expect((await heard(page)).filter((x) => x === 'own')).toHaveLength(2);
});

test('the microphone opens only after tapping “Aufnehmen”, and a tile without a recording needs no extra step', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { asked: number };
    w.asked = 0;
    const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = (c) => (w.asked++, original(c));
  });
  const asked = () => page.evaluate(() => (window as unknown as { asked: number }).asked);
  await page.goto('/de/');
  await newTile(page);
  await field(page).fill('Ich mag Tee.');
  await row(page).click();
  expect(await asked()).toBe(0);
  await back(page);
  await save(page);
  expect(await asked()).toBe(0);
  expect(await stored(page)).toEqual([]);
});

test('a second tap right after “Aufnehmen” does not end the recording', async ({ page }) => {
  await page.goto('/de/');
  await newTile(page);
  await row(page).click();
  await recordButton(page).dblclick();
  await expect(recordButton(page)).toHaveAttribute('data-running', 'true');
  await page.waitForTimeout(900);
  await expect(recordButton(page)).toHaveAttribute('data-running', 'true');
  await recordButton(page).click();
  await expect(status(page)).toHaveText('Aufnahme fertig. Bitte anhören.');
});

test('a refused microphone is explained, the tile can still be saved', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError'));
  });
  await page.goto('/de/');
  await newTile(page);
  await field(page).fill('Ich mag Tee.');
  await row(page).click();
  await recordButton(page).click();
  await expect(status(page)).toHaveText('Das Mikrofon ist nicht erlaubt. Sie können es in den Einstellungen erlauben.');
  await expect(recordButton(page)).toBeEnabled();
  await back(page);
  await save(page);
});

test('the recording follows a changed text, asks whether it still fits, and can be deleted alone', async ({ page }) => {
  await tileWithRecording(page, 'Moin!');
  const [first] = await stored(page);
  await board(page);
  await editTile(page, 'Moin!');
  await expect(row(page)).toContainText('Aufnahme anhören oder ändern');
  await expect(page.locator('[data-app-recording-hint]')).toBeHidden();
  await field(page).fill('Moin Moin!');
  await expect(page.locator('[data-app-recording-hint]')).toHaveText('Der Text ist geändert. Passt die Aufnahme noch?');
  await save(page);
  await expect.poll(async () => (await stored(page)).length).toBe(1);
  expect((await stored(page))[0]).not.toBe(first);

  await editTile(page, 'Moin Moin!');
  await row(page).click();
  await page.locator('[data-app-recording-remove]').click();
  // “Abbrechen” brings it back: only “Speichern” counts.
  await back(page);
  await back(page);
  await page.waitForTimeout(1000);
  await page.locator('[data-app-alarm-yes]').click();
  expect(await stored(page)).toHaveLength(1);

  await editTile(page, 'Moin Moin!');
  await row(page).click();
  await page.locator('[data-app-recording-remove]').click();
  await back(page);
  await save(page);
  expect(await stored(page)).toEqual([]);
  await expect(page.locator(tile(page, 'Moin Moin!'))).toBeAttached();
});

test('deleting the tile deletes the recording, “Rückgängig” brings both back', async ({ page }) => {
  await listenIn(page);
  await tileWithRecording(page, 'Moin!');
  await board(page);
  await editTile(page, 'Moin!');
  await page.locator('[data-app-tile-delete]').click();
  await page.waitForTimeout(1000);
  await page.locator('[data-app-alarm-yes]').click();
  await expect.poll(() => stored(page)).toEqual([]);
  await page.locator('[data-app-return-button]').click();
  await expect.poll(async () => (await stored(page)).length).toBe(1);
  await pageUntil(page, tile(page, 'Moin!'));
  await page.locator(tile(page, 'Moin!')).click();
  await expect.poll(() => heard(page)).toContain('own');
});

test('a damaged recording never means silence: the voice of the device speaks the text', async ({ page }) => {
  await listenIn(page);
  await tileWithRecording(page, 'Moin!');
  await board(page);
  await page.evaluate(() => {
    const w = window as unknown as { broken: boolean; said: string[] };
    w.broken = true;
    w.said = [];
    const voice = { lang: 'de-DE', name: 'Anna', voiceURI: 'Anna', localService: true, default: true } as SpeechSynthesisVoice;
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: class { constructor(public text: string) {} } });
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: Object.assign(new EventTarget(), { getVoices: () => [voice], cancel() {}, resume() {}, speaking: false, pending: false, paused: false, speak: (u: { text: string }) => w.said.push(u.text) }),
    });
  });
  await pageUntil(page, tile(page, 'Moin!'));
  await page.locator(tile(page, 'Moin!')).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { said: string[] }).said)).toContain('Moin!');
});

test('backup and restore: a new device plays the recording, an existing one is not replaced', async ({ page, browser }) => {
  await tileWithRecording(page, 'Moin!');
  await page.goto('/de/help/backup/');
  const download = page.waitForEvent('download');
  await page.locator('[data-app-backup-save]').click();
  const path = await (await download).path();
  await expect(page.locator('[data-app-backup-message]')).toContainText('Aufnahmen: 1.');
  const file = JSON.parse(readFileSync(path, 'utf8')) as { version: number; aufnahmen: Record<string, string> };
  expect(file.version).toBe(1);
  expect(Object.values(file.aufnahmen)[0]).toMatch(/^data:audio\/wav;base64,UklGR/);

  // Loading it again on the same device changes nothing.
  await page.locator('[data-app-backup-file]').setInputFiles(path);
  await expect(page.locator('[data-app-backup-message]')).toContainText('geladen');
  await expect(page.locator('[data-app-backup-message]')).not.toContainText('Aufnahmen: 1.');

  const context = await browser.newContext({ baseURL: new URL(page.url()).origin, viewport: { width: 390, height: 844 } });
  const other = await context.newPage();
  await listenIn(other);
  await other.goto('/de/help/backup/');
  await other.locator('[data-app-backup-file]').setInputFiles(path);
  await expect(other.locator('[data-app-backup-message]')).toContainText('Aufnahmen: 1.');
  await other.goto('/de/');
  if (await other.locator('[data-app-firstuse] p').isVisible()) await closeFirstUse(other);
  await pageUntil(other, tile(other, 'Moin!'));
  await other.locator(tile(other, 'Moin!')).click();
  await expect.poll(() => heard(other)).toEqual(['own']);
  await context.close();
});

test('a photo without text can speak with a recording', async ({ page }) => {
  await listenIn(page);
  await page.goto('/de/');
  await newTile(page);
  await page.locator('[data-app-photo-choice]').setInputFiles(PNG);
  await expect(page.locator('[data-app-current-image] img')).toBeVisible();
  await row(page).click();
  await record(page);
  await back(page);
  await save(page);
  await board(page);
  await pageUntil(page, '[data-app-photo]');
  await page.locator('[data-app-photo]').click();
  await expect.poll(() => heard(page)).toEqual(['own']);
  await expect(page.locator('[data-app-replay]')).toBeVisible();
});

test('a recording refused by a private tab is explained, and the tile stays', async ({ page }) => {
  await page.goto('/de/');
  await newTile(page);
  await field(page).fill('Moin!');
  await row(page).click();
  await record(page);
  await back(page);
  await refuseFiles(page);
  await page.locator('[data-app-save]').click();
  await expect(page.locator('[data-app-error]')).toHaveText(`Die Kachel ist gespeichert, die Aufnahme nicht. ${PRIVATE_TAB}`);
});

test('if the recording cannot be stored, the tile stays and nothing is created twice', async ({ page }) => {
  await page.goto('/de/');
  await newTile(page);
  await field(page).fill('Moin!');
  await row(page).click();
  await record(page);
  await back(page);
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...a) {
      if (this.name === 'recordings') throw new DOMException('full', 'QuotaExceededError');
      return put.apply(this, a);
    };
  });
  await page.locator('[data-app-save]').click();
  await expect(page.locator('[data-app-error]')).toHaveText('Die Kachel ist gespeichert, die Aufnahme nicht. Vielleicht ist der Speicher voll.');
  await page.locator('[data-app-save]').click();
  await expect(page.locator('[data-app-error]')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('navigator-sprechhilfe-saetze') ?? '[]') as string[])).toEqual(['Moin!']);
});

test('“Zurücksetzen” names and deletes the recordings', async ({ page }) => {
  await tileWithRecording(page, 'Moin!');
  await page.goto('/de/help/reset/');
  await page.locator('[data-app-reset-custom]').click();
  await expect(page.locator('[data-app-reset-recordings]')).toHaveText('1');
  await page.waitForTimeout(900);
  await page.locator('[data-app-reset-delete]').click();
  await expect(page.locator('[data-app-reset-text]')).toHaveText('Gelöscht.');
  expect(await stored(page)).toEqual([]);
});

/** Every write to the recordings fails until `heal`, as with full storage. */
const refuseRecordings = (page: Page) =>
  page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...a) {
      if (this.name === 'recordings') throw new DOMException('full', 'QuotaExceededError');
      return put.apply(this, a);
    };
    (window as unknown as { heal: () => void }).heal = () => (IDBObjectStore.prototype.put = put);
  });

test('a second “Speichern” keeps the recording that could not be moved the first time', async ({ page }) => {
  await tileWithRecording(page, 'Moin!');
  const [first] = await stored(page);
  await board(page);
  await editTile(page, 'Moin!');
  await field(page).fill('Moin Moin!');
  await refuseRecordings(page);
  await page.locator('[data-app-save]').click();
  await expect(page.locator('[data-app-error]')).toBeVisible();
  expect(await stored(page)).toEqual([first]);
  await page.evaluate(() => (window as unknown as { heal: () => void }).heal());
  await save(page);
  const now = await stored(page);
  expect(now).toHaveLength(1);
  expect(now[0]).not.toBe(first);
});

test('a recording made in another tab is neither lost nor replaced by an old one', async ({ page, context }) => {
  await page.goto('/de/');
  await newTile(page);
  await field(page).fill('Moin!');
  await save(page);
  await board(page);
  await editTile(page, 'Moin!');
  const other = await context.newPage();
  await board(other);
  await editTile(other, 'Moin!');
  await row(other).click();
  await record(other);
  await back(other);
  await save(other);
  await field(page).fill('Moin Moin!');
  await save(page);
  await listenIn(page);
  await board(page);
  await pageUntil(page, tile(page, 'Moin Moin!'));
  await page.locator(tile(page, 'Moin Moin!')).click();
  await expect.poll(() => heard(page)).toEqual(['own']);
});

test('a new tile does not speak with the leftover recording of an earlier one', async ({ page }) => {
  await tileWithRecording(page, 'Moin!');
  await page.evaluate(() => localStorage.setItem('navigator-sprechhilfe-saetze', '[]'));
  await page.goto('/de/');
  await newTile(page);
  await field(page).fill('Moin!');
  await save(page);
  await expect.poll(() => stored(page)).toEqual([]);
});

test('recording first and typing later asks nothing; a failed recording is reported in the sheet', async ({ page }) => {
  await page.goto('/de/');
  await newTile(page);
  await row(page).click();
  await record(page);
  await back(page);
  await field(page).fill('Moin!');
  await expect(page.locator('[data-app-recording-hint]')).toBeHidden();
  await row(page).click();
  await page.evaluate(() => (OfflineAudioContext.prototype.decodeAudioData = () => Promise.reject(new Error('broken'))));
  // “Neu aufnehmen” lies where the row was tapped; within a second that counts as a double tap.
  await page.waitForTimeout(1000);
  await recordButton(page).click();
  await expect(recordButton(page)).toHaveAttribute('data-running', 'true');
  await page.waitForTimeout(500);
  await back(page);
  await expect(page.locator('[data-app-recording-hint]')).toHaveText('Die Aufnahme hat nicht geklappt. Bitte noch einmal.');
  // The recording made before is still there.
  await save(page);
  expect(await stored(page)).toHaveLength(1);
});

test('recording shows that it hears something, and “Aufnahme verwenden” leads back to a confirmed row', async ({ page }) => {
  await page.goto('/de/');
  await newTile(page);
  await field(page).fill('Moin!');
  await expect(row(page)).toHaveText(/^\s*Eigene Stimme aufnehmen/);
  await row(page).click();
  const confirm = page.locator('[data-app-recording-confirm]');
  const live = page.locator('[data-app-recording-live]');
  await expect(page.locator('[data-app-recording-words]')).toHaveText('Moin!');
  await expect(live).toBeHidden();
  await expect(confirm).toBeHidden();
  await recordButton(page).click();
  await expect(recordButton(page)).toHaveText('Stoppen');
  await expect(live).toBeVisible();
  await expect(page.locator('[data-app-recording-time]')).toHaveText('0:01');
  await expect.poll(() => page.locator('[data-app-recording-level]').evaluate((e) => Number(e.style.getPropertyValue('--app-level')))).toBeGreaterThan(0.1);
  await recordButton(page).click();
  await expect(status(page)).toHaveText('Aufnahme fertig. Bitte anhören.');
  await expect(live).toBeHidden();
  // One main button per step.
  await expect(page.locator('[data-app-recording] .app-button-main:visible')).toHaveText(['Aufnahme verwenden']);
  await confirm.click();
  await expect(row(page)).toBeFocused();
  await expect(row(page)).toContainText('Eigene Stimme aufgenommen');
  expect(await stored(page)).toEqual([]);
  await save(page);
  expect(await stored(page)).toHaveLength(1);
});

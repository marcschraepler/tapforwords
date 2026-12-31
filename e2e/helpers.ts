import { test as base, expect, type Page } from '@playwright/test';
import { webPort } from './ports';

/** A speech output that records. Its voices can be held back, as on slow devices. */
function fakeVoice(late: boolean): void {
  const voice = { voiceURI: 'anna', name: 'Anna', lang: 'de-DE', localService: true, default: true };
  const w = window as unknown as { spoken: string[]; voicesThere: () => void };
  let voices = late ? [] : [voice];
  const listener: (() => void)[] = [];
  w.spoken = [];
  w.voicesThere = () => {
    voices = [voice];
    listener.forEach((f) => f());
  };
  class Announcement {
    onstart?: () => void;
    onend?: () => void;
    constructor(public text: string) {}
  }
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: Announcement });
  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    value: {
      speaking: false,
      pending: false,
      paused: false,
      getVoices: () => voices,
      speak: (a: Announcement) => {
        w.spoken.push(a.text);
        setTimeout(() => a.onstart?.(), 0);
        setTimeout(() => a.onend?.(), 50);
      },
      cancel: () => undefined,
      resume: () => undefined,
      addEventListener: (_: string, f: () => void) => listener.push(f),
      removeEventListener: () => undefined,
    },
  });
}

export const test = base.extend<{ voicesLate: boolean; newDevice: boolean }>({
  newDevice: [false, { option: true }],
  // Somebody who has used the app before: all default tiles on the home page. `newDevice` starts with the six of a first visit.
  storageState: async ({ newDevice, baseURL }, use) =>
    use(newDevice ? undefined : { cookies: [], origins: [{ origin: baseURL!, localStorage: [{ name: 'navigator-sprechhilfe-erstinfo', value: 'gesehen' }] }] }),
  voicesLate: [false, { option: true }],
  // Playwright requires an object pattern here, even without dependencies.
  // eslint-disable-next-line no-empty-pattern
  baseURL: async ({}, use, info) => use(`http://localhost:${webPort(info.parallelIndex)}`),
  page: async ({ page, context, baseURL, voicesLate, request }, use) => {
    await context.route((url) => url.protocol.startsWith('http') && url.origin !== baseURL, (route) => route.abort());
    await context.addInitScript(fakeVoice, voicesLate);
    // Without a share menu, the backup is downloaded as a file.
    await context.addInitScript(() => Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined }));
    // E2E_SLOW=4: a processor four times slower, closer to the CI machines and to old phones.
    if (process.env.E2E_SLOW) await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.E2E_SLOW) });
    await request.post('/__stoerung', { data: {} });
    await use(page);
    await request.post('/__stoerung', { data: {} });
  },
});
export { expect };

export const PNG = 'public/apple-touch-icon.png';

/** The app ignores the first 500 ms after opening, so that no second tap slips through. */
export const close = async (page: Page) => {
  await page.waitForTimeout(700);
  await page.locator('[data-app-close]').click();
};

export const spoken = (page: Page) => page.evaluate(() => (window as unknown as { spoken: string[] }).spoken);

/** Waits until the worker serves the page: only then is everything mandatory stored. */
export async function offlineReady(page: Page): Promise<void> {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

export async function designed(page: Page, path: string): Promise<void> {
  const missing: string[] = [];
  const remember = (url: string) => url.includes('/_astro/') && missing.push(url);
  page.on('requestfailed', (a) => remember(a.url()));
  page.on('response', (a) => a.status() >= 400 && remember(a.url()));
  await page.goto(path, { waitUntil: 'load' });
  await expect(page.locator('[data-app-root]')).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('[data-app-large]') ?? document.body).fontFamily)).not.toBe('Times');
  expect(missing).toEqual([]);
}

export const thirst = (page: Page) => page.locator('[data-sentence="Ich habe Durst."]').first();

/** Custom tiles are on a later sheet. */
export async function pageUntil(page: Page, selection: string): Promise<void> {
  const target = page.locator(selection).first();
  await expect(target).toBeAttached();
  for (let i = 0; i < 30 && !(await target.isVisible()); i++) await page.locator('[data-app-page="1"]').click();
}

/** Tile management is only behind the gear: settings, then “Meine Startseite” at the very top. */
export async function tileManager(page: Page): Promise<void> {
  await page.locator('[data-app-settings-link]').click();
  await page.locator('[data-app-settings] a[href$="#kacheln-anordnen"]').click();
  await expect(page.locator('[data-app-root]')).toHaveAttribute('data-app-mode', 'anordnen');
  // The page change is still cross-fading; measurements and gestures only afterwards.
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
  // The size selection and “Neue Kachel” can lie where “Meine Startseite” was tapped; within a second that counts as a double tap.
  await page.waitForTimeout(1000);
}

/** “Neue Kachel” is in tile management above the size selection. */
export async function newTile(page: Page): Promise<void> {
  await tileManager(page);
  await page.locator('[data-app-tile-new]').click();
}

/** Saves tile management with “Fertig” and goes on to the board: from the settings with their “Zurück”, after “Position ändern” directly. */
export async function done(page: Page): Promise<void> {
  await page.locator('[data-app-arrange-done]').click();
  await toBoard(page);
}

/** After leaving tile management. */
export async function toBoard(page: Page): Promise<void> {
  await expect(page.locator('[data-app-root]')).not.toHaveAttribute('data-app-mode', 'anordnen');
  if (new URL(page.url()).pathname.endsWith('/help/')) await page.locator('[data-app-back]').click();
  await expect(page.locator('[data-app-start]')).toBeVisible();
}

/** Loading a backup asks first; the question ignores the first moments after opening. */
export async function restore(page: Page, file: Parameters<ReturnType<Page['locator']>['setInputFiles']>[0]): Promise<void> {
  await page.locator('[data-app-backup-file]').setInputFiles(file);
  await expect(page.locator('dialog[data-app-restore][open]')).toBeVisible();
  await page.waitForTimeout(700);
  await page.locator('[data-app-restore-yes]').click();
}

/** Safari's private mode: IndexedDB takes text, but no files. */
export const refuseFiles = (page: Page): Promise<void> =>
  page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...a) {
      if (Object.values(a[0] as object).some((v) => v instanceof Blob)) throw new DOMException('Error preparing Blob/File data to be stored in object store', 'UnknownError');
      return put.apply(this, a);
    };
  });
export const PRIVATE_TAB = 'Im privaten Modus kann der Browser keine Fotos und Aufnahmen speichern. Öffnen Sie Tap for Words in einem normalen Tab.';

/**
 * A browser that recognises speech on the device; Chromium in the tests has none. Nothing is heard: the test says what was
 * “spoken”. `asked` holds what the page wanted, so that a test can show that it never asked for a server.
 */
/** `pack: false`: as in a browser that still has to fetch the language. `used: false`: nobody has touched the page yet. */
export async function recogniser(page: Page, { pack = true, used = true } = {}): Promise<void> {
  await page.addInitScript(([pack, used]) => {
    type Service = { processLocally: boolean; lang: string; onstart?: () => void; onresult?: (e: object) => void; onerror?: (e: object) => void; onend?: () => void };
    const w = window as unknown as { dictation: object; SpeechRecognition: unknown };
    let running: Service | null = null;
    const listen = (service: Service) => (running = service);
    const asked: { local: boolean; lang: string }[] = [];
    let fetched: (ok: boolean) => void = () => undefined;
    class Recognition {
      lang = '';
      static available = async () => (pack || sessionStorage.getItem('test-pack') ? 'available' : 'downloadable');
      static install = () => new Promise<boolean>((done) => (fetched = done));
      start(this: Service) {
        asked.push({ local: this.processLocally, lang: this.lang });
        listen(this);
        setTimeout(() => this.onstart?.(), 0);
      }
      stop(this: Service) {
        setTimeout(() => (this.onend?.(), (running = null)), 0);
      }
      abort() {
        running = null;
      }
    }
    Object.defineProperty(Recognition.prototype, 'processLocally', { value: false, writable: true });
    w.SpeechRecognition = Recognition;
    // The app never asks a headless browser, because a real one crashes.
    const agent = navigator.userAgent.replace('HeadlessChrome', 'Chrome');
    Object.defineProperty(navigator, 'userAgent', { configurable: true, get: () => agent });
    // It asks only once a person has used the page; these tests begin after that moment. The moment itself: dictation.e2e.ts.
    if (used) Object.defineProperty(navigator, 'userActivation', { configurable: true, value: { hasBeenActive: true, isActive: true } });
    w.dictation = {
      asked,
      say: (transcript: string, isFinal: boolean) => running?.onresult?.({ results: [Object.assign([{ transcript }], { isFinal })] }),
      fail: (error: string) => (running?.onerror?.({ error }), running?.onend?.()),
      listens: () => running !== null,
      fetched: (ok: boolean) => (ok && sessionStorage.setItem('test-pack', '1'), fetched(ok)),
    };
  }, [pack, used] as const);
}
type Dictation = { asked: { local: boolean; lang: string }[]; say: (text: string, final: boolean) => void; fail: (error: string) => void; listens: () => boolean; fetched: (ok: boolean) => void };
const inDictation = <T>(page: Page, f: (d: Dictation, x: string) => T, x = '') =>
  page.evaluate(([code, value]) => (0, eval)(`(${code})`)((window as unknown as { dictation: Dictation }).dictation, value), [f.toString(), x] as const) as Promise<T>;

export const asked = (page: Page) => inDictation(page, (d) => d.asked);
export const listens = (page: Page) => inDictation(page, (d) => d.listens());
export const say = (page: Page, text: string) => inDictation(page, (d, x) => d.say(x, false), text);
export const fetched = (page: Page, ok: boolean) => inDictation(page, (d, x) => d.fetched(x === 'yes'), ok ? 'yes' : 'no');
export const misheard = (page: Page) => inDictation(page, (d) => d.fail('no-speech'));

/** The control that belongs to a field. */
export const dictationOf = (page: Page, field: string) => page.locator('[data-dictation-field]').filter({ has: page.locator(field) }).locator('[data-dictation]');

export async function startDictation(page: Page, field: string): Promise<void> {
  await dictationOf(page, field).locator('[data-dictation-toggle]').click();
  await expect(dictationOf(page, field)).toHaveAttribute('data-state', 'listening');
}
/** Speaks and stops with the finger, after the moment in which a second tap does not count. */
export async function dictate(page: Page, field: string, text: string): Promise<void> {
  await startDictation(page, field);
  await say(page, text);
  await page.waitForTimeout(850);
  await dictationOf(page, field).locator('[data-dictation-toggle]').click();
  await expect(dictationOf(page, field)).toHaveAttribute('data-state', 'idle');
}

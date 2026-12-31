/**
 * Runs only in the native build, as a classic script before all modules of the app. It evens out what
 * WKWebView and Android WebView do differently from the browser, so that the PWA's code stays unchanged.
 */
import { Capacitor, registerPlugin, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { allPhotos, savePhoto } from '../../src/lib/client/photos';
import { allRecordings, saveRecording } from '../../src/lib/client/recordings';
import { createCopy, belongsToCopy, OPEN, COUNTER, type Store } from './copy';
import type { FullResetEvent } from '../../src/lib/client/full-reset';
import { backTarget } from './return-link';
import { androidFontPx, followFontSize, iosFontPx } from './font-size';
import { WEBSITE, isWebsite } from './pages';
import { nativeDictation, type DictationPlugin } from '../../src/lib/client/dictation-native';
import { speechOutput, type SpeechPlugin } from './speech';
import { text } from './texts';

const set = (target: object, name: string, value: unknown) => Object.defineProperty(target, name, { configurable: true, get: () => value });

const Print = registerPlugin<{ print(): Promise<void> }>('Print');
const Save = registerPlugin<{ save(d: { name: string; type: string; source: string }): Promise<void> }>('Save');

const Appearance = registerPlugin<{ set(d: { choice: string }): Promise<void> }>('Appearance');
const SpeechOutput = registerPlugin<SpeechPlugin>('SpeechOutput');
const Dictation = registerPlugin<DictationPlugin>('Dictation');

const OUTPUT = 'ausgabe';

/** Exports contain personal data and do not stay in the cache. */
const cleanUp = () => Filesystem.rmdir({ path: OUTPUT, directory: Directory.Cache, recursive: true }).catch(() => {});

/** Hands a file to the outside: on iOS via the share menu, on Android via the save dialog, or the share menu when `share` is asked for. */
async function handOut(name: string, content: Blob, share = false): Promise<void> {
  const data = await new Promise<string>((done, error) => {
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => error(reader.error);
    reader.readAsDataURL(content);
  });
  const fileName = name.replace(/[^\p{L}\p{N} ._-]/gu, '') || 'tap-for-words';
  await cleanUp();
  const { uri } = await Filesystem.writeFile({ path: `${OUTPUT}/${fileName}`, data: data, directory: Directory.Cache, recursive: true });
  const save = Capacitor.getPlatform() === 'android' && !share;
  try {
    if (save) await Save.save({ name: fileName, type: content.type, source: uri });
    else await Share.share({ files: [uri] });
  } catch (error) {
    throw /cancel/i.test(String(error)) ? new DOMException('cancelled', 'AbortError') : error;
  } finally {
    // After sharing, the receiving app may still be reading the file; there only the next export or start cleans up.
    if (save) await cleanUp();
  }
}

function reportFileError(error?: unknown): void {
  if ((error as DOMException | undefined)?.name !== 'AbortError') alert(text('dateiFehler'));
}

const FOLDER = 'tfw-daten';
const inFolder = (name: string) => ({ path: `${FOLDER}/${name}`, directory: Directory.Library });
const store: Store = {
  liste: async () => {
    await Filesystem.mkdir({ path: FOLDER, directory: Directory.Library, recursive: true }).catch(() => {});
    return (await Filesystem.readdir({ path: FOLDER, directory: Directory.Library })).files.map((f) => f.name);
  },
  read: async (name) => String((await Filesystem.readFile({ ...inFolder(name), encoding: Encoding.UTF8 })).data),
  readBase64: async (name) => String((await Filesystem.readFile(inFolder(name))).data),
  write: async (name, data, kind) => void (await Filesystem.writeFile({ ...inFolder(name), data, ...(kind === 'text' && { encoding: Encoding.UTF8 }) })),
  delete: async (name) => void (await Filesystem.deleteFile(inFolder(name))),
  clear: () => Filesystem.rmdir({ path: FOLDER, directory: Directory.Library, recursive: true }),
};

function saveData(): void {
  let fetchingPhotos = false;
  const restoring = async (work: () => Promise<unknown>) => {
    fetchingPhotos = true;
    try {
      await work();
    } finally {
      fetchingPhotos = false;
    }
  };
  const copy = createCopy({
    store,
    storage: localStorage,
    fotos: {
      all: allPhotos,
      save: (photo) => restoring(() => savePhoto(photo)),
    },
    recordings: { all: allRecordings, save: async (r) => restoring(() => saveRecording(r.uid, r.audio)) },
  });
  const warn = (error: unknown) => console.warn('Backup copy', error);
  let later: ReturnType<typeof setTimeout> | undefined;
  const save = () => {
    clearTimeout(later);
    if (localStorage.getItem(OPEN)) void copy.save().catch(warn);
  };
  const changed = (level: 1 | 2) => {
    copy.remember(level);
    clearTimeout(later);
    later = setTimeout(save, 300);
  };

  const { setItem, removeItem, clear } = Storage.prototype;
  Storage.prototype.setItem = function (k, v) {
    setItem.call(this, k, v);
    if (this === localStorage && belongsToCopy(k)) changed(1);
  };
  Storage.prototype.removeItem = function (k) {
    removeItem.call(this, k);
    if (this === localStorage && belongsToCopy(k)) changed(1);
  };
  Storage.prototype.clear = function () {
    clear.call(this);
    if (this === localStorage) changed(1);
  };
  for (const kind of ['app-photos-new', 'app-recordings-new']) window.addEventListener(kind, () => !fetchingPhotos && changed(2));
  window.addEventListener('app-all-deleted', () => void copy.everythingDeleted().catch(warn));
  window.addEventListener('app-full-reset', (e) => (e as FullResetEvent).detail.waits.push(copy.startOver()));
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && save());

  const show = () => (document.documentElement.style.visibility = '');
  if (localStorage.getItem(COUNTER) === null) {
    document.documentElement.style.visibility = 'hidden';
    // If the storage does not respond, the app stays usable anyway.
    setTimeout(show, 5000);
  }
  const photosCheck = !sessionStorage.getItem('tfw-fotos-geprueft');
  sessionStorage.setItem('tfw-fotos-geprueft', '1');
  void copy.start(photosCheck).then(
    (result) => {
      if (result === 'daten') {
        const language = localStorage.getItem('sh_lang') ?? '';
        location.replace(/^(de|fr|it|sv|es|pt|nl|pl|tr|uk|ru|zh)$/.test(language) ? `/${language}/` : '/');
      } else if (result === 'fotos') location.reload();
      else show();
    },
    (error) => {
      show();
      warn(error);
    },
  );
}

/** Status bar, dialogs and keyboard follow the appearance of the page. */
function followAppearance(): void {
  let last = '';
  document.addEventListener('app-appearance', (e) => {
    const { wahl: choice, dunkel: dark } = (e as CustomEvent<{ wahl: string; dunkel: boolean }>).detail;
    if (last === `${choice} ${dark}`) return;
    last = `${choice} ${dark}`;
    void Appearance.set({ choice })
      .then(() => SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }))
      .catch((error) => console.warn('Appearance', error));
  });
}

function start(): void {
  saveData();
  followAppearance();
  followFontSize(Capacitor.getPlatform() === 'ios' ? iosFontPx : androidFontPx);
  // Capacitor also delivers the address of a cold start via this event.
  void App.addListener('appUrlOpen', ({ url }) => {
    const target = backTarget(url);
    if (target) location.assign(target);
  });
  // The app is installed: no install hints; and no statistics, so that the store statement “no data” is true.
  set(navigator, 'standalone', true);
  set(navigator, 'globalPrivacyControl', true);
  // All files are in the package; a second store for recordings would only duplicate them.
  set(window, 'caches', undefined);

  // Under capacitor:// WKWebView stores no cookies; the language choice must survive a restart.
  setCookieReplacement();

  window.print = () => void Print.print().catch(() => alert(text('druckFehler')));
  document.addEventListener('app-output-error', () => reportFileError());
  if (!sessionStorage.getItem('tfw-aufgeraeumt')) {
    sessionStorage.setItem('tfw-aufgeraeumt', '1');
    void cleanUp();
  }

  window.tfwDictation = nativeDictation(Dictation);
  if (Capacitor.getPlatform() === 'android') {
    speechOutput(SpeechOutput);
    // Android WebView has no sharing; backup and lock screen picture thus use the same way as on the iPhone.
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: (d?: ShareData) => Boolean(d?.files?.length || d?.text) });
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (d: ShareData) => {
        // A title marks “share” (partsOrLoad); without it the page wants to save, for example a backup.
        if (d.files?.length) return handOut(d.files[0].name, d.files[0], Boolean(d.title));
        try {
          await Share.share({ text: d.text });
        } catch (error) {
          // The plugin reports cancellation only as text; the page distinguishes it by name, as in the browser.
          throw /cancel/i.test(String((error as Error)?.message ?? error)) ? new DOMException('cancelled', 'AbortError') : error;
        }
      },
    });
    void App.addListener('backButton', ({ canGoBack }) => {
      const dialog = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].pop();
      if (dialog) {
        if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) dialog.close();
      } else if (canGoBack) history.back();
      else void App.minimizeApp();
    });
  }

  window.addEventListener(
    'click',
    (e) => {
      const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]');
      if (!link) return;
      // The page shares the lock screen picture itself (`imageSave`); otherwise two menus would open.
      if (link.hasAttribute('data-app-image-save')) return;
      if (link.hasAttribute('download')) {
        e.preventDefault();
        const { href, download } = link;
        void fetch(href)
          .then((a) => a.blob())
          .then((b) => handOut(download || 'tap-for-words', b))
          .catch(reportFileError);
        return;
      }
      if (link.origin !== location.origin) return;
      if (isWebsite(link.pathname)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        window.open(WEBSITE + link.pathname + link.search + link.hash, '_blank');
      } else {
        // There is no new window in the app; the PWA sets target for pages outside its language.
        link.removeAttribute('target');
      }
    },
    { capture: true },
  );
}

function setCookieReplacement(): void {
  const KEY = 'sh_lang';
  Object.defineProperty(document, 'cookie', {
    configurable: true,
    get: () => {
      const choice = localStorage.getItem(KEY);
      return choice ? `${KEY}=${choice}` : '';
    },
    set: (value: string) => {
      const match = /^sh_lang=([a-z]{2})\b/.exec(value);
      if (match) localStorage.setItem(KEY, match[1]);
    },
  });
}

if (Capacitor.isNativePlatform()) start();

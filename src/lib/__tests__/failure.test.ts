// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '../constants';
import { appContent, LANGUAGES } from '../app';
import { buildBackup } from '../backup';
import { audioDirectory } from '../voice-data';
import { workerSource } from '../worker';
import { hasVoice, initVoice, canSpeakFreely, speak, voicesState, stop } from '../client/speak';
import { backup } from '../client/backup';
import { homePage } from '../client/home';
import { allPhotos, deletePhoto, savePhoto, type Photo } from '../client/photos';

vi.mock('../client/photos', () => ({ allPhotos: vi.fn(async () => []), deletePhoto: vi.fn(async () => undefined), savePhoto: vi.fn(async () => undefined), newPhoto: vi.fn(async () => undefined) }));

let from: AbortController;
beforeEach(() => {
  localStorage.clear();
  from = new AbortController();
});
afterEach(() => {
  from.abort();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Sprechhilfe: device without its own voice', () => {
  let played: string[];
  const placePage = (language: (typeof LANGUAGES)[number]) => {
    document.body.innerHTML = `<script type="application/json" id="app-texts">${JSON.stringify({ language })}</script><script type="application/json" id="app-audio">${audioDirectory(language)}</script>`;
  };
  beforeEach(() => {
    played = [];
    Reflect.deleteProperty(window, 'speechSynthesis');
    Reflect.deleteProperty(window, 'SpeechSynthesisUtterance');
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function (this: HTMLMediaElement) {
      played.push(new URL(this.src).pathname);
    });
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
  });
  afterEach(() => stop());

  it.each(LANGUAGES.filter((s) => s !== 'tr' && s !== 'zh'))('plays the recording without a previous choice (%s)', (language) => {
    placePage(language);
    initVoice(from.signal, () => undefined);
    const sentence = appContent(language).tafel[3].text;
    expect(voicesState()).toBe('bereit');
    expect(speak(sentence)).toBe(true);
    expect(played.at(-1)).toMatch(new RegExp(`^/sprechhilfe-audio/${language}/${language === 'pt' || language === 'ru' ? 'm' : 'w'}/`));
  });

  it.each(['tr', 'zh'] as const)('says that nothing can be read aloud without recordings and without a voice (%s)', (language) => {
    placePage(language);
    initVoice(from.signal, () => undefined);
    expect(voicesState()).toBe('keine');
    expect(speak(appContent(language).tafel[3].text)).toBe(false);
    expect(played).toEqual([]);
  });

  it('plays a recording even when the chosen kind does not exist in this language', () => {
    localStorage.setItem(STORAGE_KEYS.GENDER, 'w');
    placePage('pt');
    expect(speak(appContent('pt').tafel[3].text)).toBe(true);
    expect(played.at(-1)).toContain('/pt/m/');
  });

  it('promises nothing for self-written sentences and other languages', () => {
    placePage('de');
    initVoice(from.signal, () => undefined);
    expect(canSpeakFreely()).toBe(false);
    expect(speak('Das habe ich selbst geschrieben.')).toBe(false);
    expect(hasVoice('fr')).toBe(false);
    expect(played).toEqual([]);
  });

  it('plays the recording immediately with an empty device voice list, without waiting for the 3 s deadline', () => {
    vi.useFakeTimers();
    try {
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        value: {
          getVoices: () => [],
          speak: () => undefined,
          cancel: () => undefined,
          resume: () => undefined,
          speaking: false,
          pending: false,
          paused: false,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
        },
      });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: class {} });
      placePage('de');
      initVoice(from.signal, () => undefined);
      const sentence = appContent('de').tafel[1].text;
      expect(speak(sentence)).toBe(true);
      expect(played.at(-1)).toMatch(/^\/sprechhilfe-audio\/de\/w\//);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('Sprechhilfe: loading a backup with full storage', () => {
  const load = async () => {
    const t = appContent('de').client;
    document.body.innerHTML = `<script type="application/json" id="app-texts">${JSON.stringify({ language: 'de', t })}</script>
      <div id="root"><div data-app-backup><input type="file" data-app-backup-file><p data-app-backup-message hidden></p></div></div>`;
    const root = document.getElementById('root')!;
    backup(root, from.signal);
    const choice = root.querySelector('input')!;
    const content = JSON.stringify(buildBackup(['Ich trinke Tee.'], [], { start: { r: ['durst'], aus: [] } }, new Date()));
    Object.defineProperty(choice, 'files', { value: [{ text: async () => content }] });
    choice.dispatchEvent(new Event('change'));
    const message = root.querySelector<HTMLElement>('[data-app-backup-message]')!;
    await vi.waitFor(() => expect(message.hidden).toBe(false));
    return { t, message };
  };

  it('reports the error instead of a success', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('voll', 'QuotaExceededError');
    });
    const { t, message } = await load();
    expect(message.textContent).toContain(t.backupIncomplete);
    expect(message.textContent).toContain('0 Sätze');
    expect(message.textContent).not.toContain(t.sicherungOrdnungGeladen);
    expect(message.classList.contains('app-error')).toBe(true);
  });

  it('otherwise reports what was added, as before', async () => {
    const { t, message } = await load();
    expect(message.textContent).toBe(`Sicherung wiederhergestellt: 1 Satz und 0 Fotos dazu. ${t.sicherungOrdnungGeladen}`);
    expect(message.classList.contains('app-error')).toBe(false);
  });
});

describe('Sprechhilfe: offline cache', () => {
  it('finds lazily loaded scripts in every notation of the build', () => {
    const references = new Function('self', `${workerSource('de').match(/function verweise[\s\S]*?\n}\n/)![0]} return verweise;`)({ location: { origin: 'https://tapforwords.app' } }) as (text: string, path: string) => string[];
    expect(references('import"./a.js";import(`./b.js`);import("./c.js")', '/_astro/x.js')).toEqual(['/_astro/a.js', '/_astro/b.js', '/_astro/c.js']);
  });
});

const page = resolve(process.cwd(), 'dist/de/index.html');
describe.skipIf(!existsSync(page))('Sprechhilfe: bringing back a deleted photo', () => {
  it('saves a copy because the browser no longer hands out the deleted picture', async () => {
    const original = { type: 'image/jpeg', arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer } as unknown as Blob;
    const photo: Photo = { id: 'f1', bild: original, text: 'Mein Hund', erstellt: 1 };
    vi.mocked(allPhotos).mockResolvedValue([photo]);
    URL.createObjectURL = () => 'blob:test';
    URL.revokeObjectURL = () => undefined;
    const dok = new DOMParser().parseFromString(readFileSync(page, 'utf8'), 'text/html');
    const root = document.importNode(dok.querySelector<HTMLElement>('[data-app-root]')!, true);
    document.body.append(root);
    homePage(root, from.signal, () => undefined);
    const tile = () => root.querySelector<HTMLElement>('[data-app-tiles] > li[data-app-own="foto"] .app-tile');
    await vi.waitFor(() => expect(tile()).not.toBeNull());
    const edit = root.querySelector<HTMLElement>('[data-app-large-edit]')!;
    edit.dataset.appUid = tile()!.closest('li')!.dataset.appId;
    edit.click();
    root.querySelector<HTMLElement>('[data-app-tile-delete]')!.click();
    root.querySelector<HTMLElement>('[data-app-alarm-yes]')!.click();
    await vi.waitFor(() => expect(deletePhoto).toHaveBeenCalledWith('f1'));
    await vi.waitFor(() => expect(root.querySelector<HTMLElement>('[data-app-undo]')!.hidden).toBe(false));
    root.querySelector<HTMLElement>('[data-app-return-button]')!.click();
    await vi.waitFor(() => expect(savePhoto).toHaveBeenCalled());
    const back = vi.mocked(savePhoto).mock.calls[0][0];
    expect(back).toMatchObject({ id: 'f1', text: 'Mein Hund' });
    expect(back.bild).toBeInstanceOf(Blob);
    expect(back.bild).not.toBe(original);
    vi.unstubAllGlobals();
  });
});

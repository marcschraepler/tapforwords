// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '../constants';
import { appContent } from '../app';
import { buildBackup } from '../backup';
import { backup } from '../client/backup';
import { homePage } from '../client/home';
import { reset } from '../client/reset';
import { allPhotos, deleteAllPhotos, deletePhoto, newPhoto, savePhoto, type Photo } from '../client/photos';
import { sentenceUid } from '../order';

vi.mock('../client/photos', () => ({ refusesFiles: async () => false, allPhotos: vi.fn(async () => []), deletePhoto: vi.fn(async () => undefined), deleteAllPhotos: vi.fn(async () => undefined), savePhoto: vi.fn(async () => undefined), newPhoto: vi.fn(async () => undefined) }));

const t = appContent('de').client;
let from: AbortController;
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  from = new AbortController();
  vi.stubGlobal('indexedDB', {});
  URL.createObjectURL = () => 'blob:test';
  URL.revokeObjectURL = () => undefined;
});
afterEach(() => {
  from.abort();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  vi.mocked(allPhotos).mockResolvedValue([]);
  document.body.innerHTML = '';
});

const texts = () => `<script type="application/json" id="app-texts">${JSON.stringify({ language: 'de', t })}</script>`;
const image = (ok = true) => (ok ? new Blob([new Uint8Array([1])], { type: 'image/jpeg' }) : (null as unknown as Blob));

describe('Sprechhilfe: backup with unreadable photos', () => {
  const save = async () => {
    document.body.innerHTML = `${texts()}<div id="root"><div data-app-backup><button data-app-backup-save></button><p data-app-backup-message hidden></p></div></div>`;
    localStorage.setItem(STORAGE_KEYS.SENTENCES, JSON.stringify(['Ich trinke Tee.']));
    HTMLAnchorElement.prototype.click = () => undefined;
    const root = document.getElementById('root')!;
    backup(root, from.signal);
    root.querySelector<HTMLElement>('[data-app-backup-save]')!.click();
    const message = root.querySelector<HTMLElement>('[data-app-backup-message]')!;
    await vi.waitFor(() => expect(message.hidden).toBe(false));
    return message;
  };

  it('warns if the photos cannot be read', async () => {
    vi.mocked(allPhotos).mockRejectedValue(new Error('broken'));
    const message = await save();
    expect(message.textContent!.startsWith(t.backupWithoutPhotos)).toBe(true);
    expect(message.classList.contains('app-error')).toBe(true);
  });

  it('warns if a single photo is missing, and backs up the other', async () => {
    vi.mocked(allPhotos).mockResolvedValue([{ id: 'a', bild: image(), text: '', erstellt: 1 }, { id: 'b', bild: image(false), text: '', erstellt: 2 }]);
    const message = await save();
    expect(message.textContent).toContain(t.backupWithoutPhotos);
    expect(message.textContent).toContain('1 Foto');
  });

  it('does not warn without photo storage', async () => {
    vi.stubGlobal('indexedDB', undefined);
    vi.mocked(allPhotos).mockRejectedValue(new Error('no IndexedDB'));
    const message = await save();
    expect(message.textContent).not.toContain(t.backupWithoutPhotos);
    expect(message.classList.contains('app-message')).toBe(true);
  });
});

describe('Sprechhilfe: loading with failing photo storage', () => {
  it('reports incompleteness instead of “kein Platz”', async () => {
    document.body.innerHTML = `${texts()}<div id="root"><div data-app-backup><input type="file" data-app-backup-file><p data-app-backup-message hidden></p></div></div>`;
    const there: Photo = { id: 'a', bild: image(), text: '', erstellt: 1 };
    vi.mocked(allPhotos).mockResolvedValue([there]);
    vi.mocked(savePhoto).mockRejectedValue(new Error('full'));
    const root = document.getElementById('root')!;
    backup(root, from.signal);
    const choice = root.querySelector('input')!;
    const data = 'data:image/jpeg;base64,AQ==';
    const content = JSON.stringify(buildBackup([], [{ id: 'a', text: '', erstellt: 1, bild: data }, { id: 'b', text: '', erstellt: 2, bild: data }], {}, new Date()));
    Object.defineProperty(choice, 'files', { value: [{ text: async () => content }] });
    choice.dispatchEvent(new Event('change'));
    const message = root.querySelector<HTMLElement>('[data-app-backup-message]')!;
    await vi.waitFor(() => expect(message.hidden).toBe(false));
    expect(message.textContent).toContain(t.backupIncomplete);
    expect(message.textContent).not.toContain(t.backupWithoutSlot.replace('{n}', '2'));
    expect(message.classList.contains('app-error')).toBe(true);
  });
});

describe('Sprechhilfe: reset with unreadable photo storage', () => {
  it('offers deletion, deletes all photos and reports an error honestly', async () => {
    document.body.innerHTML = `${texts()}<div id="root"><div data-app-reset><div data-app-reset-choice><button data-app-reset-custom></button><p data-app-reset-intro></p><p data-app-reset-inventory></p><p data-app-reset-empty></p></div><div data-app-reset-confirm hidden><h2 data-app-reset-title tabindex="-1"></h2><span data-app-reset-sentences></span><span data-app-reset-photos></span><button data-app-reset-keep></button><button data-app-reset-delete></button></div><div data-app-reset-message hidden tabindex="-1"><p data-app-reset-text></p></div></div></div>`;
    vi.mocked(allPhotos).mockRejectedValue(new Error('broken'));
    vi.mocked(deleteAllPhotos).mockRejectedValue(new Error('broken'));
    let now = 10_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const root = document.getElementById('root')!;
    reset(root, from.signal);
    const own = root.querySelector<HTMLButtonElement>('[data-app-reset-custom]')!;
    await vi.waitFor(() => expect(allPhotos).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 0));
    expect(own.hidden).toBe(false);
    own.click();
    expect(root.querySelector('[data-app-reset-photos]')!.textContent).toBe('?');
    now += 2000;
    root.querySelector<HTMLElement>('[data-app-reset-delete]')!.click();
    await vi.waitFor(() => expect(root.querySelector('[data-app-reset-text]')!.textContent).toBe(t.ownError));
    expect(deleteAllPhotos).toHaveBeenCalled();
    vi.restoreAllMocks();
  });
});

const page = resolve(process.cwd(), 'dist/de/index.html');
describe.skipIf(!existsSync(page))('Sprechhilfe: choose a photo and save immediately', () => {
  let done: (ok?: boolean) => void;
  let root: HTMLElement;
  const el = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const custom = (kind: string) => root.querySelectorAll(`[data-app-tiles] > li[data-app-own="${kind}"]`).length;

  beforeEach(() => {
    vi.stubGlobal('createImageBitmap', () => new Promise((ok, error) => (done = (good = true) => (good ? ok({ width: 10, height: 10, close: () => undefined }) : error(new Error('broken'))))));
    HTMLCanvasElement.prototype.getContext = (() => ({ drawImage: () => undefined, fillRect: () => undefined })) as never;
    HTMLCanvasElement.prototype.toDataURL = () => 'data:image/jpeg;base64,AQ==';
    const stored: Photo[] = [];
    vi.mocked(newPhoto).mockImplementation(async (f) => void stored.push(f));
    vi.mocked(allPhotos).mockImplementation(async () => [...stored]);
    vi.mocked(deletePhoto).mockImplementation(async (id) => void stored.splice(stored.findIndex((f) => f.id === id), 1));
    const dok = new DOMParser().parseFromString(readFileSync(page, 'utf8'), 'text/html');
    document.body.innerHTML = [...dok.querySelectorAll('script[type="application/json"]')].map((s) => s.outerHTML).join('');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-app-root]')!, true);
    document.body.append(root);
    homePage(root, from.signal, () => undefined);
  });

  const choose = (sentence: string) => {
    el('[data-app-tile-new]').click();
    el<HTMLTextAreaElement>('#app-new-sentence').value = sentence;
    const choice = el<HTMLInputElement>('[data-app-photo-choice]');
    Object.defineProperty(choice, 'files', { configurable: true, value: [new File([], 'a.png')] });
    choice.dispatchEvent(new Event('change'));
  };
  const send = () => el('[data-app-new]').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
  const tick = () => new Promise((r) => setTimeout(r, 0));

  const photoTile = async (sentence: string) => {
    choose(sentence);
    done();
    await tick();
    send();
    await vi.waitFor(() => expect(custom('foto')).toBe(1));
    return el('[data-app-tiles] > li[data-app-own="foto"]').dataset.appId!;
  };
  const edit = (uid: string) => {
    const button = el('[data-app-large-edit]');
    button.dataset.appUid = uid;
    button.click();
  };

  it('saves a photo without text as a photo tile without text and without a substitute word', async () => {
    choose('');
    expect(el('[data-app-photo-loading]').hidden).toBe(false);
    expect(el('[data-app-listen]').getAttribute('aria-disabled')).toBe('true');
    done();
    await tick();
    expect(el('[data-app-photo-loading]').hidden).toBe(true);
    expect(root.querySelector('[data-app-current-image] img')).not.toBeNull();
    expect(el('[data-app-save]').getAttribute('aria-disabled')).toBe('false');
    expect(el('[data-app-listen]').getAttribute('aria-disabled')).toBe('true');
    send();
    await vi.waitFor(() => expect(custom('foto')).toBe(1));
    const photo = vi.mocked(newPhoto).mock.calls.at(-1)![0];
    expect(photo.text).toBe('');
    expect(photo.wort).toBeUndefined();
    const button = el('[data-app-tiles] > li[data-app-own="foto"] .app-tile');
    expect(button.getAttribute('aria-label')).toBe(appContent('de').client.photoShow);
    expect(button.querySelector('.app-phototext')).toBeNull();
  });

  it('shows an error message at the picture if the photo is unusable', async () => {
    choose('');
    done(false);
    await tick();
    expect(el('[data-app-image-error]').textContent).toBe(appContent('de').client.photoBroken);
    expect(el('[data-app-error]').hidden).toBe(true);
    expect(el('[data-app-save]').getAttribute('aria-disabled')).toBe('true');
  });

  it('turns a photo tile into a sentence tile in the same place after “Entfernen”', async () => {
    const uid = await photoTile('Mein Hund');
    edit(uid);
    expect(el('[data-app-image-preview]').hidden).toBe(false);
    el('[data-app-image-remove]').click();
    expect(el('[data-app-image-preview]').hidden).toBe(true);
    send();
    await vi.waitFor(() => expect(custom('satz')).toBe(1));
    expect(custom('foto')).toBe(0);
    expect(deletePhoto).toHaveBeenCalledWith(expect.any(String));
    expect(root.querySelector(`[data-app-tiles] > li[data-app-id="${sentenceUid('Mein Hund')}"]`)).not.toBeNull();
    expect(root.querySelector(`[data-app-tiles] > li[data-app-id="${uid}"]`)).toBeNull();
  });

  it('disables “Speichern” when the photo is removed from a photo tile without text, and adds text', async () => {
    const uid = await photoTile('');
    edit(uid);
    el('[data-app-image-remove]').click();
    expect(el('[data-app-save]').getAttribute('aria-disabled')).toBe('true');
    el('[data-app-sheet-close]').click();
    expect(el('[data-app-alarm]').hasAttribute('open')).toBe(true);
    el('[data-app-alarm-yes]').click();
    edit(uid);
    const field = el<HTMLTextAreaElement>('#app-new-sentence');
    field.value = 'Mein Garten';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    send();
    await vi.waitFor(() => expect(vi.mocked(savePhoto).mock.calls.at(-1)?.[0].text).toBe('Mein Garten'));
  });

  it('waits for the photo and saves exactly one photo tile', async () => {
    choose('Mein Hund');
    send();
    await tick();
    expect(custom('satz')).toBe(0);
    done();
    await vi.waitFor(() => expect(custom('foto')).toBe(1));
    expect(custom('satz')).toBe(0);
  });

  it('does not put a late photo into the next sheet', async () => {
    choose('Mein Hund');
    el('[data-app-sheet-close]').click();
    el('[data-app-alarm-yes]').click();
    el('[data-app-tile-new]').click();
    done();
    await tick();
    expect(root.querySelector('[data-app-current-image] img')).toBeNull();
  });

  it('keeps a symbol that was chosen during processing', async () => {
    choose('Mein Hund');
    const symbol = el('[data-app-symbol]');
    symbol.click();
    done();
    await tick();
    expect(symbol.getAttribute('aria-pressed')).toBe('true');
    expect(root.querySelector('[data-app-current-image] img')).toBeNull();
    send();
    await vi.waitFor(() => expect(custom('satz')).toBe(1));
    expect(custom('foto')).toBe(0);
  });

  it('saves nothing if the photo is unusable, and allows a new attempt afterwards', async () => {
    choose('Mein Hund');
    send();
    done(false);
    await tick();
    await tick();
    expect(custom('satz') + custom('foto')).toBe(0);
    send();
    await vi.waitFor(() => expect(custom('satz')).toBe(1));
  });
});

// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '../constants';
import { sprechhilfe } from '../sprechhilfe';
import { baueSicherung } from '../sprechhilfe-sicherung';
import { sicherung } from '../client/sprechhilfe-sicherung';
import { startseite } from '../client/sprechhilfe-startseite';
import { zuruecksetzen } from '../client/sprechhilfe-zuruecksetzen';
import { alleFotos, loescheAlleFotos, loescheFoto, neuesFoto, speichereFoto, type Foto } from '../client/sprechhilfe-fotos';
import { satzKennung } from '../sprechhilfe-ordnung';

vi.mock('../client/sprechhilfe-fotos', () => ({ alleFotos: vi.fn(async () => []), loescheFoto: vi.fn(async () => undefined), loescheAlleFotos: vi.fn(async () => undefined), speichereFoto: vi.fn(async () => undefined), neuesFoto: vi.fn(async () => undefined) }));

const t = sprechhilfe('de').client;
let ab: AbortController;
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  ab = new AbortController();
  vi.stubGlobal('indexedDB', {});
  URL.createObjectURL = () => 'blob:test';
  URL.revokeObjectURL = () => undefined;
});
afterEach(() => {
  ab.abort();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  vi.mocked(alleFotos).mockResolvedValue([]);
  document.body.innerHTML = '';
});

const texte = () => `<script type="application/json" id="sh-texte">${JSON.stringify({ sprache: 'de', t })}</script>`;
const bild = (ok = true) => (ok ? new Blob([new Uint8Array([1])], { type: 'image/jpeg' }) : (null as unknown as Blob));

describe('Sprechhilfe: backup with unreadable photos', () => {
  const sichere = async () => {
    document.body.innerHTML = `${texte()}<div id="root"><div data-sh-sicherung><button data-sh-sicherung-speichern></button><p data-sh-sicherung-meldung hidden></p></div></div>`;
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify(['Ich trinke Tee.']));
    HTMLAnchorElement.prototype.click = () => undefined;
    const root = document.getElementById('root')!;
    sicherung(root, ab.signal);
    root.querySelector<HTMLElement>('[data-sh-sicherung-speichern]')!.click();
    const meldung = root.querySelector<HTMLElement>('[data-sh-sicherung-meldung]')!;
    await vi.waitFor(() => expect(meldung.hidden).toBe(false));
    return meldung;
  };

  it('warns if the photos cannot be read', async () => {
    vi.mocked(alleFotos).mockRejectedValue(new Error('broken'));
    const meldung = await sichere();
    expect(meldung.textContent!.startsWith(t.sicherungOhneFotos)).toBe(true);
    expect(meldung.classList.contains('sh-fehler')).toBe(true);
  });

  it('warns if a single photo is missing, and backs up the other', async () => {
    vi.mocked(alleFotos).mockResolvedValue([{ id: 'a', bild: bild(), text: '', erstellt: 1 }, { id: 'b', bild: bild(false), text: '', erstellt: 2 }]);
    const meldung = await sichere();
    expect(meldung.textContent).toContain(t.sicherungOhneFotos);
    expect(meldung.textContent).toContain('1 Foto');
  });

  it('does not warn without photo storage', async () => {
    vi.stubGlobal('indexedDB', undefined);
    vi.mocked(alleFotos).mockRejectedValue(new Error('no IndexedDB'));
    const meldung = await sichere();
    expect(meldung.textContent).not.toContain(t.sicherungOhneFotos);
    expect(meldung.classList.contains('sh-meldung')).toBe(true);
  });
});

describe('Sprechhilfe: loading with failing photo storage', () => {
  it('reports incompleteness instead of “kein Platz”', async () => {
    document.body.innerHTML = `${texte()}<div id="root"><div data-sh-sicherung><input type="file" data-sh-sicherung-datei><p data-sh-sicherung-meldung hidden></p></div></div>`;
    const da: Foto = { id: 'a', bild: bild(), text: '', erstellt: 1 };
    vi.mocked(alleFotos).mockResolvedValue([da]);
    vi.mocked(speichereFoto).mockRejectedValue(new Error('full'));
    const root = document.getElementById('root')!;
    sicherung(root, ab.signal);
    const wahl = root.querySelector('input')!;
    const data = 'data:image/jpeg;base64,AQ==';
    const inhalt = JSON.stringify(baueSicherung([], [{ id: 'a', text: '', erstellt: 1, bild: data }, { id: 'b', text: '', erstellt: 2, bild: data }], {}, new Date()));
    Object.defineProperty(wahl, 'files', { value: [{ text: async () => inhalt }] });
    wahl.dispatchEvent(new Event('change'));
    const meldung = root.querySelector<HTMLElement>('[data-sh-sicherung-meldung]')!;
    await vi.waitFor(() => expect(meldung.hidden).toBe(false));
    expect(meldung.textContent).toContain(t.sicherungUnvollstaendig);
    expect(meldung.textContent).not.toContain(t.sicherungOhnePlatz.replace('{n}', '2'));
    expect(meldung.classList.contains('sh-fehler')).toBe(true);
  });
});

describe('Sprechhilfe: reset with unreadable photo storage', () => {
  it('offers deletion, deletes all photos and reports an error honestly', async () => {
    document.body.innerHTML = `${texte()}<div id="root"><div data-sh-reset><div data-sh-reset-wahl><button data-sh-reset-eigenes></button><p data-sh-reset-bestand></p><p data-sh-reset-leer></p></div><div data-sh-reset-bestaetigen hidden><h2 data-sh-reset-titel tabindex="-1"></h2><span data-sh-reset-saetze></span><span data-sh-reset-fotos></span><button data-sh-reset-behalten></button><button data-sh-reset-loeschen></button></div><div data-sh-reset-meldung hidden tabindex="-1"><p data-sh-reset-text></p></div></div></div>`;
    vi.mocked(alleFotos).mockRejectedValue(new Error('broken'));
    vi.mocked(loescheAlleFotos).mockRejectedValue(new Error('broken'));
    let jetzt = 10_000;
    vi.spyOn(Date, 'now').mockImplementation(() => jetzt);
    const root = document.getElementById('root')!;
    zuruecksetzen(root, ab.signal);
    const eigenes = root.querySelector<HTMLButtonElement>('[data-sh-reset-eigenes]')!;
    await vi.waitFor(() => expect(alleFotos).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 0));
    expect(eigenes.hidden).toBe(false);
    eigenes.click();
    expect(root.querySelector('[data-sh-reset-fotos]')!.textContent).toBe('?');
    jetzt += 2000;
    root.querySelector<HTMLElement>('[data-sh-reset-loeschen]')!.click();
    await vi.waitFor(() => expect(root.querySelector('[data-sh-reset-text]')!.textContent).toBe(t.eigenesFehler));
    expect(loescheAlleFotos).toHaveBeenCalled();
    vi.restoreAllMocks();
  });
});

const seite = resolve(process.cwd(), 'dist/de/index.html');
describe.skipIf(!existsSync(seite))('Sprechhilfe: choose a photo and save immediately', () => {
  let fertig: (ok?: boolean) => void;
  let root: HTMLElement;
  const el = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const eigene = (art: string) => root.querySelectorAll(`[data-sh-kacheln] > li[data-sh-eigen="${art}"]`).length;

  beforeEach(() => {
    vi.stubGlobal('createImageBitmap', () => new Promise((ok, fehler) => (fertig = (gut = true) => (gut ? ok({ width: 10, height: 10, close: () => undefined }) : fehler(new Error('broken'))))));
    HTMLCanvasElement.prototype.getContext = (() => ({ drawImage: () => undefined, fillRect: () => undefined })) as never;
    HTMLCanvasElement.prototype.toDataURL = () => 'data:image/jpeg;base64,AQ==';
    const gespeichert: Foto[] = [];
    vi.mocked(neuesFoto).mockImplementation(async (f) => void gespeichert.push(f));
    vi.mocked(alleFotos).mockImplementation(async () => [...gespeichert]);
    vi.mocked(loescheFoto).mockImplementation(async (id) => void gespeichert.splice(gespeichert.findIndex((f) => f.id === id), 1));
    const dok = new DOMParser().parseFromString(readFileSync(seite, 'utf8'), 'text/html');
    document.body.innerHTML = [...dok.querySelectorAll('script[type="application/json"]')].map((s) => s.outerHTML).join('');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    startseite(root, ab.signal, () => undefined);
  });

  const waehle = (satz: string) => {
    el('[data-sh-kachel-neu]').click();
    el<HTMLTextAreaElement>('#sh-neuer-satz').value = satz;
    const wahl = el<HTMLInputElement>('[data-sh-foto-wahl]');
    Object.defineProperty(wahl, 'files', { configurable: true, value: [new File([], 'a.png')] });
    wahl.dispatchEvent(new Event('change'));
  };
  const sende = () => el('[data-sh-neu]').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
  const tick = () => new Promise((r) => setTimeout(r, 0));

  const fotoKachel = async (satz: string) => {
    waehle(satz);
    fertig();
    await tick();
    sende();
    await vi.waitFor(() => expect(eigene('foto')).toBe(1));
    return el('[data-sh-kacheln] > li[data-sh-eigen="foto"]').dataset.shId!;
  };
  const bearbeite = (kennung: string) => {
    const knopf = el('[data-sh-gross-bearbeiten]');
    knopf.dataset.shKennung = kennung;
    knopf.click();
  };

  it('saves a photo without text as a photo tile without text and without a substitute word', async () => {
    waehle('');
    expect(el('[data-sh-foto-laedt]').hidden).toBe(false);
    expect(el('[data-sh-anhoeren]').getAttribute('aria-disabled')).toBe('true');
    fertig();
    await tick();
    expect(el('[data-sh-foto-laedt]').hidden).toBe(true);
    expect(root.querySelector('[data-sh-aktuelles-bild] img')).not.toBeNull();
    expect(el('[data-sh-speichern]').getAttribute('aria-disabled')).toBe('false');
    expect(el('[data-sh-anhoeren]').getAttribute('aria-disabled')).toBe('true');
    sende();
    await vi.waitFor(() => expect(eigene('foto')).toBe(1));
    const foto = vi.mocked(neuesFoto).mock.calls.at(-1)![0];
    expect(foto.text).toBe('');
    expect(foto.wort).toBeUndefined();
    const knopf = el('[data-sh-kacheln] > li[data-sh-eigen="foto"] .sh-kachel');
    expect(knopf.getAttribute('aria-label')).toBe(sprechhilfe('de').client.fotoZeigen);
    expect(knopf.querySelector('.sh-fototext')).toBeNull();
  });

  it('shows an error message at the picture if the photo is unusable', async () => {
    waehle('');
    fertig(false);
    await tick();
    expect(el('[data-sh-bild-fehler]').textContent).toBe(sprechhilfe('de').client.fotoKaputt);
    expect(el('[data-sh-fehler]').hidden).toBe(true);
    expect(el('[data-sh-speichern]').getAttribute('aria-disabled')).toBe('true');
  });

  it('turns a photo tile into a sentence tile in the same place after “Entfernen”', async () => {
    const kennung = await fotoKachel('Mein Hund');
    bearbeite(kennung);
    expect(el('[data-sh-bild-vorschau]').hidden).toBe(false);
    el('[data-sh-bild-entfernen]').click();
    expect(el('[data-sh-bild-vorschau]').hidden).toBe(true);
    sende();
    await vi.waitFor(() => expect(eigene('satz')).toBe(1));
    expect(eigene('foto')).toBe(0);
    expect(loescheFoto).toHaveBeenCalledWith(expect.any(String));
    expect(root.querySelector(`[data-sh-kacheln] > li[data-sh-id="${satzKennung('Mein Hund')}"]`)).not.toBeNull();
    expect(root.querySelector(`[data-sh-kacheln] > li[data-sh-id="${kennung}"]`)).toBeNull();
  });

  it('disables “Speichern” when the photo is removed from a photo tile without text, and adds text', async () => {
    const kennung = await fotoKachel('');
    bearbeite(kennung);
    el('[data-sh-bild-entfernen]').click();
    expect(el('[data-sh-speichern]').getAttribute('aria-disabled')).toBe('true');
    el('[data-sh-blatt-zu]').click();
    expect(el('[data-sh-alarm]').hasAttribute('open')).toBe(true);
    el('[data-sh-alarm-ja]').click();
    bearbeite(kennung);
    const feld = el<HTMLTextAreaElement>('#sh-neuer-satz');
    feld.value = 'Mein Garten';
    feld.dispatchEvent(new Event('input', { bubbles: true }));
    sende();
    await vi.waitFor(() => expect(vi.mocked(speichereFoto).mock.calls.at(-1)?.[0].text).toBe('Mein Garten'));
  });

  it('waits for the photo and saves exactly one photo tile', async () => {
    waehle('Mein Hund');
    sende();
    await tick();
    expect(eigene('satz')).toBe(0);
    fertig();
    await vi.waitFor(() => expect(eigene('foto')).toBe(1));
    expect(eigene('satz')).toBe(0);
  });

  it('does not put a late photo into the next sheet', async () => {
    waehle('Mein Hund');
    el('[data-sh-blatt-zu]').click();
    el('[data-sh-alarm-ja]').click();
    el('[data-sh-kachel-neu]').click();
    fertig();
    await tick();
    expect(root.querySelector('[data-sh-aktuelles-bild] img')).toBeNull();
  });

  it('keeps a symbol that was chosen during processing', async () => {
    waehle('Mein Hund');
    const symbol = el('[data-sh-symbol]');
    symbol.click();
    fertig();
    await tick();
    expect(symbol.getAttribute('aria-pressed')).toBe('true');
    expect(root.querySelector('[data-sh-aktuelles-bild] img')).toBeNull();
    sende();
    await vi.waitFor(() => expect(eigene('satz')).toBe(1));
    expect(eigene('foto')).toBe(0);
  });

  it('saves nothing if the photo is unusable, and allows a new attempt afterwards', async () => {
    waehle('Mein Hund');
    sende();
    fertig(false);
    await tick();
    await tick();
    expect(eigene('satz') + eigene('foto')).toBe(0);
    sende();
    await vi.waitFor(() => expect(eigene('satz')).toBe(1));
  });
});

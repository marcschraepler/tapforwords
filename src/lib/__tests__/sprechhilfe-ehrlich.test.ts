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
import { alleFotos, loescheAlleFotos, neuesFoto, speichereFoto, type Foto } from '../client/sprechhilfe-fotos';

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

describe('Sprechhilfe: Sicherung mit unlesbaren Fotos', () => {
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

  it('warnt, wenn die Fotos nicht gelesen werden können', async () => {
    vi.mocked(alleFotos).mockRejectedValue(new Error('kaputt'));
    const meldung = await sichere();
    expect(meldung.textContent!.startsWith(t.sicherungOhneFotos)).toBe(true);
    expect(meldung.classList.contains('sh-fehler')).toBe(true);
  });

  it('warnt, wenn ein einzelnes Foto fehlt, und sichert das andere', async () => {
    vi.mocked(alleFotos).mockResolvedValue([{ id: 'a', bild: bild(), text: '', erstellt: 1 }, { id: 'b', bild: bild(false), text: '', erstellt: 2 }]);
    const meldung = await sichere();
    expect(meldung.textContent).toContain(t.sicherungOhneFotos);
    expect(meldung.textContent).toContain('1 Foto');
  });

  it('warnt nicht ohne Fotospeicher', async () => {
    vi.stubGlobal('indexedDB', undefined);
    vi.mocked(alleFotos).mockRejectedValue(new Error('kein IndexedDB'));
    const meldung = await sichere();
    expect(meldung.textContent).not.toContain(t.sicherungOhneFotos);
    expect(meldung.classList.contains('sh-meldung')).toBe(true);
  });
});

describe('Sprechhilfe: Laden bei scheiterndem Fotospeicher', () => {
  it('meldet Unvollständigkeit statt „kein Platz“', async () => {
    document.body.innerHTML = `${texte()}<div id="root"><div data-sh-sicherung><input type="file" data-sh-sicherung-datei><p data-sh-sicherung-meldung hidden></p></div></div>`;
    const da: Foto = { id: 'a', bild: bild(), text: '', erstellt: 1 };
    vi.mocked(alleFotos).mockResolvedValue([da]);
    vi.mocked(speichereFoto).mockRejectedValue(new Error('voll'));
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

describe('Sprechhilfe: Zurücksetzen bei unlesbarem Fotospeicher', () => {
  it('bietet das Löschen an, löscht alle Fotos und meldet einen Fehler ehrlich', async () => {
    document.body.innerHTML = `${texte()}<div id="root"><div data-sh-reset><div data-sh-reset-wahl><button data-sh-reset-eigenes></button><p data-sh-reset-bestand></p><p data-sh-reset-leer></p></div><div data-sh-reset-bestaetigen hidden><h2 data-sh-reset-titel tabindex="-1"></h2><span data-sh-reset-saetze></span><span data-sh-reset-fotos></span><button data-sh-reset-behalten></button><button data-sh-reset-loeschen></button></div><div data-sh-reset-meldung hidden tabindex="-1"><p data-sh-reset-text></p></div></div></div>`;
    vi.mocked(alleFotos).mockRejectedValue(new Error('kaputt'));
    vi.mocked(loescheAlleFotos).mockRejectedValue(new Error('kaputt'));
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
describe.skipIf(!existsSync(seite))('Sprechhilfe: Foto wählen und sofort speichern', () => {
  let fertig: (ok?: boolean) => void;
  let root: HTMLElement;
  const el = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const eigene = (art: string) => root.querySelectorAll(`[data-sh-kacheln] > li[data-sh-eigen="${art}"]`).length;

  beforeEach(() => {
    vi.stubGlobal('createImageBitmap', () => new Promise((ok, fehler) => (fertig = (gut = true) => (gut ? ok({ width: 10, height: 10, close: () => undefined }) : fehler(new Error('kaputt'))))));
    HTMLCanvasElement.prototype.getContext = (() => ({ drawImage: () => undefined, fillRect: () => undefined })) as never;
    HTMLCanvasElement.prototype.toBlob = function (cb: BlobCallback) {
      cb(new Blob([new Uint8Array([1])], { type: 'image/jpeg' }));
    };
    const gespeichert: Foto[] = [];
    vi.mocked(neuesFoto).mockImplementation(async (f) => void gespeichert.push(f));
    vi.mocked(alleFotos).mockImplementation(async () => [...gespeichert]);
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

  it('wartet auf das Foto und speichert genau eine Fotokachel', async () => {
    waehle('Mein Hund');
    sende();
    await tick();
    expect(eigene('satz')).toBe(0);
    fertig();
    await vi.waitFor(() => expect(eigene('foto')).toBe(1));
    expect(eigene('satz')).toBe(0);
  });

  it('legt ein spätes Foto nicht in das nächste Blatt', async () => {
    waehle('Mein Hund');
    el('[data-sh-blatt-zu]').click();
    el('[data-sh-verwerfen]').click();
    el('[data-sh-kachel-neu]').click();
    fertig();
    await tick();
    expect(root.querySelector('[data-sh-aktuelles-bild] img')).toBeNull();
  });

  it('behält ein Symbol, das während der Verarbeitung gewählt wurde', async () => {
    waehle('Mein Hund');
    const symbol = el<HTMLInputElement>('[data-sh-neu] input[name="sh-bild"]:not([value=""])');
    symbol.checked = true;
    symbol.dispatchEvent(new Event('input', { bubbles: true }));
    fertig();
    await tick();
    expect(symbol.checked).toBe(true);
    sende();
    await vi.waitFor(() => expect(eigene('satz')).toBe(1));
    expect(eigene('foto')).toBe(0);
  });

  it('speichert nichts, wenn das Foto unbrauchbar ist, und erlaubt danach einen neuen Versuch', async () => {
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

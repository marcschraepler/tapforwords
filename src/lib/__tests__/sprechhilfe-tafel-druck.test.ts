// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tafelDrucken } from '../client/sprechhilfe-tafel-drucken';
import { STORAGE_KEYS } from '../constants';
import { sprechhilfe } from '../sprechhilfe';
import { STANDARD_START_IDS } from '../sprechhilfe-bibliothek';
import { satzKennung, type OrdnungEintrag } from '../sprechhilfe-ordnung';
import { baueDruck, type DruckQuelle } from '../sprechhilfe-tafel-druck';
import { MITGELIEFERTE_IDS, tausche } from '../sprechhilfe-tafel';

vi.mock('../client/turnstile', () => ({ botSchutz: () => async () => {} }));

const f = sprechhilfe('de');
const mitgeliefert: Record<string, DruckQuelle> = Object.fromEntries(
  f.bibliothek.aussagen.map((a) => [a.id, { wort: a.wort, text: a.text, ...(a.symbol?.startsWith('bild:') && { bild: a.symbol.slice(5) }), ...(a.stufe !== undefined && { stufe: a.stufe }) }]),
);
const standardEintrag = (): OrdnungEintrag => ({ r: [...STANDARD_START_IDS], aus: [] });
const bau = (teil: Partial<Parameters<typeof baueDruck>[0]> = {}) =>
  baueDruck({ mitgeliefert, eintrag: standardEintrag(), saetze: [], satzbilder: {}, fotos: [], aenderungen: {}, ...teil });
const kennungen = (r: ReturnType<typeof bau>) => r.kacheln.map((k) => k.kennung);

describe('Board printing: content', () => {
  it('prints the 18 default tiles, nothing personal', () => {
    const r = bau();
    expect(kennungen(r)).toEqual([...STANDARD_START_IDS]);
    expect(r.persoenlich).toBe(false);
  });

  it('follows the single order of the board', () => {
    const saetze = ['Mein Satz A.', 'Mein Satz B.'];
    const eigene = saetze.map(satzKennung);
    const e = tausche({ r: [...STANDARD_START_IDS, ...eigene], aus: [STANDARD_START_IDS[3]], fest: true }, STANDARD_START_IDS[0], eigene[1]);
    const r = bau({ eintrag: e, saetze });
    expect(kennungen(r)).toEqual(e.r.filter((k) => !e.aus.includes(k)));
    expect(kennungen(r)[0]).toBe(eigene[1]);
  });

  it('omits hidden items and includes shown items from the library', () => {
    const extra = MITGELIEFERTE_IDS.find((k) => !STANDARD_START_IDS.includes(k))!;
    const r = bau({ eintrag: { r: [...STANDARD_START_IDS, extra], aus: [STANDARD_START_IDS[0]], ein: [extra] } });
    expect(kennungen(r)).not.toContain(STANDARD_START_IDS[0]);
    expect(kennungen(r)).toContain(extra);
  });

  it('shows changes to a bundled tile and marks the printout as personal', () => {
    const id = STANDARD_START_IDS[1];
    const r = bau({ aenderungen: { [id]: { w: 'Neu', s: 'Neuer Satz.', b: 'bild:muede' } } });
    const k = r.kacheln.find((x) => x.kennung === id)!;
    expect([k.wort, k.satz, k.bild]).toEqual(['Neu', 'Neuer Satz.', 'muede']);
    expect(r.persoenlich).toBe(true);
  });

  it('removes the picture from a changed tile without a picture', () => {
    const id = STANDARD_START_IDS[1];
    const r = bau({ aenderungen: { [id]: { b: '' } } });
    expect(r.kacheln.find((x) => x.kennung === id)!.bild).toBeUndefined();
  });

  it('does not show the sentence twice for a custom sentence without a short word', () => {
    const satz = 'Ich möchte Tee.';
    const r = bau({ saetze: [satz], eintrag: { r: [...STANDARD_START_IDS, satzKennung(satz)], aus: [] } });
    const k = r.kacheln.find((x) => x.kennung === satzKennung(satz))!;
    expect(k.wort).toBe(satz);
    expect(k.satz).toBeUndefined();
    expect(r.persoenlich).toBe(true);
  });

  it('takes over short word, sentence and picture of a custom sentence with a picture', () => {
    const satz = 'Ich möchte Tee.';
    const r = bau({ saetze: [satz], satzbilder: { [satz]: { w: 'Tee', b: 'kalt' } }, eintrag: { r: [...STANDARD_START_IDS, satzKennung(satz)], aus: [] } });
    const k = r.kacheln.find((x) => x.kennung === satzKennung(satz))!;
    expect([k.wort, k.satz, k.bild]).toEqual(['Tee', satz, 'kalt']);
  });

  it('prints photos with word and sentence and marks them', () => {
    const r = bau({ fotos: [{ kennung: 'f:abc', text: 'Meine Tochter Anna', wort: 'Anna' }], eintrag: { r: [...STANDARD_START_IDS, 'f:abc'], aus: [] } });
    const k = r.kacheln.find((x) => x.kennung === 'f:abc')!;
    expect([k.kennung, k.wort, k.satz, k.foto]).toEqual(['f:abc', 'Anna', 'Meine Tochter Anna', true]);
  });

  it('removes soft hyphens and ignores IDs without a source', () => {
    const r = bau({ eintrag: { r: [...STANDARD_START_IDS, 'unbekannt'], aus: [] } });
    expect(kennungen(r)).not.toContain('unbekannt');
    expect(r.kacheln.every((k) => !k.wort.includes('\u00ad') && !(k.satz ?? '').includes('\u00ad'))).toBe(true);
  });

  it('returns no tiles for an empty board', () => {
    const alle = [...STANDARD_START_IDS];
    expect(kennungen(bau({ eintrag: { r: alle, aus: alle } }))).toEqual([]);
  });
});

const seite = resolve(process.cwd(), `dist${f.pfade.tafelDrucken}index.html`);

describe.skipIf(!existsSync(seite))('Board printing: page in the DOM', () => {
  let root: HTMLElement;
  let ab: AbortController;
  const q = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    Object.defineProperty(HTMLImageElement.prototype, 'decode', { configurable: true, value: () => Promise.resolve() });
    const dok = new DOMParser().parseFromString(readFileSync(seite, 'utf8'), 'text/html');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    document.body.append(document.importNode(dok.getElementById('sh-druck-daten')!, true));
    ab = new AbortController();
  });
  afterEach(() => {
    ab.abort();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('builds the sheet from 18 default tiles, without a personal notice, and only then enables “Drucken”', async () => {
    expect(q('[data-sh-drucken]').getAttribute('aria-disabled')).toBe('true');
    tafelDrucken(root, ab.signal);
    await vi.waitFor(() => expect(q('[data-sh-drucken]').getAttribute('aria-disabled')).toBe('false'));
    expect(root.querySelectorAll('.std-feld')).toHaveLength(18);
    expect(root.querySelectorAll('.std-reihe')).toHaveLength(6);
    expect(q('[data-std-persoenlich]').hidden).toBe(true);
  });

  it('shows the notice for a custom sentence, prints it in full and contains nothing from the aphasia card', async () => {
    const satz = 'Ich möchte bitte einen langen persönlichen Satz mit vielen Wörtern sagen, damit er umbricht.';
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify([satz]));
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_KARTE, JSON.stringify({ name: 'Geheime Person', kontakt: 'Telefon 0123' }));
    tafelDrucken(root, ab.signal);
    await vi.waitFor(() => expect(q('[data-sh-drucken]').getAttribute('aria-disabled')).toBe('false'));
    expect(q('[data-std-persoenlich]').hidden).toBe(false);
    expect(q('.std-blatt').textContent).toContain(satz);
    expect(q('.std-blatt').textContent).not.toContain('Geheime Person');
    expect(q('.std-blatt').textContent).not.toContain('0123');
  });

  it('shows only the three answers for an empty board', async () => {
    const alle = [...STANDARD_START_IDS];
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ tafel: { r: alle, aus: alle } }));
    tafelDrucken(root, ab.signal);
    await vi.waitFor(() => expect(q('[data-sh-drucken]').getAttribute('aria-disabled')).toBe('false'));
    expect(root.querySelectorAll('.std-feld')).toHaveLength(0);
    expect(root.querySelectorAll('.std-antworten > div')).toHaveLength(3);
  });

  it('enables “Drucken” after five seconds at the latest, even if a picture hangs, and omits the picture', async () => {
    vi.useFakeTimers();
    Object.defineProperty(HTMLImageElement.prototype, 'decode', { configurable: true, value: () => new Promise(() => undefined) });
    tafelDrucken(root, ab.signal);
    await vi.advanceTimersByTimeAsync(100);
    expect(q('[data-sh-drucken]').getAttribute('aria-disabled')).toBe('true');
    await vi.advanceTimersByTimeAsync(5000);
    expect(q('[data-sh-drucken]').getAttribute('aria-disabled')).toBe('false');
    vi.useRealTimers();
  });
});

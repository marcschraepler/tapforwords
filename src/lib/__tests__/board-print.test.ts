// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { boardPrint } from '../client/board-print';
import { STORAGE_KEYS } from '../constants';
import { appContent } from '../app';
import { DEFAULT_START_IDS } from '../library';
import { sentenceUid, type OrderEntry } from '../order';
import { buildPrint, type PrintSource } from '../board-print';
import { BUNDLED_IDS, swap } from '../board';

vi.mock('../client/turnstile', () => ({ botProtection: () => async () => {} }));

const f = appContent('de');
const bundled: Record<string, PrintSource> = Object.fromEntries(
  f.library.phrases.map((a) => [a.id, { wort: a.wort, text: a.text, ...(a.symbol?.startsWith('bild:') && { bild: a.symbol.slice(5) }), ...(a.level !== undefined && { level: a.level }) }]),
);
const defaultEntry = (): OrderEntry => ({ r: [...DEFAULT_START_IDS], aus: [] });
const build = (part: Partial<Parameters<typeof buildPrint>[0]> = {}) =>
  buildPrint({ bundled, eintrag: defaultEntry(), saetze: [], satzbilder: {}, fotos: [], changes: {}, ...part });
const uids = (r: ReturnType<typeof build>) => r.kacheln.map((k) => k.uid);

describe('Board printing: content', () => {
  it('prints the 18 default tiles, nothing personal', () => {
    const r = build();
    expect(uids(r)).toEqual([...DEFAULT_START_IDS]);
    expect(r.personal).toBe(false);
  });

  it('follows the single order of the board', () => {
    const sentences = ['Mein Satz A.', 'Mein Satz B.'];
    const custom = sentences.map(sentenceUid);
    const e = swap({ r: [...DEFAULT_START_IDS, ...custom], aus: [DEFAULT_START_IDS[3]], fest: true }, DEFAULT_START_IDS[0], custom[1]);
    const r = build({ eintrag: e, saetze: sentences });
    expect(uids(r)).toEqual(e.r.filter((k) => !e.aus.includes(k)));
    expect(uids(r)[0]).toBe(custom[1]);
  });

  it('omits hidden items and includes shown items from the library', () => {
    const extra = BUNDLED_IDS.find((k) => !DEFAULT_START_IDS.includes(k))!;
    const r = build({ eintrag: { r: [...DEFAULT_START_IDS, extra], aus: [DEFAULT_START_IDS[0]], ein: [extra] } });
    expect(uids(r)).not.toContain(DEFAULT_START_IDS[0]);
    expect(uids(r)).toContain(extra);
  });

  it('shows changes to a bundled tile and marks the printout as personal', () => {
    const id = DEFAULT_START_IDS[1];
    const r = build({ changes: { [id]: { w: 'Neu', s: 'Neuer Satz.', b: 'bild:muede' } } });
    const k = r.kacheln.find((x) => x.uid === id)!;
    expect([k.wort, k.satz, k.bild]).toEqual(['Neu', 'Neuer Satz.', 'muede']);
    expect(r.personal).toBe(true);
  });

  it('removes the picture from a changed tile without a picture', () => {
    const id = DEFAULT_START_IDS[1];
    const r = build({ changes: { [id]: { b: '' } } });
    expect(r.kacheln.find((x) => x.uid === id)!.bild).toBeUndefined();
  });

  it('does not show the sentence twice for a custom sentence without a short word', () => {
    const sentence = 'Ich möchte Tee.';
    const r = build({ saetze: [sentence], eintrag: { r: [...DEFAULT_START_IDS, sentenceUid(sentence)], aus: [] } });
    const k = r.kacheln.find((x) => x.uid === sentenceUid(sentence))!;
    expect(k.wort).toBe(sentence);
    expect(k.satz).toBeUndefined();
    expect(r.personal).toBe(true);
  });

  it('takes over short word, sentence and picture of a custom sentence with a picture', () => {
    const sentence = 'Ich möchte Tee.';
    const r = build({ saetze: [sentence], satzbilder: { [sentence]: { w: 'Tee', b: 'kalt' } }, eintrag: { r: [...DEFAULT_START_IDS, sentenceUid(sentence)], aus: [] } });
    const k = r.kacheln.find((x) => x.uid === sentenceUid(sentence))!;
    expect([k.wort, k.satz, k.bild]).toEqual(['Tee', sentence, 'kalt']);
  });

  it('prints photos with word and sentence and marks them', () => {
    const r = build({ fotos: [{ uid: 'f:abc', text: 'Meine Tochter Anna', wort: 'Anna' }], eintrag: { r: [...DEFAULT_START_IDS, 'f:abc'], aus: [] } });
    const k = r.kacheln.find((x) => x.uid === 'f:abc')!;
    expect([k.uid, k.wort, k.satz, k.foto]).toEqual(['f:abc', 'Anna', 'Meine Tochter Anna', true]);
  });

  it('removes soft hyphens and ignores IDs without a source', () => {
    const r = build({ eintrag: { r: [...DEFAULT_START_IDS, 'unbekannt'], aus: [] } });
    expect(uids(r)).not.toContain('unbekannt');
    expect(r.kacheln.every((k) => !k.wort.includes('\u00ad') && !(k.satz ?? '').includes('\u00ad'))).toBe(true);
  });

  it('returns no tiles for an empty board', () => {
    const all = [...DEFAULT_START_IDS];
    expect(uids(build({ eintrag: { r: all, aus: all } }))).toEqual([]);
  });
});

const page = resolve(process.cwd(), `dist${f.pfade.tafelDrucken}index.html`);

describe.skipIf(!existsSync(page))('Board printing: page in the DOM', () => {
  let root: HTMLElement;
  let from: AbortController;
  const q = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    Object.defineProperty(HTMLImageElement.prototype, 'decode', { configurable: true, value: () => Promise.resolve() });
    const dok = new DOMParser().parseFromString(readFileSync(page, 'utf8'), 'text/html');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    document.body.append(document.importNode(dok.getElementById('sh-druck-daten')!, true));
    from = new AbortController();
  });
  afterEach(() => {
    from.abort();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('builds the sheet from 18 default tiles, without a personal notice, and only then enables “Drucken”', async () => {
    expect(q('[data-sh-drucken]').getAttribute('aria-disabled')).toBe('true');
    boardPrint(root, from.signal);
    await vi.waitFor(() => expect(q('[data-sh-drucken]').getAttribute('aria-disabled')).toBe('false'));
    expect(root.querySelectorAll('.std-feld')).toHaveLength(18);
    expect(root.querySelectorAll('.std-reihe')).toHaveLength(6);
    expect(q('[data-std-persoenlich]').hidden).toBe(true);
  });

  it('shows the notice for a custom sentence, prints it in full and contains nothing from the aphasia card', async () => {
    const sentence = 'Ich möchte bitte einen langen persönlichen Satz mit vielen Wörtern sagen, damit er umbricht.';
    localStorage.setItem(STORAGE_KEYS.SENTENCES, JSON.stringify([sentence]));
    localStorage.setItem(STORAGE_KEYS.APP_CARD, JSON.stringify({ name: 'Geheime Person', kontakt: 'Telefon 0123' }));
    boardPrint(root, from.signal);
    await vi.waitFor(() => expect(q('[data-sh-drucken]').getAttribute('aria-disabled')).toBe('false'));
    expect(q('[data-std-persoenlich]').hidden).toBe(false);
    expect(q('.std-blatt').textContent).toContain(sentence);
    expect(q('.std-blatt').textContent).not.toContain('Geheime Person');
    expect(q('.std-blatt').textContent).not.toContain('0123');
  });

  it('shows only the three answers for an empty board', async () => {
    const all = [...DEFAULT_START_IDS];
    localStorage.setItem(STORAGE_KEYS.ORDER, JSON.stringify({ tafel: { r: all, aus: all } }));
    boardPrint(root, from.signal);
    await vi.waitFor(() => expect(q('[data-sh-drucken]').getAttribute('aria-disabled')).toBe('false'));
    expect(root.querySelectorAll('.std-feld')).toHaveLength(0);
    expect(root.querySelectorAll('.std-antworten > div')).toHaveLength(3);
  });

  it('enables “Drucken” after five seconds at the latest, even if a picture hangs, and omits the picture', async () => {
    vi.useFakeTimers();
    Object.defineProperty(HTMLImageElement.prototype, 'decode', { configurable: true, value: () => new Promise(() => undefined) });
    boardPrint(root, from.signal);
    await vi.advanceTimersByTimeAsync(100);
    expect(q('[data-sh-drucken]').getAttribute('aria-disabled')).toBe('true');
    await vi.advanceTimersByTimeAsync(5000);
    expect(q('[data-sh-drucken]').getAttribute('aria-disabled')).toBe('false');
    vi.useRealTimers();
  });
});

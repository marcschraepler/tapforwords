// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sicherung } from '../client/sprechhilfe-sicherung';
import { zuruecksetzen } from '../client/sprechhilfe-zuruecksetzen';
import { baueSicherung } from '../sprechhilfe-sicherung';
import { STORAGE_KEYS } from '../constants';
import { sprechhilfe, SPRACHEN } from '../sprechhilfe';
import { ALTE_START_IDS } from '../sprechhilfe-tafel';
import { fuehreStartZusammen, initialeAussagen, PHRASES, STANDARD_PHRASES_IDS, kennungVon, ladeOrdnung, migriereStartOrdnung, mischeOrdnung, ordne, ordneStart, satzKennung, schalteAus, verschiebe, ZURUECK_EIGENES, ZURUECK_EINSTELLUNGEN } from '../sprechhilfe-ordnung';

describe('Sprechhilfe: order of the bundled sentences', () => {
  it('survives broken saved states', () => {
    for (const roh of [null, 'kein json', '[]', '3', 'null', '{"arzt":3}', '{"arzt":{"r":"a","aus":{}}}']) expect(ladeOrdnung(roh), String(roh)).toEqual({});
    expect(ladeOrdnung('{"arzt":{"r":["a",3,"","a"]},"amt":null}')).toEqual({ arzt: { r: ['a'], aus: [] } });
  });

  it('silently drops removed IDs', () => {
    const o = ordne(['a', 'b'], { r: ['weg', 'b', 'a'], aus: ['weg', 'a'] });
    expect(o.reihenfolge).toEqual(['b', 'a']);
    expect([...o.aus]).toEqual(['a']);
  });

  it('places new sentences after their predecessor, without a predecessor at the end, always visible', () => {
    expect(ordne(['a', 'neu', 'b'], { r: ['b', 'a'], aus: [] }).reihenfolge).toEqual(['b', 'a', 'neu']);
    expect(ordne(['a', 'neu', 'b'], { r: ['a', 'b'], aus: [] }).reihenfolge).toEqual(['a', 'neu', 'b']);
    expect(ordne(['neu', 'a', 'b'], { r: ['b', 'a'], aus: [] }).reihenfolge).toEqual(['b', 'a', 'neu']);
    expect(ordne(['a', 'b', 'c'], { r: [], aus: ['b'] }).reihenfolge).toEqual(['a', 'b', 'c']);
    expect(ordne(['a', 'b']).reihenfolge).toEqual(['a', 'b']);
  });

  it('moves by one position and not at all at the edges', () => {
    expect(verschiebe(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c']);
    expect(verschiebe(['a', 'b', 'c'], 'a', -1)).toEqual(['a', 'b', 'c']);
    expect(verschiebe(['a', 'b', 'c'], 'c', 1)).toEqual(['a', 'b', 'c']);
  });

  it('on Start places new fixed tiles after the predecessor and new custom ones at the end', () => {
    const eintrag = { r: ['b', 's:1', 'a'], aus: ['a', 'weg'] };
    expect(ordneStart(['a', 'neu', 'b'], ['s:1', 's:2'], eintrag)).toEqual({ reihenfolge: ['b', 's:1', 'a', 'neu', 's:2'], aus: new Set(['a']) });
    expect(ordneStart(['a', 'b'], ['s:1']).reihenfolge).toEqual(['a', 'b', 's:1']);
  });

  it('keeps the places of currently missing IDs free', () => {
    expect(mischeOrdnung(['c', 'a'], ['a', 's:weg', 'c'])).toEqual(['c', 'a', 's:weg']);
    expect(satzKennung('Ich heiße Anna.')).toMatch(/^s:[a-z0-9]+$/);
  });

  it('knows the fixed tiles on Start under the same IDs in every language', () => {
    const kennungen = SPRACHEN.map((s) => {
      const datei = resolve(process.cwd(), 'dist', `.${sprechhilfe(s).basis}`, 'index.html');
      if (!existsSync(datei)) return null;
      const dok = new DOMParser().parseFromString(readFileSync(datei, 'utf8'), 'text/html');
      return [...dok.querySelectorAll<HTMLElement>('[data-sh-start] [data-sh-ordnung="tafel"] > li')].map((li) => li.dataset.shId);
    }).filter(Boolean);
    for (const k of kennungen) expect(k).toEqual(kennungen[0]);
    if (kennungen[0]) expect(new Set(kennungen[0]).size).toBe(107);
  });

  it('migrates old start page settings with folders/tools idempotently and keeps direct statements as well as custom content', () => {
    // Case A: unchanged default (no start entry)
    expect(migriereStartOrdnung({})).toEqual({ ordnung: {}, geaendert: false, kachelnGeaendert: false });

    // Case B1: old folders/tools are removed, direct statements and own positions stay;
    // formerly default statements (“langsamer”, “aufschreiben”, “nicht-das”) stay visible via “ein”.
    const sichtbar = migriereStartOrdnung(
      {
        start: { r: ['s:eigen', 'durst', 'gespraech', 'arzt', 'langsamer', 'thema', 'wie-sehr'], aus: ['schmerzen'] },
      },
      { gespraech: { w: 'Talk' }, arzt: { w: 'Doctor' }, durst: { w: 'Wasser' } },
    );
    expect(sichtbar.geaendert).toBe(true);
    expect(sichtbar.kachelnGeaendert).toBe(true);
    expect(sichtbar.ordnung.start.r).toEqual(['s:eigen', 'durst', 'langsamer']);
    expect(sichtbar.ordnung.start.ein).toEqual(['langsamer']);
    expect(sichtbar.ordnung.start.aus).toEqual(['schmerzen']);

    // Idempotence: a second run changes nothing
    expect(migriereStartOrdnung(sichtbar.ordnung).geaendert).toBe(false);

    // Case B2: hidden folders do not cause new tiles to be shown
    const ausgeblendet = migriereStartOrdnung({
      start: { r: ['hilfe', 'gespraech', 'zuhause'], aus: ['gespraech', 'zuhause'] },
    });
    expect(ausgeblendet.ordnung.start.r).toEqual(['hilfe']);
    expect(ausgeblendet.ordnung.start.aus).toEqual([]);
  });

  it('treats standardAus tiles in ordneStart() as visible only after explicit activation via “ein”', () => {
    const std = ['hilfe', 'durst', 'warten', 'zeigen'];
    const stdAus = ['warten', 'zeigen'];
    const ohneEin = ordneStart(std, ['s:1'], undefined, stdAus);
    expect(ohneEin.reihenfolge).toEqual(['hilfe', 'durst', 's:1', 'warten', 'zeigen']);
    expect([...ohneEin.aus]).toEqual(['warten', 'zeigen']);

    const mitEin = ordneStart(std, ['s:1'], { r: ['hilfe', 'durst', 's:1', 'warten'], aus: [], ein: ['warten'] }, stdAus);
    expect([...mitEin.aus]).toEqual(['zeigen']);
  });

  it('hides and shows again', () => {
    const aus = schalteAus({ r: [], aus: [] }, 'a');
    expect(aus.aus).toEqual(['a']);
    expect(schalteAus(aus, 'a').aus).toEqual([]);
  });

  it.each(SPRACHEN)('has unique IDs on every sentence page, the same as in German (%s)', (sprache) => {
    const seiten = (f: ReturnType<typeof sprechhilfe>) => [
      ...f.situationen.map((s) => [...s.felder, ...s.saetze]),
      f.gespraechshilfe,
      f.esGehtUm,
    ].map((liste) => liste.map((s, i) => kennungVon(s.symbol, i)));
    for (const liste of seiten(sprechhilfe(sprache))) expect(new Set(liste).size, liste.join()).toBe(liste.length);
    expect(seiten(sprechhilfe(sprache))).toEqual(seiten(sprechhilfe('de')));
  });

  it("does not touch anything of the user's own when resetting order and settings", () => {
    expect(ZURUECK_EINSTELLUNGEN).not.toContain(STORAGE_KEYS.SPRECHHILFE_SAETZE);
    expect(ZURUECK_EINSTELLUNGEN).not.toContain(STORAGE_KEYS.SPRECHHILFE_ORDNUNG);
    expect(ZURUECK_EINSTELLUNGEN).not.toContain(STORAGE_KEYS.SPRECHHILFE_EINSTELLUNGEN);
    expect(ZURUECK_EIGENES).toContain(STORAGE_KEYS.SPRECHHILFE_SAETZE);
    expect(ZURUECK_EIGENES).toContain(STORAGE_KEYS.SPRECHHILFE_KARTE);
    expect(ZURUECK_EIGENES).toContain(STORAGE_KEYS.SPRECHHILFE_KACHELN);
  });
});

describe.skipIf(!existsSync(resolve(process.cwd(), 'dist/de/index.html')))('Sprechhilfe: ordering in the build', () => {
  const lade = () => {
    const dok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), 'dist/de/index.html'), 'utf8'), 'text/html');
    const root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.replaceChildren(root);
    return root;
  };
  const folge = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-sh-start] [data-sh-ordnung="tafel"] > li')].map((li) => li.dataset.shId!);
  const vorDemPaint = (root: HTMLElement) => {
    const skript = [...root.querySelectorAll('script')].find((s) => s.textContent?.includes('navigator-sprechhilfe-ordnung'))!;
    Object.defineProperty(document, 'currentScript', { value: skript, configurable: true });
    new Function(skript.textContent!)();
  };

  afterEach(() => {
    localStorage.clear();
    Reflect.deleteProperty(document, 'currentScript');
    document.body.replaceChildren();
  });

  it('orders before the first paint exactly like ordneStart()', () => {
    const standard = folge(lade());
    const standardAus = [...lade().querySelectorAll<HTMLElement>('[data-sh-start] [data-sh-ordnung="tafel"] > li[data-sh-standard-aus]')].map((li) => li.dataset.shId!);
    const eintrag = { r: ['weg', ...standard.slice(0, 12).reverse()], aus: [standard[2], 'weg'], ein: ['warten'] };
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ tafel: eintrag }));
    const root = lade();
    vorDemPaint(root);
    const soll = ordneStart(standard, [], eintrag, standardAus);
    expect(folge(root)).toEqual(soll.reihenfolge);
    expect([...root.querySelectorAll<HTMLElement>('[data-sh-ausgeblendet]')].map((li) => li.dataset.shId)).toEqual([...soll.aus]);
  });

  it('no longer offers an arrange button on active communication pages', () => {
    const root = lade();
    expect(root.querySelector('[data-sh-ordnen-knopf]')).toBeNull();
  });
});

describe('Sprechhilfe: loading a backup', () => {
  afterEach(() => {
    localStorage.clear();
    document.body.replaceChildren();
  });

  it('overwrites the order only for pages that are in the file', async () => {
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ arzt: { r: ['a'], aus: [] }, amt: { r: [], aus: ['b'] } }));
    document.body.innerHTML = '<script type="application/json" id="sh-texte">{"t":{"sicherungGeladen":"","sicherungOrdnungGeladen":"ok","saetzeViele":"","fotosViele":""}}</script><div data-sh-sicherung><p data-sh-sicherung-meldung></p><input type="file" data-sh-sicherung-datei></div>';
    const abbruch = new AbortController();
    sicherung(document.body, abbruch.signal);
    const wahl = document.querySelector<HTMLInputElement>('[data-sh-sicherung-datei]')!;
    const inhalt = JSON.stringify(baueSicherung([], [], { arzt: { r: ['c'], aus: ['c'] } }));
    Object.defineProperty(wahl, 'files', { value: [{ text: async () => inhalt }] });
    wahl.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(document.querySelector('[data-sh-sicherung-meldung]')!.textContent).toContain('ok'));
    expect(ladeOrdnung(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG))).toEqual({ arzt: { r: ['c'], aus: ['c'] }, amt: { r: [], aus: ['b'] } });
    abbruch.abort();
  });

  const ladeDatei = async (lokal: object, datei: Parameters<typeof baueSicherung>[2]) => {
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify(lokal));
    document.body.innerHTML = '<script type="application/json" id="sh-texte">{"t":{"sicherungGeladen":"","sicherungOrdnungGeladen":"ok","saetzeViele":"","fotosViele":""}}</script><div data-sh-sicherung><p data-sh-sicherung-meldung></p><input type="file" data-sh-sicherung-datei></div>';
    const abbruch = new AbortController();
    sicherung(document.body, abbruch.signal);
    const wahl = document.querySelector<HTMLInputElement>('[data-sh-sicherung-datei]')!;
    Object.defineProperty(wahl, 'files', { value: [{ text: async () => JSON.stringify(baueSicherung([], [], datei)) }] });
    wahl.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(document.querySelector('[data-sh-sicherung-meldung]')!.textContent).toContain('ok'));
    abbruch.abort();
    return ladeOrdnung(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)).tafel;
  };

  it('on Start keeps hidden what the file does not know', async () => {
    const start = await ladeDatei(
      { tafel: { r: ['durst', 's:neu'], aus: ['s:neu'] } },
      { tafel: { r: ['schmerzen', 'durst'], aus: ['schmerzen'] } },
    );
    expect(start).toEqual({ r: ['schmerzen', 'durst', 's:neu'], aus: ['schmerzen', 's:neu'] });
  });

  it('transfers an older backup with Start and words to the board without touching “start” or “phrases” locally', async () => {
    const lokal = { start: { r: ['durst'], aus: [] }, phrases: { r: ['langsamer'], aus: [] } };
    const tafel = await ladeDatei(lokal, { start: { r: [...ALTE_START_IDS], aus: ['toilette'] }, phrases: { r: ['hilfe'], aus: [] } });
    expect(tafel?.aus).toContain('toilette');
    const o = ladeOrdnung(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
    expect(o.start).toEqual(lokal.start);
    expect(o.phrases).toEqual(lokal.phrases);
  });

  it('creates nothing from a backup without a board order and leaves the local board as it is', async () => {
    const tafel = await ladeDatei({ tafel: { r: ['hilfe', 'durst'], aus: ['durst'] } }, { arzt: { r: ['a'], aus: [] } });
    expect(tafel).toEqual({ r: ['hilfe', 'durst'], aus: ['durst'] });
  });

  it('keeps locally activated items if the file has no “ein”', () => {
    expect(fuehreStartZusammen({ r: [], aus: [], ein: ['warten'] }, { r: ['durst'], aus: [] })).toEqual({ r: ['durst'], aus: [], ein: ['warten'] });
    expect(fuehreStartZusammen({ r: [], aus: [] }, { r: ['durst'], aus: [], ein: [] })).toEqual({ r: ['durst'], aus: [] });
  });

  it('uses the state from the file for known tiles', async () => {
    const start = await ladeDatei(
      { tafel: { r: ['durst', 'warten'], aus: ['durst'], ein: ['warten'] } },
      { tafel: { r: ['warten', 'durst'], aus: [] } },
    );
    expect(start).toEqual({ r: ['warten', 'durst'], aus: [] });
  });
});

const VERWALTUNG = resolve(process.cwd(), 'dist/de/help/backup/index.html');
const ZURUECKSETZEN = resolve(process.cwd(), 'dist/de/help/reset/index.html');

describe.skipIf(!existsSync(VERWALTUNG) || !existsSync(ZURUECKSETZEN))('Sprechhilfe: back up and reset', () => {
  const eigene = '["Mein Satz"]';
  const ordnung = '{"arzt":{"r":[],"aus":["rezept"]}}';
  let abbruch: AbortController;

  const lade = async () => {
    const dok = new DOMParser().parseFromString(readFileSync(VERWALTUNG, 'utf8'), 'text/html');
    const root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    // Since 15.12.2026, backing up and resetting are on two pages; the client logic works on both parts together.
    const reset = new DOMParser().parseFromString(readFileSync(ZURUECKSETZEN, 'utf8'), 'text/html');
    root.append(document.importNode(reset.querySelector<HTMLElement>('[data-sh-reset]')!, true));
    const texte = dok.getElementById('sh-texte')!;
    document.body.replaceChildren(root);
    if (!document.getElementById('sh-texte')) document.body.append(document.importNode(texte, true));
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_SAETZE, eigene);
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, ordnung);
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_TEMPO, 'langsam');
    abbruch = new AbortController();
    zuruecksetzen(root, abbruch.signal);
    sicherung(root, abbruch.signal);
    const el = (s: string) => root.querySelector<HTMLButtonElement>(s)!;
    await vi.waitFor(() => expect(el('[data-sh-reset-eigenes]').hidden).toBe(false));
    return el;
  };
  const stand = () => [STORAGE_KEYS.SPRECHHILFE_SAETZE, STORAGE_KEYS.SPRECHHILFE_ORDNUNG, STORAGE_KEYS.SPRECHHILFE_TEMPO].map((k) => localStorage.getItem(k));

  afterEach(() => {
    abbruch.abort();
    vi.useRealTimers();
    localStorage.clear();
    document.body.replaceChildren();
  });

  it("offers no general reset and hides deletion when there is nothing of the user's own", async () => {
    const el = await lade();
    expect(document.querySelector('[data-sh-reset-ordnung]')).toBeNull();
    expect(document.querySelector('[data-sh-reset-einstellungen]')).toBeNull();
    expect(el('[data-sh-reset-eigenes]').hidden).toBe(false);
    expect(stand()).toEqual([eigene, ordnung, 'langsam']);
  });

  it('changes nothing on “Behalten” and deletes only after a short lock', async () => {
    const el = await lade();
    el('[data-sh-reset-eigenes]').click();
    el('[data-sh-reset-behalten]').click();
    expect(stand()).toEqual([eigene, ordnung, 'langsam']);
    vi.useFakeTimers({ toFake: ['Date'] });
    el('[data-sh-reset-eigenes]').click();
    el('[data-sh-reset-loeschen]').click();
    expect(stand()).toEqual([eigene, ordnung, 'langsam']);
    vi.setSystemTime(Date.now() + 1000);
    el('[data-sh-reset-loeschen]').click();
    expect(stand()).toEqual([null, ordnung, 'langsam']);
  });

  it('keeps the added bundled tiles when deleting', async () => {
    const el = await lade();
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ start: { r: ['durst'], aus: [], ein: ['ruhe', 's:abc'] } }));
    vi.useFakeTimers({ toFake: ['Date'] });
    el('[data-sh-reset-eigenes]').click();
    vi.setSystemTime(Date.now() + 1000);
    el('[data-sh-reset-loeschen]').click();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)!).start.ein).toEqual(['ruhe']);
  });

  it('also deletes when only one bundled tile text has been changed', async () => {
    const el = await lade();
    localStorage.clear();
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_KACHELN, JSON.stringify({ durst: { w: 'Wasser' } }));
    document.querySelector('[data-sprechhilfe]')!.dispatchEvent(new CustomEvent('sh-meine-neu'));
    await vi.waitFor(() => expect(el('[data-sh-reset-bestand]').textContent).toBe(''));
    expect(el('[data-sh-reset-eigenes]').hidden).toBe(false);
    vi.useFakeTimers({ toFake: ['Date'] });
    el('[data-sh-reset-eigenes]').click();
    vi.setSystemTime(Date.now() + 1000);
    el('[data-sh-reset-loeschen]').click();
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_KACHELN)).toBeNull();
  });

  it.each([
    ['eine beschädigte Datei', '{"art":"sprechhilfe-sich'],
    ['eine alte Sicherung ohne Reihenfolge', JSON.stringify({ art: 'sprechhilfe-sicherung', version: 1, saetze: ['Alter Satz'], fotos: [] })],
  ])('verliert durch %s nichts', async (_, inhalt) => {
    const el = await lade();
    const wahl = document.querySelector<HTMLInputElement>('[data-sh-sicherung-datei]')!;
    Object.defineProperty(wahl, 'files', { value: [{ text: async () => inhalt }] });
    wahl.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(el('[data-sh-sicherung-meldung]').textContent).not.toBe(''));
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_SAETZE)).toContain('Mein Satz');
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)).toBe(ordnung);
  });
});

describe('Personal statements', () => {
  it('takes over the old list order once and adds personal entries without duplicates', () => {
    const ids = initialeAussagen(undefined, true, ['toilette', 'hilfe'], ['hilfe', 'f:foto']);
    expect(ids).toEqual(['toilette', 'hilfe', 'f:foto']);
    expect(initialeAussagen(ids, true, ['hilfe', 'toilette'], [])).toEqual(ids);
  });
  it('distinguishes an empty selection from the initial set', () => {
    expect(initialeAussagen(undefined, false, [], [])).toEqual(STANDARD_PHRASES_IDS);
    const stand = ladeOrdnung(JSON.stringify({ [PHRASES]: { r: [], aus: [] } }));
    expect(initialeAussagen(stand[PHRASES].r, false, [], [])).toEqual([]);
  });
});

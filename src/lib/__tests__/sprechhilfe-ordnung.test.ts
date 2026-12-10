// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ordnen } from '../client/sprechhilfe-ordnen';
import { sicherung } from '../client/sprechhilfe-sicherung';
import { zuruecksetzen } from '../client/sprechhilfe-zuruecksetzen';
import { baueSicherung } from '../sprechhilfe-sicherung';
import { STORAGE_KEYS } from '../constants';
import { sprechhilfe, SPRACHEN } from '../sprechhilfe';
import { kennungVon, ladeOrdnung, migriereStartOrdnung, mischeOrdnung, ordne, ordneStart, satzKennung, schalteAus, verschiebe, ZURUECK_EIGENES, ZURUECK_EINSTELLUNGEN } from '../sprechhilfe-ordnung';

describe('Sprechhilfe: Ordnung der mitgelieferten Sätze', () => {
  it('übersteht kaputte Speicherstände', () => {
    for (const roh of [null, 'kein json', '[]', '3', 'null', '{"arzt":3}', '{"arzt":{"r":"a","aus":{}}}']) expect(ladeOrdnung(roh), String(roh)).toEqual({});
    expect(ladeOrdnung('{"arzt":{"r":["a",3,"","a"]},"amt":null}')).toEqual({ arzt: { r: ['a'], aus: [] } });
  });

  it('lässt entfernte Kennungen still wegfallen', () => {
    const o = ordne(['a', 'b'], { r: ['weg', 'b', 'a'], aus: ['weg', 'a'] });
    expect(o.reihenfolge).toEqual(['b', 'a']);
    expect([...o.aus]).toEqual(['a']);
  });

  it('stellt neue Sätze hinter ihren Vorgänger, ohne Vorgänger ans Ende, immer sichtbar', () => {
    expect(ordne(['a', 'neu', 'b'], { r: ['b', 'a'], aus: [] }).reihenfolge).toEqual(['b', 'a', 'neu']);
    expect(ordne(['a', 'neu', 'b'], { r: ['a', 'b'], aus: [] }).reihenfolge).toEqual(['a', 'neu', 'b']);
    expect(ordne(['neu', 'a', 'b'], { r: ['b', 'a'], aus: [] }).reihenfolge).toEqual(['b', 'a', 'neu']);
    expect(ordne(['a', 'b', 'c'], { r: [], aus: ['b'] }).reihenfolge).toEqual(['a', 'b', 'c']);
    expect(ordne(['a', 'b']).reihenfolge).toEqual(['a', 'b']);
  });

  it('verschiebt um eine Stelle und an den Rändern gar nicht', () => {
    expect(verschiebe(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c']);
    expect(verschiebe(['a', 'b', 'c'], 'a', -1)).toEqual(['a', 'b', 'c']);
    expect(verschiebe(['a', 'b', 'c'], 'c', 1)).toEqual(['a', 'b', 'c']);
  });

  it('stellt auf Start neue feste Kacheln hinter den Vorgänger und neue eigene ans Ende', () => {
    const eintrag = { r: ['b', 's:1', 'a'], aus: ['a', 'weg'] };
    expect(ordneStart(['a', 'neu', 'b'], ['s:1', 's:2'], eintrag)).toEqual({ reihenfolge: ['b', 's:1', 'a', 'neu', 's:2'], aus: new Set(['a']) });
    expect(ordneStart(['a', 'b'], ['s:1']).reihenfolge).toEqual(['a', 'b', 's:1']);
  });

  it('hält gerade fehlenden Kennungen ihren Platz frei', () => {
    expect(mischeOrdnung(['c', 'a'], ['a', 's:weg', 'c'])).toEqual(['c', 'a', 's:weg']);
    expect(satzKennung('Ich heiße Anna.')).toMatch(/^s:[a-z0-9]+$/);
  });

  it('kennt die festen Kacheln auf Start in jeder Sprache unter denselben Kennungen', () => {
    const kennungen = SPRACHEN.map((s) => {
      const datei = resolve(process.cwd(), 'dist', `.${sprechhilfe(s).basis}`, 'index.html');
      if (!existsSync(datei)) return null;
      const dok = new DOMParser().parseFromString(readFileSync(datei, 'utf8'), 'text/html');
      return [...dok.querySelectorAll<HTMLElement>('[data-sh-start] [data-sh-ordnung="start"] > li')].map((li) => li.dataset.shId);
    }).filter(Boolean);
    for (const k of kennungen) expect(k).toEqual(kennungen[0]);
    if (kennungen[0]) expect(new Set(kennungen[0]).size).toBe(22);
  });

  it('migriert alte Startseiten-Einstellungen mit „gespraech“ idempotent und erhält persönliche Positionen', () => {
    // Fall A: Unveränderter Standard (kein start-Eintrag)
    expect(migriereStartOrdnung({})).toEqual({ ordnung: {}, geaendert: false, kachelnGeaendert: false });

    // Fall B1: „gespraech“ war sichtbar -> wird entfernt, 8 neue Kacheln kommen ans Ende, eigene Positionen bleiben
    const sichtbar = migriereStartOrdnung({
      start: { r: ['s:eigen', 'durst', 'gespraech', 'arzt'], aus: ['schmerzen'] },
    }, { gespraech: { w: 'Talk' }, durst: { w: 'Wasser' } });
    expect(sichtbar.geaendert).toBe(true);
    expect(sichtbar.kachelnGeaendert).toBe(true);
    expect(sichtbar.ordnung.start.r.slice(0, 3)).toEqual(['s:eigen', 'durst', 'arzt']);
    expect(sichtbar.ordnung.start.r).toContain('verstehe');
    expect(sichtbar.ordnung.start.r).toContain('thema');
    expect(sichtbar.ordnung.start.r).toContain('wie-sehr');
    expect(sichtbar.ordnung.start.r).not.toContain('gespraech');
    expect(sichtbar.ordnung.start.aus).toEqual(['schmerzen']);

    // Idempotenz: zweiter Lauf ändert nichts mehr
    expect(migriereStartOrdnung(sichtbar.ordnung).geaendert).toBe(false);

    // Fall B2: „gespraech“ war ausgeblendet -> die 8 neuen Kacheln bleiben ebenfalls ausgeblendet
    const ausgeblendet = migriereStartOrdnung({
      start: { r: ['hilfe', 'gespraech'], aus: ['gespraech'] },
    });
    expect(ausgeblendet.ordnung.start.aus).toContain('verstehe');
    expect(ausgeblendet.ordnung.start.aus).toContain('wie-sehr');
    expect(ausgeblendet.ordnung.start.aus).not.toContain('gespraech');
  });

  it('behandelt standardAus-Kacheln in ordneStart() erst nach explizitem Aktivieren über „ein“ als sichtbar', () => {
    const std = ['hilfe', 'durst', 'warten', 'zeigen'];
    const stdAus = ['warten', 'zeigen'];
    const ohneEin = ordneStart(std, ['s:1'], undefined, stdAus);
    expect(ohneEin.reihenfolge).toEqual(['hilfe', 'durst', 's:1', 'warten', 'zeigen']);
    expect([...ohneEin.aus]).toEqual(['warten', 'zeigen']);

    const mitEin = ordneStart(std, ['s:1'], { r: ['hilfe', 'durst', 's:1', 'warten'], aus: [], ein: ['warten'] }, stdAus);
    expect([...mitEin.aus]).toEqual(['zeigen']);
  });

  it('blendet aus und wieder ein', () => {
    const aus = schalteAus({ r: [], aus: [] }, 'a');
    expect(aus.aus).toEqual(['a']);
    expect(schalteAus(aus, 'a').aus).toEqual([]);
  });

  it.each(SPRACHEN)('hat auf jeder Satzseite eindeutige Kennungen, gleich wie im Deutschen (%s)', (sprache) => {
    const seiten = (f: ReturnType<typeof sprechhilfe>) => [
      ...f.situationen.map((s) => [...s.felder, ...s.saetze]),
      f.gespraechshilfe,
      f.esGehtUm,
    ].map((liste) => liste.map((s, i) => kennungVon(s.symbol, i)));
    for (const liste of seiten(sprechhilfe(sprache))) expect(new Set(liste).size, liste.join()).toBe(liste.length);
    expect(seiten(sprechhilfe(sprache))).toEqual(seiten(sprechhilfe('de')));
  });

  it('rührt beim Zurücksetzen von Ordnung und Einstellungen nichts Eigenes an', () => {
    expect(ZURUECK_EINSTELLUNGEN).not.toContain(STORAGE_KEYS.SPRECHHILFE_SAETZE);
    expect(ZURUECK_EINSTELLUNGEN).not.toContain(STORAGE_KEYS.SPRECHHILFE_ORDNUNG);
    expect(ZURUECK_EINSTELLUNGEN).not.toContain(STORAGE_KEYS.SPRECHHILFE_ERSTINFO);
    expect(ZURUECK_EINSTELLUNGEN).not.toContain(STORAGE_KEYS.SPRECHHILFE_EINSTELLUNGEN);
    expect(ZURUECK_EIGENES).toContain(STORAGE_KEYS.SPRECHHILFE_SAETZE);
    expect(ZURUECK_EIGENES).toContain(STORAGE_KEYS.SPRECHHILFE_KARTE);
  });
});

describe.skipIf(!existsSync(resolve(process.cwd(), 'dist/de/doctor/index.html')))('Sprechhilfe: Ordnen im Build', () => {
  const lade = () => {
    const dok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), 'dist/de/doctor/index.html'), 'utf8'), 'text/html');
    const root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.replaceChildren(root);
    return root;
  };
  const folge = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-sh-ordnung] > li')].map((li) => li.dataset.shId!);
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

  it('ordnet vor dem ersten Paint genauso wie ordne()', () => {
    const standard = folge(lade());
    const eintrag = { r: ['weg', ...standard.slice(1).reverse()], aus: [standard[2], 'weg'] };
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ arzt: eintrag }));
    const root = lade();
    vorDemPaint(root);
    const soll = ordne(standard, eintrag);
    expect(folge(root)).toEqual(soll.reihenfolge);
    expect([...root.querySelectorAll<HTMLElement>('[data-sh-ausgeblendet]')].map((li) => li.dataset.shId)).toEqual([...soll.aus]);
  });

  it('verschiebt, blendet aus und speichert bei jedem Tipp', () => {
    const root = lade();
    const standard = folge(root);
    const abbruch = new AbortController();
    ordnen(root, abbruch.signal);
    const knopf = root.querySelector<HTMLButtonElement>('[data-sh-ordnen-knopf]')!;
    knopf.click();
    expect(knopf.getAttribute('aria-pressed')).toBe('true');
    const zeile = (k: string) => root.querySelector<HTMLElement>(`li[data-sh-id="${k}"]`)!;
    expect(zeile(standard[0]).querySelector<HTMLButtonElement>('[data-sh-schritt="-1"]')!.disabled).toBe(true);
    zeile(standard[1]).querySelector<HTMLButtonElement>('[data-sh-schritt="-1"]')!.click();
    expect(folge(root).slice(0, 2)).toEqual([standard[1], standard[0]]);
    zeile(standard[2]).querySelector<HTMLButtonElement>('[data-sh-auge]')!.click();
    const gespeichert = ladeOrdnung(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)).arzt;
    expect(gespeichert.r).toEqual(folge(root));
    expect(gespeichert.aus).toEqual([standard[2]]);
    abbruch.abort();
  });

  it('setzt die Reihenfolge nur dieser Seite zurück', () => {
    const root = lade();
    const standard = folge(root);
    const abbruch = new AbortController();
    ordnen(root, abbruch.signal);
    const reset = root.querySelector<HTMLButtonElement>('[data-sh-ordnen-reset]')!;
    expect(reset.hidden).toBe(true);
    root.querySelector<HTMLButtonElement>('[data-sh-ordnen-knopf]')!.click();
    expect(reset.hidden).toBe(false);
    root.querySelector<HTMLElement>(`li[data-sh-id="${standard[1]}"] [data-sh-schritt="-1"]`)!.click();
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ ...ladeOrdnung(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)), amt: { r: ['x'], aus: [] } }));
    reset.click();
    expect(folge(root)).toEqual(standard);
    const alles = ladeOrdnung(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
    expect(alles.arzt).toBeUndefined();
    expect(alles.amt).toEqual({ r: ['x'], aus: [] });
    abbruch.abort();
  });

  it('lässt den letzten sichtbaren Satz nicht ausblenden', () => {
    const root = lade();
    const abbruch = new AbortController();
    ordnen(root, abbruch.signal);
    root.querySelector<HTMLButtonElement>('[data-sh-ordnen-knopf]')!.click();
    const augen = [...root.querySelectorAll<HTMLButtonElement>('[data-sh-auge]')];
    augen.forEach((auge) => auge.click());
    expect(root.querySelectorAll('li[data-sh-ausgeblendet]')).toHaveLength(augen.length - 1);
    expect(augen.at(-1)!.disabled).toBe(true);
    abbruch.abort();
  });
});

describe('Sprechhilfe: Sicherung laden', () => {
  afterEach(() => {
    localStorage.clear();
    document.body.replaceChildren();
  });

  it('überschreibt die Ordnung nur für Seiten, die in der Datei stehen', async () => {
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
});

const VERWALTUNG = resolve(process.cwd(), 'dist/de/help/backup/index.html');

describe.skipIf(!existsSync(VERWALTUNG))('Sprechhilfe: Sichern und zurücksetzen', () => {
  const eigene = '["Mein Satz"]';
  const ordnung = '{"arzt":{"r":[],"aus":["rezept"]}}';
  let abbruch: AbortController;

  const lade = async () => {
    const dok = new DOMParser().parseFromString(readFileSync(VERWALTUNG, 'utf8'), 'text/html');
    const root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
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

  it('bietet auf der Sicherungsseite keinen allgemeinen Reset mehr an und blendet Löschen ohne Eigenes aus', async () => {
    const el = await lade();
    expect(document.querySelector('[data-sh-reset-ordnung]')).toBeNull();
    expect(document.querySelector('[data-sh-reset-einstellungen]')).toBeNull();
    expect(el('[data-sh-reset-eigenes]').hidden).toBe(false);
    expect(stand()).toEqual([eigene, ordnung, 'langsam']);
  });

  it('ändert bei „Behalten“ nichts und löscht erst nach einer kurzen Sperre', async () => {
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

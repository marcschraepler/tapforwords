// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { kachelRaster } from '../client/sprechhilfe-kacheln';
import { kachelgroesseWahl, leseGroesse } from '../client/sprechhilfe-kachelgroesse';
import { STORAGE_KEYS } from '../constants';
import { sprechhilfe } from '../sprechhilfe';
import { jeSeite, pruefeGroesse } from '../sprechhilfe-kachelgroesse';
import { baueSicherung, leseSicherung } from '../sprechhilfe-sicherung';
import { offlineSeiten } from '../sprechhilfe-worker';
import { saubererPfad } from '../umami-track';
import { bildeSeiten } from '../sprechhilfe-tafel';

vi.mock('../client/turnstile', () => ({ botSchutz: () => async () => {} }));

const f = sprechhilfe('de');
const seite = (pfad: string) => resolve(process.cwd(), `dist${pfad}index.html`);
const lade = (pfad: string) => {
  const dok = new DOMParser().parseFromString(readFileSync(seite(pfad), 'utf8'), 'text/html');
  return document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
};

describe('Kachelgröße: Werte', () => {
  it('kennt nur drei Stufen und fällt sonst auf Standard', () => {
    for (const roh of [null, undefined, '', 'riesig', 3, {}]) expect(pruefeGroesse(roh)).toBe('standard');
    expect([pruefeGroesse('gross'), pruefeGroesse('sehr-gross')]).toEqual(['gross', 'sehr-gross']);
    expect([jeSeite('standard'), jeSeite('gross'), jeSeite('sehr-gross'), jeSeite('x')]).toEqual([6, 4, 2, 6]);
  });

  it('teilt dieselbe Reihenfolge in 3, 5 und 9 Seiten', () => {
    const ids = Array.from({ length: 18 }, (_, i) => `k${i}`);
    const aus = (je: number) => bildeSeiten(ids, () => false, je, { r: ids, aus: [], fest: true });
    expect([aus(6).length, aus(4).length, aus(2).length]).toEqual([3, 5, 9]);
    for (const je of [6, 4, 2]) expect(aus(je).flat()).toEqual(ids);
  });
});

describe('Kachelgröße: Sicherung', () => {
  it('schreibt die Größe nur, wenn sie nicht Standard ist, und liest sie zurück', () => {
    expect(baueSicherung([], []).groesse).toBeUndefined();
    expect(baueSicherung([], [], {}, new Date(), undefined, {}, undefined, 'standard')).not.toHaveProperty('groesse');
    const datei = JSON.stringify(baueSicherung(['Hallo.'], [], {}, new Date(), undefined, {}, undefined, 'sehr-gross'));
    expect(leseSicherung(datei)!.groesse).toBe('sehr-gross');
  });

  it('ignoriert eine fehlende oder ungültige Größe', () => {
    const roh = JSON.parse(JSON.stringify(baueSicherung(['Hallo.'], [])));
    expect(leseSicherung(JSON.stringify(roh))!.groesse).toBeUndefined();
    expect(leseSicherung(JSON.stringify({ ...roh, groesse: 'riesig' }))!.groesse).toBeUndefined();
    expect(leseSicherung(JSON.stringify({ ...roh, groesse: 'standard' }))!.groesse).toBeUndefined();
  });
});

describe.skipIf(!existsSync(seite(f.pfade.kachelgroesse)))('Kachelgröße: Auswahlseite', () => {
  let root: HTMLElement;
  let ab: AbortController;
  const wahl = (w: string) => root.querySelector<HTMLElement>(`[data-sh-groesse-wahl="${w}"]`)!;
  const gewaehlt = () => [...root.querySelectorAll('[data-sh-groesse-wahl]')].filter((k) => k.getAttribute('aria-checked') === 'true').map((k) => (k as HTMLElement).dataset.shGroesseWahl);

  beforeEach(() => {
    localStorage.clear();
  });
  afterEach(() => {
    ab?.abort();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });
  const starte = () => {
    root = lade(f.pfade.kachelgroesse);
    document.body.append(root);
    ab = new AbortController();
    kachelgroesseWahl(root, ab.signal);
  };

  it('markiert Standard, speichert die Wahl und entfernt den Schlüssel bei Standard', () => {
    starte();
    expect(gewaehlt()).toEqual(['standard']);
    wahl('gross').click();
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE)).toBe('gross');
    expect(gewaehlt()).toEqual(['gross']);
    wahl('standard').click();
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE)).toBeNull();
    expect(leseGroesse()).toBe('standard');
  });

  it('zeigt den gespeicherten Wert beim Öffnen', () => {
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE, 'sehr-gross');
    starte();
    expect(gewaehlt()).toEqual(['sehr-gross']);
  });

  it('lässt die alte Stufe markiert und meldet es, wenn das Speichern scheitert', () => {
    starte();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('voll', 'QuotaExceededError');
    });
    wahl('gross').click();
    expect(gewaehlt()).toEqual(['standard']);
    expect(root.querySelector('[data-sh-groesse-fehler]')!.textContent).toBe(f.client.speichernGesperrt);
  });

  it('beschreibt jede Stufe mit der Zahl der Kacheln je Seite', () => {
    starte();
    const texte = [...root.querySelectorAll('.sh-groesse-je')].map((e) => e.textContent);
    expect(texte).toEqual([f.tafelwerkzeuge.jeSeite.replace('{n}', '6'), f.tafelwerkzeuge.jeSeite.replace('{n}', '4'), f.tafelwerkzeuge.jeSeite.replace('{n}', '2')]);
  });
});

describe.skipIf(!existsSync(seite(f.pfade.tafel)))('Kachelgröße: Tafel', () => {
  let root: HTMLElement;
  let ab: AbortController;
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => {
    ab?.abort();
    document.body.innerHTML = '';
  });
  const starte = () => {
    root = lade(f.pfade.tafel);
    document.body.append(root);
    ab = new AbortController();
    const raster = root.querySelector<HTMLElement>('[data-sh-start] [data-sh-kacheln]')!;
    // Das Inline-Skript läuft in jsdom nicht; es setzt dieses Attribut vor dem ersten Paint.
    const g = localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE);
    if (g === 'gross' || g === 'sehr-gross') raster.dataset.shGroesse = g;
    kachelRaster(root, ab.signal);
    return raster;
  };
  const sichtbar = (raster: HTMLElement) => [...raster.querySelectorAll(':scope > li')].filter((li) => !li.hasAttribute('data-sh-ausgeblendet') && !li.hasAttribute('data-sh-aus')).length;

  it.each([
    ['standard', 6, 'true'],
    ['gross', 4, 'false'],
    ['sehr-gross', 2, 'false'],
  ])('%s zeigt %i Kacheln je Seite; „Anfang“ nur bei den größeren Stufen', (groesse, je, ohneAnfang) => {
    if (groesse !== 'standard') localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE, groesse);
    const raster = starte();
    expect(sichtbar(raster)).toBe(je);
    const anfang = root.querySelector<HTMLElement>('[data-sh-anfang]')!;
    expect(anfang.hidden).toBe(ohneAnfang === 'true');
    if (groesse !== 'standard') expect(anfang.getAttribute('aria-disabled')).toBe('true');
  });

  it('„Anfang“ führt von einer späteren Seite auf Seite 1 zurück', () => {
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE, 'sehr-gross');
    const raster = starte();
    const anfang = root.querySelector<HTMLElement>('[data-sh-anfang]')!;
    for (let i = 0; i < 3; i++) root.querySelector<HTMLElement>('[data-sh-seite="1"]')!.click();
    expect(raster.dataset.shSeitennr).toBe('3');
    expect(anfang.getAttribute('aria-disabled')).toBe('false');
    anfang.click();
    expect(raster.dataset.shSeitennr).toBe('0');
    expect(anfang.getAttribute('aria-disabled')).toBe('true');
  });
});

describe.skipIf(!existsSync(seite(f.pfade.tafel)))('Kachelgröße: Inline-Skript im Raster', () => {
  afterEach(() => {
    localStorage.clear();
    document.body.innerHTML = '';
  });
  const lauf = () => {
    const dok = new DOMParser().parseFromString(readFileSync(seite(f.pfade.tafel), 'utf8'), 'text/html');
    const ul = dok.querySelector<HTMLElement>('[data-sh-start] [data-sh-kacheln]')!;
    const code = (ul.nextElementSibling as HTMLScriptElement).textContent!;
    document.body.append(ul);
    new Function('document', code)({ currentScript: { previousElementSibling: ul } });
    return ul;
  };
  it.each([
    ['gross', 'gross'],
    ['sehr-gross', 'sehr-gross'],
    ['standard', undefined],
    ['riesig', undefined],
    [null, undefined],
  ])('Wert %s ergibt data-sh-groesse=%s', (wert, erwartet) => {
    if (wert !== null) localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE, wert);
    expect(lauf().dataset.shGroesse).toBe(erwartet);
  });
});

describe('Kachelgröße: Registrierung der Seiten', () => {
  it('nimmt die Seiten in den Offline-Cache und in die Seitenstatistik auf', () => {
    for (const sprache of ['de', 'en'] as const) {
      const pfade = sprechhilfe(sprache).pfade;
      expect(offlineSeiten(sprache)).toEqual(expect.arrayContaining([pfade.tafelEinstellungen, pfade.kachelgroesse]));
    }
    expect(saubererPfad('/help/board/')).toBe('/help/board/');
    expect(saubererPfad('/de/help/tile-size/')).toBe('/de/help/tile-size/');
    expect(saubererPfad('/help/unbekannt/')).toBeNull();
  });
});

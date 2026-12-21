// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { kachelRaster } from '../client/sprechhilfe-kacheln';
import { leseGroesse, speichereGroesse } from '../client/sprechhilfe-kachelgroesse';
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

describe('Tile size: values', () => {
  it('knows only three levels and otherwise falls back to standard', () => {
    for (const roh of [null, undefined, '', 'riesig', 3, {}]) expect(pruefeGroesse(roh)).toBe('standard');
    expect([pruefeGroesse('gross'), pruefeGroesse('sehr-gross')]).toEqual(['gross', 'sehr-gross']);
    expect([jeSeite('standard'), jeSeite('gross'), jeSeite('sehr-gross'), jeSeite('x')]).toEqual([6, 4, 2, 6]);
  });

  it('splits the same order into 3, 5 and 9 pages', () => {
    const ids = Array.from({ length: 18 }, (_, i) => `k${i}`);
    const aus = (je: number) => bildeSeiten(ids, je);
    expect([aus(6).length, aus(4).length, aus(2).length]).toEqual([3, 5, 9]);
    for (const je of [6, 4, 2]) expect(aus(je).flat()).toEqual(ids);
  });
});

describe('Tile size: backup', () => {
  it('writes the size only if it is not standard, and reads it back', () => {
    expect(baueSicherung([], []).groesse).toBeUndefined();
    expect(baueSicherung([], [], {}, new Date(), undefined, {}, undefined, 'standard')).not.toHaveProperty('groesse');
    const datei = JSON.stringify(baueSicherung(['Hallo.'], [], {}, new Date(), undefined, {}, undefined, 'sehr-gross'));
    expect(leseSicherung(datei)!.groesse).toBe('sehr-gross');
  });

  it('ignores a missing or invalid size', () => {
    const roh = JSON.parse(JSON.stringify(baueSicherung(['Hallo.'], [])));
    expect(leseSicherung(JSON.stringify(roh))!.groesse).toBeUndefined();
    expect(leseSicherung(JSON.stringify({ ...roh, groesse: 'riesig' }))!.groesse).toBeUndefined();
    expect(leseSicherung(JSON.stringify({ ...roh, groesse: 'standard' }))!.groesse).toBeUndefined();
  });
});

describe('Tile size: saving', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('saves the choice and removes the key for standard', () => {
    expect(leseGroesse()).toBe('standard');
    expect(speichereGroesse('gross')).toBe(true);
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE)).toBe('gross');
    expect(speichereGroesse('standard')).toBe(true);
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE)).toBeNull();
  });

  it('reports if saving fails, and keeps the old level', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(speichereGroesse('gross')).toBe(false);
    expect(leseGroesse()).toBe('standard');
  });
});

describe.skipIf(!existsSync(seite(f.pfade.tafel)))('Tile size: board', () => {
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
    // The inline script does not run in jsdom; it sets this attribute before the first paint.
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
  ])('%s zeigt %i Kacheln je Seite; das Haus zur ersten Seite steht in jeder Stufe', (groesse, je) => {
    if (groesse !== 'standard') localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE, groesse);
    const raster = starte();
    expect(sichtbar(raster)).toBe(je);
    const anfang = root.querySelector<HTMLElement>('[data-sh-anfang]')!;
    expect(anfang.hidden).toBe(false);
    expect(anfang.getAttribute('aria-disabled')).toBe('true');
    expect(anfang.getAttribute('aria-label')).toBe(sprechhilfe('de').tafelwerkzeuge.anfang);
  });

  it.each([
    [1, 'gross', '1'],
    [1, 'sehr-gross', '3'],
    [2, 'sehr-gross', '6'],
    [0, 'gross', '0'],
  ])('zeigt nach dem Größenwechsel von Seite %i auf %s dieselbe Stelle der Tafel', (weiter, groesse, erwartet) => {
    const raster = starte();
    for (let i = 0; i < weiter; i++) root.querySelector<HTMLElement>('[data-sh-seite="1"]')!.click();
    raster.dataset.shGroesse = groesse;
    root.dispatchEvent(new Event('sh-groesse'));
    expect(sichtbar(raster)).toBe(jeSeite(groesse));
    expect(raster.dataset.shSeitennr).toBe(erwartet);
    expect(root.querySelector<HTMLElement>('[data-sh-anfang]')!.hidden).toBe(false);
    delete raster.dataset.shGroesse;
    root.dispatchEvent(new Event('sh-groesse'));
    expect(sichtbar(raster)).toBe(6);
    expect(root.querySelector<HTMLElement>('[data-sh-anfang]')!.hidden).toBe(false);
  });

  it('the house leads from a later page back to page 1', () => {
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

describe.skipIf(!existsSync(seite(f.pfade.tafel)))('Tile size: inline script in the grid', () => {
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

describe('Tile size: registration of the pages', () => {
  it('includes the print page in the offline cache and the page statistics', () => {
    for (const sprache of ['de', 'en'] as const) {
      const pfade = sprechhilfe(sprache).pfade;
      expect(offlineSeiten(sprache)).toContain(pfade.tafelDrucken);
    }
    expect(saubererPfad('/de/help/print-board/')).toBe('/de/help/print-board/');
    expect(saubererPfad('/help/unbekannt/')).toBeNull();
  });
});

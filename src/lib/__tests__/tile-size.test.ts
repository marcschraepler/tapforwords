// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tileGrid } from '../client/tiles';
import { readSize, saveSize } from '../client/tile-size';
import { STORAGE_KEYS } from '../constants';
import { appContent } from '../app';
import { perPage, checkSize } from '../tile-size';
import { buildBackup, readBackup } from '../backup';
import { offlinePages } from '../worker';
import { cleanPath } from '../umami-track';
import { buildPages } from '../board';

vi.mock('../client/turnstile', () => ({ botProtection: () => async () => {} }));

const f = appContent('de');
const page = (path: string) => resolve(process.cwd(), `dist${path}index.html`);
const load = (path: string) => {
  const dok = new DOMParser().parseFromString(readFileSync(page(path), 'utf8'), 'text/html');
  return document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
};

describe('Tile size: values', () => {
  it('knows only three levels and otherwise falls back to standard', () => {
    for (const raw of [null, undefined, '', 'riesig', 3, {}]) expect(checkSize(raw)).toBe('standard');
    expect([checkSize('gross'), checkSize('sehr-gross')]).toEqual(['gross', 'sehr-gross']);
    expect([perPage('standard'), perPage('gross'), perPage('sehr-gross'), perPage('x')]).toEqual([6, 4, 2, 6]);
  });

  it('splits the same order into 3, 5 and 9 pages', () => {
    const ids = Array.from({ length: 18 }, (_, i) => `k${i}`);
    const off = (per: number) => buildPages(ids, per);
    expect([off(6).length, off(4).length, off(2).length]).toEqual([3, 5, 9]);
    for (const per of [6, 4, 2]) expect(off(per).flat()).toEqual(ids);
  });
});

describe('Tile size: backup', () => {
  it('writes the size only if it is not standard, and reads it back', () => {
    expect(buildBackup([], []).groesse).toBeUndefined();
    expect(buildBackup([], [], {}, new Date(), undefined, {}, undefined, 'standard')).not.toHaveProperty('groesse');
    const file = JSON.stringify(buildBackup(['Hallo.'], [], {}, new Date(), undefined, {}, undefined, 'sehr-gross'));
    expect(readBackup(file)!.groesse).toBe('sehr-gross');
  });

  it('ignores a missing or invalid size', () => {
    const raw = JSON.parse(JSON.stringify(buildBackup(['Hallo.'], [])));
    expect(readBackup(JSON.stringify(raw))!.groesse).toBeUndefined();
    expect(readBackup(JSON.stringify({ ...raw, groesse: 'riesig' }))!.groesse).toBeUndefined();
    expect(readBackup(JSON.stringify({ ...raw, groesse: 'standard' }))!.groesse).toBeUndefined();
  });
});

describe('Tile size: saving', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('saves the choice and removes the key for standard', () => {
    expect(readSize()).toBe('standard');
    expect(saveSize('gross')).toBe(true);
    expect(localStorage.getItem(STORAGE_KEYS.TILE_SIZE)).toBe('gross');
    expect(saveSize('standard')).toBe(true);
    expect(localStorage.getItem(STORAGE_KEYS.TILE_SIZE)).toBeNull();
  });

  it('reports if saving fails, and keeps the old level', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(saveSize('gross')).toBe(false);
    expect(readSize()).toBe('standard');
  });
});

describe.skipIf(!existsSync(page(f.pfade.tafel)))('Tile size: board', () => {
  let root: HTMLElement;
  let from: AbortController;
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => {
    from?.abort();
    document.body.innerHTML = '';
  });
  const mountStart = () => {
    root = load(f.pfade.tafel);
    document.body.append(root);
    from = new AbortController();
    const grid = root.querySelector<HTMLElement>('[data-sh-start] [data-sh-kacheln]')!;
    // The inline script does not run in jsdom; it sets this attribute before the first paint.
    const g = localStorage.getItem(STORAGE_KEYS.TILE_SIZE);
    if (g === 'gross' || g === 'sehr-gross') grid.dataset.shGroesse = g;
    tileGrid(root, from.signal);
    return grid;
  };
  const visible = (grid: HTMLElement) => [...grid.querySelectorAll(':scope > li')].filter((li) => !li.hasAttribute('data-sh-ausgeblendet') && !li.hasAttribute('data-sh-aus')).length;

  it.each([
    ['standard', 6, 'true'],
    ['gross', 4, 'false'],
    ['sehr-gross', 2, 'false'],
  ])('%s zeigt %i Kacheln je Seite; „Erste Seite“ steht in jeder Stufe', (size, per) => {
    if (size !== 'standard') localStorage.setItem(STORAGE_KEYS.TILE_SIZE, size);
    const grid = mountStart();
    expect(visible(grid)).toBe(per);
    const start = root.querySelector<HTMLElement>('[data-sh-anfang]')!;
    expect(start.hidden).toBe(false);
    expect(start.getAttribute('aria-disabled')).toBe('true');
    expect(start.getAttribute('aria-label')).toBe(appContent('de').boardTools.start);
  });

  it.each([
    [1, 'gross', '1'],
    [1, 'sehr-gross', '3'],
    [2, 'sehr-gross', '6'],
    [0, 'gross', '0'],
  ])('zeigt nach dem Größenwechsel von Seite %i auf %s dieselbe Stelle der Tafel', (next, size, expected) => {
    const grid = mountStart();
    for (let i = 0; i < next; i++) root.querySelector<HTMLElement>('[data-sh-seite="1"]')!.click();
    grid.dataset.shGroesse = size;
    root.dispatchEvent(new Event('sh-groesse'));
    expect(visible(grid)).toBe(perPage(size));
    expect(grid.dataset.shSeitennr).toBe(expected);
    expect(root.querySelector<HTMLElement>('[data-sh-anfang]')!.hidden).toBe(false);
    delete grid.dataset.shGroesse;
    root.dispatchEvent(new Event('sh-groesse'));
    expect(visible(grid)).toBe(6);
    expect(root.querySelector<HTMLElement>('[data-sh-anfang]')!.hidden).toBe(false);
  });

  it('“Erste Seite” leads from a later page back to page 1', () => {
    localStorage.setItem(STORAGE_KEYS.TILE_SIZE, 'sehr-gross');
    const grid = mountStart();
    const start = root.querySelector<HTMLElement>('[data-sh-anfang]')!;
    for (let i = 0; i < 3; i++) root.querySelector<HTMLElement>('[data-sh-seite="1"]')!.click();
    expect(grid.dataset.shSeitennr).toBe('3');
    expect(start.getAttribute('aria-disabled')).toBe('false');
    start.click();
    expect(grid.dataset.shSeitennr).toBe('0');
    expect(start.getAttribute('aria-disabled')).toBe('true');
  });
});

describe.skipIf(!existsSync(page(f.pfade.tafel)))('Tile size: inline script in the grid', () => {
  afterEach(() => {
    localStorage.clear();
    document.body.innerHTML = '';
  });
  const run = () => {
    const dok = new DOMParser().parseFromString(readFileSync(page(f.pfade.tafel), 'utf8'), 'text/html');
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
  ])('Wert %s ergibt data-sh-groesse=%s', (value, expected) => {
    if (value !== null) localStorage.setItem(STORAGE_KEYS.TILE_SIZE, value);
    expect(run().dataset.shGroesse).toBe(expected);
  });
});

describe('Tile size: registration of the pages', () => {
  it('includes the print page in the offline cache and the page statistics', () => {
    for (const language of ['de', 'en'] as const) {
      const paths = appContent(language).pfade;
      expect(offlinePages(language)).toContain(paths.tafelDrucken);
    }
    expect(cleanPath('/de/help/print-board/')).toBe('/de/help/print-board/');
    expect(cleanPath('/help/unbekannt/')).toBeNull();
  });
});

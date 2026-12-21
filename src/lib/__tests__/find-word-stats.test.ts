// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { writePage } from '../client/write';
import { speak } from '../client/speak';
import { appContent } from '../app';
import { trackUmami } from '../umami-track';

vi.mock('../client/speak', () => ({
  SPEAK_EVENT: 'sprechhilfe-sprechen',
  SOUND_ERROR_EVENT: 'sprechhilfe-tonfehler',
  speak: vi.fn(() => true),
  speaksCurrent: vi.fn(() => false),
  stop: vi.fn(),
}));
vi.mock('../umami-track', async (original) => ({ ...(await original<typeof import('../umami-track')>()), trackUmami: vi.fn() }));

const f = appContent('de');
const pageWrite = resolve(process.cwd(), 'dist', `${f.pfade.schreiben.slice(1)}index.html`);

/** Separate file because the search counter lives in the module and counts the first search per loaded app. */
describe.skipIf(!existsSync(pageWrite))('Wort finden: Statistik', () => {
  let root: HTMLElement;
  let abort: AbortController;
  let opened: ReturnType<typeof vi.fn>;
  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const start = (hash = '') => {
    history.replaceState(null, '', `${location.pathname}${hash}`);
    const dok = new DOMParser().parseFromString(readFileSync(pageWrite, 'utf8'), 'text/html');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    abort = new AbortController();
    writePage(root, abort.signal, () => {});
  };
  const end = () => {
    abort.abort();
    document.body.innerHTML = '';
  };
  const write = (text: string) => {
    const field = q<HTMLTextAreaElement>('[data-sh-wort-feld]');
    field.value = text;
    field.dispatchEvent(new Event('input'));
  };
  const calls = () => vi.mocked(trackUmami).mock.calls;
  const only = (name: string) => calls().filter((a) => a[0] === name).map((a) => (a as unknown[])[1]);

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.mocked(trackUmami).mockClear();
    opened = vi.fn(() => null);
    vi.stubGlobal('open', opened);
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  });
  afterEach(() => {
    end();
    history.replaceState(null, '', location.pathname);
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('counts searches per loaded app roughly as 1, 2 and 3plus', () => {
    start('#wort-finden');
    for (let i = 0; i < 4; i++) {
      write('Damit macht man Haare trocken.');
      q('[data-sh-wort-los]').click();
    }
    expect(opened).toHaveBeenCalledTimes(4);
    expect(only('sprechhilfe-wort-suche')).toEqual([
      { anzahl: '1', ziel: 'anbieter', app: false },
      { anzahl: '2', ziel: 'anbieter', app: false },
      { anzahl: '3plus', ziel: 'anbieter', app: false },
      { anzahl: '3plus', ziel: 'anbieter', app: false },
    ]);
  });

  it('reports whether „Wort finden“ was opened via „Schreiben“ or via a link', () => {
    start();
    q('[data-sh-modus="wort-finden"]').click();
    expect(only('sprechhilfe-wort-offen')).toEqual([{ weg: 'schreiben', app: false }]);
    end();
    vi.mocked(trackUmami).mockClear();
    start('#wort-finden');
    expect(only('sprechhilfe-wort-offen')).toEqual([{ weg: 'link', app: false }]);
  });

  it('reports the return link only as valid or invalid and opens nothing', () => {
    start('#wort=F%C3%B6hn');
    expect(only('sprechhilfe-wort-zurueck')).toEqual([{ ergebnis: 'gueltig', app: false }]);
    expect(only('sprechhilfe-wort-offen')).toEqual([]);
    end();
    vi.mocked(trackUmami).mockClear();
    start('#wort=%3Cb%3E');
    expect(only('sprechhilfe-wort-zurueck')).toEqual([{ ergebnis: 'ungueltig', app: false }]);
  });

  it('reports reading aloud and saving, but no reading aloud without sound', () => {
    start('#wort=F%C3%B6hn');
    vi.mocked(speak).mockReturnValueOnce(false);
    q('[data-sh-wort-vorlesen]').click();
    expect(only('sprechhilfe-wort-genutzt')).toEqual([]);
    q('[data-sh-wort-vorlesen]').click();
    q('[data-sh-wort-sichern]').click();
    expect(only('sprechhilfe-wort-genutzt')).toEqual([{ art: 'vorgelesen', app: false }, { art: 'gespeichert', app: false }]);
  });

  it('reports empty description, missing network and blocked window without a search', () => {
    start('#wort-finden');
    write('');
    q('[data-sh-wort-los]').click();
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    write('Damit macht man Haare trocken.');
    q('[data-sh-wort-los]').click();
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    vi.stubGlobal('open', () => {
      throw new Error('blockiert');
    });
    q('[data-sh-wort-los]').click();
    expect(only('sprechhilfe-wort-fehler')).toEqual([{ grund: 'leer' }, { grund: 'offline' }, { grund: 'fenster' }]);
    expect(only('sprechhilfe-wort-suche')).toEqual([]);
  });

  it('passes neither description nor found word to the statistics', () => {
    start('#wort-finden');
    write('Damit macht man Haare trocken.');
    q('[data-sh-wort-los]').click();
    end();
    start('#wort=F%C3%B6hn');
    q('[data-sh-wort-vorlesen]').click();
    q('[data-sh-wort-sichern]').click();
    expect(calls().length).toBeGreaterThan(0);
    const everything = JSON.stringify(calls());
    expect(everything).not.toMatch(/Föhn|Haare|trocken/);
  });
});

// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { schreibseite } from '../client/sprechhilfe-schreiben';
import { sprich } from '../client/sprechhilfe-sprechen';
import { sprechhilfe } from '../sprechhilfe';
import { trackUmami } from '../umami-track';

vi.mock('../client/sprechhilfe-sprechen', () => ({
  SPRECHEN_EREIGNIS: 'sprechhilfe-sprechen',
  TONFEHLER_EREIGNIS: 'sprechhilfe-tonfehler',
  sprich: vi.fn(() => true),
  sprichtGerade: vi.fn(() => false),
  stoppe: vi.fn(),
}));
vi.mock('../umami-track', async (original) => ({ ...(await original<typeof import('../umami-track')>()), trackUmami: vi.fn() }));

const f = sprechhilfe('de');
const seiteSchreiben = resolve(process.cwd(), 'dist', `${f.pfade.schreiben.slice(1)}index.html`);

/** Eigene Datei, weil der Suchzähler im Modul lebt und die erste Suche je geladener App zählt. */
describe.skipIf(!existsSync(seiteSchreiben))('Wort finden: Statistik', () => {
  let root: HTMLElement;
  let abbruch: AbortController;
  let geoeffnet: ReturnType<typeof vi.fn>;
  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const starte = (hash = '') => {
    history.replaceState(null, '', `${location.pathname}${hash}`);
    const dok = new DOMParser().parseFromString(readFileSync(seiteSchreiben, 'utf8'), 'text/html');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    abbruch = new AbortController();
    schreibseite(root, abbruch.signal, () => {});
  };
  const beende = () => {
    abbruch.abort();
    document.body.innerHTML = '';
  };
  const schreibe = (text: string) => {
    const feld = q<HTMLTextAreaElement>('[data-sh-wort-feld]');
    feld.value = text;
    feld.dispatchEvent(new Event('input'));
  };
  const aufrufe = () => vi.mocked(trackUmami).mock.calls;
  const nur = (name: string) => aufrufe().filter((a) => a[0] === name).map((a) => (a as unknown[])[1]);

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.mocked(trackUmami).mockClear();
    geoeffnet = vi.fn(() => null);
    vi.stubGlobal('open', geoeffnet);
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  });
  afterEach(() => {
    beende();
    history.replaceState(null, '', location.pathname);
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('zählt Suchen je geladener App grob als 1, 2 und 3plus', () => {
    starte('#wort-finden');
    for (let i = 0; i < 4; i++) {
      schreibe('Damit macht man Haare trocken.');
      q('[data-sh-wort-los]').click();
    }
    expect(geoeffnet).toHaveBeenCalledTimes(4);
    expect(nur('sprechhilfe-wort-suche')).toEqual([
      { anzahl: '1', ziel: 'anbieter', app: false },
      { anzahl: '2', ziel: 'anbieter', app: false },
      { anzahl: '3plus', ziel: 'anbieter', app: false },
      { anzahl: '3plus', ziel: 'anbieter', app: false },
    ]);
  });

  it('meldet, ob „Wort finden“ über „Schreiben“ oder über einen Link geöffnet wurde', () => {
    starte();
    q('[data-sh-modus="wort-finden"]').click();
    expect(nur('sprechhilfe-wort-offen')).toEqual([{ weg: 'schreiben', app: false }]);
    beende();
    vi.mocked(trackUmami).mockClear();
    starte('#wort-finden');
    expect(nur('sprechhilfe-wort-offen')).toEqual([{ weg: 'link', app: false }]);
  });

  it('meldet den Rücklink nur als gültig oder ungültig und öffnet nichts', () => {
    starte('#wort=F%C3%B6hn');
    expect(nur('sprechhilfe-wort-zurueck')).toEqual([{ ergebnis: 'gueltig', app: false }]);
    expect(nur('sprechhilfe-wort-offen')).toEqual([]);
    beende();
    vi.mocked(trackUmami).mockClear();
    starte('#wort=%3Cb%3E');
    expect(nur('sprechhilfe-wort-zurueck')).toEqual([{ ergebnis: 'ungueltig', app: false }]);
  });

  it('meldet Vorlesen und Speichern, aber kein Vorlesen ohne Ton', () => {
    starte('#wort=F%C3%B6hn');
    vi.mocked(sprich).mockReturnValueOnce(false);
    q('[data-sh-wort-vorlesen]').click();
    expect(nur('sprechhilfe-wort-genutzt')).toEqual([]);
    q('[data-sh-wort-vorlesen]').click();
    q('[data-sh-wort-sichern]').click();
    expect(nur('sprechhilfe-wort-genutzt')).toEqual([{ art: 'vorgelesen', app: false }, { art: 'gespeichert', app: false }]);
  });

  it('meldet leere Beschreibung, fehlendes Netz und blockiertes Fenster ohne Suche', () => {
    starte('#wort-finden');
    schreibe('');
    q('[data-sh-wort-los]').click();
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    schreibe('Damit macht man Haare trocken.');
    q('[data-sh-wort-los]').click();
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    vi.stubGlobal('open', () => {
      throw new Error('blockiert');
    });
    q('[data-sh-wort-los]').click();
    expect(nur('sprechhilfe-wort-fehler')).toEqual([{ grund: 'leer' }, { grund: 'offline' }, { grund: 'fenster' }]);
    expect(nur('sprechhilfe-wort-suche')).toEqual([]);
  });

  it('gibt weder Beschreibung noch gefundenes Wort an die Statistik', () => {
    starte('#wort-finden');
    schreibe('Damit macht man Haare trocken.');
    q('[data-sh-wort-los]').click();
    beende();
    starte('#wort=F%C3%B6hn');
    q('[data-sh-wort-vorlesen]').click();
    q('[data-sh-wort-sichern]').click();
    expect(aufrufe().length).toBeGreaterThan(0);
    const alles = JSON.stringify(aufrufe());
    expect(alles).not.toMatch(/Föhn|Haare|trocken/);
  });
});

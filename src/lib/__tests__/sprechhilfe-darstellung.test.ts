// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { darstellungWahl, leseDarstellung, setzeDarstellung } from '../client/sprechhilfe-darstellung';
import { STORAGE_KEYS } from '../constants';
import { sprechhilfe, SPRACHEN } from '../sprechhilfe';
import { DARSTELLUNG_SKRIPT, DARSTELLUNGEN, LEISTE_DUNKEL, pruefeDarstellung } from '../sprechhilfe-darstellung';
import { DARSTELLUNG_TEXTE } from '../sprechhilfe-darstellung-texte';
import { ZURUECK_EINSTELLUNGEN } from '../sprechhilfe-ordnung';
import { baueSicherung, leseSicherung } from '../sprechhilfe-sicherung';
import { offlineSeiten } from '../sprechhilfe-worker';
import { saubererPfad } from '../umami-track';

const KEY = STORAGE_KEYS.SPRECHHILFE_DARSTELLUNG;
const datei = (pfad: string) => resolve(process.cwd(), `dist${pfad}index.html`);
const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');

/** Nachgebaute Medienabfragen: `system` ist das dunkle Gerät, `rechner` der Handyrahmen am Bildschirm. */
const medien = { system: false, rechner: false };
const horcher: (() => void)[] = [];
let ab: AbortController;

function starte(app = true): void {
  document.head.innerHTML = `<meta name="theme-color" content="#F2F2F7"><meta name="color-scheme" content="only light">${app ? '<script data-sh-darstellung-skript type="text/plain"></script>' : ''}`;
  new Function(DARSTELLUNG_SKRIPT)();
}
const dunkel = () => document.documentElement.classList.contains('dark');
const meta = (name: string) => document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)!.content;

beforeEach(() => {
  ab = new AbortController();
  // Das Skript bindet sich an Fenster und Dokument; ohne das Signal wirkten die Horcher in spätere Tests hinein.
  for (const ziel of [window, document]) {
    const echt = ziel.addEventListener.bind(ziel) as (a: string, f: EventListener, o?: AddEventListenerOptions) => void;
    vi.spyOn(ziel, 'addEventListener').mockImplementation(((a: string, f: EventListener, o?: AddEventListenerOptions) => echt(a, f, { signal: ab.signal, ...o })) as never);
  }
  Object.assign(medien, { system: false, rechner: false });
  horcher.length = 0;
  vi.stubGlobal('matchMedia', (q: string) => ({
    get matches() {
      return q.includes('prefers-color-scheme') ? medien.system : medien.rechner;
    },
    addEventListener: (_: string, f: () => void) => horcher.push(f),
  }));
});
afterEach(() => {
  ab.abort();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  delete window.shDarstellung;
  document.documentElement.className = '';
  document.head.innerHTML = '';
  document.body.innerHTML = '';
});

describe('Darstellung: Werte und Standard', () => {
  it('kennt drei Werte und fällt sonst auf Hell', () => {
    for (const roh of [null, undefined, '', 'dark', 1, {}]) expect(pruefeDarstellung(roh)).toBe('hell');
    expect(DARSTELLUNGEN.map(pruefeDarstellung)).toEqual(['hell', 'dunkel', 'system']);
  });

  it.each([null, '', 'dark', 'hell'])('bleibt bei gespeichertem Wert %s hell, auch auf einem dunklen Gerät', (wert) => {
    medien.system = true;
    if (wert !== null) localStorage.setItem(KEY, wert);
    starte();
    expect(dunkel()).toBe(false);
    expect([meta('theme-color'), meta('color-scheme')]).toEqual(['#F2F2F7', 'only light']);
  });

  it('färbt bei Dunkel auch Browserleiste und Systemfelder, unabhängig vom Gerät', () => {
    localStorage.setItem(KEY, 'dunkel');
    starte();
    expect(dunkel()).toBe(true);
    expect([meta('theme-color'), meta('color-scheme')]).toEqual([LEISTE_DUNKEL, 'dark']);
    expect(css).toContain(`--tfw-canvas: ${LEISTE_DUNKEL};`);
  });

  it('lässt am Rechner die Website um den Handyrahmen hell', () => {
    medien.rechner = true;
    localStorage.setItem(KEY, 'dunkel');
    starte();
    expect(dunkel()).toBe(true);
    expect([meta('theme-color'), meta('color-scheme')]).toEqual(['#F2F2F7', 'only light']);
  });

  it('bleibt ohne lesbaren Speicher hell', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('gesperrt', 'SecurityError');
    });
    expect(() => starte()).not.toThrow();
    expect(dunkel()).toBe(false);
  });
});

describe('Darstellung: Wechsel', () => {
  it('folgt mit „Systemeinstellung“ dem Gerät sofort, mit fester Wahl nicht', () => {
    setzeDarstellung('system');
    starte();
    const geraet = (an: boolean) => {
      medien.system = an;
      horcher.forEach((f) => f());
    };
    geraet(true);
    expect(dunkel()).toBe(true);
    setzeDarstellung('hell');
    expect(dunkel()).toBe(false);
    setzeDarstellung('dunkel');
    geraet(false);
    expect(dunkel()).toBe(true);
    expect(meta('theme-color')).toBe(LEISTE_DUNKEL);
    setzeDarstellung('hell');
    expect(meta('theme-color')).toBe('#F2F2F7');
  });

  it('übernimmt eine Änderung aus einem anderen Tab', () => {
    starte();
    localStorage.setItem(KEY, 'dunkel');
    window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
    expect(dunkel()).toBe(true);
  });

  it('setzt beim Seitenwechsel die neue App-Seite vor dem Tausch dunkel, eine Seite der Website nicht', () => {
    localStorage.setItem(KEY, 'dunkel');
    starte();
    const wechsel = (kopf: string) => {
      const neu = new DOMParser().parseFromString(`<html><head>${kopf}</head></html>`, 'text/html');
      document.dispatchEvent(Object.assign(new Event('astro:before-swap'), { newDocument: neu }));
      return neu.documentElement.classList.contains('dark');
    };
    expect(wechsel('<script data-sh-darstellung-skript></script>')).toBe(true);
    expect(wechsel('')).toBe(false);
  });
});

describe('Darstellung: Speichern und Auswahl', () => {
  it('speichert die Wahl, entfernt sie bei Hell und lässt andere Daten unberührt', () => {
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE, 'gross');
    starte();
    expect(setzeDarstellung('system')).toBe(true);
    expect(localStorage.getItem(KEY)).toBe('system');
    expect(setzeDarstellung('hell')).toBe(true);
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE)).toBe('gross');
    expect(ZURUECK_EINSTELLUNGEN).toContain(KEY);
  });

  it('gilt bis zum Neuladen, wenn der Browser das Speichern verweigert', () => {
    starte();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('voll', 'QuotaExceededError');
    });
    expect(setzeDarstellung('dunkel')).toBe(false);
    expect(leseDarstellung()).toBe('dunkel');
    expect(dunkel()).toBe(true);
    expect(setzeDarstellung('hell')).toBe(true);
    expect(dunkel()).toBe(false);
  });

  it.skipIf(!existsSync(datei('/de/help/appearance/')))('ein Tipp wirkt sofort, setzt den Haken und bleibt auf der Seite', () => {
    starte();
    const dok = new DOMParser().parseFromString(readFileSync(datei('/de/help/appearance/'), 'utf8'), 'text/html');
    const root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    darstellungWahl(root, ab.signal);
    const radios = [...root.querySelectorAll<HTMLElement>('[role="radio"]')];
    const gewaehlt = () => radios.filter((r) => r.getAttribute('aria-checked') === 'true').map((r) => r.textContent!.trim());
    expect(radios.map((r) => r.textContent!.trim())).toEqual(['Hell', 'Dunkel', 'Systemeinstellung']);
    expect(gewaehlt()).toEqual(['Hell']);
    const vorher = location.href;
    radios[1]!.click();
    expect(gewaehlt()).toEqual(['Dunkel']);
    expect(dunkel()).toBe(true);
    expect(location.href).toBe(vorher);
    expect(root.querySelector('.sh-zurueck')!.getAttribute('href')).toBe('/de/help/');
  });
});

describe('Darstellung: Sicherung', () => {
  const sichere = (d?: 'hell' | 'dunkel' | 'system') => baueSicherung(['Hallo.'], [], {}, new Date(), undefined, {}, undefined, 'standard', d);
  it('schreibt die Wahl nur, wenn sie nicht Hell ist, und liest sie zurück', () => {
    expect(sichere()).not.toHaveProperty('darstellung');
    expect(sichere('hell')).not.toHaveProperty('darstellung');
    for (const d of ['dunkel', 'system'] as const) expect(leseSicherung(JSON.stringify(sichere(d)))!.darstellung).toBe(d);
  });

  it('liest ältere und fehlerhafte Sicherungen weiter', () => {
    for (const darstellung of [undefined, 'hell', 'schwarz', 1]) {
      const inhalt = leseSicherung(JSON.stringify({ ...sichere(), darstellung }))!;
      expect(inhalt.saetze).toEqual(['Hallo.']);
      expect(inhalt).not.toHaveProperty('darstellung');
    }
  });
});

describe('Darstellung: Seiten', () => {
  it('hat in jeder Sprache eigene Texte und liegt im Offline-Speicher', () => {
    for (const s of SPRACHEN) {
      const t = DARSTELLUNG_TEXTE[s];
      expect(new Set([t.titel, t.hell, t.dunkel, t.system]).size, s).toBe(4);
      if (s !== 'en') expect([t.titel, t.hell, t.dunkel, t.system], s).not.toContain(DARSTELLUNG_TEXTE.en.titel);
      expect(offlineSeiten(s)).toContain(sprechhilfe(s).pfade.darstellung);
    }
    expect(saubererPfad('/de/help/appearance/')).toBe('/de/help/appearance/');
  });

  it.skipIf(!existsSync(datei('/de/')))('steht auf jeder App-Seite im Kopf, auf der Website nicht', () => {
    for (const pfad of ['/', '/de/', '/de/write/', '/pl/help/appearance/', '/de/my-card/print/']) expect(readFileSync(datei(pfad), 'utf8'), pfad).toContain('data-sh-darstellung-skript');
    for (const pfad of ['/about/', '/de/background/', '/contact/', '/privacy/', '/de/legal-notice/']) expect(readFileSync(datei(pfad), 'utf8'), pfad).not.toContain('data-sh-darstellung-skript');
  });
});

/** Relative Leuchtdichte nach WCAG 2.2. */
const licht = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const kontrast = (a: string, b: string) => (Math.max(licht(a), licht(b)) + 0.05) / (Math.min(licht(a), licht(b)) + 0.05);

describe.each([
  ['hell', css.slice(css.indexOf(':root {'), css.indexOf('.dark .sh {'))],
  ['dunkel', css.slice(css.indexOf('html.dark .sh {'))],
])('Darstellung: Kontrast %s', (modus, block) => {
  const w = (name: string) => block.match(new RegExp(`--tfw-${name}:\\s*(#[0-9A-Fa-f]{6})`))![1]!;
  const text: [string, string][] = [
    ...['canvas', 'surface', 'surface-secondary'].flatMap((g): [string, string][] => [['ink', g], ['muted', g], ['primary', g], ['primary-active', g], ['danger-ink', g]]),
    ['ink', 'soft-blue'], ['primary-active', 'soft-blue'], ['success-ink', 'success-bg'], ['danger-ink', 'danger-bg'],
  ];
  it.each(text)('Text %s auf %s erreicht 4,5:1', (a, b) => expect(kontrast(w(a), w(b))).toBeGreaterThanOrEqual(4.5));
  it.each(['fill', 'fill-active', 'card-header'])('weiße Schrift auf %s erreicht 4,5:1', (a) => expect(kontrast('#FFFFFF', w(a))).toBeGreaterThanOrEqual(4.5));
  it('der Fokusring erreicht 3:1 auf jeder Fläche', () => {
    for (const g of ['canvas', 'surface', 'surface-secondary', 'soft-blue']) expect(kontrast(w('focus'), w(g)), g).toBeGreaterThanOrEqual(3);
  });
  it.runIf(modus === 'dunkel')('Rahmen und Schalter erreichen 3:1', () => {
    for (const r of ['control-border', 'control-border-strong', 'chevron', 'switch-on', 'switch-off']) for (const g of ['canvas', 'surface']) expect(kontrast(w(r), w(g)), `${r} auf ${g}`).toBeGreaterThanOrEqual(3);
    for (const s of ['switch-on', 'switch-off']) expect(kontrast('#FFFFFF', w(s)), s).toBeGreaterThanOrEqual(3);
  });
});

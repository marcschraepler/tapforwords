// @vitest-environment jsdom
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WEBSITE_ID, areaGroup, filtere, checkEvent, cleanPath } from '../umami-track';

const BASE = 'https://tapforwords.app';
const payload = (more: Record<string, unknown> = {}) => ({ website: WEBSITE_ID, hostname: 'tapforwords.app', screen: '390x844', language: 'de-AT', title: 'Meine Karte – Erika Muster', url: '/de/write/', referrer: '', ...more });
const send = (more: Record<string, unknown> = {}) => filtere('event', payload(more), BASE);

describe('Analytics: events', () => {
  it('lets allowed events with exactly the allowed values through', () => {
    expect(checkEvent('sprechhilfe-gross', { quelle: 'kacheln', app: false })).toEqual({ name: 'sprechhilfe-gross', data: { quelle: 'kacheln', app: false } });
    expect(checkEvent('sprechhilfe-satz-neu', undefined)).toEqual({ name: 'sprechhilfe-satz-neu' });
    expect(checkEvent('sprechhilfe-navigator', {})).toEqual({ name: 'sprechhilfe-navigator' });
  });

  it('counts a saved card without anything from it', () => {
    expect(checkEvent('sprechhilfe-karte-pdf', undefined)).toEqual({ name: 'sprechhilfe-karte-pdf' });
    expect(checkEvent('sprechhilfe-karte-pdf', { sprache: 'de' })).toBeNull();
  });

  it('discards unknown names, keys and values', () => {
    for (const [name, data] of [
      ['sprechhilfe-karte-anruf', { app: true }],
      ['Ich habe Durst.', undefined],
      ['toString', undefined],
      ['sprechhilfe-gross', { quelle: 'Ich habe Durst.', app: false }],
      ['sprechhilfe-gross', { quelle: 'kacheln', app: false, satz: 'Ich habe Durst.' }],
      ['sprechhilfe-gross', { quelle: 'durst', app: false }],
      ['sprechhilfe-satz-neu', { text: 'Frau Muster' }],
      ['sprechhilfe-foto-neu', { datei: 'IMG_2041.jpg' }],
      ['sprechhilfe-foto-neu', { anzahl: 3 }],
      ['sprechhilfe-stimme-fehlt', new Error('https://x/?name=Erika')],
      ['sprechhilfe-stimme-fehlt', { grund: new Error('boom') }],
      ['sprechhilfe-rueckmeldung', { art: 'problem', problem: 'bedienung' }],
    ] as const) {
      expect(checkEvent(name, data), `${name} ${String(data)}`).toBeNull();
    }
  });

  it('accepts audio and errors only with fixed values', () => {
    expect(checkEvent('sprechhilfe-audio-start', undefined)).toEqual({ name: 'sprechhilfe-audio-start' });
    expect(checkEvent('sprechhilfe-speicher-fehler', { grund: 'quota' })).not.toBeNull();
    expect(checkEvent('sprechhilfe-speicher-fehler', { grund: 'QuotaExceededError: Ich habe Durst.' })).toBeNull();
  });

  it('accepts the “Wort finden” events only with fixed values', () => {
    for (const [name, data] of [
      ['sprechhilfe-wort-offen', { weg: 'saetze', app: false }],
      ['sprechhilfe-wort-offen', { weg: 'schreiben', app: false }],
      ['sprechhilfe-wort-offen', { weg: 'link', app: true }],
      ['sprechhilfe-wort-suche', { anzahl: '1', ziel: 'anbieter', app: false }],
      ['sprechhilfe-wort-suche', { anzahl: '3plus', ziel: 'intern', app: true }],
      ['sprechhilfe-wort-zurueck', { ergebnis: 'gueltig', app: false }],
      ['sprechhilfe-wort-genutzt', { art: 'gespeichert', app: false }],
      ['sprechhilfe-wort-fehler', { grund: 'fenster' }],
    ] as const) expect(checkEvent(name, data), name).toEqual({ name, data: data });
    for (const [name, data] of [
      ['sprechhilfe-wort-suche', { anzahl: '1', ziel: 'anbieter', app: false, wort: 'Föhn' }],
      ['sprechhilfe-wort-suche', { anzahl: '4', ziel: 'anbieter', app: false }],
      ['sprechhilfe-wort-suche', { anzahl: 1, ziel: 'anbieter', app: false }],
      ['sprechhilfe-wort-genutzt', { art: 'Föhn', app: false }],
      ['sprechhilfe-wort-fehler', { grund: 'Damit macht man Haare trocken.' }],
      ['sprechhilfe-wort-zurueck', { ergebnis: 'Föhn', app: false }],
    ] as const) expect(checkEvent(name, data), name).toBeNull();
    expect(cleanPath('/de/help/find-word/')).toBe('/de/help/find-word/');
  });

  it('merges places and answers into coarse groups', () => {
    expect(['arzt', 'einkauf', 'zuhause'].map(areaGroup)).toEqual(['orte', 'orte', 'orte']);
    expect(['antwort', 'skala', 'gegenueber'].map(areaGroup)).toEqual(['gespraech', 'gespraech', 'gespraech']);
    expect(areaGroup('Ich habe Durst.')).toBe('sonst');
  });
});

describe('Analytics: payload filter', () => {
  it('rebuilds the payload: no title, no foreign fields', () => {
    expect(send({ id: 'nutzer-42', tag: 'x', satz: 'Ich habe Durst.' })).toEqual({
      website: WEBSITE_ID,
      hostname: 'tapforwords.app',
      screen: '390x844',
      language: 'de-AT',
      title: '',
      url: '/de/write/',
      referrer: '',
    });
  });

  it('removes fragments and disallowed parameters', () => {
    const url = 'https://tapforwords.app/de/?von=startbildschirm&fbclid=abc&name=Erika&utm_source=Erika#SWNoIGhlacOfZSBFcmlrYQ';
    expect(send({ url })?.url).toBe('/de/?von=startbildschirm');
  });

  it('only knows addresses of the app and coarsens places and conversation aids', () => {
    expect(cleanPath('/de/pharmacy/')).toBe('/de/situation/');
    expect(cleanPath('/how-much/')).toBe('/conversation/');
    expect(cleanPath('/fr/help/my-card/')).toBe('/fr/help/my-card/');
    expect(cleanPath('/fr/my-card/edit/')).toBe('/fr/my-card/edit/');
    expect(cleanPath('/de/ich-habe-schmerzen/')).toBeNull();
    expect(send({ url: '/Erika%20Muster' })).toBeNull();
  });

  it('knows every built page (requires `npm run build`)', () => {
    const dist = resolve(process.cwd(), 'dist');
    if (!existsSync(dist)) return;
    const pages = readdirSync(dist, { recursive: true, encoding: 'utf8' })
      .filter((d) => d.endsWith('index.html') && !readFileSync(resolve(dist, d), 'utf8').includes('http-equiv="refresh"'))
      .map((d) => `/${d.replace(/index\.html$/, '')}`);
    expect(pages.length).toBeGreaterThan(100);
    // The internal administration has no statistics, and its address would not get through either.
    expect(pages.filter((s) => cleanPath(s) === null)).toEqual(['/intern/partner/']);
  });

  it('shortens external referrers to the domain and cleans the internal one', () => {
    expect(send({ referrer: 'https://www.google.com/search?q=aphasie+erika#x' })?.referrer).toBe('https://www.google.com/');
    expect(send({ referrer: '/de/doctor/?x=1#abc' })?.referrer).toBe('/de/situation/');
    expect(send({ referrer: '/unbekannt' })?.referrer).toBe('');
    expect(send({ referrer: 'android-app://com.example.klinik/' })?.referrer).toBe('');
  });

  it('sends nothing when in doubt', () => {
    expect(filtere('identify', payload(), BASE)).toBeNull();
    expect(filtere('performance', payload(), BASE)).toBeNull();
    expect(filtere('event', null, BASE)).toBeNull();
    expect(filtere('event', payload(), 'keine adresse')).toBeNull();
    expect(send({ website: 'fremd' })).toBeNull();
    expect(send({ hostname: 'localhost' })).toBeNull();
    expect(send({ name: 'unbekannt' })).toBeNull();
    expect(send({ data: { satz: 'x' } })).toBeNull();
  });
});

describe('Analytics: loading and sending', () => {
  type W = typeof window & { umami?: { track: ReturnType<typeof vi.fn> }; tfwBeforeSend?: (a: string, p: unknown) => unknown };
  const w = window as W;
  const script = () => document.head.querySelector<HTMLScriptElement>('script[data-before-send]');
  const fresh = async () => {
    vi.resetModules();
    return import('../umami-track');
  };

  beforeEach(() => {
    document.head.innerHTML = '';
    delete w.umami;
    delete w.tfwBeforeSend;
  });
  afterEach(() => vi.unstubAllGlobals());

  it('sets the filter before the tracker is loaded, and only once', async () => {
    const m = await fresh();
    m.startAnalytics();
    m.startAnalytics();
    expect(typeof w.tfwBeforeSend).toBe('function');
    expect(document.head.querySelectorAll('script')).toHaveLength(1);
    expect(script()?.dataset.websiteId).toBe(WEBSITE_ID);
  });

  it('holds back early events and reports each only once', async () => {
    const m = await fresh();
    m.startAnalytics();
    m.trackUmami('sprechhilfe-app-start', { weg: 'startbildschirm' });
    const track = vi.fn();
    w.umami = { track };
    script()?.onload?.(new Event('load'));
    m.trackUmami('sprechhilfe-app-start', { weg: 'startbildschirm' });
    m.trackUmami('sprechhilfe-satz-neu');
    m.trackUmami('sprechhilfe-satz-neu');
    expect(track.mock.calls.map((c) => c[0])).toEqual(['sprechhilfe-app-start', 'sprechhilfe-satz-neu']);
  });

  it('survives a blocked or broken tracker', async () => {
    const m = await fresh();
    m.startAnalytics();
    expect(() => m.trackUmami('sprechhilfe-drucken')).not.toThrow();
    script()?.onerror?.(new Event('error'));
    w.umami = {
      track: vi.fn(() => {
        throw new Error('kaputt');
      }),
    };
    expect(() => m.trackUmami('sprechhilfe-satz-neu')).not.toThrow();
  });

  it('does not count changes after `#` as a new page view, but page changes do', async () => {
    const m = await fresh();
    m.startAnalytics();
    vi.stubGlobal('location', new URL(`${BASE}/de/write/`));
    const call = (url: string) => w.tfwBeforeSend!('event', payload({ url }));
    expect(call('/de/write/')).not.toBeNull();
    expect(call('/de/write/#schreiben')).toBeNull();
    expect(call('/de/doctor/')).not.toBeNull();
    expect(call('/de/pharmacy/')).not.toBeNull();
  });

  it('does not load at all with “Do Not Track” or Global Privacy Control', async () => {
    const m = await fresh();
    vi.stubGlobal('navigator', { globalPrivacyControl: true });
    m.startAnalytics();
    expect(script()).toBeNull();
  });
});

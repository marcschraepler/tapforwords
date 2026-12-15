// @vitest-environment jsdom
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WEBSITE_ID, bereichsGruppe, filtere, pruefeEreignis, saubererPfad } from '../umami-track';

const BASIS = 'https://tapforwords.app';
const payload = (mehr: Record<string, unknown> = {}) => ({ website: WEBSITE_ID, hostname: 'tapforwords.app', screen: '390x844', language: 'de-AT', title: 'Meine Karte – Erika Muster', url: '/de/write/', referrer: '', ...mehr });
const sende = (mehr: Record<string, unknown> = {}) => filtere('event', payload(mehr), BASIS);

describe('Analytics: Ereignisse', () => {
  it('lässt erlaubte Ereignisse mit genau den erlaubten Werten durch', () => {
    expect(pruefeEreignis('sprechhilfe-gross', { quelle: 'kacheln', app: false })).toEqual({ name: 'sprechhilfe-gross', data: { quelle: 'kacheln', app: false } });
    expect(pruefeEreignis('sprechhilfe-satz-neu', undefined)).toEqual({ name: 'sprechhilfe-satz-neu' });
    expect(pruefeEreignis('sprechhilfe-navigator', {})).toEqual({ name: 'sprechhilfe-navigator' });
  });

  it('verwirft unbekannte Namen, Schlüssel und Werte', () => {
    for (const [name, daten] of [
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
      expect(pruefeEreignis(name, daten), `${name} ${String(daten)}`).toBeNull();
    }
  });

  it('nimmt Onboarding, Audio und Fehler nur mit festen Werten an', () => {
    expect(pruefeEreignis('sprechhilfe-audio-start', undefined)).toEqual({ name: 'sprechhilfe-audio-start' });
    expect(pruefeEreignis('sprechhilfe-speicher-fehler', { grund: 'quota' })).not.toBeNull();
    expect(pruefeEreignis('sprechhilfe-speicher-fehler', { grund: 'QuotaExceededError: Ich habe Durst.' })).toBeNull();
    expect(pruefeEreignis('sprechhilfe-onboarding-abgeschlossen', { weg: 'Ich habe Durst.' })).toBeNull();
  });

  it('nimmt die Ereignisse zu „Wort finden“ nur mit festen Werten an', () => {
    for (const [name, daten] of [
      ['sprechhilfe-wort-offen', { weg: 'saetze', app: false }],
      ['sprechhilfe-wort-offen', { weg: 'link', app: true }],
      ['sprechhilfe-wort-suche', { anzahl: '1', ziel: 'anbieter', app: false }],
      ['sprechhilfe-wort-suche', { anzahl: '3plus', ziel: 'intern', app: true }],
      ['sprechhilfe-wort-zurueck', { ergebnis: 'gueltig', app: false }],
      ['sprechhilfe-wort-genutzt', { art: 'gespeichert', app: false }],
      ['sprechhilfe-wort-fehler', { grund: 'fenster' }],
    ] as const) expect(pruefeEreignis(name, daten), name).toEqual({ name, data: daten });
    for (const [name, daten] of [
      ['sprechhilfe-wort-suche', { anzahl: '1', ziel: 'anbieter', app: false, wort: 'Föhn' }],
      ['sprechhilfe-wort-suche', { anzahl: '4', ziel: 'anbieter', app: false }],
      ['sprechhilfe-wort-suche', { anzahl: 1, ziel: 'anbieter', app: false }],
      ['sprechhilfe-wort-genutzt', { art: 'Föhn', app: false }],
      ['sprechhilfe-wort-fehler', { grund: 'Damit macht man Haare trocken.' }],
      ['sprechhilfe-wort-zurueck', { ergebnis: 'Föhn', app: false }],
    ] as const) expect(pruefeEreignis(name, daten), name).toBeNull();
    expect(saubererPfad('/de/help/find-word/')).toBe('/de/help/find-word/');
  });

  it('fasst Orte und Antworten zu groben Gruppen zusammen', () => {
    expect(['arzt', 'einkauf', 'zuhause'].map(bereichsGruppe)).toEqual(['orte', 'orte', 'orte']);
    expect(['antwort', 'skala', 'gegenueber'].map(bereichsGruppe)).toEqual(['gespraech', 'gespraech', 'gespraech']);
    expect(bereichsGruppe('Ich habe Durst.')).toBe('sonst');
  });
});

describe('Analytics: Payload-Filter', () => {
  it('baut den Payload neu: kein Titel, keine fremden Felder', () => {
    expect(sende({ id: 'nutzer-42', tag: 'x', satz: 'Ich habe Durst.' })).toEqual({
      website: WEBSITE_ID,
      hostname: 'tapforwords.app',
      screen: '390x844',
      language: 'de-AT',
      title: '',
      url: '/de/write/',
      referrer: '',
    });
  });

  it('entfernt Fragmente und nicht erlaubte Parameter', () => {
    const url = 'https://tapforwords.app/de/?von=startbildschirm&fbclid=abc&name=Erika&utm_source=Erika#SWNoIGhlacOfZSBFcmlrYQ';
    expect(sende({ url })?.url).toBe('/de/?von=startbildschirm');
  });

  it('kennt nur Adressen der App und vergröbert Orte und Gesprächshilfen', () => {
    expect(saubererPfad('/de/pharmacy/')).toBe('/de/situation/');
    expect(saubererPfad('/how-much/')).toBe('/conversation/');
    expect(saubererPfad('/fr/my-card/edit/')).toBe('/fr/my-card/edit/');
    expect(saubererPfad('/de/ich-habe-schmerzen/')).toBeNull();
    expect(sende({ url: '/Erika%20Muster' })).toBeNull();
  });

  it('kennt jede gebaute Seite (braucht `npm run build`)', () => {
    const dist = resolve(process.cwd(), 'dist');
    if (!existsSync(dist)) return;
    const seiten = readdirSync(dist, { recursive: true, encoding: 'utf8' })
      .filter((d) => d.endsWith('index.html') && !readFileSync(resolve(dist, d), 'utf8').includes('http-equiv="refresh"'))
      .map((d) => `/${d.replace(/index\.html$/, '')}`);
    expect(seiten.length).toBeGreaterThan(100);
    expect(seiten.filter((s) => saubererPfad(s) === null)).toEqual([]);
  });

  it('kürzt fremde Herkunft auf die Domain und säubert die interne', () => {
    expect(sende({ referrer: 'https://www.google.com/search?q=aphasie+erika#x' })?.referrer).toBe('https://www.google.com/');
    expect(sende({ referrer: '/de/doctor/?x=1#abc' })?.referrer).toBe('/de/situation/');
    expect(sende({ referrer: '/unbekannt' })?.referrer).toBe('');
    expect(sende({ referrer: 'android-app://com.example.klinik/' })?.referrer).toBe('');
  });

  it('versendet bei Zweifel nichts', () => {
    expect(filtere('identify', payload(), BASIS)).toBeNull();
    expect(filtere('performance', payload(), BASIS)).toBeNull();
    expect(filtere('event', null, BASIS)).toBeNull();
    expect(filtere('event', payload(), 'keine adresse')).toBeNull();
    expect(sende({ website: 'fremd' })).toBeNull();
    expect(sende({ hostname: 'localhost' })).toBeNull();
    expect(sende({ name: 'unbekannt' })).toBeNull();
    expect(sende({ data: { satz: 'x' } })).toBeNull();
  });
});

describe('Analytics: Laden und Senden', () => {
  type W = typeof window & { umami?: { track: ReturnType<typeof vi.fn> }; tfwBeforeSend?: (a: string, p: unknown) => unknown };
  const w = window as W;
  const skript = () => document.head.querySelector<HTMLScriptElement>('script[data-before-send]');
  const frisch = async () => {
    vi.resetModules();
    return import('../umami-track');
  };

  beforeEach(() => {
    document.head.innerHTML = '';
    delete w.umami;
    delete w.tfwBeforeSend;
  });
  afterEach(() => vi.unstubAllGlobals());

  it('setzt den Filter, bevor der Tracker geladen wird, und nur einmal', async () => {
    const m = await frisch();
    m.starteAnalytics();
    m.starteAnalytics();
    expect(typeof w.tfwBeforeSend).toBe('function');
    expect(document.head.querySelectorAll('script')).toHaveLength(1);
    expect(skript()?.dataset.websiteId).toBe(WEBSITE_ID);
  });

  it('hält frühe Ereignisse zurück und meldet jedes nur einmal', async () => {
    const m = await frisch();
    m.starteAnalytics();
    m.trackUmami('sprechhilfe-app-start', { weg: 'startbildschirm' });
    const track = vi.fn();
    w.umami = { track };
    skript()?.onload?.(new Event('load'));
    m.trackUmami('sprechhilfe-app-start', { weg: 'startbildschirm' });
    m.trackUmami('sprechhilfe-satz-neu');
    m.trackUmami('sprechhilfe-satz-neu');
    expect(track.mock.calls.map((c) => c[0])).toEqual(['sprechhilfe-app-start', 'sprechhilfe-satz-neu']);
  });

  it('übersteht einen blockierten oder defekten Tracker', async () => {
    const m = await frisch();
    m.starteAnalytics();
    expect(() => m.trackUmami('sprechhilfe-drucken')).not.toThrow();
    skript()?.onerror?.(new Event('error'));
    w.umami = {
      track: vi.fn(() => {
        throw new Error('kaputt');
      }),
    };
    expect(() => m.trackUmami('sprechhilfe-satz-neu')).not.toThrow();
  });

  it('zählt Wechsel hinter `#` nicht als neuen Seitenaufruf, Seitenwechsel schon', async () => {
    const m = await frisch();
    m.starteAnalytics();
    vi.stubGlobal('location', new URL(`${BASIS}/de/write/`));
    const rufe = (url: string) => w.tfwBeforeSend!('event', payload({ url }));
    expect(rufe('/de/write/')).not.toBeNull();
    expect(rufe('/de/write/#schreiben')).toBeNull();
    expect(rufe('/de/doctor/')).not.toBeNull();
    expect(rufe('/de/pharmacy/')).not.toBeNull();
  });

  it('lädt bei „Do Not Track“ oder Global Privacy Control gar nicht', async () => {
    const m = await frisch();
    vi.stubGlobal('navigator', { globalPrivacyControl: true });
    m.starteAnalytics();
    expect(skript()).toBeNull();
  });
});

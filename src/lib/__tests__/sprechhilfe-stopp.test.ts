// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SPRECHEN_EREIGNIS, initStimme, sprich, sprichtGerade, stoppe, tonLaeuft } from '../client/sprechhilfe-sprechen';
import { sprechhilfe, SPRACHEN } from '../sprechhilfe';

/**
 * Jede Ansage lässt sich per Klick unterbrechen (Marc, 06.12.2026): im Vollbild wird „Nochmal sagen“
 * während der Ansage zu „Stopp“, besonders für den langen Satz „Ich habe eine Aphasie …“.
 */
describe('Sprechhilfe: Stopp-Text in jeder Sprache', () => {
  it.each(SPRACHEN)('%s hat Stopp, verschieden von „Noch einmal vorlesen“', (sprache) => {
    const t = sprechhilfe(sprache).rahmen;
    expect(t.stopp.trim().length).toBeGreaterThan(0);
    expect(t.stopp).not.toBe(t.nochmal);
  });

  describe.skipIf(!existsSync(resolve(process.cwd(), 'dist/index.html')))('im gebauten Vollbild', () => {
    it.each(SPRACHEN)('der Knopf trägt Stopp- und Nochmal-Text samt Symbol (%s)', (sprache) => {
      const f = sprechhilfe(sprache);
      const dok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${f.pfade.tafel}index.html`), 'utf8'), 'text/html');
      const knopf = dok.querySelector('.sh-gross [data-sh-nochmal]')!;
      expect(knopf.getAttribute('data-stopp')).toBe('false');
      expect(knopf.querySelector('span.sh-n-sagen')?.textContent).toBe(f.rahmen.nochmal);
      expect(knopf.querySelector('span.sh-n-stopp')?.textContent).toBe(f.rahmen.stopp);
      expect(knopf.querySelectorAll('svg.sh-n-sagen, svg.sh-n-stopp, .sh-n-sagen, .sh-n-stopp').length).toBeGreaterThanOrEqual(4);
    });
  });
});

describe('Sprechhilfe: Ansage und Stopp', () => {
  type Aeusserung = { text: string; onend: () => void; onerror: () => void };
  let gesprochen: Aeusserung[];
  let cancel: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    gesprochen = [];
    cancel = vi.fn();
    const stimme = { voiceURI: 'de-test', lang: 'de-DE', localService: true, name: 'Test', default: true } as SpeechSynthesisVoice;
    class Aeusserung_ {
      text: string;
      lang = '';
      voice: SpeechSynthesisVoice | null = null;
      rate = 1;
      onend: () => void = () => undefined;
      onerror: () => void = () => undefined;
      constructor(text: string) {
        this.text = text;
      }
    }
    vi.stubGlobal('SpeechSynthesisUtterance', Aeusserung_);
    vi.stubGlobal('speechSynthesis', {
      speaking: false,
      pending: false,
      paused: false,
      getVoices: () => [stimme],
      speak: (a: Aeusserung) => gesprochen.push(a),
      cancel,
      resume: vi.fn(),
      addEventListener: vi.fn(),
    });
    Object.defineProperty(window, 'speechSynthesis', { value: globalThis.speechSynthesis, configurable: true });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Aeusserung_, configurable: true });
    document.documentElement.lang = 'de';
    initStimme(new AbortController().signal, () => undefined);
  });

  afterEach(() => {
    stoppe();
    vi.unstubAllGlobals();
  });

  it('meldet Beginn und Ende der Ansage und kennt den sprechenden Satz', () => {
    const meldungen = vi.fn();
    const ab = new AbortController();
    document.addEventListener(SPRECHEN_EREIGNIS, meldungen, { signal: ab.signal });
    expect(sprichtGerade()).toBe(false);
    sprich('Ich habe eine Aphasie.');
    expect(sprichtGerade()).toBe(true);
    expect(sprichtGerade('Ich habe eine Aphasie.')).toBe(true);
    expect(sprichtGerade('Etwas anderes')).toBe(false);
    gesprochen[0].onend();
    expect(sprichtGerade()).toBe(false);
    expect(meldungen).toHaveBeenCalledTimes(2);
    ab.abort();
  });

  it('Stopp bricht ab, meldet es und ignoriert das späte Ende der abgebrochenen Äußerung', () => {
    sprich('Ich habe eine Aphasie. Mir fehlen Worte, nicht der Verstand.');
    const alt = gesprochen[0];
    stoppe();
    expect(cancel).toHaveBeenCalled();
    expect(sprichtGerade()).toBe(false);
    sprich('Neuer Satz');
    alt.onend();
    expect(sprichtGerade('Neuer Satz')).toBe(true);
  });

  it('„Stopp“ gilt erst, wenn der Ton wirklich läuft, und nie nach Stopp oder Ende', () => {
    sprich('Hilfe');
    expect(sprichtGerade()).toBe(true);
    expect(tonLaeuft()).toBe(false);
    (gesprochen[0] as Aeusserung & { onstart: () => void }).onstart();
    expect(tonLaeuft()).toBe(true);
    gesprochen[0].onend();
    expect(tonLaeuft()).toBe(false);
    sprich('Noch einmal');
    stoppe();
    (gesprochen[1] as Aeusserung & { onstart: () => void }).onstart();
    expect(tonLaeuft()).toBe(false);
    expect(sprichtGerade()).toBe(false);
  });

  it('ein Fehler der Stimme gibt den Knopf wieder frei', () => {
    sprich('Hilfe');
    gesprochen[0].onerror();
    expect(sprichtGerade()).toBe(false);
  });
});

describe('Sprechhilfe: Stopp im Skript verdrahtet', () => {
  const lies = (pfad: string) => readFileSync(resolve(process.cwd(), pfad), 'utf8');
  it('das Vollbild stoppt statt neu zu starten, Seitenwechsel und Schließen stoppen', () => {
    const skript = lies('src/lib/client/sprechhilfe.ts');
    expect(skript).toMatch(/tonLaeuft\(\)\) \{[^}]*stoppe\(\);/);
    expect(skript).toContain("'astro:before-swap', stoppe");
    expect(skript).toContain("'pagehide', stoppe");
    expect(skript).toMatch(/'close',\s*\(\) => \{\s*stoppe\(\);/);
  });
  it('Stimm-Test und Ablauf stoppen bei erneutem Tipp', () => {
    expect(lies('src/lib/client/sprechhilfe-meine.ts')).toMatch(/sprichtGerade\(probe\)\) \{\s*stoppe\(\);/);
  });
});

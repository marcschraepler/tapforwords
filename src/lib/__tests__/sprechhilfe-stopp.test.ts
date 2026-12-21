// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SPRECHEN_EREIGNIS, initStimme, sprich, sprichtGerade, stoppe, tonLaeuft } from '../client/sprechhilfe-sprechen';
import { sprechhilfe, SPRACHEN } from '../sprechhilfe';

/**
 * Every announcement can be interrupted with a click (Marc, 06.12.2026): in full screen, “Nochmal sagen”
 * becomes “Stopp” during speech, especially for the long sentence “Ich habe eine Aphasie …”.
 */
describe('Sprechhilfe: stop text in every language', () => {
  it.each(SPRACHEN)('%s has Stop, different from “Noch einmal vorlesen”', (sprache) => {
    const t = sprechhilfe(sprache).rahmen;
    expect(t.stopp.trim().length).toBeGreaterThan(0);
    expect(t.stopp).not.toBe(t.nochmal);
  });

  describe.skipIf(!existsSync(resolve(process.cwd(), 'dist/index.html')))('in the built full screen', () => {
    it.each(SPRACHEN)('the button carries stop and again text including the symbol (%s)', (sprache) => {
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

describe('Sprechhilfe: speech and stop', () => {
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

  it('reports the start and end of speech and knows the sentence being spoken', () => {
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

  it('Stop aborts, reports it and ignores the late end of the aborted utterance', () => {
    sprich('Ich habe eine Aphasie. Mir fehlen Worte, nicht der Verstand.');
    const alt = gesprochen[0];
    stoppe();
    expect(cancel).toHaveBeenCalled();
    expect(sprichtGerade()).toBe(false);
    sprich('Neuer Satz');
    alt.onend();
    expect(sprichtGerade('Neuer Satz')).toBe(true);
  });

  it('“Stopp” only applies once the sound is actually playing, and never after stop or end', () => {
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

  it('a voice error releases the button again', () => {
    sprich('Hilfe');
    gesprochen[0].onerror();
    expect(sprichtGerade()).toBe(false);
  });
});

describe('Sprechhilfe: stop wired up in the script', () => {
  const lies = (pfad: string) => readFileSync(resolve(process.cwd(), pfad), 'utf8');
  it('full screen stops instead of restarting, page change and closing stop', () => {
    const skript = lies('src/lib/client/sprechhilfe.ts');
    expect(skript).toMatch(/tonLaeuft\(\)\) \{[^}]*stoppe\(\);/);
    expect(skript).toContain("'astro:before-swap', stoppe");
    expect(skript).toContain("'pagehide', stoppe");
    expect(skript).toMatch(/'close',\s*\(\) => \{\s*stoppe\(\);/);
  });
  it('voice test and sequence stop on another tap', () => {
    expect(lies('src/lib/client/sprechhilfe-meine.ts')).toMatch(/sprichtGerade\(probe\)\) \{\s*stoppe\(\);/);
  });
});

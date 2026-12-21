// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '../constants';
import { aktivesGeschlecht, hatStimme, initStimme, setzeGeschlecht, setzeStimme, sprich, stoppe } from '../client/sprechhilfe-sprechen';
import { stimmenWahl } from '../client/sprechhilfe-meine';

/**
 * Chain setting → storage → announcement. Bug of 07.12.2026: after switching to a male
 * voice the start screen kept speaking female, because „Zurück“ brought it back from the bfcache with the old
 * voice held in the module.
 */
describe('Tap for Words: the chosen voice applies to the next sentence', () => {
  const frau = { voiceURI: 'de-frau', lang: 'de-DE', localService: true, name: 'Test Female', default: true } as SpeechSynthesisVoice;
  const mann = { voiceURI: 'de-mann', lang: 'de-DE', localService: true, name: 'Test Male', default: false } as SpeechSynthesisVoice;
  const franzoesin = { voiceURI: 'fr-frau', lang: 'fr-FR', localService: true, name: 'Essai Female', default: false } as SpeechSynthesisVoice;
  const franzose = { voiceURI: 'fr-mann', lang: 'fr-FR', localService: true, name: 'Essai Male', default: false } as SpeechSynthesisVoice;
  let gesprochen: { text: string; voice: SpeechSynthesisVoice | null }[];

  beforeEach(() => {
    gesprochen = [];
    localStorage.clear();
    class Aeusserung {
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
    const synth = {
      speaking: false,
      pending: false,
      paused: false,
      getVoices: () => [frau, mann, franzoesin, franzose],
      speak: (a: Aeusserung) => gesprochen.push(a),
      cancel: vi.fn(),
      resume: vi.fn(),
      addEventListener: vi.fn(),
    };
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Aeusserung, configurable: true });
    document.documentElement.lang = 'de';
    document.body.innerHTML = `<script type="application/json" id="sh-texte">${JSON.stringify({ sprache: 'de' })}</script>`;
    initStimme(new AbortController().signal, () => undefined);
  });

  afterEach(() => stoppe());

  const letzteStimme = () => gesprochen.at(-1)?.voice?.voiceURI;

  it('choosing a gender saves and applies immediately', () => {
    sprich('Hallo');
    expect(letzteStimme()).toBe('de-frau');
    setzeGeschlecht('m');
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_GESCHLECHT)).toBe('m');
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_STIMME)).toBe('de-mann');
    sprich('Hallo');
    expect(letzteStimme()).toBe('de-mann');
    expect(aktivesGeschlecht()).toBe('m');
  });

  it('a choice saved on another page applies without reloading (bfcache)', () => {
    sprich('Hallo');
    expect(letzteStimme()).toBe('de-frau');
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_GESCHLECHT, 'm');
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_STIMME, 'de-mann');
    sprich('Danke');
    expect(letzteStimme()).toBe('de-mann');
  });

  it('a voice chosen by name determines the gender for sentences in other languages too', () => {
    setzeStimme('de-mann');
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_GESCHLECHT)).toBe('m');
    sprich('Merci', 'fr');
    expect(letzteStimme()).toBe('fr-mann');
    setzeGeschlecht('w');
    sprich('Merci', 'fr');
    expect(letzteStimme()).toBe('fr-frau');
  });

  it('reports no voice for languages without bundled audio and without a device voice and hides the group', () => {
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        speaking: false,
        pending: false,
        paused: false,
        getVoices: () => [],
        speak: vi.fn(),
        cancel: vi.fn(),
        resume: vi.fn(),
        addEventListener: vi.fn(),
      },
      configurable: true,
    });
    document.documentElement.lang = 'es';
    document.body.innerHTML = `
      <script type="application/json" id="sh-texte">${JSON.stringify({ sprache: 'es', t: { stimmProbe: 'Hola' } })}</script>
      <script type="application/json" id="sh-audio">${JSON.stringify({ sprache: 'es', w: {}, m: {}, laden: {} })}</script>
      <div id="root">
        <div data-sh-stimmen>
          <div data-sh-eigene-gruppe><ul data-sh-eigene-liste data-w="F" data-m="M"></ul></div>
          <div data-sh-geraet-gruppe><ul data-sh-stimmen-liste></ul></div>
        </div>
      </div>
    `;
    const ab = new AbortController();
    initStimme(ab.signal, () => undefined);
    setzeGeschlecht('w');
    expect(hatStimme('es')).toBe(false);
    const root = document.getElementById('root')!;
    const zeige = stimmenWahl(root, ab.signal);
    zeige();
    expect(root.querySelector<HTMLElement>('[data-sh-eigene-gruppe]')!.hidden).toBe(true);
    expect(root.querySelectorAll('[data-sh-eigene-liste] li')).toHaveLength(0);
    ab.abort();
  });

  it('does not crash on unusual region subtags in voice.lang', () => {
    const sonder = { voiceURI: 'de-sonder', lang: 'de-1996', localService: true, name: 'Sonder', default: false } as SpeechSynthesisVoice;
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        speaking: false,
        pending: false,
        paused: false,
        getVoices: () => [frau, sonder],
        speak: vi.fn(),
        cancel: vi.fn(),
        resume: vi.fn(),
        addEventListener: vi.fn(),
      },
      configurable: true,
    });
    document.body.innerHTML = `
      <script type="application/json" id="sh-texte">${JSON.stringify({ sprache: 'de', t: { stimmProbe: 'Hallo' } })}</script>
      <script type="application/json" id="sh-audio">${JSON.stringify({ sprache: 'de', w: { Hallo: 'abc' }, m: {}, laden: {} })}</script>
      <div id="root">
        <div data-sh-stimmen>
          <div data-sh-eigene-gruppe><ul data-sh-eigene-liste data-w="F" data-m="M"></ul></div>
          <div data-sh-geraet-gruppe><ul data-sh-stimmen-liste data-w="weiblich" data-m="männlich"></ul></div>
        </div>
      </div>
    `;
    const ab = new AbortController();
    const root = document.getElementById('root')!;
    const zeige = stimmenWahl(root, ab.signal);
    expect(() => zeige()).not.toThrow();
    expect(root.querySelectorAll('[data-sh-stimmen-liste] li')).toHaveLength(2);
    ab.abort();
  });
});

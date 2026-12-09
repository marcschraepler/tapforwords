// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '../constants';
import { aktivesGeschlecht, hatStimme, initStimme, setzeGeschlecht, setzeStimme, sprich, stoppe } from '../client/sprechhilfe-sprechen';
import { stimmenWahl } from '../client/sprechhilfe-meine';

/**
 * Kette Einstellung → Speicher → Ansage. Fehler vom 07.12.2026: Nach dem Wechsel auf eine männliche
 * Stimme sprach der Startbildschirm weiter weiblich, weil „Zurück“ ihn aus dem bfcache mit der alten,
 * im Modul gehaltenen Stimme zurückholte.
 */
describe('Sprechhilfe: gewählte Stimme gilt beim nächsten Satz', () => {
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

  it('Geschlecht wählen speichert und gilt sofort', () => {
    sprich('Hallo');
    expect(letzteStimme()).toBe('de-frau');
    setzeGeschlecht('m');
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_GESCHLECHT)).toBe('m');
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_STIMME)).toBe('de-mann');
    sprich('Hallo');
    expect(letzteStimme()).toBe('de-mann');
    expect(aktivesGeschlecht()).toBe('m');
  });

  it('eine auf einer anderen Seite gespeicherte Wahl gilt ohne neues Laden (bfcache)', () => {
    sprich('Hallo');
    expect(letzteStimme()).toBe('de-frau');
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_GESCHLECHT, 'm');
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_STIMME, 'de-mann');
    sprich('Danke');
    expect(letzteStimme()).toBe('de-mann');
  });

  it('eine namentlich gewählte Stimme bestimmt das Geschlecht auch für Sätze in anderer Sprache', () => {
    setzeStimme('de-mann');
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_GESCHLECHT)).toBe('m');
    sprich('Merci', 'fr');
    expect(letzteStimme()).toBe('fr-mann');
    setzeGeschlecht('w');
    sprich('Merci', 'fr');
    expect(letzteStimme()).toBe('fr-frau');
  });

  it('meldet für Sprachen ohne mitgelieferte Audios ohne Gerätestimme keine Stimme und blendet die Gruppe aus', () => {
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

  it('stürzt bei ungewöhnlichen Regions-Subtags in voice.lang nicht ab', () => {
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

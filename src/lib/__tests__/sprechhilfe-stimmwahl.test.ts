// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '../constants';
import { aktivesGeschlecht, initStimme, setzeGeschlecht, setzeStimme, sprich, stoppe } from '../client/sprechhilfe-sprechen';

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
});

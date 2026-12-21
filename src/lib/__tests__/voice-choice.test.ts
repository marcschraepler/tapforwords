// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '../constants';
import { activeGender, hasVoice, initVoice, setGender, setVoice, speak, stop } from '../client/speak';
import { voicesChoice } from '../client/mine';

/**
 * Chain setting → storage → announcement. Bug of 07.12.2026: after switching to a male
 * voice the start screen kept speaking female, because „Zurück“ brought it back from the bfcache with the old
 * voice held in the module.
 */
describe('Tap for Words: the chosen voice applies to the next sentence', () => {
  const woman = { voiceURI: 'de-frau', lang: 'de-DE', localService: true, name: 'Test Female', default: true } as SpeechSynthesisVoice;
  const man = { voiceURI: 'de-mann', lang: 'de-DE', localService: true, name: 'Test Male', default: false } as SpeechSynthesisVoice;
  const frenchwoman = { voiceURI: 'fr-frau', lang: 'fr-FR', localService: true, name: 'Essai Female', default: false } as SpeechSynthesisVoice;
  const frenchman = { voiceURI: 'fr-mann', lang: 'fr-FR', localService: true, name: 'Essai Male', default: false } as SpeechSynthesisVoice;
  let spoken: { text: string; voice: SpeechSynthesisVoice | null }[];

  beforeEach(() => {
    spoken = [];
    localStorage.clear();
    class FakeUtterance {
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
      getVoices: () => [woman, man, frenchwoman, frenchman],
      speak: (a: FakeUtterance) => spoken.push(a),
      cancel: vi.fn(),
      resume: vi.fn(),
      addEventListener: vi.fn(),
    };
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: FakeUtterance, configurable: true });
    document.documentElement.lang = 'de';
    document.body.innerHTML = `<script type="application/json" id="app-texts">${JSON.stringify({ language: 'de' })}</script>`;
    initVoice(new AbortController().signal, () => undefined);
  });

  afterEach(() => stop());

  const lastVoice = () => spoken.at(-1)?.voice?.voiceURI;

  it('choosing a gender saves and applies immediately', () => {
    speak('Hallo');
    expect(lastVoice()).toBe('de-frau');
    setGender('m');
    expect(localStorage.getItem(STORAGE_KEYS.GENDER)).toBe('m');
    expect(localStorage.getItem(STORAGE_KEYS.VOICE)).toBe('de-mann');
    speak('Hallo');
    expect(lastVoice()).toBe('de-mann');
    expect(activeGender()).toBe('m');
  });

  it('a choice saved on another page applies without reloading (bfcache)', () => {
    speak('Hallo');
    expect(lastVoice()).toBe('de-frau');
    localStorage.setItem(STORAGE_KEYS.GENDER, 'm');
    localStorage.setItem(STORAGE_KEYS.VOICE, 'de-mann');
    speak('Danke');
    expect(lastVoice()).toBe('de-mann');
  });

  it('a voice chosen by name determines the gender for sentences in other languages too', () => {
    setVoice('de-mann');
    expect(localStorage.getItem(STORAGE_KEYS.GENDER)).toBe('m');
    speak('Merci', 'fr');
    expect(lastVoice()).toBe('fr-mann');
    setGender('w');
    speak('Merci', 'fr');
    expect(lastVoice()).toBe('fr-frau');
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
      <script type="application/json" id="app-texts">${JSON.stringify({ language: 'es', t: { voiceTest: 'Hola' } })}</script>
      <script type="application/json" id="app-audio">${JSON.stringify({ sprache: 'es', w: {}, m: {}, laden: {} })}</script>
      <div id="root">
        <div data-app-voices>
          <div data-app-custom-group><ul data-app-custom-list data-w="F" data-m="M"></ul></div>
          <div data-app-device-group><ul data-app-voices-list></ul></div>
        </div>
      </div>
    `;
    const from = new AbortController();
    initVoice(from.signal, () => undefined);
    setGender('w');
    expect(hasVoice('es')).toBe(false);
    const root = document.getElementById('root')!;
    const show = voicesChoice(root, from.signal);
    show();
    expect(root.querySelector<HTMLElement>('[data-app-custom-group]')!.hidden).toBe(true);
    expect(root.querySelectorAll('[data-app-custom-list] li')).toHaveLength(0);
    from.abort();
  });

  it('does not crash on unusual region subtags in voice.lang', () => {
    const special = { voiceURI: 'de-sonder', lang: 'de-1996', localService: true, name: 'Sonder', default: false } as SpeechSynthesisVoice;
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        speaking: false,
        pending: false,
        paused: false,
        getVoices: () => [woman, special],
        speak: vi.fn(),
        cancel: vi.fn(),
        resume: vi.fn(),
        addEventListener: vi.fn(),
      },
      configurable: true,
    });
    document.body.innerHTML = `
      <script type="application/json" id="app-texts">${JSON.stringify({ language: 'de', t: { voiceTest: 'Hallo' } })}</script>
      <script type="application/json" id="app-audio">${JSON.stringify({ sprache: 'de', w: { Hallo: 'abc' }, m: {}, laden: {} })}</script>
      <div id="root">
        <div data-app-voices>
          <div data-app-custom-group><ul data-app-custom-list data-w="F" data-m="M"></ul></div>
          <div data-app-device-group><ul data-app-voices-list data-w="weiblich" data-m="männlich"></ul></div>
        </div>
      </div>
    `;
    const from = new AbortController();
    const root = document.getElementById('root')!;
    const show = voicesChoice(root, from.signal);
    expect(() => show()).not.toThrow();
    expect(root.querySelectorAll('[data-app-voices-list] li')).toHaveLength(2);
    from.abort();
  });
});

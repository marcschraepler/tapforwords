// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LANGUAGES, appContent } from '../app';
import { DEFAULT_CARD, cardContent } from '../card';
import type { Language } from '../bases';
import { STORAGE_KEYS } from '../constants';
import type { Gender } from '../voice';
import { ANDROID_BY_ID } from '../voice-table';
import { audioDirectory, cardAudioDirectory } from '../voice-data';
import { activeGender, choosableGenders, initVoice, otherVoiceForOwnSentences, setGender, speak, stop } from '../client/speak';
import { voicesChoice } from '../client/mine';

/** What a new iPhone reports, read in the simulator with iOS 27.3 on 30.12.2026 (novelty voices left out). */
const IPHONE = [
  'de-DE Anna', 'it-IT Alice', 'sv-SE Alva', 'fr-CA Amélie', 'en-GB Daniel', 'nl-BE Ellen', 'pt-PT Joana', 'en-AU Karen', 'uk-UA Lesya', 'pt-BR Luciana', 'zh-TW Meijia', 'ru-RU Milena',
  'en-IE Moira', 'es-ES Mónica', 'es-MX Paulina', 'en-IN Rishi', 'en-US Samantha', 'en-ZA Tessa', 'fr-FR Thomas', 'zh-CN Tingting', 'nl-NL Xander', 'tr-TR Yelda', 'pl-PL Zosia',
].map((entry) => {
  const [lang, name] = entry.split(' ') as [string, string];
  return { lang, name, voiceURI: `com.apple.voice.super-compact.${lang}.${name.normalize('NFD').replace(/\p{M}/gu, '')}`, localService: true, default: false };
});
/** Languages in which a new iPhone offers only its one voice: no recordings (docs/speech-audio.md). */
const ONE_VOICE: readonly Language[] = ['tr', 'zh'];

describe('One voice for tiles and card', () => {
  let heard: Set<string>;
  let voices: unknown[];
  const OWN = 'Own words.';

  const open = (language: Language) => {
    localStorage.clear();
    document.body.innerHTML = `<script type="application/json" id="app-texts">${JSON.stringify({ language, t: { voiceTest: 'Test' } })}</script><script type="application/json" id="app-audio">${audioDirectory(language)}</script><script type="application/json" id="app-card-audio">${cardAudioDirectory(language)}</script>`;
  };
  const listen = async (text: string, parts?: readonly string[]) => {
    heard = new Set();
    speak(text, undefined, parts);
    await vi.advanceTimersByTimeAsync(20_000);
    stop();
    return [...heard];
  };

  beforeEach(() => {
    vi.useFakeTimers();
    voices = IPHONE;
    vi.stubGlobal('SpeechSynthesisUtterance', class { voice?: { name: string }; onstart?: () => void; onend?: () => void; constructor(public text: string) {} });
    vi.stubGlobal('speechSynthesis', {
      getVoices: () => voices, cancel: () => undefined, resume: () => undefined, addEventListener: () => undefined,
      speak: (u: { voice: { name: string }; onstart?: () => void; onend?: () => void }) => {
        heard.add(u.voice.name);
        setTimeout(() => { u.onstart?.(); setTimeout(() => u.onend?.(), 50); }, 5);
      },
    });
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
      heard.add(`recording ${/\/([wm])\/[^/]+$/.exec(this.src)![1]}`);
      setTimeout(() => { this.onplaying?.(new Event('playing')); this.onended?.(new Event('ended')); }, 20);
      return Promise.resolve();
    });
  });
  afterEach(() => {
    stop();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    localStorage.clear();
    document.body.innerHTML = '';
  });

  const cases = LANGUAGES.flatMap((language) => ([null, 'w', 'm'] as const).map((choice) => [language, choice] as const));

  it.each(cases)('new iPhone, %s, choice %s: tile and card sound the same, and the notice tells when own words do not', async (language, choice) => {
    open(language);
    if (choice) setGender(choice);
    const t = appContent(language).karte;
    const card = cardContent(t, DEFAULT_CARD);
    const tile = await listen(Object.keys((JSON.parse(audioDirectory(language)) as { m: Record<string, string> }).m)[0] ?? 'Tile');
    expect(tile).toHaveLength(1);
    expect(await listen(card.spoken, card.parts)).toEqual(tile);
    const own = cardContent(t, { ...DEFAULT_CARD, eigeneBitte: OWN });
    const mixed = await listen(own.spoken, own.parts);
    expect(await listen(OWN)).toEqual(otherVoiceForOwnSentences() ? mixed.filter((v) => v !== tile[0]) : tile);
    expect(mixed.length > 1).toBe(otherVoiceForOwnSentences());
    if (choice && choosableGenders().length === 2) expect(activeGender()).toBe(choice);
  });

  it.each(LANGUAGES)('new iPhone, %s: without a choice one voice says everything, and the settings can name it', (language) => {
    open(language);
    expect(otherVoiceForOwnSentences()).toBe(false);
    expect(activeGender()).not.toBeNull();
    expect(choosableGenders()).toHaveLength(ONE_VOICE.includes(language) ? 1 : 2);
  });

  it.each(LANGUAGES)('Android with the Google voices, %s: the settings can name the voice, and both genders can be chosen', (language) => {
    voices = Object.keys(ANDROID_BY_ID).map((id) => ({ lang: id.replace(/-(x-.*|language)$/, ''), name: id, voiceURI: id, localService: true, default: false }));
    open(language);
    expect(activeGender()).not.toBeNull();
    for (const choice of ['w', 'm'] as const) {
      setGender(choice);
      expect(activeGender()).toBe(choice);
    }
  });

  it('a voice of the device replaces an earlier choice of the recordings', () => {
    open('de');
    localStorage.setItem(STORAGE_KEYS.VOICE, 'sprechhilfe:w');
    setGender('w');
    expect(otherVoiceForOwnSentences()).toBe(false);
  });

  it.each([['de', 'm', false, false], ['de', 'w', false, true], ['tr', null, true, true]] as const)('voice settings in %s, choice %s: choice hidden %s, notice hidden %s', (language, choice: Gender | null, noChoice, noNotice) => {
    const page = new DOMParser().parseFromString(readFileSync(`dist${appContent(language).pfade.ton}index.html`, 'utf8'), 'text/html');
    open(language);
    if (choice) setGender(choice);
    document.body.append(document.importNode(page.querySelector('main')!, true));
    const from = new AbortController();
    initVoice(from.signal, () => undefined);
    voicesChoice(document.body, from.signal)();
    from.abort();
    expect(document.querySelector<HTMLElement>('[data-app-gender-choice]')!.hidden).toBe(noChoice);
    const notice = document.querySelector<HTMLElement>('[data-app-own-sentences]')!;
    expect(notice.hidden).toBe(noNotice);
    expect(notice.querySelector('a')!.getAttribute('href')).toBe(appContent(language).pfade.stimmenNeu);
  });
});

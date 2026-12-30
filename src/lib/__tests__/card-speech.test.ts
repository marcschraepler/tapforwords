// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LANGUAGES, appContent } from '../app';
import { recordedTexts } from '../audio-texts';
import { DEFAULT_CARD, DIFFICULT_IDS, HEAD_IDS, REQUEST_IDS, cardContent, cardSpeech, type Card } from '../card';
import type { Language } from '../bases';
import { CARD_TEXTS } from '../card-texts';
import { STORAGE_KEYS } from '../constants';
import { SORT_TEXTS } from '../sort-texts';
import { cardAudioDirectory } from '../voice-data';
import { SOUND_ERROR_EVENT, speak, speaksCurrent, stop } from '../client/speak';

const FULL: Card = { ...DEFAULT_CARD, schwer: [...DIFFICULT_IDS], bitten: [...REQUEST_IDS], dank: true };

describe('Aphasia card: the chosen voice reads it aloud', () => {
  it.each(LANGUAGES)('has a recorded piece for everything a card can say, except own words (%s)', (language) => {
    const t = appContent(language).karte;
    const recorded = new Set(recordedTexts(language));
    for (const kopf of HEAD_IDS) for (const part of cardContent(t, { ...FULL, kopf }).parts) expect(recorded.has(part), part).toBe(true);
    const own = cardContent(t, { ...FULL, kopf: 'eigen', eigen: 'Own title.', eigeneBitte: 'Own request.' }).parts;
    expect(own.filter((part) => !recorded.has(part))).toEqual(['Own title.', 'Own request.']);
  });
});

describe('Aphasia card: where the voice is chosen', () => {
  // Marc's decision of 30.12.2026: one voice for everything, chosen in the settings only.
  it.each(LANGUAGES)('neither “My aphasia card” nor the editor offers a voice of its own (%s)', (language) => {
    const f = appContent(language);
    const page = (path: string) => new DOMParser().parseFromString(readFileSync(`dist${path}index.html`, 'utf8'), 'text/html');
    for (const path of [f.pfade.karteVerwalten, f.pfade.karteBearbeiten]) expect(page(path).querySelectorAll(`main a[href="${f.pfade.ton}"], main [data-app-gender-value]`), path).toHaveLength(0);
    expect(page(f.pfade.hilfe).querySelectorAll(`main a[href="${f.pfade.ton}"]`)).toHaveLength(1);
  });

  // Marc's decision of 30.12.2026 (docs/aphasia-card-product-strategy.md), not to be rearranged in passing.
  it.each(LANGUAGES)('the editor keeps its order: title, question with the requests, more, personal details, done (%s)', (language) => {
    const f = appContent(language);
    const page = new DOMParser().parseFromString(readFileSync(`dist${f.pfade.karteBearbeiten}index.html`, 'utf8'), 'text/html');
    expect(page.querySelector('h1 [data-app-card-main]')!.textContent).toBe(f.cardPage.editTitle);
    const main = page.querySelector('form [data-app-card-main]')!;
    const c = CARD_TEXTS[language];
    const [question, person] = main.querySelectorAll('h2');
    expect([...main.querySelectorAll('h2')].map((h) => h.textContent)).toEqual([c.editTitle, c.personal]);
    expect(page.querySelectorAll('.app-intro')).toHaveLength(0);
    expect([...main.querySelectorAll('p')].map((p) => p.textContent)).toEqual([SORT_TEXTS[language].statements[0], c.personalOptional, c.personalLocal]);
    expect([...main.querySelectorAll('.skb-person input')].map((x) => x.getAttribute('name'))).toEqual(['name', 'kontaktName', 'kontaktTelefon']);
    expect(main.querySelectorAll('[required]')).toHaveLength(0);
    const parts = [question, main.querySelector('[data-app-card-sort]'), main.querySelector('[data-app-card-open-more]'), person, main.querySelector('input[name="kontaktTelefon"]'), page.querySelector('[data-app-card-done]')];
    parts.slice(1).forEach((part, i) => expect(parts[i]!.compareDocumentPosition(part!) & Node.DOCUMENT_POSITION_FOLLOWING, String(i)).toBeTruthy());
  });

  it('the card page knows the card recordings of every other language that has some', () => {
    const others = JSON.parse(cardAudioDirectory('de')) as Record<string, Record<'w' | 'm', Record<string, string>>>;
    expect(Object.keys(others).sort()).toEqual(['en', 'es', 'fr', 'it', 'nl', 'pl', 'pt', 'ru', 'sv', 'uk']);
    for (const [language, files] of Object.entries(others)) expect(Object.keys(files.m).sort(), language).toEqual([...new Set(cardSpeech(appContent(language as Language).karte))].sort());
  });
});

describe('Aphasia card: playing the pieces', () => {
  let log: string[];
  let voices: unknown[];
  let broken: string;
  const parts = ['Eins.', 'Zwei.', 'Eigenes.', 'Drei.'];
  const settle = () => vi.advanceTimersByTimeAsync(3000);

  beforeEach(() => {
    vi.useFakeTimers();
    log = [];
    broken = '';
    voices = [{ voiceURI: 'x', name: 'Deutsch', lang: 'de-DE', localService: true, default: true }];
    localStorage.setItem(STORAGE_KEYS.GENDER, 'm');
    const files = { 'Eins.': '1', 'Zwei.': '2', 'Drei.': '3' };
    document.body.innerHTML = `<script type="application/json" id="app-texts">{"language":"de"}</script><script type="application/json" id="app-audio">${JSON.stringify({ sprache: 'de', w: files, m: files, laden: {} })}</script>`;
    vi.stubGlobal('SpeechSynthesisUtterance', class { onstart?: () => void; onend?: () => void; constructor(public text: string) {} });
    vi.stubGlobal('speechSynthesis', {
      getVoices: () => voices, cancel: () => undefined, resume: () => undefined, addEventListener: () => undefined, removeEventListener: () => undefined,
      speak: (u: { text: string; onstart?: () => void; onend?: () => void }) => {
        log.push(`device ${u.text}`);
        setTimeout(() => { u.onstart?.(); setTimeout(() => u.onend?.(), 100); }, 10);
      },
    });
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
      const name = this.src.replace(/.*audio\//, '');
      log.push(name);
      setTimeout(() => (broken && name.includes(broken) ? this.onerror?.(new Event('error')) : (this.onplaying?.(new Event('playing')), this.onended?.(new Event('ended')))), 50);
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

  it('plays the recordings of the chosen voice in order and ends once', async () => {
    expect(speak('Eins. Zwei. Drei.', undefined, ['Eins.', 'Zwei.', 'Drei.'])).toBe(true);
    await settle();
    expect(log).toEqual(['de/m/1.m4a', 'de/m/2.m4a', 'de/m/3.m4a']);
    expect(speaksCurrent()).toBe(false);
  });

  it('lets the device say only what the person wrote', async () => {
    speak(parts.join(' '), undefined, parts);
    await settle();
    expect(log).toEqual(['de/m/1.m4a', 'de/m/2.m4a', 'device Eigenes.', 'de/m/3.m4a']);
  });

  it.each(['m', null] as const)('keeps the voice of the settings when the card is shown in another language (choice: %s)', async (choice) => {
    // Device: a man for German, only a woman for English.
    voices = [
      { voiceURI: 'x', name: 'German male', lang: 'de-DE', localService: true, default: true },
      { voiceURI: 'y', name: 'English female', lang: 'en-US', localService: true, default: false },
    ];
    if (!choice) localStorage.removeItem(STORAGE_KEYS.GENDER);
    document.body.insertAdjacentHTML('beforeend', '<script type="application/json" id="app-card-audio">{"en":{"w":{"One.":"1","Two.":"2"},"m":{"One.":"1","Two.":"2"}}}</script>');
    expect(speak('One. Two.', 'en', ['One.', 'Two.'])).toBe(true);
    await settle();
    expect(log).toEqual(['en/m/1.m4a', 'en/m/2.m4a']);
  });

  it('stops for good, also between two sentences', async () => {
    speak(parts.join(' '), undefined, parts);
    await vi.advanceTimersByTimeAsync(100);
    stop();
    await settle();
    expect(log).toEqual(['de/m/1.m4a']);
    expect(speaksCurrent()).toBe(false);
  });

  it('goes on with the device voice when a recording is missing', async () => {
    broken = '/2.';
    speak(parts.join(' '), undefined, parts);
    await settle();
    expect(log).toEqual(['de/m/1.m4a', 'de/m/2.m4a', 'device Zwei. Eigenes. Drei.']);
  });

  it('says that something stayed silent when there is no device voice for own words', async () => {
    voices = [];
    const silent = vi.fn();
    document.addEventListener(SOUND_ERROR_EVENT, silent);
    speak(parts.join(' '), undefined, parts);
    await settle();
    document.removeEventListener(SOUND_ERROR_EVENT, silent);
    expect(log).toEqual(['de/m/1.m4a', 'de/m/2.m4a', 'de/m/3.m4a']);
    expect(silent).toHaveBeenCalledOnce();
  });
});

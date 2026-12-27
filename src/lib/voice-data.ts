import voicesData from '../data/voices.json';
import audioData from '../data/audio.json';
import { loadData } from './schemas/helpers';
import { AppAudioSchema, AppVoicesSchema } from './schemas/voices';
import { LANGUAGES, appContent } from './app';
import type { Language } from './bases';
import { cardSpeech } from './card';

const VOICES = loadData('voices.json', AppVoicesSchema, voicesData);
const AUDIO = loadData('audio.json', AppAudioSchema, audioData);

export const voicesOf = (language: Language) => VOICES.stimmen.filter((s) => s.sprache === language);

/** Embedded in the page as JSON; `<` is escaped so that no sentence can end the script element. */
export const audioDirectory = (language: Language): string => {
  const load = Object.fromEntries(VOICES.ladenAktiv ? voicesOf(language).filter((s) => s.ladbar).map((s) => [s.art, (s.groesseMb ?? 0) + VOICES.laufzeitMb]) : []);
  return JSON.stringify({ sprache: language, ...(AUDIO[language] ?? { w: {}, m: {} }), laden: load }).replace(/</g, '\\u003c');
};

/** The card can be read aloud in another language than the page: its recordings in all other languages, nothing else of them. */
export const cardAudioDirectory = (page: Language): string => {
  const only = (files: Record<string, string>, texts: Set<string>) => Object.fromEntries(Object.entries(files).filter(([text]) => texts.has(text)));
  const others = LANGUAGES.filter((language) => language !== page && AUDIO[language]).map((language) => {
    const texts = new Set(cardSpeech(appContent(language).karte));
    return [language, { w: only(AUDIO[language]!.w, texts), m: only(AUDIO[language]!.m, texts) }];
  });
  return JSON.stringify(Object.fromEntries(others)).replace(/</g, '\\u003c');
};

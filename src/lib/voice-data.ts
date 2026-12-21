import voicesData from '../data/voices.json';
import audioData from '../data/audio.json';
import { loadData } from './schemas/helpers';
import { AppAudioSchema, AppVoicesSchema } from './schemas/voices';
import type { Language } from './bases';

const VOICES = loadData('voices.json', AppVoicesSchema, voicesData);
const AUDIO = loadData('audio.json', AppAudioSchema, audioData);

export const voicesOf = (language: Language) => VOICES.stimmen.filter((s) => s.sprache === language);

/** Embedded in the page as JSON; `<` is escaped so that no sentence can end the script element. */
export const audioDirectory = (language: Language): string => {
  const load = Object.fromEntries(VOICES.ladenAktiv ? voicesOf(language).filter((s) => s.ladbar).map((s) => [s.art, (s.groesseMb ?? 0) + VOICES.laufzeitMb]) : []);
  return JSON.stringify({ sprache: language, ...(AUDIO[language] ?? { w: {}, m: {} }), laden: load }).replace(/</g, '\\u003c');
};

import stimmenData from '../data/voices.json';
import audioData from '../data/audio.json';
import { ladeDaten } from './schemas/helpers';
import { SprechhilfeAudioSchema, SprechhilfeStimmenSchema } from './schemas/voices';
import type { Sprache } from './bases';

const STIMMEN = ladeDaten('voices.json', SprechhilfeStimmenSchema, stimmenData);
const AUDIO = ladeDaten('audio.json', SprechhilfeAudioSchema, audioData);

export const stimmenDer = (sprache: Sprache) => STIMMEN.stimmen.filter((s) => s.sprache === sprache);

/** Embedded in the page as JSON; `<` is escaped so that no sentence can end the script element. */
export const audioVerzeichnis = (sprache: Sprache): string => {
  const laden = Object.fromEntries(STIMMEN.ladenAktiv ? stimmenDer(sprache).filter((s) => s.ladbar).map((s) => [s.art, (s.groesseMb ?? 0) + STIMMEN.laufzeitMb]) : []);
  return JSON.stringify({ sprache, ...(AUDIO[sprache] ?? { w: {}, m: {} }), laden }).replace(/</g, '\\u003c');
};

import stimmenData from '../data/sprechhilfe-stimmen.json';
import audioData from '../data/sprechhilfe-audio.json';
import { ladeDaten } from './schemas/hilfen';
import { SprechhilfeAudioSchema, SprechhilfeStimmenSchema } from './schemas/sprechhilfe-stimmen';
import type { Sprache } from './sprechhilfe-basen';

const STIMMEN = ladeDaten('sprechhilfe-stimmen.json', SprechhilfeStimmenSchema, stimmenData);
const AUDIO = ladeDaten('sprechhilfe-audio.json', SprechhilfeAudioSchema, audioData);

export const stimmenDer = (sprache: Sprache) => STIMMEN.stimmen.filter((s) => s.sprache === sprache);

/** Embedded in the page as JSON; `<` is escaped so that no sentence can end the script element. */
export const audioVerzeichnis = (sprache: Sprache): string => {
  const laden = Object.fromEntries(STIMMEN.ladenAktiv ? stimmenDer(sprache).filter((s) => s.ladbar).map((s) => [s.art, (s.groesseMb ?? 0) + STIMMEN.laufzeitMb]) : []);
  return JSON.stringify({ sprache, ...(AUDIO[sprache] ?? { w: {}, m: {} }), laden }).replace(/</g, '\\u003c');
};

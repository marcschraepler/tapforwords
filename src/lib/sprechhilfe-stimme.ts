import type { Sprache } from './sprechhilfe-basen';
import { ANDROID_NACH_KENNUNG, APPLE_NACH_KENNUNG, APPLE_NACH_NAME, MICROSOFT_NACH_NAME, type Geschlecht } from './sprechhilfe-stimmen-tabelle';

/**
 * Stimme und Tempo der Sprechhilfe. Ohne DOM, damit Tests die Auswahl prüfen.
 *
 * Eine Stimme, die über das Netz spricht (etwa „Google Deutsch“ in Chrome am
 * Computer), schickt den Satz an einen Dienst. Das tut die Sprechhilfe nie:
 * Es zählen nur Stimmen, die das Gerät selbst mitbringt (`localService`).
 */

/** Etwa 150 Wörter pro Minute ist das bevorzugte Tempo (Hux et al. 2020, PMID 31689376); manche folgen langsamer besser. */
export const TEMPO = { langsam: 0.75, normal: 0.85, schneller: 1 } as const;
export type TempoName = keyof typeof TEMPO;
export const TEMPO_STANDARD: TempoName = 'normal';

export function tempoName(roh: string | null): TempoName {
  return roh && roh in TEMPO ? (roh as TempoName) : TEMPO_STANDARD;
}

export interface StimmeInfo {
  lang: string;
  localService: boolean;
  name?: string;
  voiceURI?: string;
}

const sprache = (lang: string) => lang.toLowerCase().replace('_', '-');

const VORRANG: Record<Sprache, readonly string[]> = {
  de: ['de-de'],
  fr: ['fr-ca', 'fr-ch', 'fr-fr'],
  it: ['it-ch', 'it-it'],
  en: ['en-us', 'en-ca', 'en-gb', 'en-ie', 'en-au'],
  sv: ['sv-se', 'sv-fi'],
  es: ['es-es', 'es-mx', 'es-419', 'es-us', 'es-ar'],
  pt: ['pt-br', 'pt-pt'],
  nl: ['nl-nl', 'nl-be'],
  pl: ['pl-pl'],
};

/**
 * Sprachen des Geräts (`navigator.languages`), klein geschrieben. Eine Stimme in genau der Region
 * des Geräts geht der festen Reihenfolge vor: Wer sein Telefon auf „English (US)“ stellt, hört
 * amerikanisches Englisch, auch wenn VORRANG britisches zuerst nennt.
 */
let geraeteSprachen: readonly string[] = [];
export function setzeGeraeteSprachen(sprachen: readonly string[]): void {
  geraeteSprachen = sprachen.map((s) => sprache(s));
}

/** Apples Klang- und Scherzstimmen (Eloquence, Effekte): verständlich sprechen die übrigen. */
const KUNSTSTIMME = /^com\.apple\.(eloquence|speech\.synthesis\.voice)\./;
/** Chrome meldet dieselben Stimmen nur mit ihrem Namen, ohne Kennung. */
const KUNSTNAME =
  /^(Eddy|Flo|Grandma|Grandpa|Jacques|Monster|Reed|Rocko|Sandy|Shelley|Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Fred|Good News|Jester|Junior|Kathy|Organ|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox|Flüstern|Glocken|Gute Neuigkeiten|Katrin|Orgel|Schlechte Neuigkeiten|Seifenblasen|Spaßvogel)( \(|$)/;

/** Lokale Stimmen der Seitensprache, die von VORRANG zuerst. Kunststimmen nur, wenn es sonst keine gibt. */
export function lokaleStimmen<T extends StimmeInfo>(stimmen: readonly T[], gewuenscht: Sprache = 'de'): T[] {
  const lokal = stimmen.filter((s) => s.localService && sprache(s.lang).split('-')[0] === gewuenscht);
  const natuerlich = lokal.filter((s) => !KUNSTSTIMME.test(s.voiceURI ?? '') && !KUNSTNAME.test(s.name ?? ''));
  const rang = (s: T) => {
    if (geraeteSprachen.includes(sprache(s.lang))) return -1;
    const platz = VORRANG[gewuenscht].indexOf(sprache(s.lang));
    return platz < 0 ? VORRANG[gewuenscht].length : platz;
  };
  return [...(natuerlich.length ? natuerlich : lokal)].sort((a, b) => rang(a) - rang(b));
}

export type { Geschlecht };

/** Nur was Stimmname oder die Tabellen sicher sagen; sonst `null`. */
export function geschlecht(s: StimmeInfo): Geschlecht | null {
  const name = (s.name ?? '').toLowerCase();
  const voll = `${name} ${(s.voiceURI ?? '').toLowerCase()}`;
  if (/\b(female|weiblich|femme|femminile|kvinna|kvinnlig|femenina|feminina|vrouw|kobieta)\b/.test(voll)) return 'w';
  if (/\b(male|männlich|homme|maschile|manlig|masculina|masculino|man|mężczyzna)\b/.test(voll)) return 'm';
  const microsoft = /^microsoft (\p{L}+)/u.exec(name)?.[1];
  return (
    APPLE_NACH_KENNUNG[s.voiceURI ?? ''] ??
    ANDROID_NACH_KENNUNG[s.voiceURI ?? ''] ??
    (microsoft ? MICROSOFT_NACH_NAME[microsoft] : APPLE_NACH_NAME[`${sprache(s.lang).split('-u-')[0]}|${name.replace(/ \(.*$/, '').normalize('NFD').replace(/\p{M}/gu, '')}`]) ??
    null
  );
}

/**
 * Die gewählte Stimme, solange das Gerät sie noch hat und sie zum gewünschten Geschlecht passt,
 * sonst die erste passende, sonst die erste lokale; ohne lokale keine Sprachausgabe (`null`).
 */
export function waehleStimme<T extends StimmeInfo>(stimmen: readonly T[], gewuenscht: Sprache = 'de', gewaehlt: string | null = null, art: Geschlecht | null = null): T | null {
  const lokal = lokaleStimmen(stimmen, gewuenscht);
  const eigene = lokal.find((s) => s.voiceURI === gewaehlt);
  if (art) {
    if (eigene && geschlecht(eigene) === art) return eigene;
    const passend = lokal.find((s) => geschlecht(s) === art);
    if (passend) return passend;
  }
  return eigene ?? lokal[0] ?? null;
}

/** Gespeicherter Wert für eine mitgelieferte Stimme statt einer `voiceURI` des Geräts. */
export const eigeneKennung = (art: Geschlecht) => `sprechhilfe:${art}` as const;
const eigeneArt = (wert: string | null): Geschlecht | null => (wert === eigeneKennung('w') ? 'w' : wert === eigeneKennung('m') ? 'm' : null);

export type Entscheidung<T> = { typ: 'geraet'; stimme: T } | { typ: 'sprechhilfe'; art: Geschlecht };

/**
 * Das gewünschte Geschlecht geht allem vor (Marc, 07.12.2026): Kennt das Gerät keine Stimme sicher
 * in dieser Art, spricht die mitgelieferte. Ohne Wunsch bleibt es bei der Gerätestimme.
 */
export function entscheideStimme<T extends StimmeInfo>(stimmen: readonly T[], gewuenscht: Sprache = 'de', gewaehlt: string | null = null, art: Geschlecht | null = null): Entscheidung<T> | null {
  const eigene = eigeneArt(gewaehlt);
  if (eigene && (!art || art === eigene)) return { typ: 'sprechhilfe', art: eigene };
  const geraet = waehleStimme(stimmen, gewuenscht, gewaehlt, art);
  if (art && (!geraet || geschlecht(geraet) !== art)) return { typ: 'sprechhilfe', art };
  return geraet ? { typ: 'geraet', stimme: geraet } : null;
}

/** So viele Gerätestimmen stehen sichtbar in der Liste; die übrigen liegen hinter „Weitere Stimmen zeigen“. */
export const STIMMEN_VORN = 5;

/**
 * Teilt die sortierten Gerätestimmen (siehe `lokaleStimmen`): vorn die Region der ersten Stimme,
 * also meist die des Geräts, höchstens `STIMMEN_VORN`, mindestens drei, wenn es so viele gibt.
 * Die gewählte Stimme steht immer vorn, damit niemand sie suchen muss.
 */
export function teileStimmen<T extends StimmeInfo>(stimmen: readonly T[], gewaehlt: string | null = null): { vorn: T[]; rest: T[] } {
  if (stimmen.length <= STIMMEN_VORN) return { vorn: [...stimmen], rest: [] };
  const region = sprache(stimmen[0].lang);
  const vorn = stimmen.filter((s) => sprache(s.lang) === region).slice(0, STIMMEN_VORN);
  for (const s of stimmen) {
    if (vorn.length >= 3) break;
    if (!vorn.includes(s)) vorn.push(s);
  }
  const aktiv = stimmen.find((s) => s.voiceURI === gewaehlt);
  if (aktiv && !vorn.includes(aktiv)) vorn.push(aktiv);
  return { vorn, rest: stimmen.filter((s) => !vorn.includes(s)) };
}

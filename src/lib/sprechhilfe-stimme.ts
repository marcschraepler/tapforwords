import type { Sprache } from './sprechhilfe-basen';
import { ANDROID_NACH_KENNUNG, APPLE_NACH_KENNUNG, APPLE_NACH_NAME, MICROSOFT_NACH_NAME, type Geschlecht } from './sprechhilfe-stimmen-tabelle';

/**
 * Voice and speed of the Sprechhilfe. Without DOM so that tests can check the selection.
 *
 * A voice that speaks over the network (such as “Google Deutsch” in Chrome on the
 * computer) sends the sentence to a service. The Sprechhilfe never does that:
 * only voices the device itself provides count (`localService`).
 */

/** About 150 words per minute is the preferred speed (Hux et al. 2020, PMID 31689376); some follow better when slower. */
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
 * Languages of the device (`navigator.languages`), in lower case. A voice in exactly the region
 * of the device takes precedence over the fixed order: whoever sets the phone to “English (US)” hears
 * American English, even though VORRANG lists British first.
 */
let geraeteSprachen: readonly string[] = [];
export function setzeGeraeteSprachen(sprachen: readonly string[]): void {
  geraeteSprachen = sprachen.map((s) => sprache(s));
}

/** Apple’s sound and novelty voices (Eloquence, effects): the others speak intelligibly. */
const KUNSTSTIMME = /^com\.apple\.(eloquence|speech\.synthesis\.voice)\./;
/** Chrome reports the same voices only by name, without an identifier. */
const KUNSTNAME =
  /^(Eddy|Flo|Grandma|Grandpa|Jacques|Monster|Reed|Rocko|Sandy|Shelley|Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Fred|Good News|Jester|Junior|Kathy|Organ|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox|Flüstern|Glocken|Gute Neuigkeiten|Katrin|Orgel|Schlechte Neuigkeiten|Seifenblasen|Spaßvogel)( \(|$)/;

/** Local voices of the page language, those from VORRANG first. Artificial voices only if there are no others. */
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

/** Only what the voice name or the tables say for certain; otherwise `null`. */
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
 * The selected voice as long as the device still has it and it matches the desired gender,
 * otherwise the first matching one, otherwise the first local one; without a local one no speech output (`null`).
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

/** Stored value for a bundled voice instead of a `voiceURI` of the device. */
export const eigeneKennung = (art: Geschlecht) => `sprechhilfe:${art}` as const;
const eigeneArt = (wert: string | null): Geschlecht | null => (wert === eigeneKennung('w') ? 'w' : wert === eigeneKennung('m') ? 'm' : null);

export type Entscheidung<T> = { typ: 'geraet'; stimme: T } | { typ: 'sprechhilfe'; art: Geschlecht };

/**
 * The desired gender overrides everything (Marc, 07.12.2026): if the device knows no voice reliably
 * of that kind, the bundled one speaks. Without a preference the device voice stays.
 */
export function entscheideStimme<T extends StimmeInfo>(stimmen: readonly T[], gewuenscht: Sprache = 'de', gewaehlt: string | null = null, art: Geschlecht | null = null): Entscheidung<T> | null {
  const eigene = eigeneArt(gewaehlt);
  if (eigene && (!art || art === eigene)) return { typ: 'sprechhilfe', art: eigene };
  const geraet = waehleStimme(stimmen, gewuenscht, gewaehlt, art);
  if (art && (!geraet || geschlecht(geraet) !== art)) return { typ: 'sprechhilfe', art };
  return geraet ? { typ: 'geraet', stimme: geraet } : null;
}

/** This many device voices are visible in the list; the rest are behind “Weitere Stimmen zeigen”. */
export const STIMMEN_VORN = 5;

/**
 * Splits the sorted device voices (see `lokaleStimmen`): first the region of the first voice,
 * that is usually the device’s, at most `STIMMEN_VORN`, at least three if there are that many.
 * The selected voice is always at the front so that nobody has to look for it.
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

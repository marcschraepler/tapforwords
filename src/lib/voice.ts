import type { Language } from './bases';
import { ANDROID_BY_ID, APPLE_BY_ID, APPLE_BY_NAME, MICROSOFT_BY_NAME, type Gender } from './voice-table';

/**
 * Voice and speed of the Sprechhilfe. Without DOM so that tests can check the selection.
 *
 * A voice that speaks over the network (such as “Google Deutsch” in Chrome on the
 * computer) sends the sentence to a service. The Sprechhilfe never does that:
 * only voices the device itself provides count (`localService`).
 */

/**
 * About 150 words per minute is the preferred speed (Hux et al. 2020, PMID 31689376); some follow better when slower.
 * “Langsam” needs a clear distance from “normal”: at 0.75 a short sentence took only 0.2 s longer, and nobody heard the switch.
 */
export const TEMPO = { langsam: 0.6, normal: 0.85, schneller: 1 } as const;
export type TempoName = keyof typeof TEMPO;
export const TEMPO_DEFAULT: TempoName = 'normal';

export function tempoName(raw: string | null): TempoName {
  return raw && raw in TEMPO ? (raw as TempoName) : TEMPO_DEFAULT;
}

export interface VoiceInfo {
  lang: string;
  localService: boolean;
  name?: string;
  voiceURI?: string;
}

const language = (lang: string) => lang.toLowerCase().replaceAll('_', '-');

const PRECEDENCE: Record<Language, readonly string[]> = {
  de: ['de-de'],
  fr: ['fr-ca', 'fr-ch', 'fr-fr'],
  it: ['it-ch', 'it-it'],
  en: ['en-us', 'en-ca', 'en-gb', 'en-ie', 'en-au'],
  sv: ['sv-se', 'sv-fi'],
  es: ['es-es', 'es-mx', 'es-419', 'es-us', 'es-ar'],
  pt: ['pt-br', 'pt-pt'],
  nl: ['nl-nl', 'nl-be'],
  pl: ['pl-pl'],
  tr: ['tr-tr'],
  uk: ['uk-ua'],
  ru: ['ru-ru'],
  zh: ['zh-cn'],
};

/**
 * Languages of the device (`navigator.languages`), in lower case. A voice in exactly the region
 * of the device takes precedence over the fixed order: whoever sets the phone to “English (US)” hears
 * American English, even though VORRANG lists British first.
 */
let devicesLanguages: readonly string[] = [];
export function setDevicesLanguages(languages: readonly string[]): void {
  devicesLanguages = languages.map((s) => language(s));
}

/** Apple’s sound and novelty voices (Eloquence, effects): the others speak intelligibly. */
const SYNTHETIC_VOICE = /^com\.apple\.(eloquence|speech\.synthesis\.voice)\./;
/** Chrome reports the same voices only by name, without an identifier. */
const ARTIFICIAL_NAME =
  /^(Eddy|Flo|Grandma|Grandpa|Jacques|Monster|Reed|Rocko|Sandy|Shelley|Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Fred|Good News|Jester|Junior|Kathy|Organ|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox|Flüstern|Glocken|Gute Neuigkeiten|Katrin|Orgel|Schlechte Neuigkeiten|Seifenblasen|Spaßvogel)( \(|$)/;

/** Chinese voices also speak Cantonese or Taiwanese Mandarin; the texts are for Mainland Mandarin. Android writes `cmn` or adds the script. */
const MAINLAND_MANDARIN = /^(?:zh|cmn)(?:-#?hans)?(?:-cn)?(?:-#?hans)?$/;
const speaks = (lang: string, wanted: Language) =>
  wanted === 'zh' ? MAINLAND_MANDARIN.test(language(lang)) : language(lang).split('-')[0] === wanted;

/** Local voices of the page language, those from VORRANG first. Artificial voices only if there are no others. */
export function localVoices<T extends VoiceInfo>(voices: readonly T[], wanted: Language = 'de'): T[] {
  const local = voices.filter((s) => s.localService && speaks(s.lang, wanted));
  const natural = local.filter((s) => !SYNTHETIC_VOICE.test(s.voiceURI ?? '') && !ARTIFICIAL_NAME.test(s.name ?? ''));
  const rank = (s: T) => {
    if (devicesLanguages.includes(language(s.lang))) return -1;
    const slot = PRECEDENCE[wanted].indexOf(language(s.lang));
    return slot < 0 ? PRECEDENCE[wanted].length : slot;
  };
  return [...(natural.length ? natural : local)].sort((a, b) => rank(a) - rank(b));
}

export type { Gender };

/** Only what the voice name or the tables say for certain; otherwise `null`. */
export function gender(s: VoiceInfo): Gender | null {
  const name = (s.name ?? '').toLowerCase();
  const full = `${name} ${(s.voiceURI ?? '').toLowerCase()}`;
  if (/\b(female|weiblich|femme|femminile|kvinna|kvinnlig|femenina|feminina|vrouw|kobieta)\b/.test(full)) return 'w';
  if (/\b(male|männlich|homme|maschile|manlig|masculina|masculino|man|mężczyzna)\b/.test(full)) return 'm';
  const microsoft = /^microsoft (\p{L}+)/u.exec(name)?.[1];
  return (
    APPLE_BY_ID[s.voiceURI ?? ''] ??
    ANDROID_BY_ID[s.voiceURI ?? ''] ??
    (microsoft ? MICROSOFT_BY_NAME[microsoft] : APPLE_BY_NAME[`${language(s.lang).split('-u-')[0]}|${name.replace(/ \(.*$/, '').normalize('NFD').replace(/\p{M}/gu, '')}`]) ??
    null
  );
}

/**
 * The selected voice as long as the device still has it and it matches the desired gender,
 * otherwise the first matching one, otherwise the first local one; without a local one no speech output (`null`).
 */
export function chooseVoice<T extends VoiceInfo>(voices: readonly T[], wanted: Language = 'de', chosen: string | null = null, kind: Gender | null = null): T | null {
  const local = localVoices(voices, wanted);
  const custom = local.find((s) => s.voiceURI === chosen);
  if (kind) {
    if (custom && gender(custom) === kind) return custom;
    const matching = local.find((s) => gender(s) === kind);
    if (matching) return matching;
  }
  return custom ?? local[0] ?? null;
}

/** Stored value for a bundled voice instead of a `voiceURI` of the device. */
export const customUid = (kind: Gender) => `sprechhilfe:${kind}` as const;
const customKind = (value: string | null): Gender | null => (value === customUid('w') ? 'w' : value === customUid('m') ? 'm' : null);

export type Decision<T> = { typ: 'geraet'; stimme: T } | { typ: 'sprechhilfe'; art: Gender };

/**
 * The desired gender overrides everything (Marc, 07.12.2026): if the device knows no voice reliably
 * of that kind, the bundled one speaks. Without a preference the device voice stays.
 */
export function decideVoice<T extends VoiceInfo>(voices: readonly T[], wanted: Language = 'de', chosen: string | null = null, kind: Gender | null = null): Decision<T> | null {
  const custom = customKind(chosen);
  if (custom && (!kind || kind === custom)) return { typ: 'sprechhilfe', art: custom };
  const device = chooseVoice(voices, wanted, chosen, kind);
  if (kind && (!device || gender(device) !== kind)) return { typ: 'sprechhilfe', art: kind };
  return device ? { typ: 'geraet', stimme: device } : null;
}

/** This many device voices are visible in the list; the rest are behind “Weitere Stimmen zeigen”. */
export const VOICES_FRONT = 5;

/**
 * Splits the sorted device voices (see `localVoices`): first the region of the first voice,
 * that is usually the device’s, at most `VOICES_FRONT`, at least three if there are that many.
 * The selected voice is always at the front so that nobody has to look for it.
 */
export function partsVoices<T extends VoiceInfo>(voices: readonly T[], chosen: string | null = null): { front: T[]; rest: T[] } {
  if (voices.length <= VOICES_FRONT) return { front: [...voices], rest: [] };
  const region = language(voices[0].lang);
  const front = voices.filter((s) => language(s.lang) === region).slice(0, VOICES_FRONT);
  for (const s of voices) {
    if (front.length >= 3) break;
    if (!front.includes(s)) front.push(s);
  }
  const active = voices.find((s) => s.voiceURI === chosen);
  if (active && !front.includes(active)) front.push(active);
  return { front, rest: voices.filter((s) => !front.includes(s)) };
}

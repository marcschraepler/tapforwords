/** Contracts and pure helpers of dictation: speech on the device becomes text in a field. Nothing here touches the page or a microphone. */
import type { Language } from './bases';

/** `installable`: the browser recognises the language itself once it has fetched the language pack. */
export type DictationAvailability = 'available' | 'installable' | 'unavailable' | 'missing-language' | 'permission-denied';
/** `silent`: the microphone delivered no sound at all, so it is not about how the person spoke. */
export type DictationError = 'nothing' | 'silent' | 'denied' | 'busy' | 'unavailable' | 'language';

/** `text` is always the whole transcript of the session so far, never a piece of it. */
export type DictationEvent =
  | { sessionId: string; kind: 'started' | 'ended' }
  | { sessionId: string; kind: 'partial' | 'final'; text: string }
  | { sessionId: string; kind: 'error'; code: DictationError };

/** Every adapter recognises on the device only and reports “unavailable” rather than falling back to a server. */
export interface DictationAdapter {
  availability(locale: string): Promise<DictationAvailability>;
  /** Fetches the language pack; false if that did not work. Must be called right in the tap, browsers insist on it. */
  install?(locale: string): Promise<boolean>;
  /** Rejects with a `DictationFailure` if listening cannot begin. */
  start(options: { sessionId: string; locale: string }, notify: (event: DictationEvent) => void): Promise<void>;
  stop(sessionId: string): Promise<void>;
  cancel(sessionId: string): Promise<void>;
}

export class DictationFailure extends Error {
  override name = 'DictationFailure';
  constructor(public code: DictationError) {
    super(code);
  }
}

/** By name and not with `instanceof`: in the native apps the adapter comes from `bridge.js`, which carries a class of its own. */
export const failureCode = (error: unknown): DictationError => (error instanceof Error && error.name === 'DictationFailure' ? (error as DictationFailure).code : 'unavailable');

/** Regional variants that fit the language of the app. The first is the default; a variant set on the device comes before it. */
const LOCALES: Record<Language, readonly string[]> = {
  de: ['de-DE'],
  en: ['en-US', 'en-GB', 'en-AU', 'en-CA', 'en-IE', 'en-IN', 'en-NZ', 'en-ZA'],
  fr: ['fr-FR'],
  it: ['it-IT'],
  es: ['es-ES'],
  pt: ['pt-PT', 'pt-BR'],
  nl: ['nl-NL'],
  sv: ['sv-SE'],
  pl: ['pl-PL'],
  tr: ['tr-TR'],
  uk: ['uk-UA'],
  ru: ['ru-RU'],
  zh: ['zh-CN'],
};

export function dictationLocales(language: Language, device: readonly string[] = []): string[] {
  const fitting = LOCALES[language];
  const wanted = device.flatMap((d) => fitting.filter((l) => l.toLowerCase() === d.toLowerCase()));
  return [...new Set([...wanted, ...fitting])];
}

/** Chinese is written without spaces between words. */
const spaced = (language: Language) => language !== 'zh';

const joined = (before: string, after: string, language: Language): string => (before && after && spaced(language) ? `${before} ${after}` : before + after);

/**
 * Puts a transcript together from what a service reports. Some report everything so far each time, others begin anew after a
 * pause (`settles` marks the end of such a part). Repeated words stay: they belong to how the person speaks.
 */
export function transcriptOf(language: Language): (text: string, kind: 'partial' | 'final', settles?: boolean) => string {
  let settled = '';
  let lastPart = '';
  let open = '';
  const all = () => (open && settled && open.length > settled.length && open.toLowerCase().startsWith(settled.toLowerCase()) ? open : joined(settled, open, language));
  return (text, kind, settles = false) => {
    const part = text.trim();
    // The final report often only repeats the part that had already ended, or is empty.
    const repeats = kind === 'final' && !open && (part === lastPart || part === settled);
    if (part && !repeats) open = part;
    const whole = all();
    if (settles && open) {
      settled = whole;
      lastPart = open;
      open = '';
    }
    return whole;
  };
}

/** Cuts at a whole character, counted like `maxlength` in UTF-16 units. */
export function cutTo(text: string, max: number, language: Language): string {
  if (text.length <= max) return text;
  let end = 0;
  for (const { index, segment } of new Intl.Segmenter(language, { granularity: 'grapheme' }).segment(text)) {
    if (index + segment.length > max) break;
    end = index + segment.length;
  }
  return text.slice(0, end);
}

export interface Insertion {
  /** What goes between `start` and `end`, including the spaces it needs; empty if there is no room. */
  text: string;
  /** Not everything that was said fits. */
  cut: boolean;
}

const OPENING = /[\s([{«„“‘"'¿¡-]$/;
const CLOSING = /^[\s.,;:!?)\]}»”’…]/;

export function insertion(value: string, start: number, end: number, said: string, language: Language, max = Infinity): Insertion {
  const words = said.trim();
  const before = value.slice(0, start);
  const after = value.slice(end);
  if (!words) return { text: '', cut: false };
  const lead = spaced(language) && before && !OPENING.test(before) && !CLOSING.test(words) ? ' ' : '';
  const trail = spaced(language) && after && !CLOSING.test(after) ? ' ' : '';
  const room = max - before.length - after.length - lead.length - trail.length;
  const fits = room > 0 ? cutTo(words, room, language).trimEnd() : '';
  return { text: fits && lead + fits + trail, cut: fits !== words };
}

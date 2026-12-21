/**
 * Own sentences of Tap for Words: sanitise, load, pack into a link.
 * No DOM, so tests can check them directly (client/sprechhilfe.ts uses them).
 */
import { CUSTOM_MAX_COUNT, CUSTOM_MAX_LENGTH, WORD_MAX_LENGTH } from './limits';

/** Word and painted image for an own sentence. Separate from the sentence list so that links and old states stay the same. */
export interface SentenceImage {
  w?: string;
  b?: string;
}
export type SentenceImages = Record<string, SentenceImage>;

export const cleanWord = (text: string): string => text.replace(/\s+/g, ' ').trim().slice(0, WORD_MAX_LENGTH);

export function checkSentenceImages(data: unknown): SentenceImages {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  const pairs = Object.entries(data).flatMap(([sentence, value]): [string, SentenceImage][] => {
    if (!value || typeof value !== 'object') return [];
    const { w, b } = value as Record<string, unknown>;
    const word = typeof w === 'string' ? cleanWord(w) : '';
    const image = typeof b === 'string' && /^[a-z0-9-]{1,40}$/.test(b) ? b : '';
    return word || image ? [[sentence, { ...(word && { w: word }), ...(image && { b: image }) }]] : [];
  });
  return Object.fromEntries(pairs.slice(0, CUSTOM_MAX_COUNT));
}

export function loadSentenceImages(raw: string | null): SentenceImages {
  if (!raw) return {};
  try {
    return checkSentenceImages(JSON.parse(raw));
  } catch {
    return {};
  }
}

export const imageFrom = (images: SentenceImages, sentence: string): SentenceImage | undefined => (Object.hasOwn(images, sentence) ? images[sentence] : undefined);

export function cleanSentence(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, CUSTOM_MAX_LENGTH);
}

export function loadCustom(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw) as unknown;
    if (!Array.isArray(data)) return [];
    return data
      .filter((s): s is string => typeof s === 'string')
      .map(cleanSentence)
      .filter(Boolean)
      .slice(0, CUSTOM_MAX_COUNT);
  } catch {
    return [];
  }
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): string {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}

export function encodeSentences(sentences: readonly string[]): string {
  return toBase64Url(JSON.stringify(sentences));
}

export function decodeSentences(encoded: string): string[] {
  try {
    return loadCustom(fromBase64Url(encoded));
  } catch {
    return [];
  }
}

export function addTo(list: readonly string[], updated: readonly string[]): string[] {
  const result = [...list];
  for (const sentence of updated.map(cleanSentence)) {
    if (sentence && !result.includes(sentence) && result.length < CUSTOM_MAX_COUNT) result.push(sentence);
  }
  return result;
}


export interface ImportResult {
  saetze: string[];
  /** Sentences in the link, including those above the maximum number. */
  total: number;
  /** Sentences that were longer than allowed and were shortened. */
  shortened: number;
}

/** Reads a shared link and reports what was changed so that nothing disappears silently. */
export function readImport(encoded: string): ImportResult {
  let raw: unknown;
  try {
    raw = JSON.parse(fromBase64Url(encoded));
  } catch {
    return { saetze: [], total: 0, shortened: 0 };
  }
  if (!Array.isArray(raw)) return { saetze: [], total: 0, shortened: 0 };
  const texts = raw.filter((s): s is string => typeof s === 'string').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
  return {
    saetze: texts.map(cleanSentence).slice(0, CUSTOM_MAX_COUNT),
    total: texts.length,
    shortened: texts.filter((s) => s.length > CUSTOM_MAX_LENGTH).length,
  };
}

export interface AddReport {
  liste: string[];
  adopted: number;
  alreadyThere: number;
  noSlot: number;
}

export function addWithReport(list: readonly string[], updated: readonly string[]): AddReport {
  const result = [...list];
  let adopted = 0;
  let alreadyThere = 0;
  let noSlot = 0;
  for (const sentence of updated.map(cleanSentence)) {
    if (!sentence) continue;
    if (result.includes(sentence)) alreadyThere++;
    else if (result.length >= CUSTOM_MAX_COUNT) noSlot++;
    else {
      result.push(sentence);
      adopted++;
    }
  }
  return { liste: result, adopted, alreadyThere, noSlot };
}

/** Replace a sentence in another position; `null` if the new text already exists. */
export function replaceSentence(list: readonly string[], index: number, updated: string): string[] | null {
  const sentence = cleanSentence(updated);
  if (!sentence || index < 0 || index >= list.length) return null;
  if (list.some((s, i) => i !== index && s === sentence)) return null;
  return list.map((s, i) => (i === index ? sentence : s));
}

/** Put a deleted sentence back in its old position. */
export function setAgainOn(list: readonly string[], sentence: string, index: number): string[] {
  if (list.includes(sentence) || list.length >= CUSTOM_MAX_COUNT) return [...list];
  const copy = [...list];
  copy.splice(Math.min(Math.max(index, 0), copy.length), 0, sentence);
  return copy;
}

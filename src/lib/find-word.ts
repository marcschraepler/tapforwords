import { WORD_MAX_LENGTH } from './limits';
import { WORD_PROVIDER, type WordProvider } from './word-provider';

export const WORD_DESCRIPTION_MAX = 200;
export const WORD_RETURN_LINK_PREFIX = '#wort=';

/** Normalize line endings, trim edges, limit to the field length. */
export function normalizeDescription(raw: string): string {
  return raw.replace(/\r\n?/g, '\n').trim().slice(0, WORD_DESCRIPTION_MAX).trim();
}

/** Inserts provider and operator names into UI texts. */
export function fillProvider(text: string, provider: Pick<WordProvider, 'name' | 'betreiber'> = WORD_PROVIDER): string {
  return text.replaceAll('{anbieter}', provider.name).replaceAll('{betreiber}', provider.betreiber);
}

/** The template with backlinks only if the provider allows it; otherwise the previous prompt stays. */
export function chooseTemplate(w: { prompt: string; promptWithReturnLinks: string }, provider: Pick<WordProvider, 'ruecklinks'> = WORD_PROVIDER): string {
  return provider.ruecklinks ? w.promptWithReturnLinks : w.prompt;
}

/** Fixed base address of the backlinks: the public address of the writing area plus `#wort=`. */
export const returnLinkBase = (origin: string, writePath: string): string => `${new URL(writePath, origin).href}${WORD_RETURN_LINK_PREFIX}`;

/** Insert in a single pass: placeholders in the input itself remain untouched. */
export function createPrompt(template: string, description: string, base = ''): string {
  return template.replace(/\{(beschreibung|returnLinkBase)\}/g, (_, name: string) => (name === 'beschreibung' ? description : base));
}

/** `null` for empty input; the address is only created here, never in advance in the markup. */
export function createWordHandover(
  template: string,
  raw: string,
  provider: Pick<WordProvider, 'urlErstellen'> = WORD_PROVIDER,
  base = '',
): { prompt: string; url: string } | null {
  const description = normalizeDescription(raw);
  if (!description) return null;
  const prompt = createPrompt(template, description, base);
  return { prompt, url: provider.urlErstellen(prompt) };
}

export const isWordReturnLink = (hash: string): boolean => hash.startsWith(WORD_RETURN_LINK_PREFIX);

// A word or a short term: letters, with single spaces, hyphens or apostrophes in between.
const WORD_FORM = /^\p{L}[\p{L}\p{M}]*(?:[ '’-][\p{L}\p{M}]+)*$/u;
const DISALLOWED = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u;

/** Checks a single, already decoded word: form, length, no control characters. `null` for everything else. */
export function checkWord(raw: string): string | null {
  if (DISALLOWED.test(raw)) return null;
  const word = raw.normalize('NFC').replace(/^ +| +$/g, '').replace(/ {2,}/g, ' ');
  if (word.length === 0 || word.length > WORD_MAX_LENGTH) return null;
  return WORD_FORM.test(word) ? word : null;
}

/** The word from `#wort=…` or `null`. Only checks the form; origin and correctness remain open. */
export function readWordReturnLink(hash: string): string | null {
  if (!isWordReturnLink(hash)) return null;
  const raw = hash.slice(WORD_RETURN_LINK_PREFIX.length);
  if (raw.length === 0 || raw.length > WORD_MAX_LENGTH * 12) return null;
  let word: string;
  try {
    word = decodeURIComponent(raw);
  } catch {
    return null;
  }
  return checkWord(word);
}

export const WORD_LIST_MAX = 3;

/** Lines of a model response to at most three valid, distinct words. Everything else (introduction, links, markup) is dropped. */
export function readWordList(response: unknown): string[] {
  if (typeof response !== 'string') return [];
  const seen = new Set<string>();
  const words: string[] = [];
  for (const line of response.split(/\r?\n/)) {
    const raw = line
      .replace(/^[\s\-*•\u2013\d.)]+/u, '')
      .replace(/[\s.,;:!?]+$/u, '')
      .replace(/^["“”„«»'’‘]+|["“”„«»'’‘]+$/gu, '')
      .trim();
    const word = checkWord(raw);
    if (!word) continue;
    const key = word.toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    words.push(word);
    if (words.length === WORD_LIST_MAX) break;
  }
  return words;
}

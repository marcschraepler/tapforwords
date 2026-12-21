import { WORT_MAX_LAENGE } from './sprechhilfe-grenzen';
import { WORTANBIETER, type Wortanbieter } from './sprechhilfe-wortanbieter';

export const WORT_BESCHREIBUNG_MAX = 200;
export const WORT_RUECKLINK_PRAEFIX = '#wort=';

/** Normalize line endings, trim edges, limit to the field length. */
export function normalisiereBeschreibung(roh: string): string {
  return roh.replace(/\r\n?/g, '\n').trim().slice(0, WORT_BESCHREIBUNG_MAX).trim();
}

/** Inserts provider and operator names into UI texts. */
export function fuelleAnbieter(text: string, anbieter: Pick<Wortanbieter, 'name' | 'betreiber'> = WORTANBIETER): string {
  return text.replaceAll('{anbieter}', anbieter.name).replaceAll('{betreiber}', anbieter.betreiber);
}

/** The template with backlinks only if the provider allows it; otherwise the previous prompt stays. */
export function waehleVorlage(w: { prompt: string; promptMitRuecklinks: string }, anbieter: Pick<Wortanbieter, 'ruecklinks'> = WORTANBIETER): string {
  return anbieter.ruecklinks ? w.promptMitRuecklinks : w.prompt;
}

/** Fixed base address of the backlinks: the public address of the writing area plus `#wort=`. */
export const ruecklinkBasis = (origin: string, schreibpfad: string): string => `${new URL(schreibpfad, origin).href}${WORT_RUECKLINK_PRAEFIX}`;

/** Insert in a single pass: placeholders in the input itself remain untouched. */
export function erstellePrompt(vorlage: string, beschreibung: string, basis = ''): string {
  return vorlage.replace(/\{(beschreibung|ruecklinkBasis)\}/g, (_, name: string) => (name === 'beschreibung' ? beschreibung : basis));
}

/** `null` for empty input; the address is only created here, never in advance in the markup. */
export function erstelleWortUebergabe(
  vorlage: string,
  roh: string,
  anbieter: Pick<Wortanbieter, 'urlErstellen'> = WORTANBIETER,
  basis = '',
): { prompt: string; url: string } | null {
  const beschreibung = normalisiereBeschreibung(roh);
  if (!beschreibung) return null;
  const prompt = erstellePrompt(vorlage, beschreibung, basis);
  return { prompt, url: anbieter.urlErstellen(prompt) };
}

export const istWortRuecklink = (hash: string): boolean => hash.startsWith(WORT_RUECKLINK_PRAEFIX);

// A word or a short term: letters, with single spaces, hyphens or apostrophes in between.
const WORT_FORM = /^\p{L}[\p{L}\p{M}]*(?:[ '’-][\p{L}\p{M}]+)*$/u;
const UNZULAESSIG = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u;

/** Checks a single, already decoded word: form, length, no control characters. `null` for everything else. */
export function pruefeWort(roh: string): string | null {
  if (UNZULAESSIG.test(roh)) return null;
  const wort = roh.normalize('NFC').replace(/^ +| +$/g, '').replace(/ {2,}/g, ' ');
  if (wort.length === 0 || wort.length > WORT_MAX_LAENGE) return null;
  return WORT_FORM.test(wort) ? wort : null;
}

/** The word from `#wort=…` or `null`. Only checks the form; origin and correctness remain open. */
export function leseWortRuecklink(hash: string): string | null {
  if (!istWortRuecklink(hash)) return null;
  const roh = hash.slice(WORT_RUECKLINK_PRAEFIX.length);
  if (roh.length === 0 || roh.length > WORT_MAX_LAENGE * 12) return null;
  let wort: string;
  try {
    wort = decodeURIComponent(roh);
  } catch {
    return null;
  }
  return pruefeWort(wort);
}

export const WORTLISTE_MAX = 3;

/** Lines of a model response to at most three valid, distinct words. Everything else (introduction, links, markup) is dropped. */
export function leseWortliste(antwort: unknown): string[] {
  if (typeof antwort !== 'string') return [];
  const gesehen = new Set<string>();
  const woerter: string[] = [];
  for (const zeile of antwort.split(/\r?\n/)) {
    const roh = zeile
      .replace(/^[\s\-*•\u2013\d.)]+/u, '')
      .replace(/[\s.,;:!?]+$/u, '')
      .replace(/^["“”„«»'’‘]+|["“”„«»'’‘]+$/gu, '')
      .trim();
    const wort = pruefeWort(roh);
    if (!wort) continue;
    const schluessel = wort.toLocaleLowerCase();
    if (gesehen.has(schluessel)) continue;
    gesehen.add(schluessel);
    woerter.push(wort);
    if (woerter.length === WORTLISTE_MAX) break;
  }
  return woerter;
}

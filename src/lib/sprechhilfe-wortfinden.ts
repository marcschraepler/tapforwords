import { WORT_MAX_LAENGE } from './sprechhilfe-grenzen';
import { WORTANBIETER, type Wortanbieter } from './sprechhilfe-wortanbieter';

export const WORT_BESCHREIBUNG_MAX = 200;
export const WORT_RUECKLINK_PRAEFIX = '#wort=';

/** Zeilenenden vereinheitlichen, Ränder entfernen, auf die Feldlänge begrenzen. */
export function normalisiereBeschreibung(roh: string): string {
  return roh.replace(/\r\n?/g, '\n').trim().slice(0, WORT_BESCHREIBUNG_MAX).trim();
}

/** Setzt Anbieter- und Betreibername in Oberflächentexte ein. */
export function fuelleAnbieter(text: string, anbieter: Pick<Wortanbieter, 'name' | 'betreiber'> = WORTANBIETER): string {
  return text.replaceAll('{anbieter}', anbieter.name).replaceAll('{betreiber}', anbieter.betreiber);
}

/** Die Vorlage mit Rücklinks nur, wenn der Anbieter sie zulässt; sonst bleibt der bisherige Prompt. */
export function waehleVorlage(w: { prompt: string; promptMitRuecklinks: string }, anbieter: Pick<Wortanbieter, 'ruecklinks'> = WORTANBIETER): string {
  return anbieter.ruecklinks ? w.promptMitRuecklinks : w.prompt;
}

/** Feste Basisadresse der Rücklinks: die öffentliche Adresse des Schreibbereichs plus `#wort=`. */
export const ruecklinkBasis = (origin: string, schreibpfad: string): string => `${new URL(schreibpfad, origin).href}${WORT_RUECKLINK_PRAEFIX}`;

/** Einsetzen in einem Durchgang: Platzhalter in der Eingabe selbst bleiben unberührt. */
export function erstellePrompt(vorlage: string, beschreibung: string, basis = ''): string {
  return vorlage.replace(/\{(beschreibung|ruecklinkBasis)\}/g, (_, name: string) => (name === 'beschreibung' ? beschreibung : basis));
}

/** `null` bei leerer Eingabe; die Adresse entsteht erst hier, nie vorab im Markup. */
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

// Ein Wort oder ein kurzer Begriff: Buchstaben, dazwischen einzelne Leerzeichen, Bindestriche oder Apostrophe.
const WORT_FORM = /^\p{L}[\p{L}\p{M}]*(?:[ '’-][\p{L}\p{M}]+)*$/u;
const UNZULAESSIG = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u;

/** Prüft ein einzelnes, schon decodiertes Wort: Form, Länge, keine Steuerzeichen. `null` bei allem anderen. */
export function pruefeWort(roh: string): string | null {
  if (UNZULAESSIG.test(roh)) return null;
  const wort = roh.normalize('NFC').replace(/^ +| +$/g, '').replace(/ {2,}/g, ' ');
  if (wort.length === 0 || wort.length > WORT_MAX_LAENGE) return null;
  return WORT_FORM.test(wort) ? wort : null;
}

/** Das Wort aus `#wort=…` oder `null`. Prüft nur die Form; Herkunft und Richtigkeit bleiben offen. */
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

/** Zeilen einer Modellantwort zu höchstens drei gültigen, verschiedenen Wörtern. Alles andere (Einleitung, Links, Markup) fällt weg. */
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

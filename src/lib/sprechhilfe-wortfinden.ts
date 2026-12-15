import { WORTANBIETER, type Wortanbieter } from './sprechhilfe-wortanbieter';

export const WORT_BESCHREIBUNG_MAX = 200;

/** Zeilenenden vereinheitlichen, Ränder entfernen, auf die Feldlänge begrenzen. */
export function normalisiereBeschreibung(roh: string): string {
  return roh.replace(/\r\n?/g, '\n').trim().slice(0, WORT_BESCHREIBUNG_MAX).trim();
}

/** Setzt Anbieter- und Betreibername in Oberflächentexte ein. */
export function fuelleAnbieter(text: string, anbieter: Pick<Wortanbieter, 'name' | 'betreiber'> = WORTANBIETER): string {
  return text.replaceAll('{anbieter}', anbieter.name).replaceAll('{betreiber}', anbieter.betreiber);
}

/** Einsetzen in einem Durchgang: Platzhalter in der Eingabe selbst bleiben unberührt. */
export function erstellePrompt(vorlage: string, beschreibung: string): string {
  return vorlage.replace('{beschreibung}', () => beschreibung);
}

/** `null` bei leerer Eingabe; die Adresse entsteht erst hier, nie vorab im Markup. */
export function erstelleWortUebergabe(
  vorlage: string,
  roh: string,
  anbieter: Pick<Wortanbieter, 'urlErstellen'> = WORTANBIETER,
): { prompt: string; url: string } | null {
  const beschreibung = normalisiereBeschreibung(roh);
  if (!beschreibung) return null;
  const prompt = erstellePrompt(vorlage, beschreibung);
  return { prompt, url: anbieter.urlErstellen(prompt) };
}

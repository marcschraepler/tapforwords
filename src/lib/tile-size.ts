export const KACHELGROESSEN = [
  { wert: 'standard', je: 6 },
  { wert: 'gross', je: 4 },
  { wert: 'sehr-gross', je: 2 },
] as const;
export type Kachelgroesse = (typeof KACHELGROESSEN)[number]['wert'];
export const pruefeGroesse = (wert: unknown): Kachelgroesse => KACHELGROESSEN.find((g) => g.wert === wert)?.wert ?? 'standard';
export const jeSeite = (wert: unknown): number => KACHELGROESSEN.find((g) => g.wert === pruefeGroesse(wert))!.je;

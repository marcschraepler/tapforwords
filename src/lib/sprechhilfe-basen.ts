/** Eigene Datei, damit Layout und Client-Skripte die Bereiche kennen, ohne die Texte zu laden. */
export type Sprache = 'de' | 'fr' | 'it' | 'en' | 'sv';

/** Die Bildanleitung gibt es nicht auf Schwedisch. */
export type BildSprache = Exclude<Sprache, 'sv'>;

export const SPRECHHILFE_BASEN: Record<Sprache, string> = {
  de: '/',
  fr: '/fr/',
  it: '/it/',
  en: '/en/',
  sv: '/sv/',
};

/** Jede Sprache heißt in der Auswahl so, wie sie sich selbst nennt. */
export const SPRECHHILFE_NAMEN: Record<Sprache, string> = { de: 'Deutsch', fr: 'Français', it: 'Italiano', en: 'English', sv: 'Svenska' };

export const SPRACHEN = Object.keys(SPRECHHILFE_BASEN) as Sprache[];

export const spracheDerSprechhilfe = (pfad: string): Sprache | null =>
  (['fr', 'it', 'en', 'sv'] as const).find((s) => pfad.startsWith(SPRECHHILFE_BASEN[s])) ?? (pfad.startsWith('/') ? 'de' : null);

/** Bildanleitung (06.12.2026): eigenes Werkzeug mit eigener Adresse, eigenem Manifest und Offline-Cache. */
export const BILDANLEITUNG_BASEN: Record<BildSprache, string> = {
  de: '/bildanleitung/',
  fr: '/fr/guide-en-images/',
  it: '/it/guida-con-immagini/',
  en: '/en/picture-guide/',
};

export const BILD_SPRACHEN = Object.keys(BILDANLEITUNG_BASEN) as BildSprache[];

export const spracheDerBildanleitung = (pfad: string): BildSprache | null =>
  BILD_SPRACHEN.find((s) => pfad.startsWith(BILDANLEITUNG_BASEN[s])) ?? null;

/**
 * Anonyme Zählung der Startkacheln. Geht nicht über den Tracker, sondern über `functions/api/kachel.ts`,
 * damit die Zahl nicht am Besuch (IP, Land, Gerät) hängt. Regeln: docs/product-analytics.md.
 */
export const KACHEL_PFAD = '/api/kachel';

/** Nur fest eingebaute Kacheln; eigene Sätze und Fotos fehlen hier absichtlich. */
export const KACHELN = [
  'ja',
  'nein',
  'weiss-nicht',
  'hilfe',
  'toilette',
  'durst',
  'schmerzen',
  'verstehe',
  'noch-einmal',
  'hunger',
  'zeit',
  'traurig',
  'freude',
  'gefaellt',
  'gefaellt-nicht',
] as const;

export const istKachel = (id: unknown): id is (typeof KACHELN)[number] => (KACHELN as readonly unknown[]).includes(id);

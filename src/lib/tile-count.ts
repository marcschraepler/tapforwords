/**
 * Anonymous counting of the start tiles. Does not go through the tracker but through `functions/api/kachel.ts`,
 * so that the number is not tied to the visit (IP, country, device). Rules: docs/product-analytics.md.
 */
export const KACHEL_PFAD = '/api/kachel';

/** Only built-in tiles; custom sentences and photos are deliberately missing here. */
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

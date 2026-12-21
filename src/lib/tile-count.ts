/**
 * Anonymous counting of the start tiles. Does not go through the tracker but through `functions/api/kachel.ts`,
 * so that the number is not tied to the visit (IP, country, device). Rules: docs/product-analytics.md.
 */
export const TILE_PATH = '/api/kachel';

/** Only built-in tiles; custom sentences and photos are deliberately missing here. */
export const TILES = [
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

export const isTile = (id: unknown): id is (typeof TILES)[number] => (TILES as readonly unknown[]).includes(id);

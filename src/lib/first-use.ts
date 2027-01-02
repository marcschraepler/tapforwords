import { STORAGE_KEYS } from './constants';

/** Switched off (Marc, 2026-12-25). Its browser tests are in the history of e2e/first-use.e2e.ts; bring them back with it. */
export const FIRST_USE_ACTIVE: boolean = false;

/**
 * Anyone with one of these values has used the app before and does not get the first-use line.
 * A plain tile tap stores nothing, so FIRST_USE is written when the large view first opens.
 */
export const FIRST_USE_KNOWN: readonly string[] = [
  STORAGE_KEYS.FIRST_USE,
  STORAGE_KEYS.SETTINGS,
  STORAGE_KEYS.SENTENCES,
  STORAGE_KEYS.SENTENCE_IMAGES,
  STORAGE_KEYS.HISTORY,
  STORAGE_KEYS.ORDER,
  STORAGE_KEYS.TILES,
  STORAGE_KEYS.APP_CARD,
  STORAGE_KEYS.TILE_SIZE,
  STORAGE_KEYS.APPEARANCE,
  STORAGE_KEYS.LARGER_TEXT,
  STORAGE_KEYS.HIGH_CONTRAST,
  STORAGE_KEYS.DRAWING,
];

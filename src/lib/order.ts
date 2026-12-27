/**
 * Order and hiding of the built-in sentences per sentence page, plus the keys
 * that „Zurücksetzen“ removes. Without DOM so that tests can check them directly.
 * Raster.astro repeats `ordne()` just before the first paint; the test keeps the two in step.
 */
import { STORAGE_KEYS } from './constants';

export interface OrderEntry {
  r: string[];
  aus: string[];
  /** Built-in tiles hidden by default that were explicitly activated. */
  ein?: string[];
  /** Part of `aus` that nobody chose to hide: on a new device these tiles are only offered under “More words”. */
  later?: string[];
  /** `r` is the one sequence of all pages. If it is missing, the board dates from before `vereinheitliche()`. */
  fest?: true;
}
export type Order = Record<string, OrderEntry>;

const MAX_PER_LIST = 160;
const MAX_PAGES = 20;

export const PHRASES = 'phrases';
/** The one order of the board; it is kept even when empty, otherwise the transfer from `start` and `phrases` would run again. */
export const BOARD = 'tafel';
const PREVIOUS_DEFAULT_PHRASE_IDS = [
  'langsamer', 'ja-oder-nein', 'nicht-das', 'entscheiden',
  'mitreden', 'erzaehlen', 'mit-mir-reden', 'familie-anrufen',
] as const;
export const DEFAULT_PHRASE_IDS = [
  'langsamer', 'ja-oder-nein', 'nicht-das', 'entscheiden', 'mitreden', 'mit-mir-reden',
] as const;

export function unchangedPhrases(ids: readonly string[]): boolean {
  return ids.length === PREVIOUS_DEFAULT_PHRASE_IDS.length &&
    PREVIOUS_DEFAULT_PHRASE_IDS.every((id, index) => ids[index] === id);
}

/** A stored empty selection counts as already set up. */
export function initialPhrases(
  stored: readonly string[] | undefined,
  listView: boolean,
  home: readonly string[],
  personal: readonly string[],
): string[] {
  const basis = stored !== undefined && !unchangedPhrases(stored)
    ? stored : listView ? home : DEFAULT_PHRASE_IDS;
  return [...new Set([...basis, ...personal])];
}

/** Old folder and tool identifiers on Start that are dropped in the new architecture. */
export const OLD_START_FOLDER: readonly string[] = [
  'gespraech',
  'zuhause',
  'station',
  'arzt',
  'amt',
  'einkauf',
  'unterwegs',
  'thema',
  'wie-sehr',
];

/** Direct statements formerly visible on Start by default that can now be chosen optionally from the library. */
const FORMERLY_DEFAULT_ON_START: readonly string[] = ['langsamer', 'aufschreiben', 'nicht-das'];

/** Mapping of old per-situation symbol identifiers to the unique library IDs. */
const SITUATIONS_ID_MIGRATION: Record<string, Record<string, string>> = {
  zuhause: { danke: 'danke-familie' },
  arzt: { langsamer: 'arzt-langsamer', aufschreiben: 'arzt-aufschreiben', rezept: 'rezept-neu' },
  amt: { zeit: 'amt-zeit' },
  einkauf: { rezept: 'rezept-haben', danke: 'danke-geduld' },
  unterwegs: { toilette: 'wo-toilette', zuhause: 'nach-hause', danke: 'danke-geduld' },
};

const uids = (value: unknown): string[] =>
  Array.isArray(value) ? [...new Set(value.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 60))].slice(0, MAX_PER_LIST) : [];

export function checkOrder(data: unknown): Order {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  return Object.fromEntries(
    Object.entries(data)
      .filter((pair): pair is [string, Record<string, unknown>] => Boolean(pair[1]) && typeof pair[1] === 'object' && !Array.isArray(pair[1]))
      .map(([page, e]) => {
        const on = uids(e.ein);
        const r = uids(e.r);
        const off = uids(e.aus);
        const later = uids(e.later).filter((k) => off.includes(k));
        return [page, { r, aus: off, ...(on.length > 0 && { ein: on }), ...(page === BOARD && e.fest === true && { fest: true as const }), ...(later.length > 0 && { later }) }] as const;
      })
      .filter(([page, e]) => page === PHRASES || page === BOARD || e.r.length > 0 || e.aus.length > 0 || (e.ein?.length ?? 0) > 0)
      .slice(0, MAX_PAGES),
  );
}

export function loadOrder(raw: string | null): Order {
  if (!raw) return {};
  try {
    return checkOrder(JSON.parse(raw));
  } catch {
    return {};
  }
}

export const uidFrom = (symbol: string | undefined, index: number): string => (symbol ? symbol.replace(/^bild:/, '') : `i${index}`);

/** New built-in sentences go after their predecessor, removed ones drop out. */
export function order(fallbackValue: readonly string[], entry?: OrderEntry): { sequence: string[]; aus: Set<string> } {
  const sequence = [...new Set(entry?.r ?? [])].filter((k) => fallbackValue.includes(k));
  fallbackValue.forEach((uid, i) => {
    if (sequence.includes(uid)) return;
    const before = i > 0 ? sequence.indexOf(fallbackValue[i - 1]) : -1;
    sequence.splice(before < 0 ? sequence.length : before + 1, 0, uid);
  });
  return { sequence, aus: new Set((entry?.aus ?? []).filter((k) => fallbackValue.includes(k))) };
}

export function move(sequence: readonly string[], uid: string, step: -1 | 1): string[] {
  const copy = [...sequence];
  const from = copy.indexOf(uid);
  const after = from + step;
  if (from < 0 || after < 0 || after >= copy.length) return copy;
  [copy[from], copy[after]] = [copy[after], copy[from]];
  return copy;
}

export function switchOff(entry: OrderEntry, uid: string): OrderEntry {
  const off = entry.aus.includes(uid) ? entry.aus.filter((k) => k !== uid) : [...entry.aus, uid];
  return { ...entry, r: [...entry.r], aus: off };
}

/** Page keys of the start page: fixed tiles (name of the picture), own sentences and photos. */
export const START = 'start';

function short(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}
export const sentenceUid = (sentence: string): string => `s:${short(sentence)}`;
export const photoUid = (id: string): string => `f:${short(id)}`;

/** Unlike `ordne()`: new own tiles and optional statements always go to the end, so they do not move a familiar one. */
export function orderStart(
  fixed: readonly string[],
  custom: readonly string[],
  entry?: OrderEntry,
  defaultOff: readonly string[] = [],
): { sequence: string[]; aus: Set<string> } {
  const all = [...fixed, ...custom];
  const defaultOffSet = new Set(defaultOff);
  const onSet = new Set(entry?.ein ?? []);
  const sequence = [...new Set(entry?.r ?? [])].filter((k) => all.includes(k));
  const regularFixed = fixed.filter((k) => !defaultOffSet.has(k));
  regularFixed.forEach((uid, i) => {
    if (sequence.includes(uid)) return;
    const before = i > 0 ? sequence.indexOf(regularFixed[i - 1]) : -1;
    sequence.splice(before < 0 ? sequence.length : before + 1, 0, uid);
  });
  sequence.push(...custom.filter((k) => !sequence.includes(k)));
  sequence.push(...fixed.filter((k) => defaultOffSet.has(k) && !sequence.includes(k)));
  const off = new Set((entry?.aus ?? []).filter((k) => all.includes(k)));
  for (const k of defaultOff) {
    if (all.includes(k) && !onSet.has(k)) off.add(k);
  }
  return { sequence, aus: off };
}

/**
 * Idempotent migration of older start page and situation orders:
 * - Unchanged default (no start entry): takes over the new 2×6 default layout directly.
 * - Personal order with old folders/tools (e.g. „gespraech“, „zuhause“, „thema“, „wie-sehr“):
 *   removes the folder/tool tiles without showing large numbers of new tiles, keeps all direct
 *   statements, own sentences and photos in their relative order and keeps previously visible v2 statements
 *   („langsamer“, „aufschreiben“, „nicht-das“) visible via `ein`.
 * - Situation orders: migrates old colliding symbol IDs to the new unique library IDs.
 */
export function migrateStartOrder(
  order: Order,
  tiles?: Record<string, unknown>,
): { ordnung: Order; changed: boolean; tilesChanged: boolean } {
  let tilesChanged = false;
  if (tiles) {
    for (const alt of OLD_START_FOLDER) {
      if (Object.hasOwn(tiles, alt)) {
        delete tiles[alt];
        tilesChanged = true;
      }
    }
  }

  let changed = false;
  const newOrder: Order = { ...order };

  // 1. Migrate situation orders to unique library IDs (only if they contain no new target IDs yet)
  for (const [page, card] of Object.entries(SITUATIONS_ID_MIGRATION)) {
    const entry = newOrder[page];
    if (!entry) continue;
    const targetValues = new Set(Object.values(card));
    const alreadyMigrated = [...entry.r, ...entry.aus, ...(entry.ein ?? [])].some((k) => targetValues.has(k));
    if (alreadyMigrated) continue;
    const folderList = (list: readonly string[]) => {
      let changedList = false;
      const updated: string[] = [];
      for (const k of list) {
        const target = card[k] ?? k;
        if (target !== k) changedList = true;
        if (!updated.includes(target)) updated.push(target);
      }
      return { neu: updated, changedList };
    };
    const rRes = folderList(entry.r);
    const fromRes = folderList(entry.aus);
    const onRes = entry.ein ? folderList(entry.ein) : undefined;
    if (rRes.changedList || fromRes.changedList || onRes?.changedList) {
      newOrder[page] = {
        r: rRes.neu,
        aus: fromRes.neu,
        ...(onRes && onRes.neu.length > 0 && { ein: onRes.neu }),
      };
      changed = true;
    }
  }

  // 2. Migrate the start order
  const start = newOrder[START];
  if (!start) return { ordnung: newOrder, changed, tilesChanged };

  const folderSet = new Set(OLD_START_FOLDER);
  const hasOldFolder =
    start.r.some((k) => folderSet.has(k)) ||
    start.aus.some((k) => folderSet.has(k)) ||
    (start.ein?.some((k) => folderSet.has(k)) ?? false);

  if (!hasOldFolder) return { ordnung: newOrder, changed, tilesChanged };

  const r = start.r.filter((k) => !folderSet.has(k));
  const off = start.aus.filter((k) => !folderSet.has(k));
  const on = (start.ein ?? []).filter((k) => !folderSet.has(k));

  for (const k of FORMERLY_DEFAULT_ON_START) {
    if (r.includes(k) && !off.includes(k) && !on.includes(k)) {
      on.push(k);
    }
  }

  const newStart: OrderEntry = { r, aus: off, ...(on.length > 0 && { ein: on }) };
  if (newStart.r.length > 0 || newStart.aus.length > 0 || (newStart.ein?.length ?? 0) > 0) newOrder[START] = newStart;
  else delete newOrder[START];
  return { ordnung: newOrder, changed: true, tilesChanged };
}

/** Identifiers missing right now (deleted with undo, photo not loaded yet) keep their place. */
export function mergeOrder(updated: readonly string[], alt: readonly string[]): string[] {
  const result = [...updated];
  alt.forEach((uid, i) => {
    if (result.includes(uid)) return;
    const before = alt.slice(0, i).reverse().find((k) => result.includes(k));
    result.splice(before === undefined ? 0 : result.indexOf(before) + 1, 0, uid);
  });
  return result;
}

/** The file applies only to tiles it knows; whatever only this device has stays as set. */
export function mergeStart(local: OrderEntry, file: OrderEntry): OrderEntry {
  const known = new Set([...file.r, ...file.aus, ...(file.ein ?? [])]);
  const onlyLocal = (list: readonly string[] = []) => list.filter((k) => !known.has(k));
  const on = [...new Set([...(file.ein ?? []), ...onlyLocal(local.ein)])];
  const off = [...new Set([...file.aus, ...onlyLocal(local.aus)])];
  // Hidden on purpose on one of the two devices is enough to list it.
  const chosen = (e: OrderEntry, k: string) => e.aus.includes(k) && !e.later?.includes(k);
  const later = off.filter((k) => !chosen(file, k) && !chosen(local, k));
  return {
    r: [...new Set([...file.r, ...local.r])],
    aus: off,
    ...(on.length > 0 && { ein: on }),
    ...(file.fest && { fest: true as const }),
    ...(later.length > 0 && { later }),
  };
}

export const BACK_SETTINGS: readonly string[] = [
  STORAGE_KEYS.TEMPO,
  STORAGE_KEYS.VOICE,
  STORAGE_KEYS.VOICE_FR,
  STORAGE_KEYS.VOICE_IT,
  STORAGE_KEYS.VOICE_EN,
  STORAGE_KEYS.VOICE_SV,
  STORAGE_KEYS.VOICE_ES,
  STORAGE_KEYS.VOICE_PT,
  STORAGE_KEYS.VOICE_NL,
  STORAGE_KEYS.VOICE_PL,
  STORAGE_KEYS.VOICE_TR,
  STORAGE_KEYS.VOICE_UK,
  STORAGE_KEYS.VOICE_RU,
  STORAGE_KEYS.VOICE_ZH,
  STORAGE_KEYS.GENDER,
  STORAGE_KEYS.VIEW,
  STORAGE_KEYS.TILE_SIZE,
  STORAGE_KEYS.APPEARANCE,
];

/** Draft, drawing and a sentence on its way to Start live in session storage, the others in localStorage. */
export const BACK_OWN: readonly string[] = [STORAGE_KEYS.SENTENCES, STORAGE_KEYS.SENTENCE_IMAGES, STORAGE_KEYS.APP_CARD, STORAGE_KEYS.HISTORY, STORAGE_KEYS.DRAFT, STORAGE_KEYS.DRAWING, STORAGE_KEYS.NEW_SENTENCE, STORAGE_KEYS.TILES, STORAGE_KEYS.COMMUNICATION_CARD, STORAGE_KEYS.RETURN];

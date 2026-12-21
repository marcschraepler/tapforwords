/**
 * The one board: order and hiding of the tiles are stored under the key `tafel`
 * of the ordering. `start` and `phrases` remain unchanged in storage and are only
 * still read here when `tafel` is missing. No DOM, so tests can check it directly.
 */
import { ALL_PHRASES_IDS, DEFAULT_START_IDS } from './library';
import {
  initialPhrases,
  migrateStartOrder,
  mergeOrder,
  orderStart,
  PHRASES,
  START,
  DEFAULT_PHRASE_IDS,
  BOARD,
  unchangedPhrases,
  type Order,
  type OrderEntry,
} from './order';

export { BOARD };

/** The twelve tiles of the start page before the board; only the migration and the tile count still need them. */
export const OLD_START_IDS: readonly string[] = DEFAULT_START_IDS.slice(0, 12);

export const TILES_PER_PAGE = 6;

export const isCustomUid = (uid: string): boolean => /^[sf]:/.test(uid);

/** All bundled tile IDs in grid order: first the 18 of the board, then the rest. */
export const BUNDLED_IDS: readonly string[] = [
  ...DEFAULT_START_IDS,
  ...ALL_PHRASES_IDS.filter((id) => !DEFAULT_START_IDS.includes(id)),
];

export interface BoardSource {
  ordnung: Order;
  /** IDs of own sentences and photos, as far as already known (photos load later). */
  eigene: readonly string[];
  /** Bundled tiles with own word or image. */
  changed: readonly string[];
  /** Former list view: „Worte“ then took over the start page. */
  listView: boolean;
  fixed?: readonly string[];
}

/** Whether there is anything to transfer; without an ordering and without own content nothing is written. */
export const brauchtBoard = (order: Order, custom: readonly string[]): boolean =>
  order[BOARD] === undefined && (order[START] !== undefined || order[PHRASES] !== undefined || custom.length > 0);

/**
 * Transfers the old start page and „Worte“ to the board: visible is what was visible on Start or in „Worte“;
 * what was missing in both stays hidden. Runs only when `tafel` is missing and always returns the same.
 */
export function buildBoard(source: BoardSource): OrderEntry {
  const { ordnung: order, listView } = source;
  const fixed = source.fixed ?? BUNDLED_IDS;
  const start = migrateStartOrder(order).ordnung[START];
  const stored = order[PHRASES]?.r;
  // A photo not yet loaded keeps its place via the ID in the old ordering.
  const custom = [
    ...new Set([
      ...source.eigene,
      ...[...(start?.r ?? []), ...(start?.aus ?? []), ...(start?.ein ?? []), ...(stored ?? [])].filter(isCustomUid),
    ]),
  ];

  const oldFixed = [...OLD_START_IDS, ...fixed.filter((k) => !OLD_START_IDS.includes(k))];
  const { sequence, aus: fromStart } = orderStart(oldFixed, custom, start, oldFixed.filter((k) => !OLD_START_IDS.includes(k)));
  const visibleStart = sequence.filter((k) => !fromStart.has(k));

  const changed = stored === undefined || unchangedPhrases(stored) ? source.changed : [];
  const words = initialPhrases(stored, listView, visibleStart, [
    ...custom,
    ...changed,
    ...(start?.ein ?? []).filter((k) => stored === undefined && !fromStart.has(k)),
  ]);

  const visible = [...new Set([...visibleStart, ...words])].filter((k) => isCustomUid(k) || fixed.includes(k));
  const off = DEFAULT_START_IDS.filter((k) => !visible.includes(k));
  const slot = [...sequence, ...DEFAULT_PHRASE_IDS].filter((k) => DEFAULT_START_IDS.includes(k));
  const on = visible.filter((k) => !isCustomUid(k) && !DEFAULT_START_IDS.includes(k));
  return { r: mergeOrder(visible, slot), aus: off, ...(on.length > 0 && { ein: on }) };
}

function parts<T>(list: readonly T[], per: number): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < list.length; i += per) pages.push(list.slice(i, i + per));
  return pages;
}

/** The one sequence of visible tiles, distributed continuously over pages; the origin does not matter. */
export const buildPages = (visible: readonly string[], per = TILES_PER_PAGE): string[][] => parts(visible, per);

/**
 * Migration of arrangements without `fest`: up to 1.4, from page 2 on the own tiles came first, then the bundled ones.
 * This displayed sequence becomes the stored one so that no tile loses its place in the row.
 * `vollstaendig`: `eigene` also contains all photos; otherwise the photos known to the entry apply.
 */
export function unify(e: OrderEntry, custom: readonly string[], complete = false): OrderEntry {
  if (e.fest) return e;
  const known = [...new Set([...custom, ...(complete ? [] : e.r.filter((k) => k.startsWith('f:')))])];
  const defaultOff = BUNDLED_IDS.filter((k) => !DEFAULT_START_IDS.includes(k));
  const { sequence, aus: off } = orderStart(BUNDLED_IDS, known, e, defaultOff);
  const visible = sequence.filter((k) => !off.has(k));
  const rest = visible.slice(TILES_PER_PAGE);
  const follow = [...visible.slice(0, TILES_PER_PAGE), ...rest.filter(isCustomUid), ...rest.filter((k) => !isCustomUid(k))];
  return { ...e, r: mergeOrder(follow, e.r), fest: true };
}

export function swap(e: OrderEntry, a: string, b: string): OrderEntry {
  return { ...e, r: e.r.map((k) => (k === a ? b : k === b ? a : k)) };
}

export const insert = (e: OrderEntry, uid: string): OrderEntry => (e.r.includes(uid) ? e : { ...e, r: [...e.r, uid] });

export function replaceIn(e: OrderEntry, alt: string, updated: string): OrderEntry {
  const at = (k: string) => (k === alt ? updated : k);
  return { ...e, r: e.r.map(at), aus: e.aus.map(at), ...(e.ein && { ein: e.ein.map(at) }) };
}

export function removeOff(e: OrderEntry, route: (uid: string) => boolean): OrderEntry {
  const without = (list: readonly string[]) => list.filter((k) => !route(k));
  return { ...e, r: without(e.r), aus: without(e.aus), ...(e.ein && { ein: without(e.ein) }) };
}

import { loadOrder, BOARD, type OrderEntry } from '../order';
import { loadCustom } from '../sentences';
import { BUNDLED_IDS, buildBoard, brauchtBoard, insert, unify } from '../board';
import { DEFAULT_START_IDS } from '../library';
import { withoutWaiting } from '../new-device';
import { shownOnHome } from '../suggestions';
import { sentenceUid } from '../order';
import { read, write, STORAGE_KEYS } from './storage';

const SVG_NS = 'http://www.w3.org/2000/svg';

export type DefaultChange = { w?: string; s?: string; b?: string };

export function loadDefaultChanges(): Record<string, DefaultChange> {
  try {
    const raw = JSON.parse(read(STORAGE_KEYS.TILES) ?? '{}') as unknown;
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, DefaultChange>) : {};
  } catch {
    return {};
  }
}

export function createImageSvg(href: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'app-image');
  svg.setAttribute('viewBox', '0 0 320 320');
  svg.setAttribute('aria-hidden', 'true');
  const image = document.createElementNS(SVG_NS, 'image');
  image.setAttribute('href', href);
  image.setAttribute('width', '320');
  image.setAttribute('height', '320');
  svg.append(image);
  return svg;
}

export function createScaleSpan(level: number): HTMLSpanElement {
  const field = document.createElement('span');
  field.className = 'app-scale-field';
  field.setAttribute('aria-hidden', 'true');
  const circle = document.createElement('span');
  circle.className = `app-scale-circle app-scale-circle-${level}`;
  field.append(circle);
  return field;
}

/**
 * The order of the board, always as one sequence (`vereinheitliche`). This migration is only stored with
 * `vollstaendig`, i.e. once the photos are loaded. If the board is missing, it is built once from Start and „Worte“ and stored; `start` and `phrases`
 * stay untouched. If writing fails, every call computes the same again, without a message.
 */
export function loadBoard(
  custom: readonly string[] = loadCustom(read(STORAGE_KEYS.SENTENCES)).map(sentenceUid),
  complete = false,
): OrderEntry | undefined {
  const order = loadOrder(read(STORAGE_KEYS.ORDER));
  let raw = order[BOARD];
  const save = (board: OrderEntry) => write(STORAGE_KEYS.ORDER, JSON.stringify({ ...order, [BOARD]: board }));
  if (!raw) {
    if (!brauchtBoard(order, custom)) return undefined;
    raw = buildBoard({
      ordnung: order,
      eigene: custom,
      changed: Object.keys(loadDefaultChanges()),
      listView: read(STORAGE_KEYS.VIEW) === 'liste',
    });
    if (!complete) save(raw);
  }
  const board = unify(raw, custom, complete);
  if (complete && board !== raw) save(board);
  return board;
}

/**
 * The board as the basis for every change: the complete default order even on a fresh device, never an empty list,
 * because an only partly stored order would put own items before the default tiles.
 */
export function loadBoardOrDefault(custom?: readonly string[]): OrderEntry {
  const known = custom ?? loadCustom(read(STORAGE_KEYS.SENTENCES)).map(sentenceUid);
  return (
    loadBoard(known) ??
    unify(
      buildBoard({ ordnung: loadOrder(read(STORAGE_KEYS.ORDER)), eigene: known, changed: Object.keys(loadDefaultChanges()), listView: false }),
      known,
    )
  );
}

/** Appends a new own identifier to the end of the board without hiding anything. */
export function appendToBoard(uid: string, custom?: readonly string[]): boolean {
  const board = loadBoardOrDefault(custom);
  if (board.r.includes(uid)) return true;
  const order = loadOrder(read(STORAGE_KEYS.ORDER));
  return write(STORAGE_KEYS.ORDER, JSON.stringify({ ...order, [BOARD]: { ...insert(board, uid), aus: board.aus.filter((k) => k !== uid) } }));
}

/** Whether a bundled tile is shown on the home page. */
export function isOnHome(uid: string): boolean {
  return shownOnHome(loadBoardOrDefault(), uid);
}

/** A bundled tile behind all others, even if it had a place further ahead once: every place already learned stays. */
export function atEndOfHome(board: OrderEntry, uid: string): OrderEntry {
  const on = DEFAULT_START_IDS.includes(uid) ? board.ein : [...new Set([...(board.ein ?? []), uid])];
  return { ...withoutWaiting(board, [uid]), r: [...board.r.filter((k) => k !== uid), uid], aus: board.aus.filter((k) => k !== uid), ...(on && { ein: on }) };
}

/** Shows a bundled tile at the end of the home page. */
export function addToHome(uid: string): boolean {
  if (!BUNDLED_IDS.includes(uid)) return false;
  if (isOnHome(uid)) return true;
  return write(STORAGE_KEYS.ORDER, JSON.stringify({ ...loadOrder(read(STORAGE_KEYS.ORDER)), [BOARD]: atEndOfHome(loadBoardOrDefault(), uid) }));
}

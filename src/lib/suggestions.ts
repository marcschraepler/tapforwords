/**
 * Which tile from “Topics” could also stand on the home page: counted on the device, without AI and without DOM, so tests can
 * check it directly. Nothing here moves a tile; the person decides in “My Home”. Rules and reasons: docs/suggestions.md.
 */
import { BUNDLED_IDS } from './board';
import { DEFAULT_START_IDS } from './library';
import { waitingTiles } from './new-device';
import type { OrderEntry } from './order';

/** Used on this many different days before it is suggested. */
export const SUGGEST_FROM_DAYS = 3;
/** Not used for longer than this: the count starts again. */
export const FORGET_AFTER_DAYS = 30;

export interface Suggestions {
  /** Tile id → number of days on which it was used, and the last of them. Never words, times of day or own tiles. */
  used: Record<string, [days: number, last: number]>;
  /** “Don't suggest”: stays until the function is switched off. */
  declined: string[];
}

/** Choices of one visit to “My Home”, stored together with “Done”. */
export interface SuggestionDraft {
  on: boolean;
  added: string[];
  declined: string[];
}

export const noSuggestions = (): Suggestions => ({ used: {}, declined: [] });

/** Days in the time zone of the device, so that an evening and the next morning are two. */
export const dayOf = (now: Date): number => Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000);

const isDay = (x: unknown): x is number => Number.isSafeInteger(x) && (x as number) > 0;

/** `null`: switched off. A damaged entry counts as off too. */
export function readSuggestions(raw: string | null): Suggestions | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as { used?: unknown; declined?: unknown } | null;
    if (!data || typeof data.used !== 'object' || !data.used || !Array.isArray(data.declined)) return null;
    const { used, declined } = data as { used: Record<string, unknown>; declined: unknown[] };
    return {
      used: Object.fromEntries(
        BUNDLED_IDS.flatMap((id) => {
          const entry = Object.hasOwn(used, id) ? used[id] : undefined;
          return Array.isArray(entry) && isDay(entry[0]) && isDay(entry[1]) ? [[id, [entry[0], entry[1]] as [number, number]]] : [];
        }),
      ),
      declined: BUNDLED_IDS.filter((id) => declined.includes(id)),
    };
  } catch {
    return null;
  }
}

const recent = ([, last]: [number, number], today: number) => today - last <= FORGET_AFTER_DAYS;

/** One more use today. Any number of taps on one day counts once: nervous or repeated tapping says nothing about importance. */
export function countUse(s: Suggestions, uid: string, today: number): Suggestions {
  if (!BUNDLED_IDS.includes(uid) || s.declined.includes(uid)) return s;
  const used = Object.fromEntries(Object.entries(s.used).filter(([, entry]) => recent(entry, today)));
  const before = used[uid];
  // A clock set back must neither count a day twice nor keep an entry alive from the future.
  used[uid] = before ? [before[0] + (today > before[1] ? 1 : 0), today] : [1, today];
  return { ...s, used };
}

export const shownOnHome = (board: OrderEntry, uid: string): boolean =>
  !board.aus.includes(uid) && (DEFAULT_START_IDS.includes(uid) || Boolean(board.ein?.includes(uid)));

/** The next tile to suggest, the most regularly used first. `decided`: already answered in the open draft. */
export function nextSuggestion(s: Suggestions, board: OrderEntry, today: number, decided: readonly string[] = []): string | undefined {
  const waiting = waitingTiles(board);
  return BUNDLED_IDS.filter((uid) => {
    const entry = s.used[uid];
    if (!entry || entry[0] < SUGGEST_FROM_DAYS || !recent(entry, today)) return false;
    // Hidden by the person: that decision counts more than any number of uses.
    if (board.aus.includes(uid) && !waiting.includes(uid)) return false;
    return !shownOnHome(board, uid) && !s.declined.includes(uid) && !decided.includes(uid);
  }).sort((a, b) => s.used[b]![0] - s.used[a]![0] || s.used[b]![1] - s.used[a]![1])[0];
}

/** What is stored after “Done”; `null` switches off and forgets everything that was counted. */
export function applyDraft(s: Suggestions | null, draft: SuggestionDraft): Suggestions | null {
  if (!draft.on) return null;
  const { used, declined } = s ?? noSuggestions();
  const decided = [...draft.added, ...draft.declined];
  return {
    used: Object.fromEntries(Object.entries(used).filter(([uid]) => !decided.includes(uid))),
    declined: [...new Set([...declined, ...draft.declined])],
  };
}

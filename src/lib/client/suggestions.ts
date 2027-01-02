import { applyDraft, countUse, dayOf, nextSuggestion, readSuggestions, type SuggestionDraft } from '../suggestions';
import { isCustomUid } from '../board';
import { isOnHome, loadBoardOrDefault } from './inventory';
import { read, remove, write, STORAGE_KEYS } from './storage';

const stored = () => readSuggestions(read(STORAGE_KEYS.SUGGESTIONS));
export const suggestionsOn = (): boolean => stored() !== null;

/** A tile was shown large and spoken. Counts only while switched on, and only what the home page does not have yet: nothing else is ever needed. */
export function countTileUse(uid: string | undefined): void {
  const s = uid && !isCustomUid(uid) ? stored() : null;
  if (!s || isOnHome(uid!)) return;
  const updated = countUse(s, uid!, dayOf(new Date()));
  if (JSON.stringify(updated) !== JSON.stringify(s)) write(STORAGE_KEYS.SUGGESTIONS, JSON.stringify(updated));
}

export function suggestedTile(decided: readonly string[]): string | undefined {
  const s = stored();
  return s ? nextSuggestion(s, loadBoardOrDefault(), dayOf(new Date()), decided) : undefined;
}

/** Returns how to take it back, or `null` if the browser refuses to save. */
export function saveSuggestionDraft(draft: SuggestionDraft): (() => void) | null {
  const before = read(STORAGE_KEYS.SUGGESTIONS);
  const updated = applyDraft(readSuggestions(before), draft);
  if (!updated) remove(STORAGE_KEYS.SUGGESTIONS);
  else if (!write(STORAGE_KEYS.SUGGESTIONS, JSON.stringify(updated))) return null;
  return () => (before === null ? remove(STORAGE_KEYS.SUGGESTIONS) : void write(STORAGE_KEYS.SUGGESTIONS, before));
}

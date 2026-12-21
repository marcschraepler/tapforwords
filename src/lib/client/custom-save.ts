import { CUSTOM_MAX_COUNT } from '../limits';
import { sentenceUid } from '../order';
import { appendToBoard } from './inventory';
import { staysStored, read, write, STORAGE_KEYS } from './storage';

export type NewSentence = 'gespeichert' | 'nicht-gespeichert' | 'schon-da' | 'voll';

/**
 * Creates a new own sentence: in the collection and at the end of the board. Shared by „Hinzufügen“ and
 * „Schreiben“ so that both write the same keys in the same way. `phrases` and `start` stay untouched.
 */
export function saveNewSentence(sentence: string, existing: readonly string[]): NewSentence {
  if (existing.includes(sentence)) return 'schon-da';
  if (existing.length >= CUSTOM_MAX_COUNT) return 'voll';
  const id = sentenceUid(sentence);
  const before = read(STORAGE_KEYS.ORDER);
  const ok =
    write(STORAGE_KEYS.SENTENCES, JSON.stringify([...existing, sentence])) &&
    appendToBoard(id, existing.map(sentenceUid));
  if (!ok) {
    write(STORAGE_KEYS.SENTENCES, JSON.stringify(existing));
    if (before !== null) write(STORAGE_KEYS.ORDER, before);
    return 'nicht-gespeichert';
  }
  staysStored();
  return 'gespeichert';
}

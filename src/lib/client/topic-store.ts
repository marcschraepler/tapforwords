import { loadTopics, sameTopics, type TopicConfig } from '../topics';
import { read, write, STORAGE_KEYS } from './storage';

export const storedTopics = (): TopicConfig => loadTopics(read(STORAGE_KEYS.TOPICS));
/** `false` if the browser refuses to save; what was stored before then still applies. */
export const saveTopics = (c: TopicConfig): boolean => write(STORAGE_KEYS.TOPICS, JSON.stringify(c));

/** Changes the stored state directly, for example when a tile gets a new ID. Without an effect nothing is written. */
export function updateTopics(change: (c: TopicConfig) => TopicConfig): boolean {
  const before = storedTopics();
  const after = change(before);
  return sameTopics(before, after) || saveTopics(after);
}

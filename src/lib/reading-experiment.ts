/**
 * Experiment “Lesen” / “Read”: photograph, pick or paste a text, see it large and have it read aloud. Off unless a build
 * sets PUBLIC_TFW_READING_EXPERIMENT=1 (preview only), and never in the native apps. Concept and limits: docs/reading.md.
 */
import { NATIVE } from './native';

export const READING: boolean = import.meta.env.PUBLIC_TFW_READING_EXPERIMENT === '1' && !NATIVE;

export { readingPaths } from './reading-paths';

export const READING_SYMBOL = 'ph:scan-bold';

/**
 * “Lesen” / “Read”: photograph, pick or paste a text, see it large and have it read aloud. Part of the web app; the apps for
 * the stores do not have it, because their package check forbids the WASM files of the text recognition. Concept and
 * limits: docs/reading.md.
 */
import { NATIVE } from './native';

export const READING: boolean = !NATIVE;

export { readingPaths } from './reading-paths';

export const READING_SYMBOL = 'ph:scan-bold';

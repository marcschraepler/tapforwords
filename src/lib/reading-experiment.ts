/**
 * Experiment “Lesen” / “Read”: photograph, pick or paste a text, see it large and have it read aloud. Off unless a build
 * sets PUBLIC_TFW_READING_EXPERIMENT=1 (preview only), and never in the native apps. Concept and limits: docs/reading.md.
 */
import { APP_BASES, type Language } from './bases';
import { NATIVE } from './native';

export const READING: boolean = import.meta.env.PUBLIC_TFW_READING_EXPERIMENT === '1' && !NATIVE;

/** Outside `pfade` in app.ts: every address there is built, kept offline and listed in every build. */
export const readingPaths = (language: Language): { read: string; help: string } => ({
  read: `${APP_BASES[language]}read/`,
  help: `${APP_BASES[language]}help/guide-read/`,
});

export const READING_SYMBOL = 'ph:scan-bold';

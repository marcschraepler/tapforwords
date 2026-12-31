import { APP_BASES, type Language } from './bases';

/**
 * Apart from the flag in reading-experiment.ts: the browser tests import worker.ts, and Playwright has no `import.meta.env`.
 * Outside `pfade` in app.ts: every address there is built, kept offline and listed in every build.
 */
export const readingPaths = (language: Language): { read: string; help: string } => ({
  read: `${APP_BASES[language]}read/`,
  help: `${APP_BASES[language]}help/guide-read/`,
});

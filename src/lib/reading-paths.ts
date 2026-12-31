import { APP_BASES, type Language } from './bases';

/**
 * Outside `pfade` in app.ts: every address there is built in every build, and the apps for the stores have no “Lesen”.
 * Apart from the flag in reading-flag.ts: the browser tests import worker.ts, and Playwright has no `import.meta.env`.
 */
export const readingPaths = (language: Language): { read: string; help: string } => ({
  read: `${APP_BASES[language]}read/`,
  help: `${APP_BASES[language]}help/guide-read/`,
});

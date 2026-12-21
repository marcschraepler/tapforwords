import pkg from '../../package.json';
import type { Sprache } from './sprechhilfe-basen';

/** Published app version from package.json (source of truth: scripts/release.mjs). */
export const APP_VERSION: string = pkg.version;

const BEZEICHNUNG: Record<Sprache, string> = {
  de: 'Version', en: 'Version', fr: 'Version', es: 'Versión', it: 'Versione', nl: 'Versie', pl: 'Wersja', pt: 'Versão', sv: 'Version',
};

/** “Version 1.0.0” in the language of the interface. */
export const versionsText = (sprache: Sprache): string => `${BEZEICHNUNG[sprache]} ${APP_VERSION}`;

import pkg from '../../package.json';
import type { Sprache } from './sprechhilfe-basen';

/** Veröffentlichte App-Version aus package.json (Quelle der Wahrheit: scripts/release.mjs). */
export const APP_VERSION: string = pkg.version;

const BEZEICHNUNG: Record<Sprache, string> = {
  de: 'Version', en: 'Version', fr: 'Version', es: 'Versión', it: 'Versione', nl: 'Versie', pl: 'Wersja', pt: 'Versão', sv: 'Version',
};

/** „Version 1.0.0“ in der Sprache der Oberfläche. */
export const versionsText = (sprache: Sprache): string => `${BEZEICHNUNG[sprache]} ${APP_VERSION}`;

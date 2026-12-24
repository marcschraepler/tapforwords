import pkg from '../../package.json';
import type { Language } from './bases';

/** Published app version from package.json (source of truth: scripts/release.mjs). */
export const APP_VERSION: string = pkg.version;

const DESIGNATION: Record<Language, string> = {
  de: 'Version', en: 'Version', fr: 'Version', es: 'Versión', it: 'Versione', nl: 'Versie', pl: 'Wersja', pt: 'Versão', sv: 'Version', tr: 'Sürüm', uk: 'Версія', ru: 'Версия', zh: '版本',
};

/** “Version 1.0.0” in the language of the interface. */
export const versionsText = (language: Language): string => `${DESIGNATION[language]} ${APP_VERSION}`;

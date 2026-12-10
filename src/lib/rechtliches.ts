import type { Sprache } from './sprechhilfe-basen';

/**
 * Minimale Pflichtangaben für Impressum (§ 5 ECG / § 5 DDG) und Datenschutzerklärung (Art. 13 DSGVO)
 * der eigenständigen App Tap for Words.
 */
export const RECHTLICHES_ANBIETER = {
  name: 'Marc Schraepler',
  strasse: 'Tagwerkerstraße 32',
  ort: '4813 Altmünster',
  land: 'Österreich',
  email: 'contact@tapforwords.app',
} as const;

export const RECHTLICHES_LAND = {
  de: 'Österreich',
  en: 'Austria',
} as const;

export const RECHTLICHES_PFADE = {
  de: { impressum: '/de/legal-notice/', datenschutz: '/de/privacy/' },
  en: { impressum: '/legal-notice/', datenschutz: '/privacy/' },
} as const;

// Rechtstexte gibt es nur auf Deutsch und Englisch. Die übrigen Sprachen führen im Sprachschalter
// zurück zur eigenen App-Startseite, sonst bliebe man nach einem Klick im Footer im Englischen hängen.
const APP_STARTSEITEN = {
  es: '/es/',
  fr: '/fr/',
  it: '/it/',
  nl: '/nl/',
  pl: '/pl/',
  pt: '/pt/',
  sv: '/sv/',
} as const;

export const IMPRESSUM_SPRACHPFADE = {
  de: RECHTLICHES_PFADE.de.impressum,
  en: RECHTLICHES_PFADE.en.impressum,
  ...APP_STARTSEITEN,
} as const;

export const DATENSCHUTZ_SPRACHPFADE = {
  de: RECHTLICHES_PFADE.de.datenschutz,
  en: RECHTLICHES_PFADE.en.datenschutz,
  ...APP_STARTSEITEN,
} as const;

export function rechtlichePfade(sprache: Sprache): { impressum: string; datenschutz: string; fremd?: 'en' } {
  if (sprache === 'de') return RECHTLICHES_PFADE.de;
  return {
    ...RECHTLICHES_PFADE.en,
    fremd: sprache === 'en' ? undefined : 'en',
  };
}

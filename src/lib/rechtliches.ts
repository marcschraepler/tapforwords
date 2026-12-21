import type { Sprache } from './sprechhilfe-basen';

/**
 * Minimum mandatory information for the legal notice (§ 5 ECG / § 5 DDG) and privacy policy (Art. 13 GDPR)
 * of the standalone app Tap for Words.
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
  fr: 'Autriche',
} as const;

export const RECHTLICHES_PFADE = {
  de: { impressum: '/de/legal-notice/', datenschutz: '/de/privacy/' },
  en: { impressum: '/legal-notice/', datenschutz: '/privacy/' },
  fr: { impressum: '/fr/legal-notice/', datenschutz: '/fr/privacy/' },
} as const;

// Legal texts exist in German, English and French. In the language switcher the other languages lead
// back to their own app start page, otherwise one would stay stuck in English after a click in the footer.
const APP_STARTSEITEN = {
  es: '/es/',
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
  fr: RECHTLICHES_PFADE.fr.impressum,
} as const;

export const DATENSCHUTZ_SPRACHPFADE = {
  de: RECHTLICHES_PFADE.de.datenschutz,
  en: RECHTLICHES_PFADE.en.datenschutz,
  ...APP_STARTSEITEN,
  fr: RECHTLICHES_PFADE.fr.datenschutz,
} as const;

export function rechtlichePfade(sprache: Sprache): { impressum: string; datenschutz: string; fremd?: 'en' } {
  if (sprache === 'de') return RECHTLICHES_PFADE.de;
  if (sprache === 'fr') return RECHTLICHES_PFADE.fr;
  return {
    ...RECHTLICHES_PFADE.en,
    fremd: sprache === 'en' ? undefined : 'en',
  };
}

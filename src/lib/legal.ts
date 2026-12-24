import type { Language } from './bases';

/**
 * Minimum mandatory information for the legal notice (§ 5 ECG / § 5 DDG) and privacy policy (Art. 13 GDPR)
 * of the standalone app Tap for Words.
 */
export const LEGAL_PROVIDER = {
  name: 'Marc Schraepler',
  street: 'Tagwerkerstraße 32',
  ort: '4813 Altmünster',
  country: 'Österreich',
  email: 'contact@tapforwords.app',
} as const;

export const LEGAL_COUNTRY = {
  de: 'Österreich',
  en: 'Austria',
  fr: 'Autriche',
} as const;

export const LEGAL_PATHS = {
  de: { impressum: '/de/legal-notice/', privacy: '/de/privacy/' },
  en: { impressum: '/legal-notice/', privacy: '/privacy/' },
  fr: { impressum: '/fr/legal-notice/', privacy: '/fr/privacy/' },
} as const;

// Legal texts exist in German, English and French. In the language switcher the other languages lead
// back to their own app start page, otherwise one would stay stuck in English after a click in the footer.
const APP_HOME_PAGES = {
  es: '/es/',
  it: '/it/',
  nl: '/nl/',
  pl: '/pl/',
  pt: '/pt/',
  sv: '/sv/',
  tr: '/tr/',
  uk: '/uk/',
  ru: '/ru/',
  zh: '/zh/',
} as const;

export const IMPRESSUM_LANGUAGE_PATHS = {
  de: LEGAL_PATHS.de.impressum,
  en: LEGAL_PATHS.en.impressum,
  ...APP_HOME_PAGES,
  fr: LEGAL_PATHS.fr.impressum,
} as const;

export const PRIVACY_LANGUAGE_PATHS = {
  de: LEGAL_PATHS.de.privacy,
  en: LEGAL_PATHS.en.privacy,
  ...APP_HOME_PAGES,
  fr: LEGAL_PATHS.fr.privacy,
} as const;

export function legalPaths(language: Language): { impressum: string; privacy: string; fremd?: 'en' } {
  if (language === 'de') return LEGAL_PATHS.de;
  if (language === 'fr') return LEGAL_PATHS.fr;
  return {
    ...LEGAL_PATHS.en,
    fremd: language === 'en' ? undefined : 'en',
  };
}

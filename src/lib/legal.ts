import { APP_BASES, type Language } from './bases';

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

/** Every language has both pages inside its own app; the text is German, French or English (LegalLayout.astro). */
export const legalPaths = (language: Language) => ({ impressum: `${APP_BASES[language]}legal-notice/`, privacy: `${APP_BASES[language]}privacy/` });

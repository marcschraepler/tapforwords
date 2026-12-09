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
  de: { impressum: '/impressum/', datenschutz: '/datenschutz/' },
  en: { impressum: '/en/legal-notice/', datenschutz: '/en/privacy/' },
} as const;

export const IMPRESSUM_SPRACHPFADE = {
  de: RECHTLICHES_PFADE.de.impressum,
  en: RECHTLICHES_PFADE.en.impressum,
} as const;

export const DATENSCHUTZ_SPRACHPFADE = {
  de: RECHTLICHES_PFADE.de.datenschutz,
  en: RECHTLICHES_PFADE.en.datenschutz,
} as const;

export function rechtlichePfade(sprache: Sprache): { impressum: string; datenschutz: string; fremd?: 'en' } {
  if (sprache === 'de') return RECHTLICHES_PFADE.de;
  return {
    ...RECHTLICHES_PFADE.en,
    fremd: sprache === 'en' ? undefined : 'en',
  };
}

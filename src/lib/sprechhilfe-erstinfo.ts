import { STORAGE_KEYS } from './constants';

/** Wer einen dieser Werte gespeichert hat, kennt die App schon und sieht den ersten Hinweis nicht. */
export const ERSTINFO_NUTZUNG: readonly string[] = [
  STORAGE_KEYS.SPRECHHILFE_ERSTINFO,
  STORAGE_KEYS.SPRECHHILFE_EINSTELLUNGEN,
  STORAGE_KEYS.SPRECHHILFE_SAETZE,
  STORAGE_KEYS.SPRECHHILFE_VERLAUF,
];

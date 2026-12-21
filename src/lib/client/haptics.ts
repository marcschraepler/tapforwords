import { STORAGE_KEYS } from '../constants';

export type HapticsPattern = 'leicht' | 'mittel' | 'erfolg' | 'warnung';

const PATTERN: Record<HapticsPattern, number | number[]> = {
  leicht: 10,
  mittel: 18,
  erfolg: [12, 40, 18],
  warnung: [25, 50, 25],
};

/**
 * Quiet additional feedback without its own switch: it only applies where the browser
 * offers `navigator.vibrate` and the system allows short vibrations (Android with
 * touch feedback enabled). iOS Safari and Firefox offer no vibration.
 * A previously stored “off” stays valid.
 */
export function hapticsActive(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    return localStorage.getItem(STORAGE_KEYS.HAPTICS) !== 'aus';
  } catch {
    return true;
  }
}

export function haptics(kind: HapticsPattern = 'leicht'): void {
  if (!hapticsActive()) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(PATTERN[kind]);
  } catch {
    /* WebView blocks vibrate */
  }
}

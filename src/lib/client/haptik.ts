import { STORAGE_KEYS } from '../constants';

export type HaptikMuster = 'leicht' | 'mittel' | 'erfolg' | 'warnung';

const MUSTER: Record<HaptikMuster, number | number[]> = {
  leicht: 10,
  mittel: 18,
  erfolg: [12, 40, 18],
  warnung: [25, 50, 25],
};

let iosSchalterLabel: HTMLLabelElement | null = null;

/**
 * Versteckter iOS-17.4+/18-Switch-Trigger für die Taptic Engine, falls `navigator.vibrate` fehlt.
 * `aria-hidden` + `tabindex="-1"` + `pointer-events: none` halten Screenreader und Fokus-Ring unberührt.
 */
function sorgeFuerIosSchalter(): HTMLLabelElement | null {
  if (typeof document === 'undefined' || !document.body) return null;
  if (iosSchalterLabel?.isConnected) return iosSchalterLabel;
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  input.tabIndex = -1;
  input.setAttribute('aria-hidden', 'true');
  if (!('switch' in input)) return null;

  const label = document.createElement('label');
  label.setAttribute('aria-hidden', 'true');
  label.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;overflow:hidden;pointer-events:none;opacity:0;';
  label.append(input);
  document.body.append(label);
  iosSchalterLabel = label;
  return label;
}

export function haptikAktiv(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    return localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_HAPTIK) !== 'aus';
  } catch {
    return true;
  }
}

export function setzeHaptikAktiv(aktiv: boolean): void {
  try {
    if (aktiv) localStorage.removeItem(STORAGE_KEYS.SPRECHHILFE_HAPTIK);
    else localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_HAPTIK, 'aus');
  } catch {
    /* ohne Speicher gilt die Einstellung bis zum Verlassen */
  }
}

/** Löst auf Android/Chromium und iOS 17.4+ ein kurzes haptisches Feedback aus. */
export function haptik(art: HaptikMuster = 'leicht'): void {
  if (!haptikAktiv()) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' && navigator.vibrate(MUSTER[art])) return;
  } catch {
    /* WebView blockiert vibrate */
  }
  sorgeFuerIosSchalter()?.click();
}

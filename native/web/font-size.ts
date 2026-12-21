/** 17 px is the default size of the text style; Apple asks for no more than double, nothing gets smaller. */
export const schriftfaktor = (bodyPx: number): number => Math.round(Math.min(2, Math.max(1, bodyPx / 17 || 1)) * 100);

/** The iPhone's text size applies only to text styles; it can be read off one of them. */
export function iosSchriftPx(): number {
  const wurzel = document.documentElement;
  wurzel.style.fontSize = '';
  const vorher = wurzel.style.font;
  wurzel.style.font = '-apple-system-body';
  const groesse = parseFloat(getComputedStyle(wurzel).fontSize);
  wurzel.style.font = vorher;
  return groesse;
}

/** Android by itself only enlarges the text, not the dimensions; `MainActivity` turns that off and reports the factor. */
export const androidSchriftPx = (): number => 17 * ((window as Window & { TfwSchrift?: { faktor(): number } }).TfwSchrift?.faktor() ?? 1);

/** Scales all rem values of the app with the system text size. */
export function folgeSchriftgroesse(liesPx: () => number): void {
  const stelle = () => {
    const faktor = schriftfaktor(liesPx());
    const wurzel = document.documentElement;
    wurzel.style.fontSize = `${faktor}%`;
    // `em` in media queries does not notice this; the layouts for very large text therefore depend on this class.
    wurzel.classList.toggle('sh-grosse-schrift', faktor >= 150);
  };
  stelle();
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && stelle());
  // Android reports a new text size from `MainActivity` without reloading the page.
  document.addEventListener('tfw:schrift', stelle);
  // On page changes Astro replaces the attributes of <html>.
  document.addEventListener('astro:after-swap', stelle);
}

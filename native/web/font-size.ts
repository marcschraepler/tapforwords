/** 17 px is the default size of the text style; Apple asks for no more than double, nothing gets smaller. */
export const fontFactor = (bodyPx: number): number => Math.round(Math.min(2, Math.max(1, bodyPx / 17 || 1)) * 100);

/** The iPhone's text size applies only to text styles; it can be read off one of them. */
export function iosFontPx(): number {
  const root = document.documentElement;
  root.style.fontSize = '';
  const before = root.style.font;
  root.style.font = '-apple-system-body';
  const size = parseFloat(getComputedStyle(root).fontSize);
  root.style.font = before;
  return size;
}

/** Android by itself only enlarges the text, not the dimensions; `MainActivity` turns that off and reports the factor. */
export const androidFontPx = (): number => 17 * ((window as Window & { TfwFont?: { factor(): number } }).TfwFont?.factor() ?? 1);

/** Scales all rem values of the app with the system text size. */
export function followFontSize(readPx: () => number): void {
  const place = () => {
    const factor = fontFactor(readPx());
    const root = document.documentElement;
    root.style.fontSize = `${factor}%`;
    // `em` in media queries does not notice this; the layouts for very large text therefore depend on this class.
    root.classList.toggle('sh-grosse-schrift', factor >= 150);
  };
  place();
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && place());
  // Android reports a new text size from `MainActivity` without reloading the page.
  document.addEventListener('tfw:schrift', place);
  // On page changes Astro replaces the attributes of <html>.
  document.addEventListener('astro:after-swap', place);
}

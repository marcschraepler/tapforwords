import { DISPLAY_OPTIONS } from '../../src/lib/appearance';

/** 17 px is the default size of the text style; Apple asks for no more than double, nothing gets smaller. */
export const fontFactor = (bodyPx: number): number => Math.round(Math.min(2, Math.max(1, bodyPx / 17 || 1)) * 100);

/** “Larger text” in the settings comes on top of the system text size, up to Apple's double. Pages with tiles keep their measures, as in `global.css`. */
export const withLargerText = (factor: number): number => Math.min(200, Math.round(factor * 1.25));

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

/** `em` in media queries means the setting of the browser, not the size on <html>: the limits for narrow screens become pixels. */
export const scaledQuery = (query: string, factor: number): string =>
  query.replace(/((?:max-width\s*:|width\s*<=)\s*)([\d.]+)em\b/g, (_, start: string, em: string) => `${start}${(Number(em) * 16 * factor) / 100}px`);

const queries = new WeakMap<CSSMediaRule, string>();

function scaleQueries(factor: number): void {
  const visit = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSMediaRule) {
        const original = queries.get(rule) ?? rule.media.mediaText;
        queries.set(rule, original);
        const scaled = scaledQuery(original, factor);
        if (scaled !== rule.media.mediaText) rule.media.mediaText = scaled;
      }
      if ('cssRules' in rule) visit(rule.cssRules as CSSRuleList);
    }
  };
  for (const sheet of document.styleSheets) visit(sheet.cssRules);
}

/** Scales all rem values of the app with the system text size. */
export function followFontSize(readPx: () => number): void {
  const place = () => {
    const root = document.documentElement;
    const system = fontFactor(readPx());
    const factor = root.classList.contains(DISPLAY_OPTIONS.largerText.css) && !root.hasAttribute('data-app-tile-board') ? withLargerText(system) : system;
    root.style.fontSize = `${factor}%`;
    // For the layouts that only the native apps have with very large text.
    root.classList.toggle('app-large-font', factor >= 150);
    scaleQueries(factor);
  };
  place();
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && place());
  // Android reports a new text size from `MainActivity` without reloading the page.
  document.addEventListener('tfw:font', place);
  document.addEventListener('app-appearance', place);
  // The style sheets come after this script.
  document.addEventListener('DOMContentLoaded', place);
  // On page changes Astro replaces the attributes of <html>.
  document.addEventListener('astro:after-swap', place);
  document.addEventListener('astro:page-load', place);
}

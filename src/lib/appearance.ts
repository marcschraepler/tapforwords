import { STORAGE_KEYS } from './constants';

export const APPEARANCES = ['hell', 'dunkel', 'system'] as const;
export type Appearance = (typeof APPEARANCES)[number];
export const checkAppearance = (value: unknown): Appearance => APPEARANCES.find((d) => d === value) ?? 'system';

/** Switches below the appearance, each independent of it and of the other. `field` is the name in the backup. */
export const DISPLAY_OPTIONS = {
  largerText: { key: STORAGE_KEYS.LARGER_TEXT, css: 'app-larger-text', field: 'grosseSchrift' },
  highContrast: { key: STORAGE_KEYS.HIGH_CONTRAST, css: 'app-high-contrast', field: 'hoherKontrast' },
} as const;
export type DisplayOption = keyof typeof DISPLAY_OPTIONS;
export const DISPLAY_OPTION_NAMES = Object.keys(DISPLAY_OPTIONS) as DisplayOption[];
export const OPTION_ON = 'an';

/** App background in dark mode (`--tfw-canvas` in global.css) for browser and status bar. */
export const BAR_DARK = '#121820';

/**
 * Runs in the head of every page before the first paint, otherwise the light appearance would flash. A page change replaces the attributes of <html>, so the new document gets the class beforehand.
 * If the browser refuses to store, `wahl` applies until reload.
 */
export const APPEARANCE_SCRIPT = `(function () {
  if (window.appAppearance) return window.appAppearance.apply();
  var media = function (q) { return window.matchMedia ? matchMedia(q) : { matches: false }; };
  var system = media('(prefers-color-scheme: dark)');
  var state = window.appAppearance = { wahl: null, options: {}, read: read, readOption: readOption, apply: apply };
  var options = ${JSON.stringify(DISPLAY_OPTIONS)};
  function read() {
    var w = state.wahl;
    try { w = w || localStorage.getItem('${STORAGE_KEYS.APPEARANCE}'); } catch (e) {}
    return w === 'dunkel' || w === 'hell' ? w : 'system';
  }
  function readOption(name) {
    if (name in state.options) return state.options[name];
    try { return localStorage.getItem(options[name].key) === '${OPTION_ON}'; } catch (e) { return false; }
  }
  function apply(doc) {
    doc = doc || document;
    if (!doc.querySelector('[data-app-appearance-script]')) return;
    var wahl = read();
    var dunkel = wahl === 'dunkel' || (wahl === 'system' && system.matches);
    doc.documentElement.classList.toggle('dark', dunkel);
    for (var name in options) doc.documentElement.classList.toggle(options[name].css, readOption(name));
    var bar = doc.querySelector('meta[name="theme-color"]');
    var schema = doc.querySelector('meta[name="color-scheme"]');
    if (bar) {
      bar.dataset.hell = bar.dataset.hell || bar.content;
      bar.content = dunkel ? '${BAR_DARK}' : bar.dataset.hell;
    }
    if (schema) schema.content = dunkel ? 'dark' : 'only light';
    if (doc === document) document.dispatchEvent(new CustomEvent('app-appearance', { detail: { wahl: wahl, dunkel: dunkel } }));
  }
  apply();
  var refresh = function () { apply(); };
  if (system.addEventListener) system.addEventListener('change', refresh);
  addEventListener('storage', refresh);
  addEventListener('pageshow', function (e) { if (e.persisted) apply(); });
  document.addEventListener('astro:before-swap', function (e) { apply(e.newDocument); });
  document.addEventListener('astro:after-swap', refresh);
})();`;

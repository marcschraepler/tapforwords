import { STORAGE_KEYS } from './constants';
import { DESKTOP } from './desktop';

export const APPEARANCES = ['hell', 'dunkel', 'system'] as const;
export type Appearance = (typeof APPEARANCES)[number];
export const checkAppearance = (value: unknown): Appearance => APPEARANCES.find((d) => d === value) ?? 'hell';

/** App background in dark mode (`--tfw-canvas` in global.css) for browser and status bar. */
export const BAR_DARK = '#121820';

/**
 * Runs in the head of every app page before the first paint, otherwise the light appearance would flash. The website does not carry it and
 * stays light. A page change replaces the attributes of <html>, so the new document gets the class beforehand.
 * If the browser refuses to store, `wahl` applies until reload.
 */
export const APPEARANCE_SCRIPT = `(function () {
  if (window.appAppearance) return window.appAppearance.apply();
  var media = function (q) { return window.matchMedia ? matchMedia(q) : { matches: false }; };
  var system = media('(prefers-color-scheme: dark)');
  var desktop = media('${DESKTOP} and (not (display-mode: standalone))');
  var state = window.appAppearance = { wahl: null, read: read, apply: apply };
  function read() {
    var w = state.wahl;
    try { w = w || localStorage.getItem('${STORAGE_KEYS.APPEARANCE}'); } catch (e) {}
    return w === 'dunkel' || w === 'system' ? w : 'hell';
  }
  function apply(doc) {
    doc = doc || document;
    if (!doc.querySelector('[data-app-appearance-script]')) return;
    var wahl = read();
    var dunkel = wahl === 'dunkel' || (wahl === 'system' && system.matches);
    doc.documentElement.classList.toggle('dark', dunkel);
    /* On the computer the app sits in the phone frame on the light website. */
    var seite = dunkel && !desktop.matches;
    var bar = doc.querySelector('meta[name="theme-color"]');
    var schema = doc.querySelector('meta[name="color-scheme"]');
    if (bar) {
      bar.dataset.hell = bar.dataset.hell || bar.content;
      bar.content = seite ? '${BAR_DARK}' : bar.dataset.hell;
    }
    if (schema) schema.content = seite ? 'dark' : 'only light';
    if (doc === document) document.dispatchEvent(new CustomEvent('app-appearance', { detail: { wahl: wahl, dunkel: dunkel } }));
  }
  apply();
  var refresh = function () { apply(); };
  [system, desktop].forEach(function (m) { if (m.addEventListener) m.addEventListener('change', refresh); });
  addEventListener('storage', refresh);
  addEventListener('pageshow', function (e) { if (e.persisted) apply(); });
  document.addEventListener('astro:before-swap', function (e) { apply(e.newDocument); });
  document.addEventListener('astro:after-swap', refresh);
})();`;

import { STORAGE_KEYS } from './constants';
import { DESKTOP } from './sprechhilfe-desktop';

export const DARSTELLUNGEN = ['hell', 'dunkel', 'system'] as const;
export type Darstellung = (typeof DARSTELLUNGEN)[number];
export const pruefeDarstellung = (wert: unknown): Darstellung => DARSTELLUNGEN.find((d) => d === wert) ?? 'hell';

/** App background in dark mode (`--tfw-canvas` in global.css) for browser and status bar. */
export const LEISTE_DUNKEL = '#121820';

/**
 * Runs in the head of every app page before the first paint, otherwise the light appearance would flash. The website does not carry it and
 * stays light. A page change replaces the attributes of <html>, so the new document gets the class beforehand.
 * If the browser refuses to store, `wahl` applies until reload.
 */
export const DARSTELLUNG_SKRIPT = `(function () {
  if (window.shDarstellung) return window.shDarstellung.wende();
  var frage = function (q) { return window.matchMedia ? matchMedia(q) : { matches: false }; };
  var system = frage('(prefers-color-scheme: dark)');
  var rechner = frage('${DESKTOP} and (not (display-mode: standalone))');
  var stand = window.shDarstellung = { wahl: null, lies: lies, wende: wende };
  function lies() {
    var w = stand.wahl;
    try { w = w || localStorage.getItem('${STORAGE_KEYS.SPRECHHILFE_DARSTELLUNG}'); } catch (e) {}
    return w === 'dunkel' || w === 'system' ? w : 'hell';
  }
  function wende(dok) {
    dok = dok || document;
    if (!dok.querySelector('[data-sh-darstellung-skript]')) return;
    var wahl = lies();
    var dunkel = wahl === 'dunkel' || (wahl === 'system' && system.matches);
    dok.documentElement.classList.toggle('dark', dunkel);
    /* On the computer the app sits in the phone frame on the light website. */
    var seite = dunkel && !rechner.matches;
    var leiste = dok.querySelector('meta[name="theme-color"]');
    var schema = dok.querySelector('meta[name="color-scheme"]');
    if (leiste) {
      leiste.dataset.hell = leiste.dataset.hell || leiste.content;
      leiste.content = seite ? '${LEISTE_DUNKEL}' : leiste.dataset.hell;
    }
    if (schema) schema.content = seite ? 'dark' : 'only light';
    if (dok === document) document.dispatchEvent(new CustomEvent('sh-darstellung', { detail: { wahl: wahl, dunkel: dunkel } }));
  }
  wende();
  var neu = function () { wende(); };
  [system, rechner].forEach(function (m) { if (m.addEventListener) m.addEventListener('change', neu); });
  addEventListener('storage', neu);
  addEventListener('pageshow', function (e) { if (e.persisted) wende(); });
  document.addEventListener('astro:before-swap', function (e) { wende(e.newDocument); });
  document.addEventListener('astro:after-swap', neu);
})();`;

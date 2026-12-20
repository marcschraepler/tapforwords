import { STORAGE_KEYS } from './constants';
import { DESKTOP } from './sprechhilfe-desktop';

export const DARSTELLUNGEN = ['hell', 'dunkel', 'system'] as const;
export type Darstellung = (typeof DARSTELLUNGEN)[number];
export const pruefeDarstellung = (wert: unknown): Darstellung => DARSTELLUNGEN.find((d) => d === wert) ?? 'hell';

/** Grund der App im Dunkeln (`--tfw-canvas` in global.css) für Browser- und Statusleiste. */
export const LEISTE_DUNKEL = '#121820';

/**
 * Läuft im Kopf jeder App-Seite vor dem ersten Zeichnen, sonst blitzte die helle Darstellung auf. Die Website trägt es nicht und
 * bleibt hell. Der Seitenwechsel ersetzt die Attribute von <html>, deshalb bekommt das neue Dokument die Klasse schon vorher.
 * Verweigert der Browser das Speichern, gilt `wahl` bis zum Neuladen.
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
    /* Am Rechner steht die App im Handyrahmen auf der hellen Website. */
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

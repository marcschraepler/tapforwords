/**
 * Ein Lebenszyklus für alle Seiten- und Komponentenskripte unter dem
 * ClientRouter (AGENTS.md, Coding-Prinzip 5, die häufigste Fehlerquelle im
 * Projekt).
 *
 * Gebündelte Skripte laufen einmal pro Sitzung, der ClientRouter tauscht aber
 * bei jeder Navigation das DOM aus. Daraus folgen drei Regeln, die hier an
 * einer Stelle gelten statt in jedem Skript von Hand:
 *
 * - Init an `astro:page-load`, sonst ist das Skript ab der ersten Navigation tot.
 * - Guard pro DOM-Knoten: `astro:page-load` feuert auch beim ersten Laden, und
 *   ein Skript, das erst nach dem Ereignis ausgeführt wird, ruft zusätzlich
 *   direkt auf. Derselbe Knoten wird trotzdem nur einmal gebunden.
 * - Ein AbortController je Seitenbesuch, abgebrochen an `astro:before-swap`.
 *   Wer Listener auf `window` oder `document` mit `{ signal }` anmeldet, muss
 *   sie nicht selbst abbauen; ohne das sammeln sie sich bei jedem Besuch an.
 */

export type SeitenInit<T extends Element> = (root: T, signal: AbortSignal) => void;

/**
 * Bindet `init` an jedes Element, das `selector` auf der aktuellen Seite
 * trifft, auf jeder Seite, die ein Besucher in dieser Sitzung aufruft.
 */
export function onPage<T extends Element = HTMLElement>(selector: string, init: SeitenInit<T>): void {
  // WeakSet statt `dataset.bound`: Zwei Skripte am selben Knoten würden sich
  // sonst gegenseitig für gebunden halten.
  const gebunden = new WeakSet<Element>();

  function lauf(): void {
    const roots = [...document.querySelectorAll<T>(selector)].filter((el) => !gebunden.has(el));
    if (roots.length === 0) return;
    const controller = new AbortController();
    document.addEventListener('astro:before-swap', () => controller.abort(), { once: true });
    for (const root of roots) {
      gebunden.add(root);
      init(root, controller.signal);
    }
  }

  document.addEventListener('astro:page-load', lauf);
  if (document.readyState !== 'loading') lauf();
}

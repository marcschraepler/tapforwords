/**
 * One lifecycle for all page and component scripts under the
 * ClientRouter (AGENTS.md, coding principle 5, the most frequent source of
 * errors in the project).
 *
 * Bundled scripts run once per session, but the ClientRouter swaps the DOM
 * on every navigation. This yields three rules that apply here in one
 * place instead of by hand in every script:
 *
 * - Init on `astro:page-load`, otherwise the script is dead from the first navigation on.
 * - Guard per DOM node: `astro:page-load` also fires on first load, and
 *   a script that only runs after the event additionally calls
 *   directly. The same node is still bound only once.
 * - One AbortController per page visit, aborted on `astro:before-swap`.
 *   Whoever registers listeners on `window` or `document` with `{ signal }` does not
 *   need to remove them; without this they pile up with every visit.
 */

export type SeitenInit<T extends Element> = (root: T, signal: AbortSignal) => void;

/**
 * Binds `init` to every element that `selector` matches on the current
 * page, on every page a visitor opens in this session.
 */
export function onPage<T extends Element = HTMLElement>(selector: string, init: SeitenInit<T>): void {
  // WeakSet instead of `dataset.bound`: two scripts on the same node would
  // otherwise consider each other bound.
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

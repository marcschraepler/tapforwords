import { BOARD } from '../order';
import { buildPages, TILES_PER_PAGE } from '../board';
import { perPage } from '../tile-size';
import { NATIVE } from '../native';
import { haptics } from './haptics';

/**
 * Six tiles per page (Marc, 05.12.2026). More are reached by swiping or via
 * „Vorherige“ and „Weitere“; swiping alone would be too unreliable with a paralysed hand.
 * The order is already in the grid; here it is only distributed continuously over pages.
 */
export { TILES_PER_PAGE };
const SWIPE_PATH = 50;

export function tileGrid(root: HTMLElement, signal: AbortSignal, startSheet = 0): void {
  root.querySelectorAll<HTMLElement>('[data-app-tiles]').forEach((grid) => {
    const bar = grid.parentElement?.querySelector<HTMLElement>(':scope > [data-app-paging]');
    if (!bar) return;
    const buttons = [...bar.querySelectorAll<HTMLButtonElement>('[data-app-page]')];
    const currentDensity = () => (grid.dataset.appOrder === BOARD ? perPage(grid.dataset.appSize) : TILES_PER_PAGE);
    let per = currentDensity();
    const firstButton = bar.querySelector<HTMLButtonElement>('[data-app-first]');
    const state = bar.querySelector<HTMLElement>('[data-app-state]');
    // Own photos are only added after the first distribution; the wanted page is therefore remembered.
    let wish = startSheet;
    let showUid: string | undefined;
    let sheet = 0;
    let sheets = 1;
    let before = 0;

    const distribute = () => {
      const otherDensity = per !== currentDensity();
      per = currentDensity();
      const tiles = [...grid.querySelectorAll<HTMLElement>(':scope > li')].filter((li) => !li.hasAttribute('data-app-hidden'));
      const pages = buildPages(tiles.map((li) => li.dataset.appId ?? ''), per);
      const byId = new Map(tiles.map((li) => [li.dataset.appId ?? '', li]));
      sheets = Math.max(1, pages.length);
      // After a size change the position counts: the page on which the first shown tile now lies.
      if (otherDensity) {
        let until = 0;
        wish = Math.max(0, pages.findIndex((s) => (until += s.length) > before));
      }
      if (showUid) {
        const idx = pages.findIndex((s) => s.includes(showUid!));
        if (idx >= 0) {
          wish = idx;
          showUid = undefined;
        }
      }
      sheet = Math.min(wish, sheets - 1);
      pages.forEach((group, idx) => group.forEach((k) => byId.get(k)!.toggleAttribute('data-app-off', sheets > 1 && idx !== sheet)));
      before = pages.slice(0, sheet).flat().length;
      grid.dataset.appPagenumber = String(sheet);
      firstButton?.setAttribute('aria-disabled', String(sheet === 0));
      const one = sheets === 1;
      bar.hidden = one;
      bar.toggleAttribute('data-one', one);
      bar.toggleAttribute('data-later', sheet > 0);
      bar.toggleAttribute('data-two', sheets === 2);
      const had = buttons.find((k) => k === document.activeElement);
      buttons.forEach((k) => (k.disabled = Number(k.dataset.appPage) < 0 ? sheet === 0 : sheet === sheets - 1));
      // A button that disables or hides itself would take the focus with it.
      if (had?.disabled || (had && one))
        (one ? grid.querySelector<HTMLElement>(':scope > li:not([data-app-off]) .app-tile') : buttons.find((k) => !k.disabled))?.focus();
      const stateText = (n: number) => (state?.dataset.template ?? '{n} / {max}').replace('{n}', String(n)).replace('{max}', String(sheets));
      const text = stateText(sheet + 1);
      if (state) {
        state.textContent = text;
        state.dataset.widest = stateText(sheets);
      }
      root.dispatchEvent(new Event('app-page-shown'));
    };
    const page = (step: number) => {
      const next = Math.max(0, Math.min(sheets - 1, sheet + step));
      if (next !== sheet) haptics('leicht');
      wish = next;
      distribute();
    };

    buttons.forEach((k) => k.addEventListener('click', () => page(Number(k.dataset.appPage)), { signal }));
    const toStart = () => {
      if (sheet === 0) return;
      haptics('leicht');
      wish = 0;
      distribute();
    };
    firstButton?.addEventListener('click', toStart, { signal });
    // Additional shortcut for pointers; keyboard and read-aloud use “Erste Seite”, so the title stays a heading.
    if (grid.dataset.appOrder === BOARD)
      root.querySelector('.app-title')?.addEventListener('click', () => root.dataset.appMode !== 'anordnen' && toStart(), { signal });

    let start: { x: number; y: number } | null = null;
    let swiped = false;
    grid.addEventListener(
      'pointerdown',
      (e) => {
        start = { x: e.clientX, y: e.clientY };
        swiped = false;
      },
      { signal },
    );
    grid.addEventListener(
      'pointerup',
      (e) => {
        if (!start || sheets === 1) return;
        const x = e.clientX - start.x;
        // Zooming is allowed in the app; when zoomed in, the finger pans the view instead of paging.
        if (NATIVE && (window.visualViewport?.scale ?? 1) > 1) return;
        swiped = Math.abs(x) > SWIPE_PATH && Math.abs(x) > Math.abs(e.clientY - start.y);
        if (swiped) page(x < 0 ? 1 : -1);
        start = null;
      },
      { signal },
    );
    // A swipe must not also trigger the tile underneath.
    grid.addEventListener(
      'click',
      (e) => {
        if (!swiped) return;
        swiped = false;
        e.preventDefault();
        e.stopPropagation();
      },
      { capture: true, signal },
    );

    const watchdog = new MutationObserver(distribute);
    watchdog.observe(grid, { childList: true, attributes: true, attributeFilter: ['data-app-hidden'], subtree: true });
    root.addEventListener('app-size', distribute, { signal });
    root.addEventListener(
      'app-show-tile',
      (e) => {
        showUid = (e as CustomEvent<string>).detail;
        distribute();
      },
      { signal },
    );
    signal.addEventListener('abort', () => watchdog.disconnect());
    distribute();
  });
}

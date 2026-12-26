/** What “back” has to do first, for example ask; `null` if nothing would be lost. */
type Held = () => (() => void) | null;

export interface HistoryGuard {
  /** Call as soon as something could be lost; needs a tap or key press just before, otherwise browsers skip the entry. */
  arm: () => void;
  /** History steps the guard adds on top of the current view. */
  steps: () => number;
}

const MARK = 'appGuard';
type State = { index?: number; [MARK]?: boolean } | null;
const marked = () => Boolean((history.state as State)?.[MARK]);

/** All holders of a page share one entry: with an own one each, the first to notice “back” would leave past the open draft of another. */
const holders = new Set<Held>();
let address = '';
const heldNow = () => [...holders].map((held) => held()).filter(Boolean).pop() ?? null;

const onBack = (e: PopStateEvent) => {
  const guarded = address;
  address = marked() ? location.href : '';
  if (!guarded || address || guarded !== location.href) return;
  // Before the page router: it would load the page anew and the draft would be gone.
  e.stopImmediatePropagation();
  const first = heldNow();
  if (!first) return history.back();
  first();
  if (heldNow()) arm();
};

function arm(): void {
  if (marked() || holders.size === 0) return;
  const state = history.state as State;
  history.pushState({ ...state, index: (state?.index ?? 0) + 1, [MARK]: true }, '', location.href);
  address = location.href;
}

/**
 * The back button and gesture of browser and phone cannot be cancelled. While a view or an unsaved draft is open, one extra
 * history entry with the same address therefore lies on top: “back” only removes that entry, and the page can close or ask first.
 */
export function historyGuard(signal: AbortSignal, held: Held): HistoryGuard {
  if (holders.size === 0) {
    address = marked() ? location.href : '';
    if (window.appBackFirst) window.appBackFirst.run = onBack;
    else window.addEventListener('popstate', onBack, { capture: true });
  }
  holders.add(held);
  signal.addEventListener('abort', () => {
    holders.delete(held);
    if (holders.size > 0) return;
    if (window.appBackFirst) window.appBackFirst.run = undefined;
    window.removeEventListener('popstate', onBack, { capture: true });
  });
  return { arm, steps: () => (marked() ? 1 : 0) };
}

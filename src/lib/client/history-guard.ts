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

/**
 * The back button and gesture of browser and phone cannot be cancelled. While an unsaved draft is open, one extra history
 * entry with the same address therefore lies on top: “back” only removes that entry, and the page can ask first.
 */
export function historyGuard(signal: AbortSignal, held: Held): HistoryGuard {
  let address = marked() ? location.href : '';
  const arm = () => {
    if (marked() || signal.aborted) return;
    const state = history.state as State;
    history.pushState({ ...state, index: (state?.index ?? 0) + 1, [MARK]: true }, '', location.href);
    address = location.href;
  };
  window.addEventListener(
    'popstate',
    (e) => {
      const guarded = address;
      address = marked() ? location.href : '';
      if (!guarded || address || guarded !== location.href) return;
      // Before the page router: it would load the page anew and the draft would be gone.
      e.stopImmediatePropagation();
      const first = held();
      if (!first) return history.back();
      first();
      if (held()) arm();
    },
    { capture: true, signal },
  );
  return { arm, steps: () => (marked() ? 1 : 0) };
}

import { STORAGE_KEYS } from '../constants';

interface Memo {
  blatt: number;
  ziel: string;
  zurueck?: boolean;
  /** Opened with finger or mouse: the restored focus stays without a ring. */
  silent?: boolean;
  /** All personal topics share one address; the page and focus of another topic do not count. */
  topic?: string;
}

const MAX_PATHS = 20;
/** How long the focus waits for a tile that only moves to its page once the photos arrive from the database. */
const FOCUS_DEADLINE = 3000;

function load(): Record<string, Memo> {
  try {
    return (JSON.parse(sessionStorage.getItem(STORAGE_KEYS.RETURN) ?? '{}') ?? {}) as Record<string, Memo>;
  } catch {
    return {};
  }
}

function save(everything: Record<string, Memo>): void {
  try {
    sessionStorage.setItem(STORAGE_KEYS.RETURN, JSON.stringify(Object.fromEntries(Object.entries(everything).slice(-MAX_PATHS))));
  } catch {
    /* without storage the page starts at the beginning */
  }
}

/** Under the ClientRouter the browser's navigation entry stays that of the first load, so later visits are only known from here. */
let routed: string | null = null;
if (typeof document !== 'undefined')
  document.addEventListener('astro:before-preparation', (e) => {
    routed = (e as Event & { navigationType?: string }).navigationType ?? 'push';
  });

/** „Zurück“ leads to the old spot on the board; a new visit starts on page 1. The back button or gesture of the device counts too. */
function cameBack(memo: Memo): boolean {
  if (memo.zurueck) return true;
  if (routed) return routed === 'traverse';
  const kind = (performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
  return kind === 'back_forward';
}

/** „Zurück“ sometimes leads not to the link but to the previous page (`backToo`), e.g. from the card form to the board. */
function targetFrom(back: HTMLAnchorElement): string {
  try {
    const too = JSON.parse(back.dataset.appBackToo ?? '[]') as string[];
    const before = sessionStorage.getItem('sh-seite-vorher');
    if (before && too.includes(before)) return before;
  } catch {
    /* without session storage the link applies */
  }
  return back.pathname;
}

/** The board whose gear opened the settings. Kept while people move around in the settings, so that “Zurück” still leads there afterwards. */
const SETTINGS_FROM = 'sh-einstellungen-von';
export function settingsOpenedFrom(): string | null {
  try {
    return sessionStorage.getItem(SETTINGS_FROM);
  } catch {
    return null;
  }
}

/** Leads from a board to a tool and back; the focus returns to it, unlike to the gear and the card form. */
const TOOLS = 'a.app-action:not([data-app-settings-link]), a[data-app-boards-link]';
const LINKS = `a.app-folder, a.app-path-link, ${TOOLS}`;
/** „Meine Startseite“ in the settings opens the board like „Zurück“: on the page that was open before. */
const TO_BOARD = 'a[href$="#kacheln-anordnen"]';

export function comeBack(root: HTMLElement, signal: AbortSignal): { blatt: number; fokus: () => void } {
  const path = location.pathname;
  const everything = load();
  const memo = everything[path];
  const backHere = memo && memo.topic === root.dataset.appTopic && cameBack(memo);
  if (memo?.zurueck) {
    delete memo.zurueck;
    save(everything);
  }
  /** What was tapped during this visit; an older visit of the same page does not count. */
  let tapped = '';
  let silent = false;
  const remember = (target: string) => {
    const state = load();
    const grid = root.querySelector<HTMLElement>('[data-app-tiles][data-app-pagenumber]');
    delete state[path];
    state[path] = { blatt: Number(grid?.dataset.appPagenumber ?? 0), ziel: target, ...(silent && { silent }), ...(root.dataset.appTopic && { topic: root.dataset.appTopic }) };
    save(state);
  };

  const focus = () => {
    const { ziel: target, silent: withoutFrame } = load()[path] ?? {};
    if (!target) return;
    const attempts = () => {
      const link = [...root.querySelectorAll<HTMLAnchorElement>(LINKS)].find((a) => a.getAttribute('href') === target);
      if (!link || link.closest('[data-app-off], [hidden]')) return false;
      if (withoutFrame) {
        // Only the ring of this one focus: as soon as a key is pressed it is back.
        link.setAttribute('data-app-focus-silent', '');
        const show = () => link.removeAttribute('data-app-focus-silent');
        link.addEventListener('blur', show, { once: true, signal });
        root.ownerDocument.addEventListener('keydown', show, { once: true, capture: true, signal });
      }
      link.focus();
      link.scrollIntoView?.({ block: 'nearest' });
      return true;
    };
    if (attempts()) return;
    const watchdog = new MutationObserver(() => attempts() && end());
    const deadline = setTimeout(() => end(), FOCUS_DEADLINE);
    const from = new AbortController();
    function end() {
      watchdog.disconnect();
      clearTimeout(deadline);
      from.abort();
    }
    watchdog.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-app-off', 'hidden'] });
    // Whoever is already typing or paging keeps their focus.
    for (const kind of ['pointerdown', 'keydown'] as const) root.addEventListener(kind, end, { signal: from.signal });
    signal.addEventListener('abort', end, { signal: from.signal });
  };

  root.addEventListener(
    'click',
    (e) => {
      const target = e.target as HTMLElement;
      const link = target.closest<HTMLAnchorElement>(LINKS);
      if (link && (!link.matches(TOOLS) || root.querySelector('[data-app-tiles][data-app-pagenumber]'))) {
        tapped = link.getAttribute('href')!;
        silent = e.detail > 0;
        remember(tapped);
        if (!link.matches(TO_BOARD)) return;
      }
      // Settings, Schreiben and card editing: remember the board page so that „Zurück“ returns to it.
      if (target.closest('a.app-large-edit, a[data-app-settings-link]') && root.querySelector('[data-app-tiles][data-app-pagenumber]')) remember(tapped);
      if (target.closest('a[data-app-settings-link]')) {
        try {
          sessionStorage.setItem(SETTINGS_FROM, path);
        } catch {
          /* without storage the previous page applies */
        }
      }
      const back = target.closest<HTMLAnchorElement>(`[data-app-back], [data-app-arrange-leave], ${TO_BOARD}`);
      const state = load();
      const ort = back && targetFrom(back);
      if (ort && state[ort]) {
        state[ort].zurueck = true;
        save(state);
      }
    },
    { capture: true, signal },
  );
  // When leaving via a link or the browser, record the current page, otherwise „Zurück“ would restore the state of an earlier visit.
  window.addEventListener('pagehide', () => remember(tapped), { signal });
  // From the bfcache the script does not run again: still consume the „Zurück“ marker,
  // otherwise the next visit via the board would also open the old page.
  window.addEventListener(
    'pageshow',
    (e) => {
      if (!e.persisted) return;
      const state = load();
      if (state[path]?.zurueck) {
        delete state[path].zurueck;
        save(state);
      }
      focus();
    },
    { signal },
  );

  if (backHere) return { blatt: memo.blatt, fokus: focus };
  return { blatt: 0, fokus: () => undefined };
}

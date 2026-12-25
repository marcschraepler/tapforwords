import { SOUND_START_EVENT } from './speak';

/** This long after the last touch, key or announcement the device may switch its display off as usual. */
export const AWAKE_TIMEOUT_MS = 5 * 60 * 1000;

/** Places for communicating. Everywhere else only the large view keeps the display on. */
const PLACES = '[data-app-tiles], [data-app-canvas], [data-app-write], [data-app-card-view]';
/** Shown to somebody without being touched, so it counts from the moment it is visible. */
const SHOWN = '[data-app-card-view]';

/**
 * Keeps the display on while somebody shows, taps, writes or draws. Every use starts the five minutes anew, so a long
 * drawing is not interrupted, and a phone put aside goes dark. At most one lock per page; it ends with the page.
 */
export function keepAwake(root: HTMLElement, dialog: HTMLDialogElement | null, signal: AbortSignal): void {
  const wakeLock = typeof navigator === 'undefined' ? undefined : navigator.wakeLock;
  if (!wakeLock || signal.aborted) return;
  const place = root.querySelector(PLACES) !== null;
  const shown = root.querySelector(SHOWN) !== null;
  let lock: WakeLockSentinel | null = null;
  let pending = false;
  /** Power saving or a policy said no: asking at every tap would not change that, coming back to the app might. */
  let refused = false;
  let visit = 0;
  let until = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const inUse = () => !signal.aborted && document.visibilityState === 'visible' && (place || dialog?.open === true) && Date.now() < until;

  const stopTimer = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  const release = () => {
    stopTimer();
    const held = lock;
    lock = null;
    if (held) void held.release().catch(() => {});
  };
  /** Only looks again when the time could be up, instead of starting a new timer at every movement of the finger. */
  const watch = () => {
    timer = undefined;
    if (inUse()) timer = setTimeout(watch, until - Date.now());
    else release();
  };

  const request = async () => {
    if (lock || pending || refused || !inUse()) return;
    pending = true;
    const mine = visit;
    try {
      const got = await wakeLock.request('screen');
      // The view may have been closed or left while the browser was still answering.
      if (!inUse()) void got.release().catch(() => {});
      else if (!got.released) {
        lock = got;
        got.addEventListener('release', () => {
          if (lock !== got) return;
          lock = null;
          stopTimer();
        });
        watch();
      }
    } catch {
      refused = mine === visit;
    } finally {
      pending = false;
    }
    if (mine !== visit) void request();
  };

  const used = () => {
    until = Date.now() + AWAKE_TIMEOUT_MS;
    void request();
  };

  const options = { capture: true, passive: true, signal };
  for (const kind of ['pointerdown', 'keydown', 'input', 'click'] as const) root.addEventListener(kind, used, options);
  root.addEventListener('pointermove', (e) => e.buttons !== 0 && used(), options);
  document.addEventListener(SOUND_START_EVENT, used, { signal });

  const watchdog = new MutationObserver(() => (dialog?.open ? used() : !place && release()));
  if (dialog) watchdog.observe(dialog, { attributes: true, attributeFilter: ['open'] });

  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.visibilityState !== 'visible') return release();
      visit++;
      refused = false;
      if (shown || dialog?.open) used();
      else void request();
    },
    { signal },
  );
  signal.addEventListener('abort', () => {
    watchdog.disconnect();
    release();
  });
  if (shown) used();
}

const WACH_TIMEOUT_MS = 5 * 60 * 1000;

/**
 * Keeps the display awake during the full-screen view or while drawing,
 * but reliably releases the lock on close, tab change or after 5 minutes.
 */
export function halteWachSolangeOffen(dialog: HTMLDialogElement | null, signal: AbortSignal): void {
  if (!dialog || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
  let sperre: WakeLockSentinel | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const gibFrei = () => {
    clearTimeout(timer);
    timer = undefined;
    const aktuell = sperre;
    sperre = null;
    if (aktuell) void aktuell.release().catch(() => {});
  };

  const fordereAn = async () => {
    if (!dialog.open || document.visibilityState !== 'visible' || sperre) return;
    try {
      sperre = await navigator.wakeLock.request('screen');
      sperre.addEventListener('release', () => {
        sperre = null;
      });
      clearTimeout(timer);
      timer = setTimeout(gibFrei, WACH_TIMEOUT_MS);
    } catch {
      /* power saving mode or not allowed */
    }
  };

  const waechter = new MutationObserver(() => (dialog.open ? void fordereAn() : gibFrei()));
  waechter.observe(dialog, { attributes: true, attributeFilter: ['open'] });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void fordereAn();
    else gibFrei();
  }, { signal });
  dialog.addEventListener('close', gibFrei, { signal });
  signal.addEventListener('abort', () => {
    waechter.disconnect();
    gibFrei();
  });
}

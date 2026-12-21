const AWAKE_TIMEOUT_MS = 5 * 60 * 1000;

/**
 * Keeps the display awake during the full-screen view or while drawing,
 * but reliably releases the lock on close, tab change or after 5 minutes.
 */
export function keepAwakeWhileOpen(dialog: HTMLDialogElement | null, signal: AbortSignal): void {
  if (!dialog || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
  let lock: WakeLockSentinel | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const release = () => {
    clearTimeout(timer);
    timer = undefined;
    const current = lock;
    lock = null;
    if (current) void current.release().catch(() => {});
  };

  const requestAn = async () => {
    if (!dialog.open || document.visibilityState !== 'visible' || lock) return;
    try {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => {
        lock = null;
      });
      clearTimeout(timer);
      timer = setTimeout(release, AWAKE_TIMEOUT_MS);
    } catch {
      /* power saving mode or not allowed */
    }
  };

  const watchdog = new MutationObserver(() => (dialog.open ? void requestAn() : release()));
  watchdog.observe(dialog, { attributes: true, attributeFilter: ['open'] });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void requestAn();
    else release();
  }, { signal });
  dialog.addEventListener('close', release, { signal });
  signal.addEventListener('abort', () => {
    watchdog.disconnect();
    release();
  });
}

const WACH_TIMEOUT_MS = 5 * 60 * 1000;

/**
 * Hält das Display während der Vollbild-Anzeige oder beim Zeichnen aktiv,
 * gibt die Sperre beim Schließen, Tab-Wechsel oder nach 5 Minuten jedoch zuverlässig wieder frei.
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
      /* Energiesparmodus oder nicht erlaubt */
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

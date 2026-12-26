import { historyGuard } from './history-guard';
import { lockAfterOpen } from './lock';
import { alignSheet } from './sheet';

/** Asks before a backup replaces the card, order and settings on this device; everything except “Sicherung wiederherstellen” changes nothing. */
export function confirmRestore(root: HTMLElement, signal: AbortSignal): () => Promise<boolean> {
  const dialog = root.querySelector<HTMLDialogElement>('[data-app-restore]');
  if (!dialog) return () => Promise.resolve(true);
  const lock = lockAfterOpen(dialog, signal);
  let answer: ((yes: boolean) => void) | null = null;
  const finish = (yes: boolean) => {
    const done = answer;
    answer = null;
    if (dialog.open) dialog.close();
    done?.(yes);
    root.querySelector<HTMLElement>('[data-app-backup-load]')?.focus();
  };
  const guard = historyGuard(signal, () => (dialog.open ? () => finish(false) : null));
  dialog.querySelector('[data-app-restore-yes]')?.addEventListener('click', () => finish(true), { signal });
  dialog.querySelector('[data-app-restore-no]')?.addEventListener('click', () => finish(false), { signal });
  dialog.addEventListener('close', () => answer && finish(false), { signal });
  const align = () => dialog.open && alignSheet(dialog, root);
  window.addEventListener('resize', align, { signal });
  window.addEventListener('scroll', align, { passive: true, signal });
  signal.addEventListener('abort', () => answer?.(false));
  return () =>
    new Promise((resolve) => {
      answer = resolve;
      lock();
      alignSheet(dialog, root);
      dialog.showModal();
      guard.arm();
      dialog.querySelector<HTMLElement>('[data-app-restore-title]')?.focus({ preventScroll: true });
      dialog.scrollTop = 0;
    });
}

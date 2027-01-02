import { lockAfterOpen } from './lock';
import { alignSheet } from './sheet';
import { canSpeakFreely, SPEAK_EVENT, speak, speaksCurrent, stop } from './speak';
import { read, write, STORAGE_KEYS } from './storage';

let done = false;

/**
 * The introduction (FirstUse.astro). On a first visit it is open already, or due on the computer; in the help a row opens it.
 * Closing needs no script: the button belongs to a form of the dialog. Returns what to call when the voices change.
 */
export function firstUse(root: HTMLElement, signal: AbortSignal): () => void {
  const dialog = root.querySelector<HTMLDialogElement>('[data-app-firstuse]');
  if (!dialog) return () => undefined;
  const align = () => dialog.open && alignSheet(dialog, root);
  const opened = lockAfterOpen(dialog, signal);
  const open = () => {
    if (!dialog.open) dialog.showModal();
    align();
  };
  if (dialog.hasAttribute('data-app-firstvisit')) open();
  root.querySelector('[data-app-firstuse-open]')?.addEventListener(
    'click',
    () => {
      open();
      opened();
      dialog.querySelector('[data-app-firstuse-scroll]')?.scrollTo(0, 0);
      endFirstUse();
    },
    { signal },
  );
  window.addEventListener('resize', align, { signal });
  window.addEventListener('scroll', align, { passive: true, signal });

  const sound = dialog.querySelector<HTMLButtonElement>('[data-app-firstuse-sound]')!;
  const text = sound.dataset.text!;
  const show = () => {
    // Keeps its place while the voices load, so that nothing moves when it appears.
    sound.style.visibility = canSpeakFreely() ? '' : 'hidden';
    sound.dataset.stop = String(speaksCurrent(text));
  };
  sound.addEventListener('click', () => (speaksCurrent(text) ? stop() : speak(text)), { signal });
  dialog.addEventListener('close', () => speaksCurrent(text) && stop(), { signal });
  window.addEventListener(SPEAK_EVENT, show, { signal });
  show();
  return show;
}

/** Whoever has used the app, by any way in, does not need the introduction any more. */
export function endFirstUse(): void {
  if (done) return;
  done = true;
  if (read(STORAGE_KEYS.FIRST_USE) === null) write(STORAGE_KEYS.FIRST_USE, 'gesehen');
}

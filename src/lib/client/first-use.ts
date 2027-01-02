import { lockAfterOpen } from './lock';
import { alignSheet } from './sheet';
import { canSpeakFreely, SPEAK_EVENT, speak, speaksCurrent, stop, stopMeant } from './speak';
import { read, write, STORAGE_KEYS } from './storage';
import { TRY_EVENT, triedApp } from './try-app';

let done = false;

/**
 * The introduction (FirstUse.astro). On a first visit it is open already; beside the website it waits for “Try it”; in the help a row opens it.
 * Closing needs no script: the button belongs to a form of the dialog. Returns what to call when the voices change.
 */
export function firstUse(root: HTMLElement, signal: AbortSignal): () => void {
  const tried = triedApp();
  const dialog = root.querySelector<HTMLDialogElement>('[data-app-firstuse]');
  if (!dialog) return () => undefined;
  const align = () => {
    if (!dialog.open) return;
    alignSheet(dialog, root);
    // Where the window cuts the phone frame off, the darkened area is cut off too and has no round corners.
    const r = root.getBoundingClientRect();
    dialog.toggleAttribute('data-cut-top', r.top < 0);
    dialog.toggleAttribute('data-cut-bottom', r.bottom > window.innerHeight);
  };
  const opened = lockAfterOpen(dialog, signal);
  const open = () => {
    if (!dialog.open) dialog.showModal();
    align();
    opened();
    dialog.querySelector('[data-app-firstuse-scroll]')?.scrollTo(0, 0);
  };
  const due = () => dialog.hasAttribute('data-app-firstvisit');
  if (due() && tried) open();
  align();
  document.addEventListener(TRY_EVENT, () => due() && open(), { signal });
  root.querySelector('[data-app-firstuse-open]')?.addEventListener(
    'click',
    () => {
      open();
      endFirstUse();
    },
    { signal },
  );
  // On the computer the website beside the phone frame stays bright, so a click there must do something: it closes the
  // introduction. Beside the card but inside the app nothing happens, for hands that shake.
  dialog.addEventListener(
    'click',
    (e) => {
      if (e.target !== dialog || e.detail === 0) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    },
    { signal },
  );
  window.addEventListener('resize', align, { signal });
  window.addEventListener('scroll', align, { passive: true, signal });

  const sound = dialog.querySelector<HTMLButtonElement>('[data-app-firstuse-sound]')!;
  const text = sound.dataset.text!;
  const show = () => {
    sound.hidden = !canSpeakFreely();
    sound.dataset.stop = String(speaksCurrent(text));
  };
  sound.addEventListener('click', (e) => (speaksCurrent(text) ? stopMeant(e) && stop() : speak(text)), { signal });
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

import { lockAfterOpen } from './lock';
import { alignSheet } from './sheet';
import { canSpeakFreely, showPlayback, soundRunning, SPEAK_EVENT, speak, speaksCurrent, stop, stopMeant } from './speak';
import { read, write, STORAGE_KEYS } from './storage';

let done = false;

/**
 * The introduction (FirstUse.astro). On a first visit it is open already; a link beside the app on the
 * computer and a row in the help open it at any time.
 * Closing needs no script: the button belongs to a form of the dialog. Returns what to call when the voices change.
 */
export function firstUse(root: HTMLElement, signal: AbortSignal): () => void {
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
    dialog.returnValue = '';
    if (!dialog.open) dialog.showModal();
    align();
    opened();
    dialog.querySelector('[data-app-firstuse-scroll]')?.scrollTo(0, 0);
  };
  align();
  const link = document.querySelector<HTMLElement>('[data-app-firstuse-open]');
  link?.addEventListener(
    'click',
    () => {
      open();
      endFirstUse();
    },
    { signal },
  );
  // “Close” gives the focus back to the link; “Try it now” beside the website does what “Try it” in the header does.
  dialog.addEventListener('close', () => dialog.returnValue === 'start' && link && document.querySelector<HTMLElement>('.app-site-try')?.click(), { signal });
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
  const label = sound.querySelector<HTMLElement>('[data-again]')!;
  const first = label.textContent!;
  const show = () => {
    sound.hidden = !canSpeakFreely();
    if (!dialog.open) return;
    showPlayback(sound);
    sound.setAttribute('aria-disabled', String(speaksCurrent() && !soundRunning()));
    if (soundRunning()) label.textContent = label.dataset.again!;
  };
  // The same states as in the large view of a tile: read aloud, stop, read aloud again.
  sound.addEventListener(
    'click',
    (e) => {
      if (soundRunning()) {
        if (stopMeant(e)) stop();
      } else if (!speaksCurrent()) speak(text);
    },
    { signal },
  );
  dialog.addEventListener(
    'close',
    () => {
      if (speaksCurrent(text)) stop();
      sound.dataset.stop = 'false';
      label.textContent = first;
    },
    { signal },
  );
  document.addEventListener(SPEAK_EVENT, show, { signal });
  show();
  return show;
}

/** Whoever has used the app, by any way in, does not need the introduction any more. */
export function endFirstUse(): void {
  if (done) return;
  done = true;
  // Also for this visit, if nothing can be stored.
  (window as Window & { appIntroSeen?: boolean }).appIntroSeen = true;
  if (read(STORAGE_KEYS.FIRST_USE) === null) write(STORAGE_KEYS.FIRST_USE, 'gesehen');
}

import { read, write, STORAGE_KEYS } from './storage';

let done = false;

/** The halo around one tile is a demonstration, not a task: the first touch or key press anywhere stops it. */
export function calmFirstUse(root: HTMLElement, signal: AbortSignal): void {
  if (!root.hasAttribute('data-app-new')) return;
  const calm = () => root.setAttribute('data-app-calm', '');
  root.addEventListener('pointerdown', calm, { once: true, signal });
  root.addEventListener('keydown', calm, { once: true, signal });
}

/**
 * The first large view ends the first-use instruction for good. It is open in front of the board at that moment,
 * so the board moves up behind it instead of under the finger.
 */
export function endFirstUse(root: HTMLElement): void {
  root.removeAttribute('data-app-new');
  // Without storage the instruction comes back on the next visit; one try per page load avoids repeated storage error reports.
  if (done) return;
  done = true;
  if (read(STORAGE_KEYS.FIRST_USE) === null) write(STORAGE_KEYS.FIRST_USE, 'gesehen');
}

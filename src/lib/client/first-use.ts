import { read, write, STORAGE_KEYS } from './storage';

let done = false;

/**
 * The first large view ends the first-use line for good. It is open in front of the board at that moment,
 * so the board moves up behind it instead of under the finger.
 */
export function endFirstUse(root: HTMLElement): void {
  root.querySelectorAll<HTMLElement>('[data-app-firstuse]').forEach((line) => {
    line.hidden = true;
  });
  // Without storage the line comes back on the next visit; one try per page load avoids repeated storage error reports.
  if (done) return;
  done = true;
  if (read(STORAGE_KEYS.FIRST_USE) === null) write(STORAGE_KEYS.FIRST_USE, 'gesehen');
}

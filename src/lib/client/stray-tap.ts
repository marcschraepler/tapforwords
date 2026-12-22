/** Tremor and uncertain double taps reach well past the 300 ms of a usual double click. */
export const STRAY_TAP_MS = 1000;
/** Roughly the width of a fingertip: a second tap on purpose usually aims at another place. */
export const STRAY_TAP_DISTANCE = 40;

const CONTROL = 'a, button, input, select, textarea, label, summary, canvas, dialog, [role="button"]';

type Tap = { time: number; x: number; y: number; control: Element | null };

const controlOf = (target: EventTarget | null): Element | null => (target instanceof Element ? (target.closest(CONTROL) ?? target) : null);
const nameOf = (e: Element | null): string => (e ? `${e.tagName} ${e.getAttribute('aria-label') ?? e.textContent?.trim()}` : '');

/**
 * Discards the second half of a double tap when the first half has already changed the view: “Zurück” closes the large
 * view, and the finger that taps once more would open “Schreiben” lying underneath.
 *
 * It is not a time lock. A tap is only discarded if it is close in time and place, hits another control, and the
 * control tapped first is gone from its place. Typing on neighbouring keys and paging therefore stay as fast as before.
 * Keyboard, switch control and screen readers trigger clicks with `detail` 0 and are never discarded.
 */
export function discardStrayTaps(signal?: AbortSignal): void {
  let last: Tap | null = null;
  /** Start of the current touch: a long second press must be measured from here, not from its release. */
  let down: number | null = null;

  const stray = (e: MouseEvent, time: number): boolean => {
    if (!last || time - last.time >= STRAY_TAP_MS) return false;
    if (Math.hypot(e.clientX - last.x, e.clientY - last.y) > STRAY_TAP_DISTANCE) return false;
    const control = controlOf(e.target);
    // “Zurück” on the next page is the same command again: going back several levels quickly is on purpose.
    if (control === last.control || nameOf(control) === nameOf(last.control)) return false;
    return controlOf(document.elementFromPoint(last.x, last.y)) !== last.control;
  };

  const options = { capture: true, signal };
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary) return;
      down = e.timeStamp;
      // The drawing surface reacts to the touch itself, before any click.
      if (stray(e, down)) e.stopPropagation();
    },
    options,
  );
  document.addEventListener(
    'click',
    (e) => {
      if (e.detail === 0) return;
      const time = down ?? e.timeStamp;
      down = null;
      if (stray(e, time)) {
        // The time of the first tap stays: repeated tapping must not extend the second.
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      // The first-use note is no control: a tap on it only uncovers what the person was aiming at, and the next tap must reach it.
      const control = e.target instanceof Element ? e.target.closest(CONTROL) : null;
      last = control && { time: e.timeStamp, x: e.clientX, y: e.clientY, control };
    },
    options,
  );
}

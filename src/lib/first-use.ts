import { STORAGE_KEYS } from './constants';
import { DESKTOP } from './desktop';
import { NEW_STARTS } from './new-device';

/**
 * Anyone with one of these values has used the app before and does not get the introduction. ORDER is missing on purpose:
 * new-device.ts stores it on every first visit, so only its content tells (see below). A plain tile tap stores nothing else,
 * therefore FIRST_USE is also written when the large view first opens.
 */
export const FIRST_USE_KNOWN: readonly string[] = Object.values(STORAGE_KEYS).filter((k) => k !== STORAGE_KEYS.ORDER);

/**
 * Opens the introduction before the first paint, so that the board does not flash up first. New is only a device whose home
 * page is still the untouched one of a first visit. No order at all means a known device (new-device.ts) or blocked storage.
 * An address with `#` opens something of its own. Beside the website on the computer it is only marked as due
 * (`data-app-firstvisit`) and waits for “Try it” (client/first-use.ts); the installed app on a computer has no website around it.
 * `close` comes only after the tap, too late if the app is left at once; therefore `submit` (button)
 * and `cancel` (Escape, back button of Android) store it as well.
 */
export const FIRST_USE_SCRIPT = `(function () {
  var d = document.querySelector('dialog[data-app-firstuse="start"]');
  if (!d || window.appMovesOn || window.appIntroSeen || location.hash) return;
  try {
    if (${JSON.stringify(FIRST_USE_KNOWN)}.some(function (k) { return localStorage.getItem(k) !== null; })) return;
    if (${JSON.stringify(NEW_STARTS)}.indexOf(localStorage.getItem('${STORAGE_KEYS.ORDER}')) < 0) return;
  } catch (e) { return; }
  function seen() {
    window.appIntroSeen = true;
    d.removeAttribute('data-app-firstvisit');
    try { localStorage.setItem('${STORAGE_KEYS.FIRST_USE}', 'gesehen'); } catch (e) {}
  }
  d.addEventListener('submit', seen);
  d.addEventListener('cancel', seen);
  d.addEventListener('close', seen);
  d.setAttribute('data-app-firstvisit', '');
  if (!matchMedia('${DESKTOP}').matches || matchMedia('(display-mode: standalone)').matches) d.showModal();
})();`;

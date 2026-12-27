import { STORAGE_KEYS } from './constants';
import { DEFAULT_START_IDS } from './library';
import { BOARD, type Order, type OrderEntry } from './order';

/** One page without paging. The other default tiles wait under “Ausgeblendete Kacheln”. */
export const NEW_START_COUNT = 6;
export const LATER_IDS: readonly string[] = DEFAULT_START_IDS.slice(NEW_START_COUNT);

/**
 * The home page of somebody new, stored like an arrangement of their own. `DEFAULT_START_IDS` stays what a device without an
 * entry shows: people who used the app before this rule and never changed anything have none, and must not lose a tile.
 */
export const NEW_START: OrderEntry = { r: [...DEFAULT_START_IDS], aus: [...LATER_IDS], fest: true };
export const NEW_START_STORED = JSON.stringify({ [BOARD]: NEW_START });

/** Nothing arranged, hidden or added yet since the first start. */
export const untouchedStart = (order: Order): boolean => JSON.stringify(order) === NEW_START_STORED;

/** Counter of the recovery copy in the native apps (native/web/copy.ts): there since the first start, even if nothing was changed. */
export const COPY_COUNTER = 'tfw-kopie-nr';

/**
 * Runs before the grid is drawn, on every page of the app: a first visit may begin on another page than the board.
 * New is only who has no stored value and no worker. The worker of another language does not control this page, so all
 * registrations are asked too; that answer comes later and corrects the entry once.
 */
export const NEW_DEVICE_SCRIPT = `(function () {
  if (window.appMovesOn) return;
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k.indexOf('navigator-sprechhilfe-') === 0 || k === '${STORAGE_KEYS.COMMUNICATION_CARD}' || k === '${COPY_COUNTER}') return;
    }
    var worker = navigator.serviceWorker;
    if (worker && worker.controller) return;
    var start = '${NEW_START_STORED}';
    localStorage.setItem('${STORAGE_KEYS.ORDER}', start);
    if (worker && worker.getRegistrations) worker.getRegistrations().then(function (all) {
      if (!all.length || localStorage.getItem('${STORAGE_KEYS.ORDER}') !== start) return;
      localStorage.setItem('${STORAGE_KEYS.FIRST_USE}', 'gesehen');
      localStorage.removeItem('${STORAGE_KEYS.ORDER}');
      location.reload();
    }).catch(function () {});
  } catch (e) {}
})();`;

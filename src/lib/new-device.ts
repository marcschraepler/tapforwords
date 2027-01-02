import { STORAGE_KEYS } from './constants';
import { DEFAULT_START_IDS } from './library';
import { BOARD, type Order, type OrderEntry } from './order';

/** One page without paging. The other default tiles are offered under “Topics”, each on at least one ready-made board. */
export const NEW_START_COUNT = 6;
export const LATER_IDS: readonly string[] = DEFAULT_START_IDS.slice(NEW_START_COUNT);

/**
 * The home page of somebody new, stored like an arrangement of their own. `DEFAULT_START_IDS` stays what a device without an
 * entry shows: people who used the app before this rule and never changed anything have none, and must not lose a tile.
 */
export const NEW_START: OrderEntry = { r: [...DEFAULT_START_IDS], aus: [...LATER_IDS], fest: true, later: [...LATER_IDS] };
export const NEW_START_STORED = JSON.stringify({ [BOARD]: NEW_START });
/** What 1.21 and 1.22 stored for a new device, without `later`. */
const NEW_START_BEFORE = JSON.stringify({ [BOARD]: { r: [...DEFAULT_START_IDS], aus: [...LATER_IDS], fest: true } });

/** Every form in which the untouched home page of a new device is stored. */
export const NEW_STARTS: readonly string[] = [NEW_START_STORED, NEW_START_BEFORE];

/** Hidden tiles that nobody chose to hide. A device that started with 1.21 or 1.22 is recognised by the twelve in their first order. */
export const waitingTiles = (e: OrderEntry): readonly string[] => e.later ?? (LATER_IDS.every((k, i) => e.aus[i] === k) ? LATER_IDS : []);

/** Once a tile was shown or hidden by a person, it no longer counts as waiting. */
export function withoutWaiting(e: OrderEntry, uids: readonly string[]): OrderEntry {
  return { ...e, later: waitingTiles(e).filter((k) => !uids.includes(k)) };
}

/** Nothing arranged, hidden or added yet since the first start. */
export const untouchedStart = (order: Order): boolean => NEW_STARTS.includes(JSON.stringify(order));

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

import { orderStart } from '../order';
import { loadBoard } from './inventory';

/** Far above the number of bundled tiles, so their numbers never coincide with those of own tiles. */
const FROM = { satz: 1000, foto: 2000 } as const;

/**
 * Own sentences and photos as tiles on the board. Without a saved position they come after the fixed ones; `tileGrid` handles the pagination.
 */
export function setCustomTiles(root: HTMLElement, kind: 'satz' | 'foto', tiles: { uid: string; tile: HTMLElement }[]): void {
  const grid = root.querySelector<HTMLElement>('[data-sh-kacheln]');
  if (!grid) return;
  grid.querySelectorAll(`:scope > [data-sh-eigen="${kind}"]`).forEach((li) => li.remove());
  tiles.forEach(({ uid, tile }, i) => {
    const li = document.createElement('li');
    li.dataset.shEigen = kind;
    li.dataset.shId = uid;
    li.dataset.shNr = String(FROM[kind] + i);
    li.dataset.shBereich = kind === 'satz' ? 'eigene' : 'foto';
    li.append(tile);
    grid.append(li);
  });
  orderTiles(root);
}

export function orderTiles(root: HTMLElement): void {
  const grid = root.querySelector<HTMLElement>('[data-sh-kacheln]');
  if (!grid) return;
  const fallbackValue = ([...grid.children] as HTMLElement[]).sort((a, b) => Number(a.dataset.shNr) - Number(b.dataset.shNr));
  const uids = (own: boolean) => fallbackValue.filter((li) => (li.dataset.shEigen !== undefined) === own).map((li) => li.dataset.shId!);
  const defaultOff = fallbackValue.filter((li) => li.hasAttribute('data-sh-standard-aus')).map((li) => li.dataset.shId!);
  const custom = uids(true);
  const { sequence, aus: off } = orderStart(uids(false), custom, loadBoard(custom), defaultOff);
  const after = new Map(fallbackValue.map((li) => [li.dataset.shId!, li]));
  sequence.forEach((k) => {
    const li = after.get(k)!;
    li.toggleAttribute('data-sh-ausgeblendet', off.has(k));
    grid.append(li);
  });
  grid.removeAttribute('data-sh-wartet');
}

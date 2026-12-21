import { ordneStart } from '../sprechhilfe-ordnung';
import { ladeTafel } from './sprechhilfe-bestand';

/** Far above the number of bundled tiles, so their numbers never coincide with those of own tiles. */
const AB = { satz: 1000, foto: 2000 } as const;

/**
 * Own sentences and photos as tiles on the board. Without a saved position they come after the fixed ones; `kachelRaster` handles the pagination.
 */
export function setzeEigeneKacheln(root: HTMLElement, art: 'satz' | 'foto', kacheln: { kennung: string; kachel: HTMLElement }[]): void {
  const raster = root.querySelector<HTMLElement>('[data-sh-kacheln]');
  if (!raster) return;
  raster.querySelectorAll(`:scope > [data-sh-eigen="${art}"]`).forEach((li) => li.remove());
  kacheln.forEach(({ kennung, kachel }, i) => {
    const li = document.createElement('li');
    li.dataset.shEigen = art;
    li.dataset.shId = kennung;
    li.dataset.shNr = String(AB[art] + i);
    li.dataset.shBereich = art === 'satz' ? 'eigene' : 'foto';
    li.append(kachel);
    raster.append(li);
  });
  ordneKacheln(root);
}

export function ordneKacheln(root: HTMLElement): void {
  const raster = root.querySelector<HTMLElement>('[data-sh-kacheln]');
  if (!raster) return;
  const standard = ([...raster.children] as HTMLElement[]).sort((a, b) => Number(a.dataset.shNr) - Number(b.dataset.shNr));
  const kennungen = (eigen: boolean) => standard.filter((li) => (li.dataset.shEigen !== undefined) === eigen).map((li) => li.dataset.shId!);
  const standardAus = standard.filter((li) => li.hasAttribute('data-sh-standard-aus')).map((li) => li.dataset.shId!);
  const eigene = kennungen(true);
  const { reihenfolge, aus } = ordneStart(kennungen(false), eigene, ladeTafel(eigene), standardAus);
  const nach = new Map(standard.map((li) => [li.dataset.shId!, li]));
  reihenfolge.forEach((k) => {
    const li = nach.get(k)!;
    li.toggleAttribute('data-sh-ausgeblendet', aus.has(k));
    raster.append(li);
  });
  raster.removeAttribute('data-sh-wartet');
}

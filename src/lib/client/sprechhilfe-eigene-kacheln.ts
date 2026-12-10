import { ladeOrdnung, migriereStartOrdnung, ordneStart, START } from '../sprechhilfe-ordnung';
import { lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';

/** Erst die festen (unter 100), dann die Sätze, dann die Fotos: der Stand ohne eigene Ordnung. */
const AB = { satz: 100, foto: 200 } as const;

/**
 * Eigene Sätze und Fotos als Kacheln auf Start, hinter den festen (Marc, 08.12.2026): davor verschoben sie
 * „Hilfe“ und die anderen festen Kacheln. Wer die Startseite selbst ordnet, bekommt seine Reihenfolge.
 */
export function setzeEigeneKacheln(root: HTMLElement, art: 'satz' | 'foto', kacheln: { kennung: string; kachel: HTMLElement }[]): void {
  const raster = root.querySelector<HTMLElement>('[data-sh-start] [data-sh-kacheln]');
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
  const raster = root.querySelector<HTMLElement>('[data-sh-start] [data-sh-kacheln]');
  if (!raster) return;
  const standard = ([...raster.children] as HTMLElement[]).sort((a, b) => Number(a.dataset.shNr) - Number(b.dataset.shNr));
  const kennungen = (eigen: boolean) => standard.filter((li) => (Number(li.dataset.shNr) >= AB.satz) === eigen).map((li) => li.dataset.shId!);
  const standardAus = standard.filter((li) => li.hasAttribute('data-sh-standard-aus')).map((li) => li.dataset.shId!);
  const rohOrdnung = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
  const migriert = migriereStartOrdnung(rohOrdnung);
  if (migriert.geaendert) schreibe(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify(migriert.ordnung));
  const eintrag = migriert.ordnung[START];
  const { reihenfolge, aus } = ordneStart(kennungen(false), kennungen(true), eintrag, standardAus);
  const nach = new Map(standard.map((li) => [li.dataset.shId!, li]));
  reihenfolge.forEach((k) => {
    const li = nach.get(k)!;
    li.toggleAttribute('data-sh-ausgeblendet', aus.has(k));
    raster.append(li);
  });
}

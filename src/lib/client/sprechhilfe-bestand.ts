import { ladeOrdnung, TAFEL, type OrdnungEintrag } from '../sprechhilfe-ordnung';
import { ladeEigene } from '../sprechhilfe-saetze';
import { baueTafel, brauchtTafel, fuegeEin, vereinheitliche } from '../sprechhilfe-tafel';
import { satzKennung } from '../sprechhilfe-ordnung';
import { lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';

const SVG_NS = 'http://www.w3.org/2000/svg';

export type StandardAenderung = { w?: string; s?: string; b?: string };

export function ladeStandardAenderungen(): Record<string, StandardAenderung> {
  try {
    const roh = JSON.parse(lies(STORAGE_KEYS.SPRECHHILFE_KACHELN) ?? '{}') as unknown;
    return roh && typeof roh === 'object' && !Array.isArray(roh) ? (roh as Record<string, StandardAenderung>) : {};
  } catch {
    return {};
  }
}

export function erstelleBildSvg(href: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'sh-bild');
  svg.setAttribute('viewBox', '0 0 320 320');
  svg.setAttribute('aria-hidden', 'true');
  const image = document.createElementNS(SVG_NS, 'image');
  image.setAttribute('href', href);
  image.setAttribute('width', '320');
  image.setAttribute('height', '320');
  svg.append(image);
  return svg;
}

export function erstelleSkalaSpan(stufe: number): HTMLSpanElement {
  const feld = document.createElement('span');
  feld.className = 'sh-skala-feld';
  feld.setAttribute('aria-hidden', 'true');
  const kreis = document.createElement('span');
  kreis.className = `sh-skala-kreis sh-skala-kreis-${stufe}`;
  feld.append(kreis);
  return feld;
}

/**
 * The order of the board, always as one sequence (`vereinheitliche`). This migration is only stored with
 * `vollstaendig`, i.e. once the photos are loaded. If the board is missing, it is built once from Start and „Worte“ and stored; `start` and `phrases`
 * stay untouched. If writing fails, every call computes the same again, without a message.
 */
export function ladeTafel(
  eigene: readonly string[] = ladeEigene(lies(STORAGE_KEYS.SPRECHHILFE_SAETZE)).map(satzKennung),
  vollstaendig = false,
): OrdnungEintrag | undefined {
  const ordnung = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
  let roh = ordnung[TAFEL];
  const speichere = (tafel: OrdnungEintrag) => schreibe(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ ...ordnung, [TAFEL]: tafel }));
  if (!roh) {
    if (!brauchtTafel(ordnung, eigene)) return undefined;
    roh = baueTafel({
      ordnung,
      eigene,
      geaendert: Object.keys(ladeStandardAenderungen()),
      listenansicht: lies(STORAGE_KEYS.SPRECHHILFE_ANSICHT) === 'liste',
    });
    if (!vollstaendig) speichere(roh);
  }
  const tafel = vereinheitliche(roh, eigene, vollstaendig);
  if (vollstaendig && tafel !== roh) speichere(tafel);
  return tafel;
}

/**
 * The board as the basis for every change: the complete default order even on a fresh device, never an empty list,
 * because an only partly stored order would put own items before the default tiles.
 */
export function ladeTafelOderStandard(eigene?: readonly string[]): OrdnungEintrag {
  const bekannte = eigene ?? ladeEigene(lies(STORAGE_KEYS.SPRECHHILFE_SAETZE)).map(satzKennung);
  return (
    ladeTafel(bekannte) ??
    vereinheitliche(
      baueTafel({ ordnung: ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)), eigene: bekannte, geaendert: Object.keys(ladeStandardAenderungen()), listenansicht: false }),
      bekannte,
    )
  );
}

/** Appends a new own identifier to the end of the board without hiding anything. */
export function haengeAnTafel(kennung: string, eigene?: readonly string[]): boolean {
  const tafel = ladeTafelOderStandard(eigene);
  if (tafel.r.includes(kennung)) return true;
  const ordnung = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
  return schreibe(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ ...ordnung, [TAFEL]: { ...fuegeEin(tafel, kennung), aus: tafel.aus.filter((k) => k !== kennung) } }));
}

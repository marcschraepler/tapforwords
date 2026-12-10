import { ladeOrdnung, migriereStartOrdnung, START, type OrdnungEintrag } from '../sprechhilfe-ordnung';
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

export function ladeMigrierteStartOrdnung(): OrdnungEintrag | undefined {
  const roh = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
  const migriert = migriereStartOrdnung(roh);
  if (migriert.geaendert) schreibe(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify(migriert.ordnung));
  return migriert.ordnung[START];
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

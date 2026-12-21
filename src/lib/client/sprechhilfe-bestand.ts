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
 * Die Ordnung der Tafel, stets als eine Folge (`vereinheitliche`). Gespeichert wird diese Migration erst mit
 * `vollstaendig`, also wenn die Fotos geladen sind. Fehlt die Tafel, entsteht sie einmal aus Start und „Worte“ und wird gespeichert; `start` und `phrases`
 * bleiben unberührt. Lässt sich nicht schreiben, rechnet jeder Aufruf dasselbe neu, ohne Meldung.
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
 * Die Tafel als Grundlage für jede Änderung: auch auf einem frischen Gerät die vollständige Standardordnung, nie eine leere Liste,
 * denn eine nur teilweise gespeicherte Reihenfolge würde Eigenes vor die Standardkacheln setzen.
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

/** Hängt eine neue eigene Kennung an das Ende der Tafel, ohne etwas auszublenden. */
export function haengeAnTafel(kennung: string, eigene?: readonly string[]): boolean {
  const tafel = ladeTafelOderStandard(eigene);
  if (tafel.r.includes(kennung)) return true;
  const ordnung = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
  return schreibe(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ ...ordnung, [TAFEL]: { ...fuegeEin(tafel, kennung), aus: tafel.aus.filter((k) => k !== kennung) } }));
}

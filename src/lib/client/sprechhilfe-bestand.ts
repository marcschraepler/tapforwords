import { ladeOrdnung, TAFEL, type OrdnungEintrag } from '../sprechhilfe-ordnung';
import { ladeEigene } from '../sprechhilfe-saetze';
import { baueTafel, brauchtTafel, fuegeEin, sichtbareKennungen } from '../sprechhilfe-tafel';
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
 * Die Ordnung der Tafel. Fehlt sie, entsteht sie einmal aus Start und „Worte“ und wird gespeichert; `start` und `phrases`
 * bleiben unberührt. Lässt sich nicht schreiben, rechnet jeder Aufruf dasselbe neu, ohne Meldung.
 */
export function ladeTafel(eigene: readonly string[] = ladeEigene(lies(STORAGE_KEYS.SPRECHHILFE_SAETZE)).map(satzKennung)): OrdnungEintrag | undefined {
  const ordnung = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
  if (ordnung[TAFEL]) return ordnung[TAFEL];
  if (!brauchtTafel(ordnung, eigene)) return undefined;
  const tafel = baueTafel({
    ordnung,
    eigene,
    geaendert: Object.keys(ladeStandardAenderungen()),
    listenansicht: lies(STORAGE_KEYS.SPRECHHILFE_ANSICHT) === 'liste',
  });
  schreibe(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ ...ordnung, [TAFEL]: tafel }));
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
    baueTafel({ ordnung: ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)), eigene: bekannte, geaendert: Object.keys(ladeStandardAenderungen()), listenansicht: false })
  );
}

/** Der Eintrag „Ausgeblendete Kacheln“ in den Einstellungen: nur sichtbar, wenn es welche gibt, mit ihrer Zahl. */
export function ausgeblendeteWeg(root: HTMLElement): void {
  const weg = root.querySelector<HTMLElement>('[data-sh-ausgeblendete-weg]');
  if (!weg) return;
  const mitgelieferte = new Set(JSON.parse(weg.dataset.shAusgeblendeteWeg ?? '[]') as string[]);
  const zahl = ladeTafelOderStandard().aus.filter((k) => mitgelieferte.has(k)).length;
  weg.hidden = zahl === 0;
  const wert = weg.querySelector('.sh-weg-wert');
  if (wert) wert.textContent = String(zahl);
}

/** Hängt eine neue eigene Kennung an das Ende der Tafel, ohne etwas auszublenden. */
export function haengeAnTafel(kennung: string, eigene?: readonly string[]): boolean {
  const tafel = ladeTafelOderStandard(eigene);
  if (tafel.r.includes(kennung)) return true;
  const ordnung = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
  return schreibe(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ ...ordnung, [TAFEL]: { ...fuegeEin(tafel, kennung, sichtbareKennungen(tafel)), aus: tafel.aus.filter((k) => k !== kennung) } }));
}

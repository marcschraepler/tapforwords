import type { Sprache } from '../sprechhilfe-basen';
import type { SprechhilfeTexte } from '../sprechhilfe-texte/de';

/** Der Rahmen legt nur die Meldungen der Seitensprache als JSON ab: ein Skript für beide Fassungen. */
export interface SeitenTexte {
  sprache: Sprache;
  basis: string;
  t: SprechhilfeTexte['client'];
  karte?: SprechhilfeTexte['karte'];
}

export const seitenTexte = (): SeitenTexte => JSON.parse(document.getElementById('sh-texte')?.textContent ?? '{}') as SeitenTexte;

export const fuelle = (vorlage: string, werte: Record<string, string | number>): string =>
  vorlage.replace(/\{(\w+)\}/g, (treffer, name: string) => String(werte[name] ?? treffer));

export function mengen(t: ReturnType<typeof seitenTexte>['t'], n: number, m: number): { saetze: string; fotos: string } {
  return {
    saetze: n === 1 ? t.satzEins : fuelle(t.saetzeViele, { n }),
    fotos: m === 1 ? t.fotoEins : fuelle(t.fotosViele, { n: m }),
  };
}

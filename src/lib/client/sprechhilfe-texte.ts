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

export function mengen(t: ReturnType<typeof seitenTexte>['t'], n: number, m: number, sprache?: Sprache): { saetze: string; fotos: string } {
  const regel = new Intl.PluralRules(sprache ?? 'en');
  const form = (k: number, eins: string, einige: string | undefined, viele: string) =>
    k === 1 ? eins : fuelle(regel.select(k) === 'few' && einige ? einige : viele, { n: k });
  return {
    saetze: form(n, t.satzEins, t.saetzeEinige, t.saetzeViele),
    fotos: form(m, t.fotoEins, t.fotosEinige, t.fotosViele),
  };
}

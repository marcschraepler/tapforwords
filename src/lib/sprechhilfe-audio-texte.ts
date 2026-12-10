import { satzVon, sprechhilfe, type Sprache } from './sprechhilfe';

/** Alles, was die Sprechhilfe von sich aus spricht. Eigene Sätze und Freitext gehören nie dazu. */
export function festeTexte(sprache: Sprache): string[] {
  const f = sprechhilfe(sprache);
  const texte = [
    ...f.antworten,
    ...f.bibliothek.aussagen,
    ...f.esGehtUm,
    ...f.skala,
    ...f.situationen.flatMap((s) => [...s.felder, ...s.saetze]),
  ].map((s) => s.text);
  texte.push(f.karte.text, f.client.stimmProbe);
  texte.push(...f.satzanfaenge.flatMap((a) => a.ergaenzungen.map((e) => satzVon(a, e))));
  return [...new Set(texte)];
}

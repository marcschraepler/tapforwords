import { describe, expect, it } from 'vitest';
import { STANDARD_START_IDS } from '../sprechhilfe-bibliothek';
import { fuehreStartZusammen, pruefeOrdnung, TAFEL, type OrdnungEintrag } from '../sprechhilfe-ordnung';
import { bildeSeiten, entferneAus, ersetzeIn, friereEin, fuegeEin, istEigeneKennung, sichtbareKennungen, tausche } from '../sprechhilfe-tafel';

const T: OrdnungEintrag = { r: [...STANDARD_START_IDS, 's:a', 's:b'], aus: [STANDARD_START_IDS[3]!] };
const sicht = (e: OrdnungEintrag) => sichtbareKennungen(e);
const seiten = (e: OrdnungEintrag) => bildeSeiten(sicht(e), istEigeneKennung, 6, e);
const eingefroren = () => friereEin(T, bildeSeiten(sicht(T), istEigeneKennung).flat(), istEigeneKennung);

describe('feste Plätze der Tafel', () => {
  it('teilt ohne `fest` wie bisher: 6, eigene, 6, 5', () => {
    expect(seiten(T).map((s) => s.length)).toEqual([6, 2, 6, 5]);
  });

  it('friert die Anzeige ein, ohne etwas zu bewegen, und merkt die Lücke als Umbruch', () => {
    const f = eingefroren();
    expect(seiten(f)).toEqual(seiten(T));
    expect(f.fest).toBe(true);
    expect(f.umbruch).toBe(seiten(T)[2]![0]);
    expect(friereEin(f, sicht(f), istEigeneKennung)).toBe(f);
  });

  it('lässt beim Tausch jedes Paares alle übrigen Plätze unverändert', () => {
    const f = eingefroren();
    const flach = seiten(f).flat();
    for (let i = 0; i < flach.length; i++) {
      for (let j = i + 1; j < flach.length; j++) {
        const neu = tausche(f, flach[i]!, flach[j]!);
        const erwartet = [...flach];
        [erwartet[i], erwartet[j]] = [flach[j]!, flach[i]!];
        expect(seiten(neu).flat()).toEqual(erwartet);
        expect(seiten(neu).map((s) => s.length)).toEqual([6, 2, 6, 5]);
      }
    }
  });

  it('hält die Lücke, wenn der Umbruch ausgeblendet ist', () => {
    const f = eingefroren();
    const ohne = { ...f, aus: [...f.aus, f.umbruch!] };
    expect(seiten(ohne).map((s) => s.length)).toEqual([6, 2, 6, 4]);
    expect(seiten(ohne)[1]).toEqual(['s:a', 's:b']);
  });

  it('fügt eine neue Kachel in die Lücke ein, sonst ans Ende', () => {
    const f = eingefroren();
    const mit = fuegeEin(f, 's:c', sicht(f));
    expect(seiten(mit)[1]).toEqual(['s:a', 's:b', 's:c']);
    expect(seiten(mit)[2]).toEqual(seiten(f)[2]);
    const voll = fuegeEin(friereEin({ r: ['x', 'y'], aus: [] }, ['x', 'y'], () => false), 'z', ['x', 'y']);
    expect(voll.r.at(-1)).toBe('z');
    expect(fuegeEin(f, 's:a', sicht(f))).toBe(f);
  });

  it('führt Umbruch beim Entfernen und Ersetzen nach', () => {
    const f = eingefroren();
    const weg = entferneAus(f, (k) => k === f.umbruch);
    expect(weg.umbruch).toBe(f.r[f.r.indexOf(f.umbruch!) + 1]);
    expect(entferneAus({ ...f, umbruch: f.r.at(-1) }, (k) => k === f.r.at(-1)).umbruch).toBeUndefined();
    expect(ersetzeIn(f, f.umbruch!, 's:neu').umbruch).toBe('s:neu');
  });

  it('teilt bei 4 und 2 je Seite dieselbe Reihenfolge', () => {
    const f = eingefroren();
    for (const je of [4, 2]) expect(bildeSeiten(sicht(f), istEigeneKennung, je, f).flat()).toEqual(seiten(f).flat());
  });

  it('verwirft beschädigte Felder', () => {
    expect(pruefeOrdnung({ [TAFEL]: { r: ['a'], aus: [], fest: 'ja' } })[TAFEL]).toEqual({ r: ['a'], aus: [] });
    expect(pruefeOrdnung({ [TAFEL]: { r: ['a'], aus: [], fest: true, umbruch: 'fremd' } })[TAFEL]).toEqual({ r: ['a'], aus: [], fest: true });
    expect(pruefeOrdnung({ arzt: { r: ['a'], aus: [], fest: true } }).arzt).toEqual({ r: ['a'], aus: [] });
  });

  it('übernimmt Felder nur aus der Datei', () => {
    const lokal: OrdnungEintrag = { r: ['a'], aus: [], fest: true, umbruch: 'a' };
    expect(fuehreStartZusammen(lokal, { r: ['a'], aus: [] }).fest).toBeUndefined();
    expect(fuehreStartZusammen({ r: ['a'], aus: [] }, { r: ['a'], aus: [], fest: true, umbruch: 'a' })).toMatchObject({ fest: true, umbruch: 'a' });
  });
});

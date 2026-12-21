// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ladeTafel, ladeTafelOderStandard } from '../client/sprechhilfe-bestand';
import { speichereNeuenSatz } from '../client/sprechhilfe-eigene-speichern';
import { STORAGE_KEYS } from '../constants';
import { STANDARD_START_IDS } from '../sprechhilfe-bibliothek';
import { fotoKennung, ladeOrdnung, satzKennung, TAFEL, type OrdnungEintrag } from '../sprechhilfe-ordnung';
import { bildeSeiten, vereinheitliche } from '../sprechhilfe-tafel';

const S = STANDARD_START_IDS;
const X = satzKennung('Mama');
const Y = fotoKennung('foto-1');
const Z = satzKennung('Papa');
const sichtbareKennungen = (e: OrdnungEintrag) => e.r.filter((k) => !e.aus.includes(k));
const seiten = (e: OrdnungEintrag) => bildeSeiten(sichtbareKennungen(e));
const roh = () => localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG);
const lege = (tafel: object, saetze: string[] = []) => {
  localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ tafel }));
  localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify(saetze));
};

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('migration of arrangements from the time with a separate page for own items', () => {
  it('leaves a board without own items in its order', () => {
    const e = vereinheitliche({ r: [...S], aus: [] }, []);
    expect(e).toEqual({ r: [...S], aus: [], fest: true });
  });

  it('adopts the displayed sequence: the own tile stays in position seven, the gap closes', () => {
    const e = vereinheitliche({ r: [...S, X], aus: [] }, [X]);
    expect(seiten(e)).toEqual([S.slice(0, 6), [X, ...S.slice(6, 11)], S.slice(11, 17), S.slice(17)]);
  });

  it('keeps several own sentences and photos including hidden ones', () => {
    const e = vereinheitliche({ r: [...S, X, Y, Z], aus: [S[7]!] }, [X, Z, Y], true);
    expect(seiten(e).flat()).toEqual([...S.slice(0, 6), X, Y, Z, ...S.slice(6).filter((k) => k !== S[7])]);
    expect(e.aus).toEqual([S[7]]);
    expect(new Set(e.r).size).toBe(e.r.length);
    expect(e.r).toHaveLength(S.length + 3);
  });

  it('keeps a self-chosen position on page 1', () => {
    const e = vereinheitliche({ r: [X, ...S], aus: [] }, [X]);
    expect(seiten(e).flat()).toEqual([X, ...S]);
  });

  it.each([{}, { umbruch: S[6] }])('keeps the sequence with `fest` and discards the page break (%o)', (mehr) => {
    lege({ r: [...S.slice(0, 6), X, ...S.slice(6)], aus: [], fest: true, ...mehr }, ['Mama']);
    const e = ladeTafel([X], true)!;
    expect(seiten(e).map((s) => s.length)).toEqual([6, 6, 6, 1]);
    expect(e).not.toHaveProperty('umbruch');
  });

  it('runs repeatedly without difference and only saves once the photos are loaded', () => {
    lege({ r: [...S, X, Y], aus: [] }, ['Mama']);
    const vorher = roh();
    const ohneFotos = ladeTafel()!;
    expect(seiten(ohneFotos).flat().slice(6, 8)).toEqual([X, Y]);
    expect(roh()).toBe(vorher);
    const mit = ladeTafel([X, Y], true)!;
    expect(mit).toEqual(ohneFotos);
    const gespeichert = roh();
    expect(ladeOrdnung(gespeichert)[TAFEL]).toEqual(mit);
    expect(ladeTafel([X, Y], true)).toEqual(mit);
    expect(roh()).toBe(gespeichert);
  });

  it('places a photo without a stored position only when it loads', () => {
    lege({ r: [...S], aus: [] });
    expect(seiten(ladeTafel([Y], true)!).flat()[6]).toBe(Y);
  });

  it('shows the sequence even if the browser refuses to save', () => {
    lege({ r: [...S, X], aus: [] }, ['Mama']);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    expect(seiten(ladeTafel([X], true)!).flat()[6]).toBe(X);
    expect(speichereNeuenSatz('Papa', ['Mama'])).toBe('nicht-gespeichert');
  });
});

describe('new tiles', () => {
  it('are at the end and stay there after reloading', () => {
    const texte: string[] = [];
    let vorher = seiten(ladeTafelOderStandard([])).flat();
    for (const satz of ['Mama', 'Papa', 'Oma']) {
      expect(speichereNeuenSatz(satz, texte)).toBe('gespeichert');
      texte.push(satz);
      const jetzt = seiten(ladeTafel(texte.map(satzKennung), true)!).flat();
      expect(jetzt).toEqual([...vorher, satzKennung(satz)]);
      vorher = jetzt;
    }
  });

  it('is at the end after the migration', () => {
    lege({ r: [...S, X], aus: [] }, ['Mama']);
    speichereNeuenSatz('Papa', ['Mama']);
    const flach = seiten(ladeTafel([X, Z], true)!).flat();
    expect(flach[6]).toBe(X);
    expect(flach.at(-1)).toBe(Z);
  });
});

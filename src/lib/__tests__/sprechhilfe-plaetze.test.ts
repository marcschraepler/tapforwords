import { describe, expect, it } from 'vitest';
import { STANDARD_START_IDS } from '../sprechhilfe-bibliothek';
import { fuehreStartZusammen, pruefeOrdnung, TAFEL, type OrdnungEintrag } from '../sprechhilfe-ordnung';
import { bildeSeiten, entferneAus, ersetzeIn, fuegeEin, tausche } from '../sprechhilfe-tafel';

const T: OrdnungEintrag = { r: [...STANDARD_START_IDS, 's:a', 's:b'], aus: [STANDARD_START_IDS[3]!], fest: true };
const sichtbareKennungen = (e: OrdnungEintrag) => e.r.filter((k) => !e.aus.includes(k));
const seiten = (e: OrdnungEintrag, je = 6) => bildeSeiten(sichtbareKennungen(e), je);

describe('eine Folge für alle Kacheln', () => {
  it('füllt die Seiten fortlaufend; nur die letzte darf Lücken haben', () => {
    expect(seiten(T).map((s) => s.length)).toEqual([6, 6, 6, 1]);
    expect(bildeSeiten([])).toEqual([]);
  });

  it('hängt Neues ans Ende, ohne eine Kachel zu verschieben', () => {
    let e = T;
    for (const k of ['s:c', 'f:d']) {
      const vorher = seiten(e).flat();
      e = fuegeEin(e, k);
      expect(seiten(e).flat()).toEqual([...vorher, k]);
    }
    expect(fuegeEin(e, 's:a')).toBe(e);
  });

  it('tauscht eigene und mitgelieferte Kacheln frei, auch über Seiten hinweg', () => {
    const flach = seiten(T).flat();
    for (let i = 0; i < flach.length; i++) {
      for (let j = i + 1; j < flach.length; j++) {
        const erwartet = [...flach];
        [erwartet[i], erwartet[j]] = [flach[j]!, flach[i]!];
        expect(seiten(tausche(T, flach[i]!, flach[j]!)).flat()).toEqual(erwartet);
      }
    }
  });

  it('rückt nach dem Ausblenden, Löschen und Ersetzen auf', () => {
    expect(seiten(entferneAus(T, (k) => k === 's:b')).map((s) => s.length)).toEqual([6, 6, 6]);
    expect(seiten({ ...T, aus: [...T.aus, 'hilfe'] }).map((s) => s.length)).toEqual([6, 6, 6]);
    expect(seiten(ersetzeIn(T, 's:a', 's:neu')).flat()).toContain('s:neu');
  });

  it('teilt bei 4 und 2 je Seite dieselbe Folge', () => {
    for (const je of [4, 2]) expect(seiten(T, je).flat()).toEqual(seiten(T).flat());
  });

  it('liest ältere Felder und verwirft sie', () => {
    expect(pruefeOrdnung({ [TAFEL]: { r: ['a'], aus: [], fest: 'ja' } })[TAFEL]).toEqual({ r: ['a'], aus: [] });
    expect(pruefeOrdnung({ [TAFEL]: { r: ['a'], aus: [], fest: true, umbruch: 'a' } })[TAFEL]).toEqual({ r: ['a'], aus: [], fest: true });
    expect(pruefeOrdnung({ arzt: { r: ['a'], aus: [], fest: true } }).arzt).toEqual({ r: ['a'], aus: [] });
    expect(fuehreStartZusammen({ r: ['a'], aus: [], fest: true }, { r: ['a'], aus: [], fest: true }).fest).toBe(true);
  });
});

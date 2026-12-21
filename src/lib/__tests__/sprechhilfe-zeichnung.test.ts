import { describe, expect, it } from 'vitest';
import {
  beginneStrich,
  bildeAb,
  insBlatt,
  istLeer,
  kannRueckgaengig,
  ladeZeichnung,
  leere,
  linienbreite,
  MAX_PUNKTE,
  neueZeichnung,
  punkte,
  rueckgaengig,
  setzeStrichFort,
  speicherbar,
  voll,
  type Punkt,
} from '../sprechhilfe-zeichnung';

const zeichne = (z: ReturnType<typeof neueZeichnung>, ...punkteListe: Punkt[]) => {
  beginneStrich(z, punkteListe[0]!);
  for (const p of punkteListe.slice(1)) setzeStrichFort(z, p);
};

describe('Zeichnung: Modell', () => {
  it('hält die Linie zwischen 5 und 10 Pixeln, je nach Fläche', () => {
    expect(linienbreite(200, 300)).toBe(5);
    expect(linienbreite(390, 600)).toBeCloseTo(7.8);
    expect(linienbreite(1200, 900)).toBe(10);
  });

  it('nimmt einen einzelnen Punkt als Strich (i-Punkt) und ignoriert Zittern unter einem Pixel', () => {
    const z = neueZeichnung(300, 400);
    zeichne(z, [10, 10]);
    expect(z.striche).toEqual([[[10, 10]]]);
    zeichne(z, [50, 50], [50.3, 50.2], [52, 50]);
    expect(z.striche[1]).toEqual([[50, 50], [52, 50]]);
  });

  it('macht Strich für Strich rückgängig', () => {
    const z = neueZeichnung(300, 400);
    zeichne(z, [1, 1], [20, 20]);
    zeichne(z, [5, 5]);
    expect(rueckgaengig(z)).toBe('strich');
    expect(z.striche).toHaveLength(1);
    expect(rueckgaengig(z)).toBe('strich');
    expect(istLeer(z)).toBe(true);
    expect(rueckgaengig(z)).toBeNull();
  });

  it('holt eine geleerte Zeichnung mit „Rückgängig“ zurück, ohne Rückfrage beim Leeren', () => {
    const z = neueZeichnung(300, 400);
    zeichne(z, [1, 1], [20, 20]);
    zeichne(z, [5, 5]);
    const vorher = structuredClone(z.striche);
    expect(leere(z)).toBe(true);
    expect(istLeer(z)).toBe(true);
    expect(kannRueckgaengig(z)).toBe(true);
    zeichne(z, [100, 100]);
    expect(rueckgaengig(z)).toBe('strich');
    expect(rueckgaengig(z)).toBe('leeren');
    expect(z.striche).toEqual(vorher);
    expect(rueckgaengig(z)).toBe('strich');
    expect(z.striche).toHaveLength(1);
  });

  it('leert eine leere Fläche nicht und legt dafür keinen Schritt an', () => {
    const z = neueZeichnung(300, 400);
    expect(leere(z)).toBe(false);
    expect(kannRueckgaengig(z)).toBe(false);
  });

  it('übersteht Speichern und Laden mit Verlauf', () => {
    const z = neueZeichnung(300, 400);
    zeichne(z, [1, 1], [20, 20]);
    leere(z);
    zeichne(z, [7, 7]);
    const geladen = ladeZeichnung(speicherbar(z))!;
    expect(geladen).toEqual(z);
    expect(rueckgaengig(geladen)).toBe('strich');
    expect(rueckgaengig(geladen)).toBe('leeren');
    expect(geladen.striche).toEqual([[[1, 1], [20, 20]]]);
  });

  it('verwirft Unlesbares ganz und einen unpassenden Verlauf allein', () => {
    for (const roh of [null, '', '{', '[]', '{"v":2}', JSON.stringify({ ...neueZeichnung(0, 10) }), JSON.stringify({ ...neueZeichnung(10, 10), striche: [[['a', 1]]] })]) {
      expect(ladeZeichnung(roh), String(roh)).toBeNull();
    }
    const z = neueZeichnung(300, 400);
    zeichne(z, [1, 1]);
    const kaputt = ladeZeichnung(JSON.stringify({ ...z, verlauf: [{ art: 'strich' }, { art: 'strich' }] }))!;
    expect(kaputt.striche).toHaveLength(1);
    expect(kaputt.verlauf).toEqual([]);
  });

  it('passt das Blatt bei Drehung unverzerrt und mittig ein, ohne zu vergrößern', () => {
    const z = neueZeichnung(400, 800);
    zeichne(z, [0, 0], [400, 800]);
    expect(bildeAb(z, 400, 800)).toEqual({ massstab: 1, x: 0, y: 0 });
    const quer = bildeAb(z, 800, 400);
    expect(quer.massstab).toBe(0.5);
    expect(quer.x).toBe(300);
    expect(quer.y).toBe(0);
    const gross = bildeAb(z, 1000, 1600);
    expect(gross.massstab).toBe(1);
    expect(insBlatt(quer, 300, 0)).toEqual([0, 0]);
    expect(insBlatt(quer, 500, 400)).toEqual([400, 800]);
  });

  it('zeigt auch Striche, die nach einer Drehung außerhalb des Blatts gezeichnet wurden', () => {
    const z = neueZeichnung(400, 800);
    zeichne(z, [-200, 100], [600, 100]);
    const a = bildeAb(z, 400, 800);
    const links = -200 * a.massstab + a.x;
    const rechts = 600 * a.massstab + a.x;
    expect(links).toBeGreaterThanOrEqual(0);
    expect(rechts).toBeLessThanOrEqual(400);
  });

  it('begrenzt den Speicher: alte geleerte Zeichnungen fallen weg, die sichtbare bleibt', () => {
    const z = neueZeichnung(1000, 1000);
    const langerStrich = (start: number) => {
      beginneStrich(z, [0, start]);
      for (let i = 1; i < 15_000; i++) setzeStrichFort(z, [i, start]);
    };
    langerStrich(1);
    leere(z);
    langerStrich(2);
    leere(z);
    langerStrich(3);
    leere(z);
    expect(punkte(z)).toBeLessThanOrEqual(MAX_PUNKTE);
    expect(rueckgaengig(z)).toBe('leeren');
    expect(z.striche[0]![0]).toEqual([0, 3]);
    expect(voll(z)).toBe(false);
  });
});

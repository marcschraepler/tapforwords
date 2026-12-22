import { describe, expect, it } from 'vitest';
import {
  beginStroke,
  mapImage,
  insSheet,
  isEmpty,
  canUndo,
  loadDrawing,
  clear,
  lineWidth,
  MAX_POINTS,
  newDrawing,
  points,
  undo,
  setStrokeContinue,
  serialized,
  full,
  shownWidth,
  type Point,
} from '../drawing';

const draw = (z: ReturnType<typeof newDrawing>, ...pointsList: Point[]) => {
  beginStroke(z, pointsList[0]!);
  for (const p of pointsList.slice(1)) setStrokeContinue(z, p);
};

describe('Drawing: model', () => {
  it('keeps the line between 5 and 10 pixels, depending on the surface', () => {
    expect(lineWidth(200, 300)).toBe(5);
    expect(lineWidth(390, 600)).toBeCloseTo(7.8);
    expect(lineWidth(1200, 900)).toBe(10);
  });

  it('never shows the line thinner than 4 pixels, for example after rotation', () => {
    const z = newDrawing(364, 699);
    expect(shownWidth(z, 1)).toBe(z.breite);
    expect(shownWidth(z, 0.35) * 0.35).toBeCloseTo(4);
  });

  it('takes a single point as a stroke (i dot) and ignores tremor below one pixel', () => {
    const z = newDrawing(300, 400);
    draw(z, [10, 10]);
    expect(z.striche).toEqual([[[10, 10]]]);
    draw(z, [50, 50], [50.3, 50.2], [52, 50]);
    expect(z.striche[1]).toEqual([[50, 50], [52, 50]]);
  });

  it('undoes stroke by stroke', () => {
    const z = newDrawing(300, 400);
    draw(z, [1, 1], [20, 20]);
    draw(z, [5, 5]);
    expect(undo(z)).toBe('strich');
    expect(z.striche).toHaveLength(1);
    expect(undo(z)).toBe('strich');
    expect(isEmpty(z)).toBe(true);
    expect(undo(z)).toBeNull();
  });

  it('brings back a cleared drawing with „Rückgängig“, without a confirmation on clearing', () => {
    const z = newDrawing(300, 400);
    draw(z, [1, 1], [20, 20]);
    draw(z, [5, 5]);
    const before = structuredClone(z.striche);
    expect(clear(z)).toBe(true);
    expect(isEmpty(z)).toBe(true);
    expect(canUndo(z)).toBe(true);
    draw(z, [100, 100]);
    expect(undo(z)).toBe('strich');
    expect(undo(z)).toBe('leeren');
    expect(z.striche).toEqual(before);
    expect(undo(z)).toBe('strich');
    expect(z.striche).toHaveLength(1);
  });

  it('does not clear an empty surface and creates no step for it', () => {
    const z = newDrawing(300, 400);
    expect(clear(z)).toBe(false);
    expect(canUndo(z)).toBe(false);
  });

  it('survives saving and loading with history', () => {
    const z = newDrawing(300, 400);
    draw(z, [1, 1], [20, 20]);
    clear(z);
    draw(z, [7, 7]);
    const loaded = loadDrawing(serialized(z))!;
    expect(loaded).toEqual(z);
    expect(undo(loaded)).toBe('strich');
    expect(undo(loaded)).toBe('leeren');
    expect(loaded.striche).toEqual([[[1, 1], [20, 20]]]);
  });

  it('discards unreadable data entirely and a mismatched history on its own', () => {
    for (const raw of [null, '', '{', '[]', '{"v":2}', JSON.stringify({ ...newDrawing(0, 10) }), JSON.stringify({ ...newDrawing(10, 10), striche: [[['a', 1]]] })]) {
      expect(loadDrawing(raw), String(raw)).toBeNull();
    }
    const z = newDrawing(300, 400);
    draw(z, [1, 1]);
    const broken = loadDrawing(JSON.stringify({ ...z, verlauf: [{ art: 'strich' }, { art: 'strich' }] }))!;
    expect(broken.striche).toHaveLength(1);
    expect(broken.verlauf).toEqual([]);
  });

  it('fits the sheet undistorted and centred on rotation, without enlarging', () => {
    const z = newDrawing(400, 800);
    draw(z, [0, 0], [400, 800]);
    expect(mapImage(z, 400, 800)).toEqual({ scale: 1, x: 0, y: 0 });
    const landscape = mapImage(z, 800, 400);
    expect(landscape.scale).toBe(0.5);
    expect(landscape.x).toBe(300);
    expect(landscape.y).toBe(0);
    const large = mapImage(z, 1000, 1600);
    expect(large.scale).toBe(1);
    expect(insSheet(landscape, 300, 0)).toEqual([0, 0]);
    expect(insSheet(landscape, 500, 400)).toEqual([400, 800]);
  });

  it('also shows strokes drawn outside the sheet after a rotation', () => {
    const z = newDrawing(400, 800);
    draw(z, [-200, 100], [600, 100]);
    const a = mapImage(z, 400, 800);
    const links = -200 * a.scale + a.x;
    const right = 600 * a.scale + a.x;
    expect(links).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(400);
  });

  it('limits memory: old cleared drawings are dropped, the visible one stays', () => {
    const z = newDrawing(1000, 1000);
    const longStroke = (start: number) => {
      beginStroke(z, [0, start]);
      for (let i = 1; i < 15_000; i++) setStrokeContinue(z, [i, start]);
    };
    longStroke(1);
    clear(z);
    longStroke(2);
    clear(z);
    longStroke(3);
    clear(z);
    expect(points(z)).toBeLessThanOrEqual(MAX_POINTS);
    expect(undo(z)).toBe('leeren');
    expect(z.striche[0]![0]).toEqual([0, 3]);
    expect(full(z)).toBe(false);
  });
});

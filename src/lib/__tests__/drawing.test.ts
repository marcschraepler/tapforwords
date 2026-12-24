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
  setPhoto,
  photosOf,
  withoutPhotos,
  MAX_PHOTOS,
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

describe('Drawing on a photo: model', () => {
  const onPhoto = (id = 'a', width = 1200, height = 900) => {
    const z = newDrawing(300, 400);
    setPhoto(z, id, width, height, 300, 400);
    return z;
  };

  it.each([[1200, 900], [900, 1200], [40, 30]])('shows a photo of %i × %i whole, centred and undistorted on every surface', (width, height) => {
    const z = onPhoto('a', width, height);
    for (const [w, h] of [[300, 400], [699, 189], [686, 799]] as const) {
      const a = mapImage(z, w, h);
      const shown = [z.b * a.scale, z.h * a.scale] as const;
      expect(shown[0] / shown[1]).toBeCloseTo(width / height);
      expect(Math.min(w - shown[0], h - shown[1])).toBeCloseTo(0);
      expect(Math.max(shown[0] - w, shown[1] - h)).toBeLessThan(0.001);
      expect(a.x * 2 + shown[0]).toBeCloseTo(w);
      expect(a.y * 2 + shown[1]).toBeCloseTo(h);
    }
  });

  it('never moves the photo because of a stroke, not even one beside it', () => {
    const z = onPhoto();
    const before = mapImage(z, 300, 400);
    draw(z, [10, 10], [-50, -80], [900, 700]);
    expect(mapImage(z, 300, 400)).toEqual(before);
  });

  it('undoes a photo together with what it replaced: strokes, sheet and earlier photo', () => {
    const z = newDrawing(300, 400);
    draw(z, [10, 10], [20, 20]);
    const freehand = structuredClone(z);
    setPhoto(z, 'a', 1200, 900, 300, 400);
    expect(z.striche).toEqual([]);
    draw(z, [5, 5]);
    const marked = structuredClone(z);
    setPhoto(z, 'b', 900, 1200, 300, 400);
    expect(z).toMatchObject({ foto: 'b', striche: [] });
    expect(undo(z)).toBe('foto');
    expect(z).toEqual(marked);
    undo(z);
    expect(undo(z)).toBe('foto');
    expect(z).toEqual(freehand);
  });

  it('clears a photo without strokes too, starts a sheet of the current size and brings both back', () => {
    const z = onPhoto();
    draw(z, [5, 5]);
    const marked = structuredClone(z);
    expect(clear(z, 700, 190)).toBe(true);
    expect(isEmpty(z)).toBe(true);
    expect(z).toMatchObject({ b: 700, h: 190 });
    expect(z.foto).toBeUndefined();
    draw(z, [1, 1]);
    undo(z);
    expect(undo(z)).toBe('leeren');
    expect(z).toEqual(marked);
    expect(clear(onPhoto())).toBe(true);
  });

  it('keeps a limited number of photos and never drops the visible one', () => {
    const z = newDrawing(300, 400);
    for (const id of ['a', 'b', 'c', 'd', 'e']) {
      setPhoto(z, id, 1200, 900, 300, 400);
      draw(z, [5, 5]);
    }
    expect(MAX_PHOTOS).toBe(3);
    expect(photosOf(z)).toEqual(['e', 'c', 'd']);
    expect(z.striche).toHaveLength(1);
    while (canUndo(z)) undo(z);
    expect(z.foto).toBe('c');
  });

  it('stores drawings with a photo as version 2 and everything else exactly as before', () => {
    const z = newDrawing(300, 400);
    draw(z, [10, 10]);
    clear(z);
    expect(JSON.parse(serialized(z))).toEqual({ v: 1, b: 300, h: 400, breite: 6, striche: [], verlauf: [{ art: 'strich' }, { art: 'leeren', striche: [[[10, 10]]] }] });
    setPhoto(z, 'a', 1200, 900, 300, 400);
    draw(z, [5, 5]);
    expect(JSON.parse(serialized(z)).v).toBe(2);
    expect(loadDrawing(serialized(z))).toEqual({ ...z, v: 2 });
    undo(z);
    undo(z);
    expect(JSON.parse(serialized(z)).v).toBe(1);
  });

  it('goes back to what does not need a lost photo', () => {
    const z = newDrawing(300, 400);
    draw(z, [10, 10]);
    const freehand = structuredClone(z);
    setPhoto(z, 'a', 1200, 900, 300, 400);
    draw(z, [5, 5]);
    expect(withoutPhotos(structuredClone(z), new Set(['a']))).toEqual(freehand);
    setPhoto(z, 'b', 1200, 900, 300, 400);
    const rest = withoutPhotos(structuredClone(z), new Set(['a']))!;
    expect(rest.foto).toBe('b');
    expect(canUndo(rest)).toBe(false);
    const alone = onPhoto();
    alone.verlauf = [];
    expect(withoutPhotos(alone, new Set(['a']))).toBeNull();
  });

  it('does not load a photo step without its sheet', () => {
    const z = onPhoto();
    const raw = JSON.parse(serialized(z)) as { verlauf: { blatt?: unknown }[] };
    delete raw.verlauf[0]!.blatt;
    expect(loadDrawing(JSON.stringify(raw))?.verlauf).toEqual([]);
  });
});

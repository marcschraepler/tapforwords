/**
 * Data model of the drawing surface, without DOM: strokes, history for „Rückgängig“ and the mapping onto a surface of any size.
 *
 * Drawing happens on a fixed “sheet” (width × height of the surface at the first stroke). On rotation or a different size the
 * whole sheet, including everything that sticks out over its edge, is fitted in uniformly: nothing is lost, nothing is distorted.
 *
 * Only coordinates are stored; a later “save as tile” can render an image from them.
 */

export type Point = [x: number, y: number];
export type Stroke = Point[];
type Step = { art: 'strich' } | { art: 'leeren'; striche: Stroke[] };

export interface Drawing {
  v: 1;
  /** Sheet size in CSS pixels at the first stroke. */
  b: number;
  h: number;
  /** Line width on the sheet; stays in proportion to the drawing when it is shown smaller. */
  breite: number;
  striche: Stroke[];
  verlauf: Step[];
}

export interface Mapping {
  scale: number;
  x: number;
  y: number;
}

/** No finger resolves finer than half a pixel; saves memory during slow movements. */
const MIN_DISTANCE = 0.75;
/** Upper limit for strokes plus retained, cleared drawings (about 0.5 MB as JSON). */
export const MAX_POINTS = 40_000;
const round = (n: number) => Math.round(n * 10) / 10;

export function lineWidth(b: number, h: number): number {
  return Math.min(10, Math.max(5, Math.min(b, h) * 0.02));
}

/** After rotation the sheet is shown much smaller; thinner than this, a dot would hardly be visible. */
const MIN_SHOWN_WIDTH = 4;
export const shownWidth = (z: Drawing, scale: number): number => Math.max(z.breite, MIN_SHOWN_WIDTH / scale);

export function newDrawing(b: number, h: number): Drawing {
  return { v: 1, b, h, breite: lineWidth(b, h), striche: [], verlauf: [] };
}

export const isEmpty = (z: Drawing): boolean => z.striche.length === 0;
export const canUndo = (z: Drawing): boolean => z.verlauf.length > 0;

export function beginStroke(z: Drawing, p: Point): void {
  z.striche.push([[round(p[0]), round(p[1])]]);
  z.verlauf.push({ art: 'strich' });
}

/** `false` if the point is too close to the previous one and was therefore not stored. */
export function setStrokeContinue(z: Drawing, p: Point): boolean {
  const stroke = z.striche.at(-1);
  if (!stroke) return false;
  const [lx, ly] = stroke.at(-1)!;
  if (Math.hypot(p[0] - lx, p[1] - ly) < MIN_DISTANCE) return false;
  stroke.push([round(p[0]), round(p[1])]);
  return true;
}

/** Clears the surface; the strokes stay in the history, so that „Rückgängig“ reverts an accidental clear. */
export function clear(z: Drawing): boolean {
  if (isEmpty(z)) return false;
  z.verlauf.push({ art: 'leeren', striche: z.striche });
  z.striche = [];
  shorten(z);
  return true;
}

export function undo(z: Drawing): 'strich' | 'leeren' | null {
  const step = z.verlauf.pop();
  if (!step) return null;
  if (step.art === 'strich') z.striche.pop();
  else z.striche = step.striche;
  return step.art;
}

const pointsFrom = (strokes: Stroke[]) => strokes.reduce((n, s) => n + s.length, 0);
export const points = (z: Drawing): number => pointsFrom(z.striche) + z.verlauf.reduce((n, s) => n + (s.art === 'leeren' ? pointsFrom(s.striche) : 0), 0);

/** If it gets too much, the oldest cleared drawings are dropped first; the visible one stays. */
export function shorten(z: Drawing): void {
  while (points(z) > MAX_POINTS) {
    const i = z.verlauf.findIndex((s) => s.art === 'leeren');
    if (i < 0) return;
    // With the clear, the strokes before it also lose their step: they are in the removed drawing.
    z.verlauf.splice(0, i + 1);
  }
}

export const full = (z: Drawing): boolean => pointsFrom(z.striche) >= MAX_POINTS;

/** Sheet and all strokes, including those outside the sheet (margins added by rotation). */
function scope(z: Drawing): { x0: number; y0: number; x1: number; y1: number } {
  let x0 = 0;
  let y0 = 0;
  let x1 = z.b;
  let y1 = z.h;
  for (const s of z.striche)
    for (const [x, y] of s) {
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
    }
  const r = z.breite / 2;
  return { x0: x0 - (x0 < 0 ? r : 0), y0: y0 - (y0 < 0 ? r : 0), x1: x1 + (x1 > z.b ? r : 0), y1: y1 + (y1 > z.h ? r : 0) };
}

/** Fits the sheet centred and undistorted into a surface `breite × hoehe`. Never larger than when drawing. */
export function mapImage(z: Drawing, width: number, height: number): Mapping {
  const u = scope(z);
  const w = u.x1 - u.x0;
  const h = u.y1 - u.y0;
  const scale = Math.min(1, width / w, height / h);
  return { scale, x: (width - w * scale) / 2 - u.x0 * scale, y: (height - h * scale) / 2 - u.y0 * scale };
}

export const insSheet = (a: Mapping, x: number, y: number): Point => [(x - a.x) / a.scale, (y - a.y) / a.scale];

const number = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const pointOk = (p: unknown): p is Point => Array.isArray(p) && p.length === 2 && number(p[0]) && number(p[1]);
const strokeOk = (s: unknown): s is Stroke => Array.isArray(s) && s.length > 0 && s.every(pointOk);

/** Reads a stored draft; anything unreadable yields `null` instead of half a picture. */
export function loadDrawing(raw: string | null): Drawing | null {
  if (!raw) return null;
  try {
    const z = JSON.parse(raw) as Partial<Drawing>;
    if (z.v !== 1 || !number(z.b) || !number(z.h) || z.b <= 0 || z.h <= 0 || !number(z.breite) || !Array.isArray(z.striche) || !Array.isArray(z.verlauf)) return null;
    if (!z.striche.every(strokeOk)) return null;
    const valid = z.verlauf.every((s: Step) => s?.art === 'strich' || (s?.art === 'leeren' && Array.isArray(s.striche) && s.striche.every(strokeOk)));
    // A stroke step without a stroke would remove someone else's on undo: better without history then.
    const open = valid ? z.verlauf.length - 1 - z.verlauf.map((s) => s.art).lastIndexOf('leeren') : Infinity;
    const history = open <= z.striche.length ? z.verlauf : [];
    return { v: 1, b: z.b, h: z.h, breite: z.breite, striche: z.striche, verlauf: history };
  } catch {
    return null;
  }
}

export const serialized = (z: Drawing): string => JSON.stringify(z);

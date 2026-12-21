/**
 * Data model of the drawing surface, without DOM: strokes, history for „Rückgängig“ and the mapping onto a surface of any size.
 *
 * Drawing happens on a fixed “sheet” (width × height of the surface at the first stroke). On rotation or a different size the
 * whole sheet, including everything that sticks out over its edge, is fitted in uniformly: nothing is lost, nothing is distorted.
 *
 * Only coordinates are stored; a later “save as tile” can render an image from them.
 */

export type Punkt = [x: number, y: number];
export type Strich = Punkt[];
type Schritt = { art: 'strich' } | { art: 'leeren'; striche: Strich[] };

export interface Zeichnung {
  v: 1;
  /** Sheet size in CSS pixels at the first stroke. */
  b: number;
  h: number;
  /** Line width on the sheet; stays in proportion to the drawing when it is shown smaller. */
  breite: number;
  striche: Strich[];
  verlauf: Schritt[];
}

export interface Abbildung {
  massstab: number;
  x: number;
  y: number;
}

/** No finger resolves finer than half a pixel; saves memory during slow movements. */
const MIN_ABSTAND = 0.75;
/** Upper limit for strokes plus retained, cleared drawings (about 0.5 MB as JSON). */
export const MAX_PUNKTE = 40_000;
const runde = (n: number) => Math.round(n * 10) / 10;

export function linienbreite(b: number, h: number): number {
  return Math.min(10, Math.max(5, Math.min(b, h) * 0.02));
}

export function neueZeichnung(b: number, h: number): Zeichnung {
  return { v: 1, b, h, breite: linienbreite(b, h), striche: [], verlauf: [] };
}

export const istLeer = (z: Zeichnung): boolean => z.striche.length === 0;
export const kannRueckgaengig = (z: Zeichnung): boolean => z.verlauf.length > 0;

export function beginneStrich(z: Zeichnung, p: Punkt): void {
  z.striche.push([[runde(p[0]), runde(p[1])]]);
  z.verlauf.push({ art: 'strich' });
}

/** `false` if the point is too close to the previous one and was therefore not stored. */
export function setzeStrichFort(z: Zeichnung, p: Punkt): boolean {
  const strich = z.striche.at(-1);
  if (!strich) return false;
  const [lx, ly] = strich.at(-1)!;
  if (Math.hypot(p[0] - lx, p[1] - ly) < MIN_ABSTAND) return false;
  strich.push([runde(p[0]), runde(p[1])]);
  return true;
}

/** Clears the surface; the strokes stay in the history, so that „Rückgängig“ reverts an accidental clear. */
export function leere(z: Zeichnung): boolean {
  if (istLeer(z)) return false;
  z.verlauf.push({ art: 'leeren', striche: z.striche });
  z.striche = [];
  kuerze(z);
  return true;
}

export function rueckgaengig(z: Zeichnung): 'strich' | 'leeren' | null {
  const schritt = z.verlauf.pop();
  if (!schritt) return null;
  if (schritt.art === 'strich') z.striche.pop();
  else z.striche = schritt.striche;
  return schritt.art;
}

const punkteVon = (striche: Strich[]) => striche.reduce((n, s) => n + s.length, 0);
export const punkte = (z: Zeichnung): number => punkteVon(z.striche) + z.verlauf.reduce((n, s) => n + (s.art === 'leeren' ? punkteVon(s.striche) : 0), 0);

/** If it gets too much, the oldest cleared drawings are dropped first; the visible one stays. */
export function kuerze(z: Zeichnung): void {
  while (punkte(z) > MAX_PUNKTE) {
    const i = z.verlauf.findIndex((s) => s.art === 'leeren');
    if (i < 0) return;
    // With the clear, the strokes before it also lose their step: they are in the removed drawing.
    z.verlauf.splice(0, i + 1);
  }
}

export const voll = (z: Zeichnung): boolean => punkteVon(z.striche) >= MAX_PUNKTE;

/** Sheet and all strokes, including those outside the sheet (margins added by rotation). */
function umfang(z: Zeichnung): { x0: number; y0: number; x1: number; y1: number } {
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
export function bildeAb(z: Zeichnung, breite: number, hoehe: number): Abbildung {
  const u = umfang(z);
  const w = u.x1 - u.x0;
  const h = u.y1 - u.y0;
  const massstab = Math.min(1, breite / w, hoehe / h);
  return { massstab, x: (breite - w * massstab) / 2 - u.x0 * massstab, y: (hoehe - h * massstab) / 2 - u.y0 * massstab };
}

export const insBlatt = (a: Abbildung, x: number, y: number): Punkt => [(x - a.x) / a.massstab, (y - a.y) / a.massstab];

const zahl = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const punktOk = (p: unknown): p is Punkt => Array.isArray(p) && p.length === 2 && zahl(p[0]) && zahl(p[1]);
const strichOk = (s: unknown): s is Strich => Array.isArray(s) && s.length > 0 && s.every(punktOk);

/** Reads a stored draft; anything unreadable yields `null` instead of half a picture. */
export function ladeZeichnung(roh: string | null): Zeichnung | null {
  if (!roh) return null;
  try {
    const z = JSON.parse(roh) as Partial<Zeichnung>;
    if (z.v !== 1 || !zahl(z.b) || !zahl(z.h) || z.b <= 0 || z.h <= 0 || !zahl(z.breite) || !Array.isArray(z.striche) || !Array.isArray(z.verlauf)) return null;
    if (!z.striche.every(strichOk)) return null;
    const gueltig = z.verlauf.every((s: Schritt) => s?.art === 'strich' || (s?.art === 'leeren' && Array.isArray(s.striche) && s.striche.every(strichOk)));
    // A stroke step without a stroke would remove someone else's on undo: better without history then.
    const offen = gueltig ? z.verlauf.length - 1 - z.verlauf.map((s) => s.art).lastIndexOf('leeren') : Infinity;
    const verlauf = offen <= z.striche.length ? z.verlauf : [];
    return { v: 1, b: z.b, h: z.h, breite: z.breite, striche: z.striche, verlauf };
  } catch {
    return null;
  }
}

export const speicherbar = (z: Zeichnung): string => JSON.stringify(z);

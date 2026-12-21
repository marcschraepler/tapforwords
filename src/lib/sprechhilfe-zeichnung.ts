/**
 * Datenmodell der Zeichenfläche, ohne DOM: Striche, Verlauf für „Rückgängig“ und die Abbildung auf eine Fläche beliebiger Größe.
 *
 * Gezeichnet wird in einem festen „Blatt“ (Breite × Höhe der Fläche beim ersten Strich). Bei Drehung oder anderer Größe wird das
 * ganze Blatt samt allem, was über seinen Rand hinausragt, gleichmäßig eingepasst: Nichts geht verloren, nichts wird verzerrt.
 *
 * Gespeichert werden nur Koordinaten; ein späteres „Als Kachel speichern“ kann daraus ein Bild rendern.
 */

export type Punkt = [x: number, y: number];
export type Strich = Punkt[];
type Schritt = { art: 'strich' } | { art: 'leeren'; striche: Strich[] };

export interface Zeichnung {
  v: 1;
  /** Blattgröße in CSS-Pixeln beim ersten Strich. */
  b: number;
  h: number;
  /** Linienbreite im Blatt; bleibt im Verhältnis zur Zeichnung gleich, wenn diese kleiner gezeigt wird. */
  breite: number;
  striche: Strich[];
  verlauf: Schritt[];
}

export interface Abbildung {
  massstab: number;
  x: number;
  y: number;
}

/** Feiner als ein halber Pixel löst kein Finger auf; spart Speicher bei langsamen Bewegungen. */
const MIN_ABSTAND = 0.75;
/** Obergrenze für Striche plus aufgehobene, geleerte Zeichnungen (etwa 0,5 MB als JSON). */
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

/** `false`, wenn der Punkt zu nah am vorigen liegt und deshalb nicht gespeichert wurde. */
export function setzeStrichFort(z: Zeichnung, p: Punkt): boolean {
  const strich = z.striche.at(-1);
  if (!strich) return false;
  const [lx, ly] = strich.at(-1)!;
  if (Math.hypot(p[0] - lx, p[1] - ly) < MIN_ABSTAND) return false;
  strich.push([runde(p[0]), runde(p[1])]);
  return true;
}

/** Leert die Fläche; die Striche bleiben im Verlauf, damit „Rückgängig“ ein versehentliches Leeren aufhebt. */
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

/** Wird es zu viel, fallen zuerst die ältesten geleerten Zeichnungen weg; die sichtbare bleibt. */
export function kuerze(z: Zeichnung): void {
  while (punkte(z) > MAX_PUNKTE) {
    const i = z.verlauf.findIndex((s) => s.art === 'leeren');
    if (i < 0) return;
    // Mit dem Leeren verlieren auch die Striche davor ihren Schritt: Sie liegen in der entfernten Zeichnung.
    z.verlauf.splice(0, i + 1);
  }
}

export const voll = (z: Zeichnung): boolean => punkteVon(z.striche) >= MAX_PUNKTE;

/** Blatt und alle Striche, auch die außerhalb des Blatts (in der Drehung dazugekommenen Ränder). */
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

/** Passt das Blatt mittig und unverzerrt in eine Fläche `breite × hoehe`. Nie größer als beim Zeichnen. */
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

/** Liest einen gespeicherten Entwurf; alles Unlesbare ergibt `null` statt eines halben Bilds. */
export function ladeZeichnung(roh: string | null): Zeichnung | null {
  if (!roh) return null;
  try {
    const z = JSON.parse(roh) as Partial<Zeichnung>;
    if (z.v !== 1 || !zahl(z.b) || !zahl(z.h) || z.b <= 0 || z.h <= 0 || !zahl(z.breite) || !Array.isArray(z.striche) || !Array.isArray(z.verlauf)) return null;
    if (!z.striche.every(strichOk)) return null;
    const gueltig = z.verlauf.every((s: Schritt) => s?.art === 'strich' || (s?.art === 'leeren' && Array.isArray(s.striche) && s.striche.every(strichOk)));
    // Ein Strich-Schritt ohne Strich würde beim Rückgängigmachen einen fremden entfernen: Dann lieber ohne Verlauf.
    const offen = gueltig ? z.verlauf.length - 1 - z.verlauf.map((s) => s.art).lastIndexOf('leeren') : Infinity;
    const verlauf = offen <= z.striche.length ? z.verlauf : [];
    return { v: 1, b: z.b, h: z.h, breite: z.breite, striche: z.striche, verlauf };
  } catch {
    return null;
  }
}

export const speicherbar = (z: Zeichnung): string => JSON.stringify(z);

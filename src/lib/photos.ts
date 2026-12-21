/**
 * My photos in Sprechhilfe. Personally meaningful photos are the best
 * studied way to support conversations in aphasia (McKelvey 2010, PMID 20139353;
 * Thiessen 2022, PMID 35858268). They stay on the device and never go into a link.
 */
export const FOTO_MAX_ANZAHL = 12;
export const FOTO_MAX_KANTE = 1200;
export const FOTO_TEXT_MAX_LAENGE = 200;

export function skaliere(breite: number, hoehe: number, maxKante = FOTO_MAX_KANTE): { breite: number; hoehe: number } {
  const faktor = Math.min(1, maxKante / Math.max(breite, hoehe, 1));
  return { breite: Math.max(1, Math.round(breite * faktor)), hoehe: Math.max(1, Math.round(hoehe * faktor)) };
}

export const bereinigeFotoText = (text: string): string => text.replace(/\s+/g, ' ').trim().slice(0, FOTO_TEXT_MAX_LAENGE);

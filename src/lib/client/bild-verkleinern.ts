import { skaliere } from '../sprechhilfe-fotos';

export async function verkleinere(datei: Blob): Promise<Blob> {
  const bild = await createImageBitmap(datei);
  const { breite, hoehe } = skaliere(bild.width, bild.height);
  const leinwand = document.createElement('canvas');
  leinwand.width = breite;
  leinwand.height = hoehe;
  const stift = leinwand.getContext('2d');
  if (stift) {
    // JPEG kennt keine Transparenz und macht sie sonst schwarz.
    stift.fillStyle = '#fff';
    stift.fillRect(0, 0, breite, hoehe);
    stift.drawImage(bild, 0, 0, breite, hoehe);
  }
  bild.close?.();
  return alsBlob(leinwand, 'image/jpeg', 0.82);
}

/**
 * Ohne `toBlob`: Es kodiert in Leerlaufphasen, die in der Android-WebView ausbleiben. Gemessen auf
 * einem Pixel 9 Pro XL: über 4 Sekunden selbst für ein kleines Bild, so 0,15 Sekunden.
 */
export function alsBlob(leinwand: HTMLCanvasElement, typ: 'image/jpeg' | 'image/png', qualitaet?: number): Blob {
  const [kopf, daten] = leinwand.toDataURL(typ, qualitaet).split(',');
  // Eine leere Leinwand oder zu wenig Speicher ergeben nur „data:,“.
  if (!kopf!.includes(typ) || !daten) throw new Error('toDataURL');
  return new Blob([Uint8Array.from(atob(daten), (z) => z.charCodeAt(0))], { type: typ });
}

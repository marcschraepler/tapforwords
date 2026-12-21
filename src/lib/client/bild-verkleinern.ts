import { skaliere } from '../sprechhilfe-fotos';

export async function verkleinere(datei: Blob): Promise<Blob> {
  const bild = await createImageBitmap(datei);
  const { breite, hoehe } = skaliere(bild.width, bild.height);
  const leinwand = document.createElement('canvas');
  leinwand.width = breite;
  leinwand.height = hoehe;
  const stift = leinwand.getContext('2d');
  if (stift) {
    // JPEG has no transparency and would otherwise turn it black.
    stift.fillStyle = '#fff';
    stift.fillRect(0, 0, breite, hoehe);
    stift.drawImage(bild, 0, 0, breite, hoehe);
  }
  bild.close?.();
  return alsBlob(leinwand, 'image/jpeg', 0.82);
}

/**
 * Without `toBlob`: it encodes during idle periods, which do not occur in Android WebView. Measured on
 * a Pixel 9 Pro XL: over 4 seconds even for a small image, this way 0.15 seconds.
 */
export function alsBlob(leinwand: HTMLCanvasElement, typ: 'image/jpeg' | 'image/png', qualitaet?: number): Blob {
  const [kopf, daten] = leinwand.toDataURL(typ, qualitaet).split(',');
  // An empty canvas or too little memory only yield “data:,”.
  if (!kopf!.includes(typ) || !daten) throw new Error('toDataURL');
  return new Blob([Uint8Array.from(atob(daten), (z) => z.charCodeAt(0))], { type: typ });
}

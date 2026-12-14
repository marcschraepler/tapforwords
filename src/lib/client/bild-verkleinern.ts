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
  return new Promise((ok, fehler) => leinwand.toBlob((b) => (b ? ok(b) : fehler(new Error('toBlob'))), 'image/jpeg', 0.82));
}

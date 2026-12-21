import { scale } from '../photos';

export async function shrink(file: Blob): Promise<Blob> {
  const image = await createImageBitmap(file);
  const { breite: width, height } = scale(image.width, image.height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext('2d');
  if (pen) {
    // JPEG has no transparency and would otherwise turn it black.
    pen.fillStyle = '#fff';
    pen.fillRect(0, 0, width, height);
    pen.drawImage(image, 0, 0, width, height);
  }
  image.close?.();
  return asBlob(canvas, 'image/jpeg', 0.82);
}

/**
 * Without `toBlob`: it encodes during idle periods, which do not occur in Android WebView. Measured on
 * a Pixel 9 Pro XL: over 4 seconds even for a small image, this way 0.15 seconds.
 */
export function asBlob(canvas: HTMLCanvasElement, typ: 'image/jpeg' | 'image/png', quality?: number): Blob {
  const [head, data] = canvas.toDataURL(typ, quality).split(',');
  // An empty canvas or too little memory only yield “data:,”.
  if (!head!.includes(typ) || !data) throw new Error('toDataURL');
  return new Blob([Uint8Array.from(atob(data), (z) => z.charCodeAt(0))], { type: typ });
}

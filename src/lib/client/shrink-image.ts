import { scale } from '../photos';

export async function shrink(file: Blob, maxEdge?: number): Promise<Blob> {
  const image = await createImageBitmap(file);
  const { breite: width, height } = scale(image.width, image.height, maxEdge);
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

/** `null` if a picture is missing or its request hangs: saving must go on without it. */
export async function decoded(src: string): Promise<HTMLImageElement | null> {
  const image = new Image();
  image.src = src;
  return Promise.race([image.decode().then(() => image, () => null), new Promise<null>((ok) => setTimeout(ok, 4000, null))]);
}

/** Keeps the proportions, centred: most tile pictures are wider than high. */
export function drawWithin(g: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, w: number, h: number): void {
  const k = Math.min(w / image.naturalWidth, h / image.naturalHeight);
  const [width, height] = [image.naturalWidth * k, image.naturalHeight * k];
  g.drawImage(image, x + (w - width) / 2, y + (h - height) / 2, width, height);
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

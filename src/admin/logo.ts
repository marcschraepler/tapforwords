/** Draws a chosen picture anew as a small PNG. Whatever else was in the file, such as scripts in an SVG, place or author, stays behind. */
import { LOGO_START, PARTNER_LIMITS } from '../lib/partners';
import { PNG_CHUNKS } from '../lib/server/logo';

const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
const MAX_FILE = 10 * 1024 * 1024;

/** Safari adds parts of its own to every PNG it writes, which the server refuses. */
export function onlyPicture(png: Uint8Array): Uint8Array {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const parts = [png.subarray(0, 8)];
  for (let at = 8; at + 12 <= png.length; ) {
    const end = at + 12 + view.getUint32(at);
    if (PNG_CHUNKS.has(String.fromCharCode(...png.subarray(at + 4, at + 8)))) parts.push(png.subarray(at, end));
    at = end;
  }
  const clean = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) {
    clean.set(part, at);
    at += part.length;
  }
  return clean;
}

export async function logoFrom(file: File): Promise<string> {
  if (!TYPES.includes(file.type)) throw new Error('Bitte eine PNG-, JPEG-, WebP- oder SVG-Datei wählen.');
  if (file.size > MAX_FILE) throw new Error('Die Datei ist größer als 10 MB.');
  const address = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = address;
    await image.decode().catch(() => {
      throw new Error('Die Datei lässt sich nicht als Bild öffnen.');
    });
    const width = image.naturalWidth || 256;
    const height = image.naturalHeight || 256;
    for (let side = PARTNER_LIMITS.logoPixels; side >= 64; side /= 2) {
      const scale = file.type === 'image/svg+xml' ? side / Math.max(width, height) : Math.min(1, side / Math.max(width, height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const context = canvas.getContext('2d')!;
      context.imageSmoothingQuality = 'high';
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const png = onlyPicture(Uint8Array.from(atob(canvas.toDataURL('image/png').split(',')[1]!), (c) => c.charCodeAt(0)));
      if (png.length <= PARTNER_LIMITS.logoBytes) return LOGO_START + btoa(Array.from(png, (b) => String.fromCharCode(b)).join(''));
    }
    throw new Error('Das Logo lässt sich nicht klein genug speichern.');
  } finally {
    URL.revokeObjectURL(address);
  }
}

/** Draws a chosen picture anew as a small PNG. Whatever else was in the file, such as scripts in an SVG, place or author, stays behind. */
import { LOGO_START, PARTNER_LIMITS } from '../lib/partners';
import { PNG_CHUNKS } from '../lib/server/logo';

const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
/** Large enough to cut the margin off and still have all pixels of the finished logo. */
const WORK_PIXELS = 2048;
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

/** Without the empty margin, so that the logo fills its place. White counts as empty only when nothing is transparent: otherwise it may be lettering. */
function content(canvas: HTMLCanvasElement): { x: number; y: number; width: number; height: number } {
  const { width, height } = canvas;
  const { data } = canvas.getContext('2d')!.getImageData(0, 0, width, height);
  const clear = (i: number) => data[i + 3]! < 16;
  const last = data.length - 4;
  const transparent = [0, (width - 1) * 4, last - (width - 1) * 4, last].some(clear);
  const empty = (i: number) => clear(i) || (!transparent && Math.min(data[i]!, data[i + 1]!, data[i + 2]!) > 245);
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (!empty((y * width + x) * 4)) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = y;
      }
  return right < 0 ? { x: 0, y: 0, width, height } : { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

function drawn(source: CanvasImageSource, from: { x: number; y: number; width: number; height: number }, scale: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(from.width * scale));
  canvas.height = Math.max(1, Math.round(from.height * scale));
  const context = canvas.getContext('2d')!;
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, from.x, from.y, from.width, from.height, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function logoFrom(file: File): Promise<string> {
  if (!TYPES.includes(file.type)) throw new Error('Please choose a PNG, JPEG, WebP or SVG file.');
  if (file.size > MAX_FILE) throw new Error('The file is larger than 10 MB.');
  const address = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = address;
    await image.decode().catch(() => {
      throw new Error('The file cannot be opened as a picture.');
    });
    const width = image.naturalWidth || 256;
    const height = image.naturalHeight || 256;
    const fit = WORK_PIXELS / Math.max(width, height);
    const whole = drawn(image, { x: 0, y: 0, width, height }, file.type === 'image/svg+xml' ? fit : Math.min(1, fit));
    const part = content(whole);
    for (let side = PARTNER_LIMITS.logoPixels; side >= 64; side /= 2) {
      const canvas = drawn(whole, part, Math.min(1, side / Math.max(part.width, part.height)));
      const png = onlyPicture(Uint8Array.from(atob(canvas.toDataURL('image/png').split(',')[1]!), (c) => c.charCodeAt(0)));
      if (png.length <= PARTNER_LIMITS.logoBytes) return LOGO_START + btoa(Array.from(png, (b) => String.fromCharCode(b)).join(''));
    }
    throw new Error('The logo cannot be saved small enough.');
  } finally {
    URL.revokeObjectURL(address);
  }
}

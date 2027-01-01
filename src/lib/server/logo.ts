import { LOGO_START, PARTNER_LIMITS } from '../partners';

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
/** Only what a still picture needs: no text, no metadata, no animation. */
export const PNG_CHUNKS = new Set(['IHDR', 'PLTE', 'tRNS', 'IDAT', 'IEND', 'sRGB', 'gAMA', 'cHRM', 'sBIT', 'pHYs', 'iCCP', 'cICP']);

/**
 * Looks at the bytes, not at the announced type. The administration draws every chosen file (PNG, JPEG, WebP or SVG) anew as PNG,
 * so this is the only format that ever arrives, and nothing may stand before, between or after its parts.
 */
export function logoProblem(logo: string): string | null {
  if (!logo.startsWith(LOGO_START)) return 'Das Logo muss ein PNG-Bild sein.';
  const coded = logo.slice(LOGO_START.length);
  const tooLarge = `Das Logo ist zu groß, höchstens ${PARTNER_LIMITS.logoBytes / 1024} KB.`;
  if (coded.length > Math.ceil(PARTNER_LIMITS.logoBytes / 3) * 4) return tooLarge;
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(coded)) return 'Das Logo ist beschädigt.';
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(coded), (c) => c.charCodeAt(0));
  } catch {
    return 'Das Logo ist beschädigt.';
  }
  if (bytes.length > PARTNER_LIMITS.logoBytes) return tooLarge;
  if (!SIGNATURE.every((b, i) => bytes[i] === b)) return 'Die Datei ist kein PNG-Bild.';
  const view = new DataView(bytes.buffer);
  const seen: string[] = [];
  let at = SIGNATURE.length;
  while (at + 12 <= bytes.length) {
    const length = view.getUint32(at);
    const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    if (!PNG_CHUNKS.has(type) || at + 12 + length > bytes.length || (seen.length === 0) !== (type === 'IHDR')) return 'Das Logo enthält unerlaubte Teile.';
    if (type === 'IHDR') {
      const [width, height] = length === 13 ? [view.getUint32(at + 8), view.getUint32(at + 12)] : [0, 0];
      if (!width || !height || Math.max(width, height) > PARTNER_LIMITS.logoPixels) return `Das Logo darf höchstens ${PARTNER_LIMITS.logoPixels} × ${PARTNER_LIMITS.logoPixels} Pixel haben.`;
    }
    seen.push(type);
    at += 12 + length;
    if (type === 'IEND') break;
  }
  return seen.includes('IDAT') && seen.at(-1) === 'IEND' && at === bytes.length ? null : 'Das Logo ist beschädigt.';
}

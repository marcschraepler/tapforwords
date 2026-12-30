import { asBlob, decoded, drawWithin } from './shrink-image';
import { tileImage } from '../images';
import type { CardContent } from '../card';

/** Size of an iPhone Pro Max; other phones crop at the edges, not in the middle. */
const B = 1290;
const H = 2796;
const LEFT = 120;
const INNER = B - 2 * LEFT;
/** Above are the time and date. */
const TOP = 880;
/** Below about 2400 px are the address, torch, camera and gesture bar. */
const HEIGHT_MAX = 1420;
/** 56 px in the 1290 px wide image are almost 19 pt on the iPhone: read by someone else, at arm's length. Nothing is ever set smaller. */
export const FONT_MIN = 56;
const SCALE_MIN = FONT_MIN / 66;
const FONT = 'Inter, "Inter Variable", system-ui, sans-serif';
const PICTURE = 116;
const LINE = 1.22;

type Line = { text: string; size: number; weight: number; x: number } | { gap: number; rule?: boolean } | { picture: string };

export interface LockScreenDetails {
  content: CardContent;
  withPerson: boolean;
  shortAddress: string;
}

/** Punctuation that must not start a line, in Chinese texts without spaces. */
const CLOSING = /^[，。、：；？！”）]/;

export function wrap(text: string, fits: (line: string) => boolean): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const withValue = line ? `${line} ${word}` : word;
    if (fits(withValue)) line = withValue;
    else {
      if (line) lines.push(line);
      line = word;
      while (line.length > 1 && !fits(line)) {
        let n = line.length - 1;
        while (n > 1 && !fits(line.slice(0, n))) n--;
        if (n > 1 && CLOSING.test(line.slice(n))) n--;
        lines.push(line.slice(0, n));
        line = line.slice(n);
      }
    }
  }
  if (line) lines.push(line);
  return lines;
}

const heightOf = (lines: Line[]) => lines.reduce((sum, z) => sum + ('gap' in z ? z.gap : 'text' in z ? z.size * LINE : 0), 0);

/** One large statement, a thin line, a few requests with pictures: read at a glance, without the frame of the card. */
function set(ctx: CanvasRenderingContext2D, { content: k, withPerson }: LockScreenDetails, scale: number): { lines: Line[]; height: number } {
  const g = (n: number) => Math.round(n * scale);
  const s = (n: number) => Math.max(FONT_MIN, g(n));
  const block = (text: string, size: number, weight: number, indent = 0): Line[] => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    return wrap(text, (z) => ctx.measureText(z).width <= INNER - indent).map((z) => ({ text: z, size, weight, x: indent }));
  };
  const lines: Line[] = block(k.titel, s(k.titleOwn && k.titel.length > 40 ? 72 : 118), 800);
  if (withPerson && k.name) lines.push({ gap: g(20) }, ...block(k.name, s(70), 700));
  if (k.kurz) lines.push({ gap: g(24) }, ...block(k.kurz, s(58), 500));
  const rule = () => lines.push({ gap: g(88), rule: true });
  if (k.bitten.length) {
    rule();
    k.bitten.forEach((b, i) => {
      const text = block(b.text, s(66), 600, PICTURE + 40);
      const free = Math.max(0, PICTURE - heightOf(text));
      if (i) lines.push({ gap: g(40) });
      lines.push({ picture: b.bild }, { gap: free / 2 }, ...text, { gap: free / 2 });
    });
  }
  if (k.schwer.length) {
    rule();
    lines.push(...block(k.difficultTitle, s(58), 700), ...block(k.schwer.join(' · '), s(58), 500));
  }
  if (k.dank) lines.push({ gap: g(44) }, ...block(k.dank, s(58), 600));
  if (withPerson && k.anrufen) {
    rule();
    lines.push(...block(k.contactLabel, s(50), 500));
    if (k.kontaktName) lines.push(...block(k.kontaktName, s(58), 700));
    if (k.kontaktTelefon) lines.push(...block(k.kontaktTelefon, s(58), 600));
  }
  return { lines, height: heightOf(lines) };
}

/** Returns the check whether a selection fits on the image at a legible size. */
export async function lockScreenMeasure(): Promise<((details: LockScreenDetails) => boolean) | null> {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return null;
  await loadFont();
  return (details) => set(ctx, details, SCALE_MIN).height <= HEIGHT_MAX;
}

const loadFont = () => Promise.all([500, 600, 700, 800].map((w) => document.fonts?.load(`${w} 60px Inter`))).catch(() => undefined);

async function loadPictures(names: string[]): Promise<Map<string, HTMLImageElement>> {
  const out = new Map<string, HTMLImageElement>();
  await Promise.all(
    [...new Set(names)].map(async (name) => {
      const image = await decoded(tileImage(name));
      if (image) out.set(name, image);
    }),
  );
  return out;
}

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

export async function drawLockScreen(details: LockScreenDetails): Promise<Blob | null> {
  const surface = document.createElement('canvas');
  surface.width = B;
  surface.height = H;
  const ctx = surface.getContext('2d');
  if (!ctx) return null;
  const [pictures] = await Promise.all([loadPictures(details.content.bitten.map((b) => b.bild)), loadFont()]);

  // A short card uses the room and gets larger letters.
  let scale = 1.2;
  let sentence = set(ctx, details, scale);
  while (sentence.height > HEIGHT_MAX && scale > SCALE_MIN) {
    scale = Math.max(SCALE_MIN, scale - 0.03);
    sentence = set(ctx, details, scale);
  }
  if (sentence.height > HEIGHT_MAX) return null;

  ctx.fillStyle = '#063C70';
  ctx.fillRect(0, 0, B, H);
  ctx.textBaseline = 'alphabetic';
  let y = TOP;
  for (const z of sentence.lines) {
    if ('gap' in z) {
      if (z.rule) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.fillRect(LEFT, Math.round(y + z.gap / 2) - 2, INNER, 4);
      }
      y += z.gap;
    } else if ('picture' in z) {
      ctx.fillStyle = '#FFFFFF';
      const image = pictures.get(z.picture);
      if (image) {
        ctx.save();
        rounded(ctx, LEFT, y, PICTURE, PICTURE, 28);
        ctx.fill();
        ctx.clip();
        drawWithin(ctx, image, LEFT + 8, y + 8, PICTURE - 16, PICTURE - 16);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(LEFT + PICTURE / 2, y + PICTURE / 2, 14, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      y += z.size * LINE;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `${z.weight} ${z.size}px ${FONT}`;
      ctx.fillText(z.text, LEFT + z.x, y - z.size * 0.27);
    }
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = `700 46px ${FONT}`;
  ctx.fillText(details.shortAddress, B / 2, TOP + HEIGHT_MAX + 110, INNER);

  try {
    return asBlob(surface, 'image/png');
  } catch {
    return null;
  }
}

import { asBlob } from './shrink-image';
import type { CardContent } from '../card';

/** The same design as the fixed images from scripts/generate-og.mjs, here from the own card. */
const B = 1290;
const H = 2796;
const INNER = 970;
const TOP = 880;
/** Box and footer lines end at 2500 px: below that are torch, camera and gesture bar. */
const BOX_MAX = 1450;
/** 56 px in the 1290 px wide image are almost 19 pt on the iPhone: read by someone else, at arm's length. Nothing is ever set smaller. */
export const FONT_MIN = 56;
const SCALE_MIN = FONT_MIN / 58;
const FONT = 'Inter, "Inter Variable", system-ui, sans-serif';

type Line = { z: string; g: number; weight: number; x: number; kopf?: boolean } | { abstand: number; line?: boolean };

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

function set(ctx: CanvasRenderingContext2D, { content: k, withPerson }: LockScreenDetails, scale: number): { lines: Line[]; headHeight: number; height: number } {
  const g = (n: number) => Math.round(n * scale);
  const s = (n: number) => Math.max(FONT_MIN, g(n));
  const block = (text: string, size: number, weight: number, point = false, head = false): Line[] => {
    const indent = point ? g(44) : 0;
    ctx.font = `${weight} ${size}px ${FONT}`;
    return wrap(text, (z) => ctx.measureText(z).width <= INNER - indent).map((z, i) => ({
      z: point && i === 0 ? `•  ${z}` : z,
      g: size,
      weight,
      x: point && i > 0 ? indent : 0,
      kopf: head,
    }));
  };
  const headLines: Line[] = [
    ...block(k.aphasiaCardTitle, s(44), 600, false, true),
    { abstand: g(12) },
    ...block(k.titel, s(92), 800, false, true),
  ];
  if (k.kurz) headLines.push({ abstand: g(20) }, ...block(k.kurz, s(50), 500, false, true));
  const headHeight = headLines.reduce((sum, z) => sum + ('abstand' in z ? z.abstand : z.g * 1.22), 0) + g(104);

  const bodyLines: Line[] = [];
  if (k.bitten.length) {
    bodyLines.push(...block(k.bitte, s(60), 700));
    for (const b of k.bitten) bodyLines.push({ abstand: g(16) }, ...block(b.text, s(58), 500, true));
  }
  if (k.schwer.length) {
    if (bodyLines.length) bodyLines.push({ abstand: g(52), line: true });
    bodyLines.push(...block(k.difficultTitle, s(54), 700), ...block(k.schwer.join(' · '), s(52), 400));
  }
  if (k.dank) bodyLines.push({ abstand: g(36) }, ...block(k.dank, s(52), 600));
  if (withPerson && (k.name || k.anrufen)) {
    bodyLines.push({ abstand: g(52), line: true });
    if (k.name) bodyLines.push(...block(`${k.nameLabel}: ${k.name}`, s(56), 700));
    if (k.anrufen) bodyLines.push(...block(k.anrufen, s(54), 600));
  }
  if (!bodyLines.length) return { lines: headLines, headHeight, height: headHeight };
  const bodyHeight = bodyLines.reduce((sum, z) => sum + ('abstand' in z ? z.abstand : z.g * 1.22), 0) + g(116);
  return { lines: [...headLines, { abstand: g(64) }, ...bodyLines], headHeight, height: headHeight + bodyHeight };
}

/** Returns the check whether a selection fits on the image at a legible size. */
export async function lockScreenMeasure(): Promise<((details: LockScreenDetails) => boolean) | null> {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return null;
  await loadFont();
  return (details) => set(ctx, details, SCALE_MIN).height <= BOX_MAX;
}

const loadFont = () => Promise.all([400, 500, 600, 700, 800].map((w) => document.fonts?.load(`${w} 60px Inter`))).catch(() => undefined);

export async function drawLockScreen(details: LockScreenDetails): Promise<Blob | null> {
  const surface = document.createElement('canvas');
  surface.width = B;
  surface.height = H;
  const ctx = surface.getContext('2d');
  if (!ctx) return null;
  await loadFont();

  let scale = 1;
  let sentence = set(ctx, details, scale);
  while (sentence.height > BOX_MAX && scale > SCALE_MIN) {
    scale = Math.max(SCALE_MIN, scale - 0.03);
    sentence = set(ctx, details, scale);
  }
  if (sentence.height > BOX_MAX) return null;

  ctx.fillStyle = '#07549A';
  ctx.fillRect(0, 0, B, H);

  ctx.save();
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(80, TOP, 1130, sentence.height, 48);
  else ctx.rect(80, TOP, 1130, sentence.height);
  ctx.clip();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(80, TOP, 1130, sentence.height);

  ctx.fillStyle = '#063C70';
  ctx.fillRect(80, TOP, 1130, sentence.headHeight);

  ctx.textBaseline = 'alphabetic';
  let y = TOP + Math.round(56 * scale);
  for (const z of sentence.lines) {
    if ('abstand' in z) {
      if (z.line) {
        ctx.save();
        ctx.strokeStyle = '#C5CCD4';
        ctx.lineWidth = 4;
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.moveTo(160, y + z.abstand / 2);
        ctx.lineTo(160 + INNER, y + z.abstand / 2);
        ctx.stroke();
        ctx.restore();
      }
      y += z.abstand;
      continue;
    }
    y += z.g * 1.22;
    ctx.fillStyle = z.kopf ? '#FFFFFF' : '#14283D';
    ctx.font = `${z.weight} ${z.g}px ${FONT}`;
    ctx.fillText(z.z, 160 + z.x, y - z.g * 0.25);
  }
  ctx.restore();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  const bottom = TOP + sentence.height;
  ctx.font = `700 46px ${FONT}`;
  ctx.fillText(details.shortAddress, B / 2, bottom + 90, 1130);

  try {
    return asBlob(surface, 'image/png');
  } catch {
    return null;
  }
}

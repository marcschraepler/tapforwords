import { asBlob, decoded } from './shrink-image';
import { paint } from './card-pdf';

/** Fonts that never arrive must not stop the picture; a system font is readable too. Same limit as for pictures (`decoded`). */
const withinLimit = (ready?: Promise<unknown>) => Promise.race([ready, new Promise((done) => setTimeout(done, 4000))]);

/** 400 CSS pixels wide, painted at three times that: sharp when someone enlarges it in a messenger. */
const DPI = 3 * 96;

/** A picture that is missing must not stop the card: its line then gets a bullet, as on paper. */
async function pictures(card: HTMLElement): Promise<Map<string, HTMLImageElement>> {
  const names = [...new Set([...card.querySelectorAll('.app-image image')].map((el) => el.getAttribute('href') ?? ''))];
  const loaded = await Promise.all(names.map(async (src) => [src, await decoded(src)] as const));
  return new Map(loaded.filter((x): x is [string, HTMLImageElement] => x[1] !== null));
}

/** The card as a PNG file, made on the device from the same markup as the card on the screen. */
export async function cardImage(source: HTMLElement, fileName: string): Promise<File> {
  // A copy: the source may already be filled with the next version while the pictures load.
  const holder = document.createElement('div');
  holder.setAttribute('aria-hidden', 'true');
  holder.lang = source.querySelector('article')?.lang || document.documentElement.lang;
  holder.style.cssText = 'position:fixed;left:-1000px;top:0;width:400px';
  const copy = source.cloneNode(true) as HTMLElement;
  copy.removeAttribute('data-app-card-image-source');
  holder.append(copy);
  source.after(holder);
  try {
    const [images] = await Promise.all([pictures(copy), withinLimit(document.fonts?.ready)]);
    const { canvas } = paint(copy, DPI, images);
    const blob = asBlob(canvas, 'image/png');
    canvas.width = canvas.height = 0;
    return new File([blob], fileName, { type: 'image/png' });
  } finally {
    holder.remove();
  }
}

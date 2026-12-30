/** How own sentences and photos look as tiles, on the home page and in the personal topics. */
import { tileImage } from '../images';
import type { SentenceImage } from '../sentences';
import type { DefaultChange } from './inventory';
import { createImageSvg } from './inventory';
import type { Photo } from './photos';
import { fill, type PageTexts } from './texts';

export const span = (cssClass: string, text: string) => Object.assign(document.createElement('span'), { className: cssClass, textContent: text });

/** With a picture or word, a custom sentence looks like a fixed tile; the whole sentence is shown and spoken. */
export function sentenceTile(sentence: string, extra?: SentenceImage): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.sentence = sentence;
  const display = (extra?.w ?? sentence).trim();
  const size = display.length <= 16 ? ' app-tile-short' : display.length > 40 ? ' app-tile-long' : '';
  if (!extra) {
    button.className = `app-tile app-tile-sentence${size}`;
    button.append(span('app-sentencetext', sentence));
    return button;
  }
  if (!extra.b) {
    button.className = `app-tile app-tile-sentence${size}`;
    button.append(span(extra.w ? 'app-word' : 'app-word app-word-long', extra.w ?? sentence), span('app-full', sentence));
    return button;
  }
  button.className = 'app-tile';
  button.append(createImageSvg(tileImage(extra.b)));
  button.append(span(extra.w ? 'app-word' : 'app-word app-word-long', extra.w ?? sentence), span('app-full', sentence));
  return button;
}

/** `index` finds the photo again when the tile is tapped. */
export function photoTile(photo: Photo, index: number, url: string, t: PageTexts['t']): HTMLButtonElement {
  const button = Object.assign(document.createElement('button'), { type: 'button' as const, className: 'app-tile app-tile-photo' });
  button.dataset.appPhoto = String(index);
  const name = photo.wort || photo.text;
  button.setAttribute('aria-label', name ? fill(t.photoShowLabel, { text: name }) : t.photoShow);
  button.append(Object.assign(document.createElement('img'), { src: url, alt: '' }));
  if (name) button.append(span('app-phototext', name));
  return button;
}

/** Shows what a person changed about a bundled tile; without a change it looks as delivered (`original`). */
export function showChange(li: HTMLElement, original: { wort: string; satz?: string; bild: string }, change?: DefaultChange): void {
  const word = li.querySelector('.app-word');
  if (word) word.textContent = change?.w || original.wort;
  if (original.satz !== undefined) {
    const sentence = change?.s || original.satz;
    const button = li.querySelector<HTMLElement>('.app-tile');
    if (button) button.dataset.sentence = sentence;
    const full = li.querySelector('.app-full');
    if (full) full.textContent = sentence;
  }
  const image = change?.b !== undefined ? change.b : original.bild;
  const svg = li.querySelector<SVGSVGElement>('.app-image');
  if (!svg) return;
  svg.style.display = image ? '' : 'none';
  if (image) svg.querySelector('image')?.setAttribute('href', tileImage(image));
}

/** Picture of a topic: its photo fills the square, a symbol is drawn into it. */
export function showTopicPicture(svg: Element, symbol: string, photo?: string): void {
  svg.toggleAttribute('data-photo', Boolean(photo));
  const image = svg.querySelector('image');
  image?.setAttribute('href', photo ?? tileImage(symbol));
  image?.setAttribute('preserveAspectRatio', photo ? 'xMidYMid slice' : 'xMidYMid');
}

/** Name of the picture in an address: `/…/freude.webp` → `freude`. */
export const imageNameFromHref = (href: string) => href.match(/\/([^/]+)\.\w+(?:\?|$)/)?.[1] ?? '';

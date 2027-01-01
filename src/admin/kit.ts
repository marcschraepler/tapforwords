/** What a partner gets to pass on, as text and files. Without the page around it, so that it can be tested. */
import { strToU8, zipSync } from 'fflate';
import type { Language } from '../lib/bases';
import type { Channel } from '../lib/campaign';
import { partnerLink } from '../lib/partners';
import type { KitTexts } from './data';

export const CHANNEL_NAMES: Record<Channel, string> = { website: 'Website', newsletter: 'Newsletter', print: 'Printed materials', social: 'Social media', personal: 'Personal sharing' };

const escaped = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
export const sharingText = (t: KitTexts, channel: Channel, address: string) => `${t.text[channel]}\n\n${address}`;

/** A plain link: nothing is loaded from anywhere, and the address of the organisation's page stays there. The picture has to be on their own server. */
export function embed(t: KitTexts, language: Language, address: string, picture = ''): string {
  const image = picture && `<img src="${escaped(picture)}" alt="" width="48" height="48"> `;
  return `<a href="${escaped(address)}" lang="${language}" referrerpolicy="no-referrer">${image}${escaped(`Tap for Words: ${t.lead}`)}</a>`;
}

/** The page to print as a file that needs nothing else. `sheet` is the markup of the administration's own. */
export const sheetFile = (sheet: string, css: string, language: Language) =>
  `<!doctype html>\n<html lang="${language}">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Tap for Words</title>\n<style>\nbody { max-width: 170mm; margin: 10mm auto; padding: 0 5mm; font-family: system-ui, sans-serif; }\n@media print { body { margin: 0; padding: 0; } }\n${css}</style>\n</head>\n<body>\n<div class="handout">${sheet}</div>\n</body>\n</html>\n`;

export interface KitParts {
  origin: string;
  id: string;
  name: string;
  language: Language;
  texts: KitTexts;
  card: string;
  board: string | null;
  sheet: string;
  icon: Uint8Array;
  code: Uint8Array;
  boardCode: Uint8Array | null;
  preview: boolean;
}

/** Everything of one language in one file, each piece with the link of its own channel. */
export function kitFile(k: KitParts): Uint8Array {
  const link = (channel: Channel, path = '') => partnerLink(k.origin, k.language, k.id, path, channel);
  const channels = Object.keys(CHANNEL_NAMES) as Channel[];
  const readme = [
    `Tap for Words: sharing kit for ${k.name}`,
    k.preview ? '\nPREVIEW. These links and codes lead to a test version. Do not pass them on.' : '',
    '\nLINKS',
    ...channels.map((c) => `${CHANNEL_NAMES[c]}: ${link(c)}`),
    `Aphasia card: ${link('personal', k.card)}`,
    ...(k.board ? [`Communication board: ${link('personal', `boards/${k.board}/`)}`] : []),
    '\nFILES',
    'qr-code.png: opens the app. Print it at least 3 cm (1.2 in) wide and keep the white margin.',
    ...(k.boardCode ? ['qr-code-communication-board.png: opens the communication board.'] : []),
    'sharing-sheet.html: open it in a browser and print it, or save it as a PDF.',
    'website-link.html: two versions of a link for a website, without scripts.',
    'texts: for a website, a newsletter, social media and a personal message.',
    '\nThe links show your name and logo in the app. The usage statistics of Tap for Words learn only how the app was passed on (for example “print”), not by which organisation.',
    'Tap for Words is independent. The organisation receives no data about the people who use the app.',
    '',
  ].filter((line, i) => line || i > 3).join('\n');
  const website = `<!-- 1. Text link -->\n${embed(k.texts, k.language, link('website'))}\n\n<!-- 2. With a picture: upload tap-for-words.svg to your website and adjust its address. -->\n${embed(k.texts, k.language, link('website'), 'tap-for-words.svg')}\n`;
  return zipSync({
    'README.txt': strToU8(readme),
    'qr-code.png': k.code,
    ...(k.boardCode && { 'qr-code-communication-board.png': k.boardCode }),
    'sharing-sheet.html': strToU8(k.sheet),
    'website-link.html': strToU8(website),
    'tap-for-words.svg': k.icon,
    ...Object.fromEntries(channels.filter((c) => c !== 'print').map((c) => [`texts/${c}.txt`, strToU8(`${sharingText(k.texts, c, link(c))}\n`)])),
  });
}

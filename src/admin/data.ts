/** Everything the administration needs to know about the app, put into the page when it is built. */
import { appContent, LANGUAGES, type Language } from '../lib/app';
import { APP_NAMES } from '../lib/bases';
import { BOARD_IDS, type BoardId } from '../lib/board-ids';
import { BOARD_TEXTS } from '../lib/board-texts';
import type { Channel } from '../lib/campaign';
import { KIT_TEXTS } from '../lib/partner-kit';
import { PARTNER_TEXTS } from '../lib/partner-texts';
import { PUBLIC_TEXTS } from '../lib/public-texts';

export interface AdminData {
  languages: { id: Language; name: string; base: string; card: string }[];
  boards: { id: BoardId; name: string }[];
  kit: Record<Language, KitTexts>;
}
export interface KitTexts { title: string; lead: string; scan: string; free: string; by: string; demo: string; text: Record<Channel, string> }

const sentence = (text: string) => (/[.。]$/.test(text) ? text : `${text}${/\p{Script=Han}/u.test(text) ? '。' : '.'}`);
function kitTexts(l: Language): KitTexts {
  const { text, newsletter, scan, free } = KIT_TEXTS[l];
  const { titel, languages } = appContent(l).desktop;
  const title = titel.replaceAll('\u00ad', '');
  const lead = PUBLIC_TEXTS[l].tryIt.subline;
  const short = `Tap for Words: ${lead} ${free}`;
  return { title, lead, scan, free, by: PARTNER_TEXTS[l].by, demo: PARTNER_TEXTS[l].demo, text: { website: text, print: text, newsletter, social: `${title} Tap for Words: ${lead} ${sentence(languages)} ${free}`, personal: short } };
}

export const adminData = (): AdminData => ({
  languages: ['en' as const, ...LANGUAGES.filter((l) => l !== 'en').sort((a, b) => APP_NAMES[a].localeCompare(APP_NAMES[b], 'en'))].map((id) => ({ id, name: APP_NAMES[id], base: appContent(id).basis, card: appContent(id).pfade.karte })),
  boards: BOARD_IDS.map((id) => ({ id, name: BOARD_TEXTS.en.names[id].name })),
  kit: Object.fromEntries(LANGUAGES.map((l) => [l, kitTexts(l)])) as AdminData['kit'],
});

/** Everything the administration needs to know about the app, put into the page when it is built. */
import { appContent, LANGUAGES, type Language } from '../lib/app';
import { APP_NAMES } from '../lib/bases';
import { BOARD_IDS, type BoardId } from '../lib/board-ids';
import { BOARD_TEXTS } from '../lib/board-texts';
import { KIT_LANGUAGES, KIT_TEXTS, type KitLanguage } from '../lib/partner-kit';
import { PARTNER_TEXTS } from '../lib/partner-texts';
import { PUBLIC_TEXTS } from '../lib/public-texts';

export interface AdminData {
  languages: { id: Language; name: string; base: string; card: string }[];
  boards: { id: BoardId; name: string }[];
  kit: Record<KitLanguage, { title: string; lead: string; scan: string; free: string; text: string; by: string; demo: string }>;
}

export const adminData = (): AdminData => ({
  languages: ['en' as const, ...LANGUAGES.filter((l) => l !== 'en').sort((a, b) => APP_NAMES[a].localeCompare(APP_NAMES[b], 'en'))].map((id) => ({ id, name: APP_NAMES[id], base: appContent(id).basis, card: appContent(id).pfade.karte })),
  boards: BOARD_IDS.map((id) => ({ id, name: BOARD_TEXTS.de.names[id].name })),
  kit: Object.fromEntries(
    KIT_LANGUAGES.map((l) => [l, { title: appContent(l).desktop.titel, lead: PUBLIC_TEXTS[l].tryIt.subline, ...KIT_TEXTS[l], by: PARTNER_TEXTS[l].by, demo: PARTNER_TEXTS[l].demo }]),
  ) as AdminData['kit'],
});

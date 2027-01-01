/**
 * Partner profiles: organisations that pass on the web app (docs/partners/profiles.md). What a profile may hold, for the server
 * (functions/), the internal administration and the tests. The published profiles themselves are in the database, never in a build.
 */
import { APP_BASES, LANGUAGES, type Language } from './bases';
import { BOARD_IDS, type BoardId } from './board-ids';

/** What is edited and published as one piece. */
export interface PartnerContent {
  name: string;
  /** Language of the links made for this partner; it never changes the language of the app. English is the link for every country: “/” leads on to the language of the device. */
  language: Language;
  /** PNG as a data address, so that profile and logo are always published, loaded and stored together. Empty while it is a draft. */
  logo: string;
  /** One sentence. Left out in a language that has none, never shown in another language. */
  introductions: Partial<Record<Language, string>>;
  /** Public board that gets its own link and code in the material of the partner. */
  board: BoardId | null;
  /** Name and logo on public boards printed from the browser. The finished PDF files stay neutral. */
  publicPrint: boolean;
}

export type PartnerStatus = 'draft' | 'active' | 'inactive';

/** One row as the administration sees it. */
export interface PartnerRecord {
  key: number;
  /** In links: ?partner=<id>. Never changes once it has been published. */
  id: string;
  status: PartnerStatus;
  draft: PartnerContent;
  published: PartnerContent | null;
  /** Rises with every change; whoever saves an older one is refused. */
  version: number;
  /** Rises with every publication. */
  revision: number;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

/** What everybody may read: nothing of the administration except the revision, which browsers need to compare. */
export interface PublicPartner {
  id: string;
  name: string;
  logo: string;
  introductions: Partial<Record<Language, string>>;
  publicPrint: boolean;
  revision: number;
}

export const PARTNER_LIMITS = { id: 40, name: 60, introduction: 160, logoBytes: 64 * 1024, logoPixels: 256 };
export const DEMO_PREFIX = 'demo-';
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const isPartnerId = (id: unknown): id is string => typeof id === 'string' && id.length <= PARTNER_LIMITS.id && ID.test(id) && id !== 'none';
/** Invented organisations exist only where TFW_DEMO_PARTNERS is set: the preview and the tests. */
export const isDemo = (id: string) => id.startsWith(DEMO_PREFIX);

const plain = (text: string, max: number) => text.trim() === text && text.length > 0 && text.length <= max && !/[<>\p{Cc}]/u.test(text);

const SPELLED: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss', æ: 'ae', ø: 'o', œ: 'oe', ł: 'l', đ: 'd', ı: 'i' };

/** Suggestion for the id; empty when the name has no Latin letters. */
export function partnerSlug(name: string): string {
  const slug = name
    .toLocaleLowerCase('de')
    .replace(/[äöüßæøœłđı]/g, (c) => SPELLED[c]!)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, PARTNER_LIMITS.id)
    .replace(/^-+|-+$/g, '');
  return slug === 'none' ? '' : slug;
}

/** Takes only the known fields of something that came in from outside; wrong types become values that do not pass the check. */
export function readContent(raw: unknown): PartnerContent {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const text = (v: unknown) => (typeof v === 'string' ? v : '');
  const introductions = r.introductions && typeof r.introductions === 'object' && !Array.isArray(r.introductions) ? r.introductions : {};
  return {
    name: text(r.name),
    language: text(r.language) as Language,
    logo: text(r.logo),
    introductions: Object.fromEntries(Object.entries(introductions).map(([language, v]) => [language, text(v)])),
    board: r.board === null || r.board === undefined ? null : (text(r.board) as BoardId),
    publicPrint: r.publicPrint === true,
  };
}

export type PartnerField = 'id' | 'name' | 'language' | 'logo' | 'introductions' | 'board';
export interface PartnerProblem { field: PartnerField; text: string; language?: string }

/** What is wrong, in German for the administration. A draft may still lack its logo; `publish` wants it complete. The file itself is checked on the server (server/logo.ts). */
export function partnerProblems(id: string, content: PartnerContent, { demos = false, publish = false } = {}): PartnerProblem[] {
  const problems: PartnerProblem[] = [];
  const wrong = (field: PartnerField, text: string, language?: string) => problems.push({ field, text, ...(language && { language }) });
  if (!isPartnerId(id)) wrong('id', `Bitte nur Kleinbuchstaben, Ziffern und einzelne Bindestriche verwenden, höchstens ${PARTNER_LIMITS.id} Zeichen.`);
  else if (isDemo(id) && !demos) wrong('id', 'IDs mit „demo-“ sind für erfundene Organisationen in der Vorschau reserviert.');
  if (!plain(content.name, PARTNER_LIMITS.name)) wrong('name', `Bitte einen Namen mit höchstens ${PARTNER_LIMITS.name} Zeichen eingeben, ohne < und >.`);
  if (!LANGUAGES.includes(content.language)) wrong('language', 'Diese Sprache gibt es in der App nicht.');
  if (content.logo ? !content.logo.startsWith(LOGO_START) : publish) wrong('logo', content.logo ? 'Das Logo muss ein PNG-Bild sein.' : 'Vor der Veröffentlichung fehlt noch ein Logo.');
  for (const [language, text] of Object.entries(content.introductions)) {
    if (!(LANGUAGES as readonly string[]).includes(language)) wrong('introductions', 'Diese Sprache gibt es in der App nicht.', language);
    else if (!plain(text, PARTNER_LIMITS.introduction)) wrong('introductions', `Bitte einen Satz mit höchstens ${PARTNER_LIMITS.introduction} Zeichen eingeben, ohne Umbruch und ohne < und >.`, language);
  }
  if (content.board !== null && !BOARD_IDS.includes(content.board)) wrong('board', 'Diese Kommunikationstafel gibt es nicht.');
  return problems;
}

export const LOGO_START = 'data:image/png;base64,';

export const publicPartner = (id: string, { name, logo, introductions, publicPrint }: PartnerContent, revision: number): PublicPartner => ({ id, name, logo, introductions, publicPrint, revision });

/** The one way to another status; `null` where the action is not possible. */
export function nextStatus(status: PartnerStatus, action: 'publish' | 'deactivate'): PartnerStatus | null {
  if (action === 'publish') return 'active';
  return status === 'active' ? 'inactive' : null;
}

/** Every page a partner link may lead to; `path` is the part below the language. */
export const partnerLink = (origin: string, language: Language, id: string, path = '') => `${origin}${APP_BASES[language]}${path}?partner=${id}`;

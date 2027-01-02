/**
 * Partner profiles: organisations that pass on the web app (docs/partners/profiles.md). What a profile may hold, for the server
 * (functions/), the internal administration and the tests. The published profiles themselves are in the database, never in a build.
 */
import { APP_BASES, LANGUAGES, type Language } from './bases';
import { BOARD_IDS, type BoardId } from './board-ids';
import { campaignOf, type Channel } from './campaign';

/** A page of the organisation. `label` is shown in every language; one in `labels` takes its place in that language. Links from before there was a `label` have only those. */
export interface PartnerLink { url: string; label?: string; labels: Partial<Record<Language, string>> }
/** Pages of the organisation, all optional. The app names the first three itself, in its own language. */
export interface PartnerLinks { website?: string; legalNotice?: string; privacyPolicy?: string; additional?: PartnerLink[] }
export const FIXED_LINKS = ['website', 'legalNotice', 'privacyPolicy'] as const;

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
  /** Left out without any link, so that a profile from before there were links stays the same to the letter. */
  links?: PartnerLinks;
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
  /** When the written consent to name, logo and introduction was confirmed. */
  consentAt: string | null;
}

/** What everybody may read: nothing of the administration except the revision, which browsers need to compare. */
export interface PublicPartner {
  id: string;
  name: string;
  logo: string;
  introductions: Partial<Record<Language, string>>;
  publicPrint: boolean;
  links?: PartnerLinks;
  revision: number;
}

export const PARTNER_LIMITS = { id: 40, name: 60, introduction: 160, links: 5, linkLabel: 60, url: 300, logoBytes: 64 * 1024, logoPixels: 512 };
export const DEMO_PREFIX = 'demo-';
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const isPartnerId = (id: unknown): id is string => typeof id === 'string' && id.length <= PARTNER_LIMITS.id && ID.test(id) && id !== 'none';
/** Invented organisations exist only where TFW_DEMO_PARTNERS is set: the preview and the tests. */
export const isDemo = (id: string) => id.startsWith(DEMO_PREFIX);

const plain = (text: string, max: number) => text.trim() === text && text.length > 0 && text.length <= max && !/[<>\p{Cc}]/u.test(text);

/** An address that may be opened from the app. Only its form is checked: nobody ever asks the server behind it. */
export function isPartnerUrl(text: string): boolean {
  if (text.length > PARTNER_LIMITS.url || !/^https:\/\/[^\s\p{C}<>"`\\]+$/u.test(text)) return false;
  try {
    const { protocol, username, password, hostname } = new URL(text);
    return protocol === 'https:' && !username && !password && hostname.includes('.');
  } catch {
    return false;
  }
}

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

const fieldsOf = (raw: unknown) => (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
const textOf = (v: unknown) => (typeof v === 'string' ? v : '');

/** Empty fields and entries are left out; something that is there but wrong stays, so that the check can name it. */
function readLinks(raw: unknown): PartnerLinks | undefined {
  const r = fieldsOf(raw);
  const links: PartnerLinks = {};
  for (const name of FIXED_LINKS) if (r[name]) links[name] = textOf(r[name]) || '?';
  const additional = (Array.isArray(r.additional) ? r.additional : [])
    .map(fieldsOf)
    .map(({ url, label, labels }) => ({ url: textOf(url), ...(label !== undefined && label !== '' && { label: textOf(label) || '<' }), labels: Object.fromEntries(Object.entries(fieldsOf(labels)).filter(([, v]) => v !== '').map(([l, v]) => [l, textOf(v)])) }))
    .filter(({ url, label, labels }) => url || label || Object.keys(labels).length);
  if (additional.length) links.additional = additional;
  return Object.keys(links).length ? links : undefined;
}

/** Takes only the known fields of something that came in from outside; wrong types become values that do not pass the check. */
export function readContent(raw: unknown): PartnerContent {
  const r = fieldsOf(raw);
  const text = textOf;
  const links = readLinks(r.links);
  return {
    name: text(r.name),
    language: text(r.language) as Language,
    logo: text(r.logo),
    introductions: Object.fromEntries(Object.entries(fieldsOf(r.introductions)).map(([language, v]) => [language, text(v)])),
    board: r.board === null || r.board === undefined ? null : (text(r.board) as BoardId),
    publicPrint: r.publicPrint === true,
    ...(links && { links }),
  };
}

export type PartnerField = 'id' | 'name' | 'language' | 'logo' | 'introductions' | 'board' | (typeof FIXED_LINKS)[number] | 'links' | 'linkUrl' | 'linkLabel';
export interface PartnerProblem { field: PartnerField; text: string; language?: string; /** Which of the additional links. */ index?: number }

/** The part of the check below that the administration also asks when a single link is applied. */
export function linkProblems(links: PartnerLinks): PartnerProblem[] {
  const problems: PartnerProblem[] = [];
  const wrong = (field: PartnerField, text: string, language?: string, index?: number) => problems.push({ field, text, ...(language && { language }), ...(index !== undefined && { index }) });
  const address = `Please enter a complete address that starts with https://, up to ${PARTNER_LIMITS.url} characters, without spaces or sign-in details.`;
  for (const field of FIXED_LINKS) if (links[field] !== undefined && !isPartnerUrl(links[field])) wrong(field, address);
  const additional = links.additional ?? [];
  if (additional.length > PARTNER_LIMITS.links) wrong('links', `No more than ${PARTNER_LIMITS.links} additional links are possible.`);
  additional.forEach(({ url, label, labels }, index) => {
    const limits = `Please enter a label of up to ${PARTNER_LIMITS.linkLabel} characters, without < and >.`;
    if (!isPartnerUrl(url)) wrong('linkUrl', address, undefined, index);
    if (label ? !plain(label, PARTNER_LIMITS.linkLabel) : !Object.keys(labels).length) wrong('linkLabel', limits, undefined, index);
    for (const [language, text] of Object.entries(labels)) {
      if (!(LANGUAGES as readonly string[]).includes(language)) wrong('linkLabel', 'The app does not have this language.', language, index);
      else if (!plain(text, PARTNER_LIMITS.linkLabel)) wrong('linkLabel', limits, language, index);
    }
  });
  return problems;
}

/** What is wrong, in words for the administration. A draft may still lack its logo; `publish` wants it complete. The file itself is checked on the server (server/logo.ts). */
export function partnerProblems(id: string, content: PartnerContent, { demos = false, publish = false } = {}): PartnerProblem[] {
  const problems: PartnerProblem[] = [];
  const wrong = (field: PartnerField, text: string, language?: string) => problems.push({ field, text, ...(language && { language }) });
  if (!isPartnerId(id)) wrong('id', `Please use only lower-case letters, digits and single hyphens, up to ${PARTNER_LIMITS.id} characters.`);
  else if (isDemo(id) && !demos) wrong('id', 'IDs starting with “demo-” are reserved for invented organisations in the preview.');
  if (!plain(content.name, PARTNER_LIMITS.name)) wrong('name', `Please enter a name of up to ${PARTNER_LIMITS.name} characters, without < and >.`);
  if (!LANGUAGES.includes(content.language)) wrong('language', 'The app does not have this language.');
  if (content.logo ? !content.logo.startsWith(LOGO_START) : publish) wrong('logo', content.logo ? 'The logo must be a PNG picture.' : 'A logo is needed before publishing.');
  for (const [language, text] of Object.entries(content.introductions)) {
    if (!(LANGUAGES as readonly string[]).includes(language)) wrong('introductions', 'The app does not have this language.', language);
    else if (!plain(text, PARTNER_LIMITS.introduction)) wrong('introductions', `Please enter a short text of up to ${PARTNER_LIMITS.introduction} characters, without line breaks and without < and >.`, language);
  }
  if (content.board !== null && !BOARD_IDS.includes(content.board)) wrong('board', 'This communication board does not exist.');
  return [...problems, ...linkProblems(content.links ?? {})];
}

export const LOGO_START = 'data:image/png;base64,';

export const publicPartner = (id: string, { name, logo, introductions, publicPrint, links }: PartnerContent, revision: number): PublicPartner => ({ id, name, logo, introductions, publicPrint, ...(links && { links }), revision });

/** The one way to another status; `null` where the action is not possible. */
export function nextStatus(status: PartnerStatus, action: 'publish' | 'deactivate'): PartnerStatus | null {
  if (action === 'publish') return 'active';
  return status === 'active' ? 'inactive' : null;
}

/** The first publication needs the written consent of the organisation; an invented one cannot give any. */
export const needsConsent = (p: Pick<PartnerRecord, 'id' | 'consentAt'>) => !p.consentAt && !isDemo(p.id);

/** Every page a partner link may lead to; `path` is the part below the language. */
export const partnerLink = (origin: string, language: Language, id: string, path = '', channel?: Channel) => `${origin}${APP_BASES[language]}${path}?partner=${id}${channel ? `&${campaignOf(channel)}` : ''}`;

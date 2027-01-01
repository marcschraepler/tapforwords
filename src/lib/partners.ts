/**
 * Partner profiles: organisations that pass on the web app. Web only, a fixed list in the repository, checked at build time.
 * Used while the pages are built; the browser gets finished markup and the ids, never this list (docs/partners/profiles.md).
 */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { APPROVED } from '../data/partners/approved';
import { DEMO } from '../data/partners/demo';
import { LANGUAGES, type Language } from './bases';
import { BOARD_IDS, type BoardId } from './board-ids';
import { NATIVE } from './native';
import { PRESET_IDS, type PresetId } from './topics';

export interface PartnerProfile {
  /** In links: ?partner=<id>. Never changes once it has been passed on. */
  id: string;
  /** `inactive` ends a partnership: its links then open the neutral app. */
  status: 'active' | 'inactive' | 'demo';
  name: string;
  /** Language of the links made for this partner; it never changes the language of the app. */
  language: Language;
  /** File in src/data/partners/. */
  logo: string;
  /** Without a text in a language the introduction and links are left out there, never shown in another language. */
  texts: Partial<Record<Language, { introduction?: string; resources?: readonly { label: string; url: string }[] }>>;
  website?: string;
  /** Public boards to point out. */
  boards: readonly BoardId[];
  /** Template to point out; it is only ever applied by the person, under “My topics”. */
  template?: PresetId;
  /** Name and logo on public boards printed from the browser. The finished PDF files stay neutral. */
  publicPrint: boolean;
}

const MAX = { name: 60, introduction: 160, label: 60, resources: 3, boards: 3 };
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const plain = (text: string, max: number) => text.trim() === text && text.length > 0 && text.length <= max && !/[<>\n]/.test(text);

function secure(address: string): boolean {
  try {
    const url = new URL(address);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

/** What is wrong with a list of profiles; `logos` are the files that exist. */
export function partnerProblems(profiles: readonly PartnerProfile[], logos: readonly string[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const p of profiles) {
    const wrong = (what: string) => problems.push(`partner ${p.id}: ${what}`);
    if (!ID.test(p.id) || p.id.length > 40 || p.id === 'none') wrong('id not allowed');
    if (seen.has(p.id)) wrong('id used twice');
    seen.add(p.id);
    if ((p.status === 'demo') !== p.id.startsWith('demo-')) wrong('only invented organisations have the status demo and an id with demo-');
    if (!plain(p.name, MAX.name)) wrong('name missing, too long or with markup');
    if (!LANGUAGES.includes(p.language)) wrong(`unknown language ${p.language}`);
    if (!/^[a-z0-9-]+\.(?:svg|png)$/.test(p.logo) || !logos.includes(p.logo)) wrong(`logo ${p.logo} missing`);
    if (p.website !== undefined && !secure(p.website)) wrong('website is not an https address');
    for (const [language, text] of Object.entries(p.texts)) {
      if (!(LANGUAGES as readonly string[]).includes(language)) wrong(`unknown language ${language}`);
      if (text.introduction !== undefined && !plain(text.introduction, MAX.introduction)) wrong(`introduction (${language}) too long or with markup`);
      if ((text.resources?.length ?? 0) > MAX.resources) wrong(`more than ${MAX.resources} links (${language})`);
      for (const r of text.resources ?? []) if (!plain(r.label, MAX.label) || !secure(r.url)) wrong(`link (${language}) not allowed: ${r.url}`);
    }
    if (p.boards.length > MAX.boards || new Set(p.boards).size !== p.boards.length || p.boards.some((b) => !BOARD_IDS.includes(b))) wrong('boards unknown, repeated or too many');
    if (p.template !== undefined && !PRESET_IDS.includes(p.template)) wrong(`unknown template ${p.template}`);
  }
  return problems;
}

/** Read from the disk: an import would put the logos into every build, also of partners it does not have. */
export const LOGO_SOURCE = join(process.cwd(), 'src/data/partners');
const DEMOS: readonly PartnerProfile[] = import.meta.env.PUBLIC_TFW_DEMO_PARTNERS === '1' ? DEMO : [];

const wrong = [...partnerProblems([...APPROVED, ...DEMO], readdirSync(LOGO_SOURCE)), ...APPROVED.filter((p) => p.status === 'demo').map((p) => `partner ${p.id}: invented organisation among the approved ones`)];
if (wrong.length) throw new Error(wrong.join('\n'));

export const PARTNERS: readonly PartnerProfile[] = NATIVE ? [] : [...APPROVED, ...DEMOS].filter((p) => p.status !== 'inactive');

/** Below the folder of the tile pictures, which the offline worker serves from its cache. */
export const LOGO_FOLDER = '/sprechhilfe-bilder/partner/';
export const logoPath = (p: PartnerProfile) => LOGO_FOLDER + p.logo;

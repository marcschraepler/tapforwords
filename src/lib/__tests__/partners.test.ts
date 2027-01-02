/** Partner profiles (docs/partners/management.md): what a profile may hold, what an address does, and what is in which build. */
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import sharp from 'sharp';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEMO } from '../../data/partners/demo';
import { partnersInBuild } from '../../../scripts/lib/deploy-ready.mjs';
import { APP_BASES, LANGUAGES } from '../bases';
import { isPublicPartner, PARTNER_KEY, PARTNER_KEYS, partnerScript, partnerUrl, startPartner, type PartnerState } from '../partner-context';
import { PARTNER_TEXTS } from '../partner-texts';
import { LOGO_START, nextStatus, PARTNER_LIMITS, partnerLink, partnerProblems, partnerSlug, publicPartner, readContent, type PartnerContent } from '../partners';

const LOGO = `${LOGO_START}iVBORw0KGgo=`;
const content: PartnerContent = { ...DEMO[0]!.content, logo: LOGO };
const fields = (change: object, id = 'bruecke', options = {}) => partnerProblems(id, readContent({ ...content, ...change }), options).map((p) => p.field);

describe('Partner profiles', () => {
  it('accepts the invented ones only where they are allowed', () => {
    for (const { id, content: c } of DEMO) {
      expect(partnerProblems(id, { ...c, logo: LOGO }, { demos: true, publish: true })).toEqual([]);
      expect(partnerProblems(id, { ...c, logo: LOGO }).map((p) => p.field)).toEqual(['id']);
    }
  });

  it.each([
    ['markup in the name', { name: '<b>Brücke</b>' }, 'name'],
    ['no name', { name: '' }, 'name'],
    ['long name', { name: 'x'.repeat(61) }, 'name'],
    ['line break in the name', { name: 'a\nb' }, 'name'],
    ['unknown language', { language: 'xx' }, 'language'],
    ['unknown language of a text', { introductions: { xx: 'Text' } }, 'introductions'],
    ['inherited name as a language', { introductions: { constructor: 'Text' } }, 'introductions'],
    ['long introduction', { introductions: { de: 'x'.repeat(161) } }, 'introductions'],
    ['markup in an introduction', { introductions: { de: '<img src=x onerror=alert(1)>' } }, 'introductions'],
    ['unknown board', { board: 'garden' }, 'board'],
    ['logo from another address', { logo: 'https://example.org/logo.png' }, 'logo'],
    ['SVG as a logo', { logo: 'data:image/svg+xml;base64,AAAA' }, 'logo'],
  ])('rejects: %s', (_, change, field) => expect(fields(change)).toEqual([field]));

  it.each(['', 'none', 'Brücke', 'a--b', '-a', 'a_b', 'x'.repeat(41), '<b>', '../x'])('rejects the id “%s”', (id) => expect(fields({}, id)).toEqual(['id']));

  it('lets a draft wait for its logo, but not a publication', () => {
    expect(fields({ logo: '' })).toEqual([]);
    expect(fields({ logo: '' }, 'bruecke', { publish: true })).toEqual(['logo']);
  });

  it.each([
    ['Aphasie Netzwerk Beispiel', 'aphasie-netzwerk-beispiel'],
    ['Ärzte für Österreich & Groß', 'aerzte-fuer-oesterreich-gross'],
    ['Association Française d’Aphasie', 'association-francaise-d-aphasie'],
    ['  (Łódź) ', 'lodz'],
    ['None', ''],
    ['失语症', ''],
  ])('suggests an id for “%s”', (name, slug) => expect(partnerSlug(name)).toBe(slug));
  it('suggests nothing that would be refused', () => {
    const slug = partnerSlug(`${'Langer Name '.repeat(6)}`);
    expect(fields({}, slug)).toEqual([]);
  });

  it('shows the public nothing of the administration', () => {
    expect(Object.keys(publicPartner('x', content, 3)).sort()).toEqual(['id', 'introductions', 'links', 'logo', 'name', 'publicPrint', 'revision']);
    expect(isPublicPartner(publicPartner('x', content, 3))).toBe(true);
    for (const bad of [null, {}, { ...publicPartner('x', content, 3), logo: 'https://example.org/x.png' }, { ...publicPartner('x', content, 3), introductions: { de: 1 } }, ...[null, { website: 'javascript:alert(1)' }, { legalNotice: 1 }, { additional: {} }, { additional: [null] }, { additional: [{ url: 'http://a.example', labels: {} }] }, { additional: [{ url: 'https://a.example', labels: { de: 1 } }] }, { additional: [{ url: 'https://a.example', label: 1, labels: {} }] }].map((links) => ({ ...publicPartner('x', content, 3), links }))]) expect(isPublicPartner(bad)).toBe(false);
  });

  it.each(['https://organisation.example', 'https://www.organisation.example/a-b/?c=d&e=%20#f', 'https://müller.example/über'])('takes the address %s', (website) => expect(fields({ links: { website } })).toEqual([]));
  it.each(['http://a.example', 'javascript:alert(1)', 'data:text/html,x', 'file:///etc/passwd', '//a.example', 'a.example', 'https://', 'https://localhost', 'https://user:secret@a.example', 'https://user@a.example', 'https://a.example/\n', 'https://a.example/a b', ' https://a.example', 'https://a.example/"onclick=x', 'https://a.example/<b>', 'https:\\\\a.example', 'https://a.example/\u202e', `https://a.example/${'x'.repeat(300)}`, 7, { href: 'https://a.example' }])('refuses the address %s, in every place', (url) => {
    for (const field of ['website', 'legalNotice', 'privacyPolicy']) expect(fields({ links: { [field]: url } })).toEqual([field]);
    expect(fields({ links: { additional: [{ url, labels: { de: 'Beratung' } }] } })).toEqual(['linkUrl']);
  });
  it('checks the additional links, and says which one is wrong', () => {
    const good = { url: 'https://a.example', labels: { de: 'Beratung' } };
    const problems = (additional: unknown) => partnerProblems('bruecke', readContent({ ...content, links: { additional } })).map(({ field, index, language }) => [field, index, language]);
    expect(problems(Array(PARTNER_LIMITS.links).fill(good))).toEqual([]);
    expect(problems(Array(PARTNER_LIMITS.links + 1).fill(good))).toEqual([['links', undefined, undefined]]);
    expect(problems([good, { url: 'https://a.example', labels: {} }])).toEqual([['linkLabel', 1, undefined]]);
    for (const text of ['<b>x</b>', 'x'.repeat(61), 'a\nb', 7]) expect(problems([good, { ...good, labels: { de: 'Gut', fr: text } }])).toEqual([['linkLabel', 1, 'fr']]);
    expect(problems([{ url: 'https://a.example', label: 'Advice', labels: {} }, { ...good, label: 'Advice' }])).toEqual([]);
    for (const label of ['<b>x</b>', 'x'.repeat(61), 'a\nb', 7]) expect(problems([good, { ...good, label }])).toEqual([['linkLabel', 1, undefined]]);
    expect(problems([{ ...good, labels: { constructor: 'x' } }])).toEqual([['linkLabel', 0, 'constructor']]);
  });
  it('leaves out empty links, so that a profile without any is the same as before there were links', () => {
    const { links: _, ...before } = content;
    for (const links of [undefined, null, 'x', {}, { website: '', additional: [] }, { additional: [{ url: '', labels: { de: '' } }, null] }]) {
      expect(JSON.stringify(readContent({ ...before, links }))).toBe(JSON.stringify(readContent(before)));
      expect(readContent({ ...before, links })).not.toHaveProperty('links');
    }
    expect(publicPartner('x', before, 1)).not.toHaveProperty('links');
    expect(isPublicPartner(publicPartner('x', before, 1))).toBe(true);
    expect(readContent({ ...content, links: { website: 'https://a.example', html: '<b>' } }).links).toEqual({ website: 'https://a.example' });
  });

  it('has one way from status to status', () => {
    expect([nextStatus('draft', 'publish'), nextStatus('active', 'publish'), nextStatus('inactive', 'publish')]).toEqual(['active', 'active', 'active']);
    expect([nextStatus('draft', 'deactivate'), nextStatus('active', 'deactivate'), nextStatus('inactive', 'deactivate')]).toEqual([null, 'inactive', null]);
  });

  it('makes a link per language whose code can be read back', async () => {
    for (const language of LANGUAGES) {
      const link = partnerLink('https://tapforwords.app', language, 'x'.repeat(40), 'boards/hospital/');
      expect(link).toBe(`https://tapforwords.app${APP_BASES[language]}boards/hospital/?partner=${'x'.repeat(40)}`);
      const { data, info } = await sharp(await QRCode.toBuffer(link, { errorCorrectionLevel: 'M', margin: 4, width: 600 })).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      expect(jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data).toBe(link);
    }
  });

  it('has every text in every language, and never one from another language', () => {
    for (const key of Object.keys(PARTNER_TEXTS.de) as (keyof typeof PARTNER_TEXTS.de)[]) {
      const all = LANGUAGES.map((l) => PARTNER_TEXTS[l][key]);
      expect(all.every((t) => t.trim().length > 0), key).toBe(true);
      // Words that two languages share.
      if (key !== 'example') expect(new Set(all).size, key).toBe(LANGUAGES.length);
    }
  });
});

describe('Partner of a visit', () => {
  afterEach(() => vi.unstubAllGlobals());
  const bruecke = publicPartner('demo-bruecke', content, 1);
  const BRUECKE = JSON.stringify({ profile: bruecke, checked: 1 });

  function visit(address: string, { stored, installed, blocked = false, before, movesOn }: { stored?: string; installed?: boolean; blocked?: boolean; before?: PartnerState; movesOn?: boolean } = {}) {
    const store = new Map([...(stored ? [[PARTNER_KEY, stored] as const] : []), ...(installed ? [[PARTNER_KEYS.installed, 'x'] as const] : [])]);
    const guard = <T>(f: () => T) => {
      if (blocked) throw new Error('blocked');
      return f();
    };
    const location = { href: `https://tapforwords.app${address}` };
    const window = { tfwPartner: before, appMovesOn: movesOn };
    vi.stubGlobal('window', window);
    vi.stubGlobal('location', location);
    vi.stubGlobal('localStorage', { getItem: (k: string) => guard(() => store.get(k) ?? null), setItem: (k: string, v: string) => guard(() => store.set(k, v)), removeItem: (k: string) => guard(() => store.delete(k)) });
    vi.stubGlobal('history', { state: 1, replaceState: (_: unknown, __: string, to: string) => (location.href = `https://tapforwords.app${to}`) });
    startPartner(PARTNER_KEYS);
    return { state: window.tfwPartner, stored: store.get(PARTNER_KEY), address: location.href.replace('https://tapforwords.app', '') };
  }

  it('asks for an unknown partner, is neutral until then, and keeps the address', () => {
    expect(visit('/de/?a=1&partner=demo-bruecke&b=2#x')).toEqual({ state: { id: null, profile: null, fixed: true, asked: 'demo-bruecke' }, stored: undefined, address: '/de/?a=1&partner=demo-bruecke&b=2#x' });
  });
  it('shows the one on the device at once, and asks nothing without a parameter', () => {
    expect(visit('/de/', { stored: BRUECKE }).state).toEqual({ id: 'demo-bruecke', profile: bruecke, fixed: false });
    expect(visit('/de/?partner=demo-bruecke', { stored: BRUECKE }).state).toEqual({ id: 'demo-bruecke', profile: bruecke, fixed: false, asked: 'demo-bruecke' });
    expect(visit('/de/').state).toEqual({ id: null, profile: null, fixed: false });
  });
  it('does not show the stored one while another link is being checked', () => {
    expect(visit('/de/?partner=demo-paroles', { stored: BRUECKE })).toMatchObject({ state: { profile: null, fixed: true, asked: 'demo-paroles' }, stored: BRUECKE });
  });
  it('forgets with partner=none', () => {
    expect(visit('/de/?partner=none', { stored: BRUECKE })).toEqual({ state: { id: null, profile: null, fixed: false }, stored: undefined, address: '/de/' });
  });
  it.each(['', 'DEMO-BRUECKE', '%3Cscript%3E', '__proto__', 'x'.repeat(41), '..%2Fkachel', 'demo-bruecke&partner=demo-paroles', 'demo-bruecke&partner=demo-bruecke'])('never asks the server for partner=%s and leaves the stored one alone', (value) => {
    const { state, stored } = visit(`/de/?partner=${value}`, { stored: BRUECKE });
    expect(state).toEqual({ id: null, profile: null, fixed: true });
    expect(stored).toBe(BRUECKE);
  });
  it.each(['demo-bruecke', '{', 'null', '{"profile":{}}'])('removes a stored entry it cannot read: %s', (stored) => {
    expect(visit('/de/', { stored })).toMatchObject({ state: { id: null, profile: null } });
  });
  it('works without storage', () => {
    expect(visit('/de/?partner=demo-bruecke', { blocked: true })).toMatchObject({ state: { asked: 'demo-bruecke', fixed: true } });
    expect(visit('/de/', { blocked: true }).state?.id).toBe(null);
  });
  it('takes the partner of the home-screen address once, so that removing it stays', () => {
    expect(visit('/de/?von=startbildschirm&partner-install=demo-bruecke').state).toMatchObject({ asked: 'demo-bruecke', install: true });
    expect(visit('/de/?von=startbildschirm&partner-install=demo-bruecke', { installed: true })).toEqual({ state: { id: null, profile: null, fixed: false }, stored: undefined, address: '/de/?von=startbildschirm' });
  });
  it('keeps the partner of the visit on the next page, waits for the language switch, and leaves a preview alone', () => {
    const before: PartnerState = { id: 'demo-bruecke', profile: bruecke, fixed: true };
    expect(visit('/de/help/', { before }).state).toBe(before);
    expect(visit('/?partner=demo-bruecke', { movesOn: true })).toMatchObject({ state: undefined, stored: undefined });
    const preview = { ...before, preview: true };
    expect(visit('/de/?partner=none', { before: preview, stored: BRUECKE })).toMatchObject({ state: preview, stored: BRUECKE });
  });
  it('is complete as a script of its own', () => {
    expect(partnerScript()).not.toMatch(/__vite|import|PARTNER_KEY/);
    expect(() => new Function(partnerScript())).not.toThrow();
  });
  it('makes links to the same page of this website only', () => {
    expect(partnerUrl('https://tapforwords.app/de/?von=desktop&utm_source=qr&utm_campaign=x', 'demo-bruecke', 'https://vorschau.test')).toBe('https://vorschau.test/de/?von=desktop&partner=demo-bruecke');
  });
  it('does not make a new device count as a known one', () => {
    for (const key of [PARTNER_KEY, PARTNER_KEYS.installed]) expect(key.startsWith('navigator-sprechhilfe-')).toBe(false);
  });
});

const folder = (name: string) => resolve(process.cwd(), name);
const built = (name: string) => existsSync(join(folder(name), 'index.html'));

describe('Partners in the builds', () => {
  it.skipIf(!built('dist-native'))('the apps for the stores have no trace of partners or of the administration', () => expect(partnersInBuild(folder('dist-native'), { any: true })).toEqual([]));
  it.skipIf(!built('dist'))('the website has no profile in it', () => expect(partnersInBuild(folder('dist'))).toEqual([]));
  it.skipIf(!built('dist'))('the website has empty, hidden places in every language, and privacy texts that hold before the first partner', () => {
    for (const language of LANGUAGES) {
      const base = join(folder('dist'), APP_BASES[language].slice(1));
      const about = readFileSync(join(base, 'help/about/index.html'), 'utf8');
      expect(about, language).toMatch(/<section id="partner"[^>]* hidden/);
      expect(about, language).toContain(PARTNER_TEXTS[language].independent);
      expect(readFileSync(join(base, 'boards/hospital/index.html'), 'utf8').match(/data-app-partner="(column|sheet|print)" hidden/g), language).toHaveLength(3);
      expect(readFileSync(join(base, 'privacy/index.html'), 'utf8'), language).toMatch(/Cloudflare[^<]*(<[^>]+>[^<]*){0,2}tfw-partner/);
    }
  });
  it.skipIf(!built('dist'))('the administration is in no sitemap and may not be indexed', () => {
    const page = readFileSync(join(folder('dist'), 'intern/partner/index.html'), 'utf8');
    expect(page).toContain('noindex');
    expect(page).not.toMatch(/stats\.msvg\.eu|<script(?![^>]*(src=|application\/json))/);
    expect(readFileSync(join(folder('dist'), 'sitemap-0.xml'), 'utf8')).not.toContain('/intern/');
  });
  it('the guard finds partners in a page and in a file name', () => {
    const dir = mkdtempSync(join(tmpdir(), 'tfw-partner-'));
    try {
      expect(partnersInBuild(dir, { any: true })).toEqual([]);
      for (const [name, text] of [['a.html', '<p data-app-partner="about">'], ['b.js', 'fetch("/api/partner/x")'], ['c.js', '"/intern/api/"'], ['d.webmanifest', '?partner-install=x']] as const) writeFileSync(join(dir, name), text);
      expect(partnersInBuild(dir)).toEqual([]);
      expect(partnersInBuild(dir, { any: true })).toHaveLength(4);
      writeFileSync(join(dir, 'demo-bruecke.svg'), '');
      expect(partnersInBuild(dir)).toHaveLength(1);
    } finally {
      rmSync(dir, { recursive: true });
    }
  });
});

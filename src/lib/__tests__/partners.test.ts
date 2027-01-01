/** Partner profiles (docs/partners/profiles.md): what a profile may hold, what an address does, and which build has which partners. */
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { APPROVED } from '../../data/partners/approved';
import { DEMO } from '../../data/partners/demo';
import { partnersInBuild } from '../../../scripts/lib/deploy-ready.mjs';
import { APP_BASES, LANGUAGES } from '../bases';
import { PARTNER_KEY, partnerScript, partnerUrl, startPartner, type PartnerState } from '../partner-context';
import { PARTNER_TEXTS } from '../partner-texts';
import { PARTNERS, partnerProblems, type PartnerProfile } from '../partners';

const LOGOS = readdirSync('src/data/partners').filter((f) => /\.(svg|png)$/.test(f));
const with_ = (change: object) => partnerProblems([{ ...DEMO[0]!, ...change } as PartnerProfile], LOGOS);

describe('Partner profiles', () => {
  it('accepts the invented ones and has no real one without Marc’s approval', () => {
    expect(partnerProblems(DEMO, LOGOS)).toEqual([]);
    expect(APPROVED).toEqual([]);
    expect(PARTNERS).toEqual([]);
  });

  it.each([
    ['unsafe id', { id: 'demo-<b>' }],
    ['reserved id', { id: 'none', status: 'active' }],
    ['invented partner without the mark', { status: 'active' }],
    ['markup in the name', { name: '<b>Brücke</b>' }],
    ['unknown language', { language: 'xx' }],
    ['unknown language of a text', { texts: { xx: {} } }],
    ['missing logo', { logo: 'missing.svg' }],
    ['logo outside the folder', { logo: '../x.svg' }],
    ['insecure website', { website: 'http://example.org' }],
    ['script as website', { website: 'javascript:alert(1)' }],
    ['insecure link', { texts: { de: { resources: [{ label: 'Mehr', url: 'http://example.org' }] } } }],
    ['too many links', { texts: { de: { resources: Array(4).fill({ label: 'Mehr', url: 'https://example.org' }) } } }],
    ['long introduction', { texts: { de: { introduction: 'x'.repeat(161) } } }],
    ['unknown board', { boards: ['garden'] }],
    ['repeated board', { boards: ['home', 'home'] }],
    ['unknown template', { template: 'severe' }],
  ])('rejects: %s', (_, change) => expect(with_(change)).not.toEqual([]));

  it('rejects an id used twice', () => expect(partnerProblems([DEMO[0]!, DEMO[0]!], LOGOS)).toEqual(['partner demo-bruecke: id used twice']));

  it('has logos without script or outside sources', () => {
    for (const file of LOGOS.filter((f) => f.endsWith('.svg'))) expect(readFileSync(join('src/data/partners', file), 'utf8'), file).not.toMatch(/<script|\son\w+=|<foreignObject|(?:href|src)=["'](?!#)|url\((?!#)/i);
  });

  it('has every text in every language, and never one from another language', () => {
    for (const key of Object.keys(PARTNER_TEXTS.de) as (keyof typeof PARTNER_TEXTS.de)[]) {
      const all = LANGUAGES.map((l) => PARTNER_TEXTS[l][key]);
      expect(all.every((t) => t.trim().length > 0), key).toBe(true);
      if (key !== 'suggestions') expect(new Set(all).size, key).toBe(LANGUAGES.length);
    }
  });
});

describe('Partner of a visit', () => {
  const IDS = ['demo-bruecke', 'demo-paroles'];
  afterEach(() => vi.unstubAllGlobals());

  function visit(address: string, { stored, blocked = false, before, movesOn }: { stored?: string; blocked?: boolean; before?: PartnerState; movesOn?: boolean } = {}) {
    const store = new Map(stored ? [[PARTNER_KEY, stored]] : []);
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
    startPartner(IDS, PARTNER_KEY);
    return { state: window.tfwPartner, stored: store.get(PARTNER_KEY), address: location.href.replace('https://tapforwords.app', '') };
  }

  it('remembers a valid partner and keeps every other parameter and the fragment', () => {
    expect(visit('/de/?a=1&partner=demo-bruecke&b=2#x')).toEqual({ state: { id: 'demo-bruecke', fixed: false }, stored: 'demo-bruecke', address: '/de/?a=1&b=2#x' });
  });
  it('takes the stored one without a parameter, and a new link replaces it', () => {
    expect(visit('/de/', { stored: 'demo-bruecke' }).state?.id).toBe('demo-bruecke');
    expect(visit('/de/?partner=demo-paroles', { stored: 'demo-bruecke' }).stored).toBe('demo-paroles');
  });
  it('forgets with partner=none', () => {
    expect(visit('/de/?partner=none', { stored: 'demo-bruecke' })).toEqual({ state: { id: null, fixed: false }, stored: undefined, address: '/de/' });
  });
  it.each(['', 'unknown', 'DEMO-BRUECKE', '%3Cscript%3E', '__proto__', 'demo-bruecke&partner=demo-paroles', 'demo-bruecke&partner=demo-bruecke'])('shows the neutral app for partner=%s and leaves the stored one alone', (value) => {
    expect(visit(`/de/?partner=${value}`, { stored: 'demo-bruecke' })).toMatchObject({ state: { id: null, fixed: true }, stored: 'demo-bruecke' });
  });
  it('removes a stored partner that no longer exists', () => {
    expect(visit('/de/', { stored: 'ended' })).toMatchObject({ state: { id: null }, stored: undefined });
  });
  it('works without storage and then keeps the parameter for the next load', () => {
    expect(visit('/de/?partner=demo-bruecke', { blocked: true })).toMatchObject({ state: { id: 'demo-bruecke', fixed: true }, address: '/de/?partner=demo-bruecke' });
    expect(visit('/de/', { blocked: true }).state?.id).toBe(null);
  });
  it('keeps the partner of the visit on the next page, and waits while the language switch loads another one', () => {
    const before = { id: 'demo-bruecke', fixed: true };
    expect(visit('/de/help/', { before }).state).toBe(before);
    expect(visit('/?partner=demo-bruecke', { movesOn: true })).toMatchObject({ state: undefined, stored: undefined });
  });
  it('is complete as a script of its own', () => {
    const script = partnerScript(IDS);
    expect(script).not.toMatch(/__vite|import|PARTNER_KEY/);
    expect(() => new Function(script)).not.toThrow();
  });
  it('makes links to the same page of this website only', () => {
    expect(partnerUrl('https://tapforwords.app/de/?von=desktop&utm_source=qr&utm_campaign=x', 'demo-bruecke', 'https://vorschau.test')).toBe('https://vorschau.test/de/?von=desktop&partner=demo-bruecke');
  });
  it('does not make a new device count as a known one', () => expect(PARTNER_KEY.startsWith('navigator-sprechhilfe-')).toBe(false));
});

const folder = (name: string) => resolve(process.cwd(), name);
const built = (name: string) => existsSync(join(folder(name), 'index.html'));

describe('Partners in the builds', () => {
  it.skipIf(!built('dist-native'))('the apps for the stores have no trace of partners', () => expect(partnersInBuild(folder('dist-native'), { any: true })).toEqual([]));
  it.skipIf(!built('dist'))('the website has no invented partner', () => expect(partnersInBuild(folder('dist'))).toEqual([]));
  it.skipIf(!built('dist') || APPROVED.length > 0)('the website has no notice, logo or style while nobody is approved', () => {
    for (const language of LANGUAGES) for (const page of ['', 'help/about/', 'boards/hospital/']) expect(readFileSync(join(folder('dist'), APP_BASES[language].slice(1), page, 'index.html'), 'utf8')).not.toMatch(/app-partner|tfw-partner/);
    expect(existsSync(join(folder('dist'), 'sprechhilfe-bilder/partner'))).toBe(false);
  });
  it.skipIf(!built('dist-preview'))('the preview has both in all languages, hidden, and stores their logos for offline use', () => {
    for (const language of LANGUAGES) {
      const base = APP_BASES[language].slice(1);
      const about = readFileSync(join(folder('dist-preview'), base, 'help/about/index.html'), 'utf8');
      for (const { id } of DEMO) {
        expect(about, `${language} ${id}`).toMatch(new RegExp(`<section id="partner-${id}"[^>]* hidden`));
        expect(readFileSync(join(folder('dist-preview'), base, 'sw.js'), 'utf8')).toContain(`/partner/${id}.svg`);
      }
      expect(about).toContain(PARTNER_TEXTS[language].demo);
      expect(about).not.toMatch(/<img[^>]* src="[^"]*\/partner\//);
    }
  });
  it('the guard finds a partner in a page and in a file name', () => {
    const dir = mkdtempSync(join(tmpdir(), 'tfw-partner-'));
    try {
      expect(partnersInBuild(dir, { any: true })).toEqual([]);
      writeFileSync(join(dir, 'a.html'), '<p data-app-partner="real">');
      expect(partnersInBuild(dir)).toEqual([]);
      expect(partnersInBuild(dir, { any: true })).toHaveLength(1);
      writeFileSync(join(dir, 'demo-bruecke.svg'), '');
      expect(partnersInBuild(dir)).toHaveLength(1);
    } finally {
      rmSync(dir, { recursive: true });
    }
  });
});

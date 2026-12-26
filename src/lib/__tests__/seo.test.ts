/** Findability, checked on the built site: what search engines may show, how the languages belong together, what the data says. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { appContent } from '../app';
import { boardsPath, boardsPrintPath } from '../board-templates';
import { LANGUAGES } from '../bases';
import { APPLICATION_ID, CREATOR_ID, WEBSITE_ID } from '../structured-data';

const ORIGIN = 'https://tapforwords.app';
const dist = resolve(process.cwd(), 'dist');
const built = existsSync(join(dist, 'index.html'));
const files = (built ? (readdirSync(dist, { recursive: true }) as string[]) : []).filter((f) => f.endsWith('index.html'));
const pages = new Map(files.map((f) => [`/${f.replace(/index\.html$/, '')}`, readFileSync(join(dist, f), 'utf8')]));
const indexable = [...pages].filter(([, html]) => !html.includes('content="noindex'));
const one = (html: string, pattern: RegExp) => {
  const found = [...html.matchAll(pattern)];
  expect(found.length, String(pattern)).toBe(1);
  return found[0]![1]!;
};
const alternates = (html: string) => new Map([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1]!, m[2]!]));
type Node = Record<string, unknown>;
const data = (html: string): Node[] => [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]!) as Node);

describe.skipIf(!built)('Findability', () => {
  it('lists exactly the pages in the sitemap that search engines may show', () => {
    const urls = readdirSync(dist).filter((f) => /^sitemap-\d+\.xml$/.test(f))
      .flatMap((f) => [...readFileSync(join(dist, f), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!));
    expect(indexable.length).toBeGreaterThan(150);
    expect(urls.sort()).toEqual(indexable.map(([path]) => ORIGIN + path).sort());
    expect(readFileSync(join(dist, 'robots.txt'), 'utf8')).toContain(`Sitemap: ${ORIGIN}/sitemap-index.xml`);
  });

  it('gives every such page its own title, description and address', () => {
    const titles: string[] = [];
    const descriptions: string[] = [];
    for (const [path, html] of indexable) {
      titles.push(one(html, /<title>([^<]+)<\/title>/g));
      descriptions.push(one(html, /<meta name="description" content="([^"]+)"/g));
      expect(one(html, /<link rel="canonical" href="([^"]+)"/g), path).toBe(ORIGIN + path);
      const image = one(html, /<meta property="og:image" content="([^"]+)"/g);
      expect(existsSync(join(dist, new URL(image).pathname)), `${path}: ${image}`).toBe(true);
    }
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });

  it('links the languages of a page with each other, only to pages that may be shown', () => {
    const shown = new Map(indexable);
    for (const [path, html] of indexable) {
      const own = alternates(html);
      expect([...own.values()], path).toContain(ORIGIN + path);
      expect(own.get('x-default'), path).toBe(own.get('en'));
      for (const [tag, href] of own) {
        const target = shown.get(href.slice(ORIGIN.length));
        expect(target, `${path} → ${tag} ${href}`).toBeDefined();
        expect(Object.fromEntries(alternates(target!)), `${href} answers ${path}`).toEqual(Object.fromEntries(own));
      }
    }
  });

  it.each(LANGUAGES)('describes one product, one website and one maker (%s)', (language) => {
    const f = appContent(language);
    for (const [path, type] of [[f.basis, 'WebPage'], [`${f.basis}about/`, 'AboutPage']] as const) {
      const [block, ...rest] = data(pages.get(path)!);
      expect(rest).toEqual([]);
      const graph = block!['@graph'] as Node[];
      const node = (id: string) => graph.find((n) => n['@id'] === id)!;
      expect(node(WEBSITE_ID)).toMatchObject({ '@type': 'WebSite', name: 'Tap for Words', url: `${ORIGIN}/` });
      const app = node(APPLICATION_ID);
      expect(app).toMatchObject({ '@type': 'WebApplication', name: 'Tap for Words', isAccessibleForFree: true, offers: { price: '0' }, creator: { '@id': CREATOR_ID } });
      // Only what the page shows: the features are listed on “About the app”.
      expect('featureList' in app).toBe(type === 'AboutPage');
      expect(app.inLanguage).toHaveLength(LANGUAGES.length);
      expect(existsSync(join(dist, new URL(app.screenshot as string).pathname))).toBe(true);
      expect(node(CREATOR_ID)['@type']).toBe('Person');
      expect(node(`${ORIGIN}${path}#page`)['@type']).toBe(type);
      // Never invented, and never a link to the other project.
      expect(JSON.stringify(block)).not.toMatch(/aggregateRating|review|Organization|MedicalWebPage|schlaganfall-navigator/i);
    }
  });

  it.each(LANGUAGES)('says where boards and aphasia card belong (%s)', (language) => {
    const f = appContent(language);
    for (const path of [boardsPath(language), `${boardsPath(language)}doctor/`, `${boardsPath(language)}print/`, f.pfade.karte]) {
      const [crumbs] = data(pages.get(path)!);
      expect(crumbs!['@type'], path).toBe('BreadcrumbList');
      const steps = crumbs!.itemListElement as Node[];
      expect(steps.map((s) => s.position)).toEqual(steps.map((_, i) => i + 1));
      expect(steps[0]!.item).toBe(ORIGIN + f.basis);
      for (const s of steps.slice(0, -1)) expect(pages.has((s.item as string).slice(ORIGIN.length)), String(s.item)).toBe(true);
    }
  });

  it.each(LANGUAGES)('leads from the start page to boards and from “About the app” to the printed ones, from both to the aphasia card (%s)', (language) => {
    const f = appContent(language);
    for (const [path, boards] of [[f.basis, boardsPath(language)], [`${f.basis}about/`, boardsPrintPath(language)]] as const) {
      for (const target of [boards, f.pfade.karte]) expect(pages.get(path)!, `${path} → ${target}`).toContain(`href="${target}"`);
    }
  });
});

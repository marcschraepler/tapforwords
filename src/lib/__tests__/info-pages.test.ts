// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { appContent, LANGUAGES } from '../app';
import { legalPaths } from '../legal';
import { MAKER, NAVIGATOR, STORY_TEXTS, storyLinks } from '../story-texts';
import { INTRO_TEXTS } from '../intro-texts';
import { siteTexts } from '../site-shell';
import { PROFESSIONAL_TEXTS } from '../professional-texts';
import { SCOPE_TEXTS } from '../scope-texts';
import { offlinePages } from '../worker';
import { versionsText } from '../version';
import { backgroundTexts, aboutAppTexts, aboutSiteTexts, STUDIES, PRACTICE, citationParts, sourceById } from '../about';

/** Information pages in the app (work orders 15.12. and 26.12.2026): “Über die App” is short, the specialist information is under „Für Fachpersonen“. */
const page = (path: string) => readFileSync(resolve(process.cwd(), `dist${path}index.html`), 'utf8');
const mainPart = (path: string) => new DOMParser().parseFromString(page(path), 'text/html').querySelector('.app-content')!;
const routesFrom = (path: string) => [...mainPart(path).querySelectorAll('.app-paths a')].map((a) => a.getAttribute('href'));

describe('Tap for Words: information pages in the app', () => {
  it.each(LANGUAGES)('shows only two paragraphs, two groups and the version under „Über“ (%s)', (language) => {
    const f = appContent(language);
    const u = aboutAppTexts(language);
    const legal = legalPaths(language);
    const info = mainPart(f.pfade.info);
    expect([...info.querySelectorAll('.app-article > p:not(.app-info-footer)')].map((p) => p.textContent)).toEqual([u.paragraph1, u.paragraph2]);
    expect(info.textContent).toContain(versionsText(language));
    expect(info.querySelectorAll('details, h2, h3, img')).toHaveLength(0);
    expect(info.querySelectorAll('.app-paths')).toHaveLength(2);
    const groups = [...info.querySelectorAll('.app-paths')].map((g) => [...g.querySelectorAll('a')]);
    expect(groups.map((g) => g.map((a) => a.getAttribute('href')))).toEqual([[f.pfade.geschichte, f.pfade.fachkraefte, f.pfade.rueckmeldung], [f.pfade.technik, legal.privacy, legal.impressum]]);
    const labels = groups.flat().map((a) => a.textContent!.trim());
    expect(labels).toEqual([STORY_TEXTS[language].title, u.nav.fachkraefte, u.nav.rueckmeldung, u.nav.technik, u.nav.datenschutzerklaerung, f.helpPage.links.impressum]);
    // Every page is called what its row says, and no row repeats the product name.
    const heading = (path: string) => new DOMParser().parseFromString(page(path), 'text/html').querySelector('h1')!.textContent!.trim();
    expect(groups.flat().map((a) => heading(a.getAttribute('href')!))).toEqual(labels);
    expect([heading(f.pfade.info), ...labels].join(' ')).not.toContain('Tap for Words');
  });

  const texts = (path: string) => [...mainPart(path).querySelectorAll('.app-article > :is(h2, p), .app-article > ul:not([role]) > li')].map((e) => {
    e.querySelectorAll('.sr-only').forEach((x) => x.remove());
    return e.textContent!.trim();
  });

  it.each(LANGUAGES)('says under „Für Fachpersonen“ what the app is and what is open, and leads to exactly two pages (%s)', (language) => {
    const f = appContent(language);
    const n = aboutAppTexts(language).nav;
    const t = PROFESSIONAL_TEXTS[language].overview;
    expect(texts(f.pfade.fachkraefte)).toEqual([t.intro, t.approach, ...t.approachList, t.foundation, t.foundationText, t.notEvaluated, t.complement]);
    expect(routesFrom(f.pfade.fachkraefte)).toEqual([f.pfade.forschung, f.pfade.kontakt]);
    expect([...mainPart(f.pfade.fachkraefte).querySelectorAll('.app-paths a')].map((a) => a.textContent!.trim())).toEqual([n.design, n.austausch]);
    expect(new Set(Object.values(n)).size).toBe(Object.values(n).length);
  });

  it.each(LANGUAGES)('shows the design decisions with one single link, to the scientific documentation (%s)', (language) => {
    const f = appContent(language);
    const t = PROFESSIONAL_TEXTS[language].design;
    expect(texts(f.pfade.forschung)).toEqual([t.intro, ...t.sections.flat(), ...t.references, t.link]);
    expect([...mainPart(f.pfade.forschung).querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([backgroundTexts(language).path]);
    // Without internet the link must not lead nowhere.
    expect(offlinePages(language)).toContain(backgroundTexts(language).path);
  });

  it.each(LANGUAGES)('keeps the former addresses and anchors alive without a redirect (%s)', (language) => {
    const f = appContent(language);
    for (const [former, now] of [[f.pfade.einsatz, f.pfade.fachkraefte], [f.pfade.grundlagen, f.pfade.forschung], [f.pfade.entstehung, f.pfade.geschichte]] as const) {
      expect(texts(former), former).toEqual(texts(now));
      expect(offlinePages(language)).toContain(former);
    }
    for (const id of ['uh-aphasia-card', 'uh-first-use', 'uh-word-finding']) for (const path of [f.pfade.forschung, f.pfade.grundlagen]) expect(mainPart(path).querySelector(`h2#${id}`), `${path}#${id}`).not.toBeNull();
  });

  it.each(LANGUAGES)('names no study, no figure and no effect on the three pages (%s)', (language) => {
    const { overview, design, exchange } = PROFESSIONAL_TEXTS[language];
    const all = [overview, design, exchange].flatMap((x) => Object.values(x).flat(2)).join(' ');
    expect(all).not.toMatch(/\d|et al/);
    expect(all).not.toMatch(/klinisch|nachweislich|wirksam|validiert|clinical|proven|effective|validated|[—–]/i);
  });

  it.each(LANGUAGES)('shows every source on the research page as one entry, word for word (%s)', (language) => {
    const plain = (s: string) => s.replace(/\s+/g, ' ').trim();
    const dok = new DOMParser().parseFromString(page(backgroundTexts(language).path), 'text/html');
    const entries = [...dok.querySelectorAll('.uh-literatur > li')];
    expect(entries.map((li) => plain([...li.querySelectorAll('p:not(:has(a))')].map((p) => p.textContent).join(' ')))).toEqual(
      [...STUDIES, ...PRACTICE].map((q) => plain(`${q.quote}${q.quelle ? ` ${q.quelle}.` : ''}`)),
    );
    expect(entries.map((li) => [...li.querySelectorAll('a')].map((a) => a.getAttribute('href')))).toEqual([...STUDIES, ...PRACTICE].map((q) => [q.href]));
    for (const li of entries) expect(li.querySelector(`[id="${li.querySelector('a')!.getAttribute('aria-describedby')}"]`)!.textContent).not.toBe('');
    for (const q of STUDIES) expect(citationParts(q.quote)[0], q.quote).toMatch(/\(\d{4}\)\.$/);
    for (const id of ['petroi2014', 'mckelvey2010', 'azevedo2023', 'knollman2022', 'kagan2001', 'worrall2011', 'thiessen2022', 'ashaAac', 'coga']) expect(sourceById(id), id).toBeDefined();
  });

  it.each(LANGUAGES)('keeps who the app suits, its limits and what is open on the research page (%s)', (language) => {
    const text = new DOMParser().parseFromString(page(backgroundTexts(language).path), 'text/html').querySelector('main, article')!.textContent!;
    const s = SCOPE_TEXTS[language];
    for (const t of [...s.fitsList, ...s.notForList, s.setUpText, s.unknownText, s.trialText, PROFESSIONAL_TEXTS[language].overview.notEvaluated]) expect(text).toContain(t);
  });

  it.each(LANGUAGES)('sets every text page in the shared editorial layout (%s)', (language) => {
    const p = appContent(language).pfade;
    const pages = [p.info, p.geschichte, p.fachkraefte, p.forschung, p.technik, p.kontakt, p.lizenzen, p.tonhilfe, p.install, p.stimmenNeu, p.wortFinden,
      p.hilfeKacheln, p.hilfeEigene, p.hilfeAnordnen, p.hilfeSchreiben, p.hilfeZeichnen, p.hilfeKarte, p.angehoerige];
    for (const path of pages) {
      expect(mainPart(path).querySelectorAll('.app-article'), path).toHaveLength(1);
      expect(mainPart(path).querySelector('.app-fieldtitle, h1'), path).toBeNull();
    }
  });

  it.each(LANGUAGES)('takes technology and origin from the shared content data (%s)', (language) => {
    const f = appContent(language);
    const u = aboutSiteTexts(language);
    const n = aboutAppTexts(language).nav;
    const legal = legalPaths(language);
    const technology = mainPart(f.pfade.technik);
    for (const text of [...u.accessShort.split(/(?<=[.。])\s*/).filter(Boolean), u.voiceNotice]) expect(technology.textContent).toContain(text);
    expect(routesFrom(f.pfade.technik)).toEqual(['https://github.com/marcschraepler/tapforwords', f.pfade.lizenzen, legal.privacy]);
    expect(technology.querySelectorAll('.app-paths a')[2]!.textContent).toContain(n.datenschutzerklaerung);
  });

  it.each(LANGUAGES)('tells idea and motivation without links in the text, and names both websites as rows (%s)', (language) => {
    const f = appContent(language);
    const t = STORY_TEXTS[language];
    const links = storyLinks(language);
    expect(texts(f.pfade.geschichte)).toEqual([t.lead, t.maker, t.idea, t.project, t.feedback, t.more]);
    const story = mainPart(f.pfade.geschichte);
    const rows = [...story.querySelectorAll('a')];
    expect(rows.map((a) => [a.getAttribute('href'), a.getAttribute('target'), a.getAttribute('hreflang') ?? language])).toEqual([links.maker, links.navigator].map((href) => [href, '_blank', links.hreflang ?? language]));
    for (const a of rows) expect(a.querySelector('.sr-only')!.textContent).toContain(f.frame.newWindow);
    expect(rows.map((a) => a.querySelector('.app-path-note')!.parentElement!.textContent)).toEqual([`${MAKER} ${t.makerNote}`, `${NAVIGATOR} ${t.navigatorNote}`]);
    expect(offlinePages(language)).toContain(f.pfade.geschichte);
  });

  it.each(LANGUAGES)('website and app say the same about the app, the project, its maker and research (%s)', (language) => {
    const p = appContent(language).pfade;
    const w = siteTexts(language).pfade;
    const n = aboutAppTexts(language).nav;
    const { design, exchange } = PROFESSIONAL_TEXTS[language];
    const website = (path: string) => {
      const article = new DOMParser().parseFromString(page(path), 'text/html').querySelector('article')!;
      article.querySelectorAll('.sr-only').forEach((x) => x.remove());
      return article;
    };
    const about = website(w.ueber);
    const professionals = website(w.forschung);
    // Only in the app: the way to the documentation, which is this very page of the website, and the heading above its form.
    const onlyApp = [...design.references, design.link, exchange.contact, exchange.privacy];
    for (const [path, site] of [[p.info, about], [p.geschichte, about], [p.technik, about], [p.fachkraefte, professionals], [p.forschung, professionals], [p.kontakt, professionals]] as const) {
      const shown = [...site.querySelectorAll('h2, h3, p, li')].map((e) => e.textContent!.trim());
      const missing = texts(path).filter((t) => !onlyApp.includes(t) && !shown.some((x) => x.includes(t)) && t !== INTRO_TEXTS[language].technology);
      expect(missing, path).toEqual([]);
    }
    expect(website(w.kontakt).textContent).toContain(exchange.privacy);
    expect(website(w.kontakt).textContent).toContain(exchange.intro);
    const links = storyLinks(language);
    expect([...about.querySelectorAll('.us-welt-hinter a')].map((x) => x.getAttribute('href'))).toEqual([links.maker, links.navigator]);
    // One name per page: heading and navigation of the website, row and title in the app.
    const header = [...new DOMParser().parseFromString(page(w.ueber), 'text/html').querySelectorAll('.app-site-nav a')].map((x) => x.textContent!.trim());
    expect(header.slice(1)).toEqual([appContent(language).helpPage.areas.info.titel, n.fachkraefte]);
    expect([about, professionals].map((x) => x.querySelector('h1')!.textContent)).toEqual(header.slice(1));
  });

  it.each(LANGUAGES)('has the whole story in every language, the maker named once, and claims no effect (%s)', (language) => {
    const t = STORY_TEXTS[language];
    expect(t.maker.split(MAKER)).toHaveLength(2);
    const all = Object.values(t).join(' ');
    expect(all).not.toMatch(/\d|[—–]|klinisch|nachweislich|wirksam|validiert|clinical|proven|effective|validated/i);
    if (language !== 'en') for (const [key, text] of Object.entries(STORY_TEXTS.en)) expect(t[key as keyof typeof t], key).not.toBe(text);
  });

  it.each(LANGUAGES)('puts the professional exchange behind „Für Fachpersonen“ and leaves it out of the feedback (%s)', (language) => {
    const f = appContent(language);
    expect(page(f.pfade.kontakt)).toContain(`href="${f.pfade.fachkraefte}" class="app-back"`);
    const t = PROFESSIONAL_TEXTS[language].exchange;
    expect(texts(f.pfade.kontakt)).toEqual([t.intro, t.interests, ...t.interestsList, ...t.perspective, t.contact, t.privacy]);
    // The notice on patient data is read before the form, not after typing.
    expect(mainPart(f.pfade.kontakt).querySelector('.app-article > p:last-of-type + div form')).not.toBeNull();
    const back = mainPart(f.pfade.rueckmeldung);
    expect(back.querySelector('form [name="art"]')).not.toBeNull();
    expect(back.querySelectorAll('input[name="art"]')).toHaveLength(3);
    expect(back.querySelector('.app-article')).toBeNull();
    expect([...back.querySelectorAll('a')].map((a) => a.getAttribute('href'))).not.toContain(f.pfade.kontakt);
  });
});

describe('Legal notice and privacy policy', () => {
  it.each(LANGUAGES)('are pages of the app like all others: same header, same layout, no new window (%s)', (language) => {
    const f = appContent(language);
    const own = ['de', 'en', 'fr'].includes(language);
    for (const path of [f.pfade.datenschutz, f.pfade.impressum]) {
      const dok = new DOMParser().parseFromString(page(path), 'text/html');
      expect(dok.querySelector('.app-back')!.getAttribute('href'), path).toBe(f.pfade.info);
      expect(dok.querySelectorAll('h1'), path).toHaveLength(1);
      expect(dok.querySelector('h1')!.textContent, path).not.toMatch(/[()]/);
      const text = dok.querySelector('.app-content > .app-article')!;
      expect(text.getAttribute('lang'), path).toBe(own ? null : 'en');
      expect(text.textContent, path).toContain('Tagwerkerstraße 32');
      expect(dok.querySelector('meta[name="robots"]')!.getAttribute('content')!.includes('noindex'), path).toBe(!own || path === f.pfade.impressum);
      if (!own) expect(text.innerHTML, path).toContain(`href="${f.pfade.rueckmeldung}"`);
    }
    for (const a of mainPart(f.pfade.info).querySelectorAll('.app-paths a')) expect(a.hasAttribute('target')).toBe(false);
  });
});

describe('_redirects', () => {
  it('has all static rules before the placeholder rules, otherwise Cloudflare does not evaluate them', () => {
    const rules = readFileSync('public/_redirects', 'utf8').split('\n').filter((z) => z && !z.startsWith('#')).map((z) => z.split(/\s+/)[0]);
    const placeholder = rules.map((q) => /\*|\/:/.test(q));
    expect(placeholder.slice(placeholder.indexOf(true)).every(Boolean)).toBe(true);
  });
});

// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { appContent, LANGUAGES } from '../app';
import { legalPaths } from '../legal';
import { MAKER, STORY_TEXTS, makerLink } from '../story-texts';
import { siteTexts } from '../site-shell';
import { PROFESSIONAL_TEXTS, notEvaluated } from '../professional-texts';
import { boardsPrintPath } from '../board-templates';
import { WEB_TEXTS } from '../web-texts';
import { SCOPE_TEXTS } from '../scope-texts';
import { offlinePages } from '../worker';
import { versionsText } from '../version';
import { backgroundTexts, aboutAppTexts, aboutSiteTexts, STUDIES, PRACTICE, citationParts, sourceById, studiesByKind } from '../about';

/** Information pages in the app (work orders 15.12. and 26.12.2026): “Über die App” is short, the specialist information is under „Für Fachpersonen“. */
const page = (path: string) => readFileSync(resolve(process.cwd(), `dist${path}index.html`), 'utf8');
const mainPart = (path: string) => new DOMParser().parseFromString(page(path), 'text/html').querySelector('.app-content')!;
const routesFrom = (path: string) => [...mainPart(path).querySelectorAll('.app-paths a')].map((a) => a.getAttribute('href'));

describe('Tap for Words: information pages in the app', () => {
  it.each(LANGUAGES)('shows only purpose, product, approach and access, two groups and the version under „Über“ (%s)', (language) => {
    const f = appContent(language);
    const u = aboutAppTexts(language);
    const legal = legalPaths(language);
    const info = mainPart(f.pfade.info);
    expect([...info.querySelectorAll('.app-article > :is(h2, p):not(.app-info-footer)')].map((p) => p.textContent)).toEqual([u.purpose, u.paragraph1, u.approach, u.paragraph2]);
    expect(info.textContent).toContain(versionsText(language));
    expect(info.querySelectorAll('details, h3, img')).toHaveLength(0);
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

  it.each(LANGUAGES)('says under „Für Fachpersonen“ what the app is for and what is open, with only existing targets (%s)', (language) => {
    const f = appContent(language);
    const n = aboutAppTexts(language).nav;
    const t = PROFESSIONAL_TEXTS[language].overview;
    expect(texts(f.pfade.fachkraefte)).toEqual([
      ...t.intro, t.use.title, ...t.use.text, t.principles.title, ...t.principles.text, ...t.principles.list, t.research.title, ...t.research.text,
      t.evaluation.title, ...t.evaluation.text, t.resources.title, ...t.resources.text, t.exchange.title, ...t.exchange.text,
    ]);
    expect(t.evaluation.text).toContain(notEvaluated(language));
    const inApp = [f.pfade.forschung, boardsPrintPath(language), f.pfade.karte, f.pfade.angehoerige, f.pfade.kontakt];
    const routes = routesFrom(f.pfade.fachkraefte) as string[];
    expect(routes).toEqual([f.pfade.forschung, backgroundTexts(language).path, ...inApp.slice(1)]);
    const labels = [...mainPart(f.pfade.fachkraefte).querySelectorAll('.app-paths a')].filter((a) => !a.hasAttribute('target')).map((a) => a.textContent!.trim());
    // Every page is called what its row says, and leads back here when it was opened here.
    const docs = inApp.map((path) => new DOMParser().parseFromString(page(path), 'text/html'));
    expect(docs.map((d) => d.querySelector('h1')!.textContent!.trim())).toEqual(labels);
    for (const [i, d] of docs.entries()) {
      const back = d.querySelector<HTMLElement>('.app-back')!;
      expect([back.getAttribute('href'), ...JSON.parse(back.dataset.appBackToo ?? '[]')], inApp[i]).toContain(f.pfade.fachkraefte);
    }
    expect(labels[0]).toBe(n.design);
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
    const { overview, design, contact } = PROFESSIONAL_TEXTS[language];
    // The two sections that deny a clinical effect have to use the word.
    const denied = [...overview.research.text.slice(2), ...overview.evaluation.text.slice(1, 3)];
    const leaves = (x: unknown): string[] => (typeof x === 'string' ? [x] : Object.values(x as object).flatMap(leaves));
    const every = leaves([overview, design, contact]);
    expect(every.join(' ')).not.toMatch(/\d|et al|[—–]/);
    const all = every.filter((t) => !denied.includes(t)).join(' ');
    expect(all).not.toMatch(/klinisch|nachweislich|wirksam|validiert|clinical|proven|effective|validated|clinique|clinic|klini|клин|临床/i);
  });

  it.each(LANGUAGES)('shows every source on the research page as one entry, word for word (%s)', (language) => {
    const plain = (s: string) => s.replace(/\s+/g, ' ').trim();
    const dok = new DOMParser().parseFromString(page(backgroundTexts(language).path), 'text/html');
    const entries = [...dok.querySelectorAll('.uh-literatur > li')];
    expect(entries.map((li) => plain([...li.querySelectorAll('p:not(:has(a))')].map((p) => p.textContent).join(' ')))).toEqual(
      [...studiesByKind().flat(), ...PRACTICE].map((q) => plain(`${q.quote}${q.quelle ? ` ${q.quelle}.` : ''}`)),
    );
    expect(entries.map((li) => [...li.querySelectorAll('a')].map((a) => a.getAttribute('href')))).toEqual([...studiesByKind().flat(), ...PRACTICE].map((q) => [q.href]));
    expect([...studiesByKind().flat()].sort((x, y) => STUDIES.indexOf(x) - STUDIES.indexOf(y))).toEqual(STUDIES);
    expect([...dok.querySelectorAll('.uh-quellen-gruppe')].map((x) => x.textContent).slice(0, 3)).toEqual([...aboutAppTexts(language).sources]);
    for (const li of entries) expect(li.querySelector(`[id="${li.querySelector('a')!.getAttribute('aria-describedby')}"]`)!.textContent).not.toBe('');
    for (const q of STUDIES) expect(citationParts(q.quote)[0], q.quote).toMatch(/\(\d{4}\)\.$/);
    for (const id of ['petroi2014', 'mckelvey2010', 'azevedo2023', 'knollman2022', 'kagan2001', 'worrall2011', 'thiessen2022', 'ashaAac', 'coga']) expect(sourceById(id), id).toBeDefined();
  });

  it.each(LANGUAGES)('keeps who the app suits, its limits and what is open on the research page (%s)', (language) => {
    const text = new DOMParser().parseFromString(page(backgroundTexts(language).path), 'text/html').querySelector('main, article')!.textContent!;
    const s = SCOPE_TEXTS[language];
    for (const t of [...s.fitsList, ...s.notForList, s.setUpText, s.unknownText, s.trialText, notEvaluated(language)]) expect(text).toContain(t);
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
    const { intro, limit, statistics, policy } = aboutAppTexts(language).technology;
    for (const text of [...intro, limit, ...WEB_TEXTS[language].ueber.daten, statistics, policy]) expect(technology.textContent).toContain(text);
    expect(routesFrom(f.pfade.technik)).toEqual(['https://github.com/marcschraepler/tapforwords', f.pfade.lizenzen, legal.privacy]);
    expect(technology.querySelectorAll('.app-paths a')[2]!.textContent).toContain(n.datenschutzerklaerung);
  });

  it.each(LANGUAGES)('tells story and purpose in four sections, then leads to the feedback and the profile of the maker (%s)', (language) => {
    const f = appContent(language);
    const t = STORY_TEXTS[language];
    const maker = makerLink(language);
    expect(texts(f.pfade.geschichte)).toEqual(t.sections.flat());
    const rows = [...mainPart(f.pfade.geschichte).querySelectorAll('a')];
    expect(rows.map((a) => [a.getAttribute('href'), a.getAttribute('target'), a.getAttribute('hreflang')])).toEqual([[f.pfade.rueckmeldung, null, null], [maker.href, '_blank', maker.hreflang ?? null]]);
    expect(rows[1]!.querySelector('.sr-only')!.textContent).toContain(f.frame.newWindow);
    expect(rows.map((a) => a.querySelector('.app-entry-inner > span')!.textContent)).toEqual([t.share, `${t.creator} ${MAKER}`]);
    expect(JSON.parse(new DOMParser().parseFromString(page(f.pfade.rueckmeldung), 'text/html').querySelector<HTMLElement>('.app-back')!.dataset.appBackToo!)).toContain(f.pfade.geschichte);
    expect(offlinePages(language)).toContain(f.pfade.geschichte);
  });

  it.each(LANGUAGES)('links the Schlaganfall Navigator nowhere in the About area, in no language (%s)', (language) => {
    const p = appContent(language).pfade;
    const w = siteTexts(language).pfade;
    for (const path of [p.info, p.geschichte, p.fachkraefte, p.forschung, p.kontakt, p.technik, p.rueckmeldung, w.ueber, w.forschung, w.kontakt]) expect(page(path), path).not.toMatch(/schlaganfall-navigator\.de|Schlaganfall[- ]Navigator/i);
  });

  it.each(LANGUAGES)('website and app say the same about the app, the project, its maker and research (%s)', (language) => {
    const p = appContent(language).pfade;
    const w = siteTexts(language).pfade;
    const n = aboutAppTexts(language).nav;
    const { design, contact } = PROFESSIONAL_TEXTS[language];
    const website = (path: string) => {
      const article = new DOMParser().parseFromString(page(path), 'text/html').querySelector('article')!;
      article.querySelectorAll('.sr-only').forEach((x) => x.remove());
      return article;
    };
    const about = website(w.ueber);
    const professionals = website(w.forschung);
    // Only in the app: the way to the documentation, which is this very page of the website, the notice above its form and what introduces the row to the privacy policy.
    const onlyApp = [...design.references, design.link, contact.privacy, n.datenschutzerklaerung, aboutAppTexts(language).technology.policy, aboutAppTexts(language).technology.intro[1]];
    for (const [path, site] of [[p.info, about], [p.geschichte, about], [p.technik, about], [p.fachkraefte, professionals], [p.forschung, professionals], [p.kontakt, professionals]] as const) {
      const shown = [...site.querySelectorAll('h2, h3, p, li')].map((e) => e.textContent!.trim());
      const missing = texts(path).filter((t) => !onlyApp.includes(t) && !shown.some((x) => x.includes(t)));
      expect(missing, path).toEqual([]);
    }
    expect(website(w.kontakt).textContent).toContain(contact.privacy);
    expect(website(w.kontakt).textContent).toContain(PROFESSIONAL_TEXTS[language].overview.exchange.text[0]);
    expect([...about.querySelectorAll('.us-welt-hinter a')].map((x) => x.getAttribute('href'))).toEqual([w.kontakt, makerLink(language).href]);
    // One name per page: heading and navigation of the website, row and title in the app.
    const header = [...new DOMParser().parseFromString(page(w.ueber), 'text/html').querySelectorAll('.app-site-nav a')].map((x) => x.textContent!.trim());
    expect(header.slice(1)).toEqual([appContent(language).helpPage.areas.info.titel, n.fachkraefte]);
    expect([about, professionals].map((x) => x.querySelector('h1')!.textContent)).toEqual(header.slice(1));
  });

  it.each(LANGUAGES)('has the whole story in every language, the maker named once, and claims no effect (%s)', (language) => {
    const t = STORY_TEXTS[language];
    expect(t.sections.flat().join(' ').split(MAKER)).toHaveLength(2);
    const flat = [t.title, ...t.sections.flat(), t.share, t.creator];
    expect(flat.join(' ')).not.toMatch(/\d|[—–]|klinisch|nachweislich|wirksam|validiert|clinical|proven|effective|validated/i);
    const en = STORY_TEXTS.en;
    if (language !== 'en') for (const [i, text] of [en.title, ...en.sections.flat(), en.share, en.creator].entries()) expect(flat[i], text).not.toBe(text);
  });

  it.each(LANGUAGES)('puts the professional exchange behind „Für Fachpersonen“ and leaves it out of the feedback (%s)', (language) => {
    const f = appContent(language);
    expect(page(f.pfade.kontakt)).toContain(`href="${f.pfade.fachkraefte}" class="app-back"`);
    const t = PROFESSIONAL_TEXTS[language].contact;
    expect(texts(f.pfade.kontakt)).toEqual([t.topics, ...t.topicsList, t.privacy]);
    // The notice on patient data is read before the form, not after typing.
    expect(mainPart(f.pfade.kontakt).querySelector('.app-article > p:last-of-type + div form')).not.toBeNull();
    const back = mainPart(f.pfade.rueckmeldung);
    expect(back.querySelector('form [name="art"]')).not.toBeNull();
    expect(back.querySelectorAll('input[name="art"]')).toHaveLength(3);
    expect(back.querySelector('.app-article')).toBeNull();
    expect([...back.querySelectorAll('.app-intro')].map((x) => x.textContent)).toEqual([...aboutAppTexts(language).feedback]);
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

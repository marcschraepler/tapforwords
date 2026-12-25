// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { appContent, LANGUAGES } from '../app';
import { legalPaths } from '../legal';
import { SETTINGS_TEXTS } from '../settings-texts';
import { versionsText } from '../version';
import { backgroundTexts, aboutAppTexts, aboutSiteTexts, STUDIES, PRACTICE, citationParts, sourceById } from '../about';

/** Information pages in the app (work order 15.12.2026): „Über Tap for Words“ is short, the specialist information is under „Für Fachpersonen“. */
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
    expect(routesFrom(f.pfade.info)).toEqual([f.pfade.rueckmeldung, f.pfade.geschichte, f.pfade.fachkraefte, legal.privacy, legal.impressum]);
    expect([...info.querySelectorAll('.app-paths a')].map((a) => a.textContent!.trim()).slice(0, 3)).toEqual([u.nav.rueckmeldung, u.nav.geschichte, u.nav.fachkraefte]);
  });

  it.each(LANGUAGES)('shows one sentence and exactly six rows under „Für Fachpersonen“ (%s)', (language) => {
    const f = appContent(language);
    const n = aboutAppTexts(language).nav;
    const professional = mainPart(f.pfade.fachkraefte);
    expect(routesFrom(f.pfade.fachkraefte)).toEqual([f.pfade.grundlagen, f.pfade.forschung, f.pfade.einsatz, f.pfade.technik, f.pfade.entstehung, f.pfade.kontakt]);
    expect([...professional.querySelectorAll('.app-paths a')].map((a) => a.textContent!.trim())).toEqual([n.grundlagen, n.prinzipien, n.einsatz, n.technik, n.entstehung, n.austausch]);
    expect([...professional.querySelectorAll('p:not(.einschub)')].map((p) => p.textContent)).toEqual([SETTINGS_TEXTS[language].professionalsIntro]);
    expect(professional.querySelectorAll('h2, details, button')).toHaveLength(0);
    expect(new Set(Object.values(n)).size).toBe(Object.values(n).length);
  });

  it.each(LANGUAGES)('lists „Wissenschaftliche Grundlagen“ in a fixed order with all sources (%s)', (language) => {
    const f = appContent(language);
    const h = backgroundTexts(language);
    const principles = mainPart(f.pfade.grundlagen);
    const text = principles.textContent!;
    const sequence = [h.introShort, h.evaluationNotice, h.sourcesStudies, h.sourcesPractice];
    expect(sequence.map((t) => text.indexOf(t)).every((i, k, a) => i >= 0 && (k === 0 || i > a[k - 1]!))).toBe(true);
    expect(principles.querySelector('.app-article-note')!.textContent).toBe(h.evaluationNotice);
    expect(principles.querySelectorAll('details')).toHaveLength(0);
    const links = [...principles.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    for (const q of [...STUDIES, ...PRACTICE]) expect(links, q.quote).toContain(q.href);
  });

  it.each(LANGUAGES)('shows every source as one entry, word for word (%s)', (language) => {
    const plain = (s: string) => s.replace(/\s+/g, ' ').trim();
    const entries = [...mainPart(appContent(language).pfade.grundlagen).querySelectorAll('.uh-literatur > li')];
    expect(entries.map((li) => plain([...li.querySelectorAll('p:not(.app-article-link)')].map((p) => p.textContent).join(' ')))).toEqual(
      [...STUDIES, ...PRACTICE].map((q) => plain(`${q.quote}${q.quelle ? ` ${q.quelle}.` : ''}`)),
    );
    expect(entries.map((li) => [...li.querySelectorAll('a')].map((a) => a.getAttribute('href')))).toEqual([...STUDIES, ...PRACTICE].map((q) => [q.href]));
    for (const li of entries) expect(li.querySelector(`[id="${li.querySelector('a')!.getAttribute('aria-describedby')}"]`)!.textContent).not.toBe('');
    for (const q of STUDIES) expect(citationParts(q.quote)[0], q.quote).toMatch(/\(\d{4}\)\.$/);
  });

  it.each(LANGUAGES)('sets every text page in the shared editorial layout (%s)', (language) => {
    const p = appContent(language).pfade;
    const pages = [p.info, p.geschichte, p.fachkraefte, p.grundlagen, p.forschung, p.einsatz, p.technik, p.entstehung, p.kontakt, p.lizenzen, p.tonhilfe, p.install, p.stimmenNeu, p.wortFinden,
      p.hilfeKacheln, p.hilfeEigene, p.hilfeAnordnen, p.hilfeSchreiben, p.hilfeZeichnen, p.hilfeKarte, p.angehoerige];
    for (const path of pages) {
      expect(mainPart(path).querySelectorAll('.app-article'), path).toHaveLength(1);
      expect(mainPart(path).querySelector('.app-fieldtitle, h1'), path).toBeNull();
    }
  });

  it.each(LANGUAGES)('shows all principles with text and evidence under „Gestaltungsprinzipien“ (%s)', (language) => {
    const f = appContent(language);
    const h = backgroundTexts(language);
    const page = mainPart(f.pfade.forschung);
    expect(h.prinzipien).toHaveLength(8);
    expect(aboutSiteTexts(language).functions).toHaveLength(5);
    expect(page.querySelectorAll('details, .app-disclosure')).toHaveLength(0);
    expect(page.querySelectorAll('section')).toHaveLength(h.prinzipien.length);
    for (const p of h.prinzipien) {
      for (const text of [p.area, p.titel, ...p.text]) expect(page.textContent).toContain(text);
      if (p.id) expect(page.querySelector(`section#${p.id}`), p.id).not.toBeNull();
    }
    const links = [...page.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    for (const id of h.prinzipien.flatMap((p) => p.evidence)) expect(links, id).toContain(sourceById(id)!.href);
  });

  it.each(LANGUAGES)('takes use, technology and origin from the shared content data (%s)', (language) => {
    const f = appContent(language);
    const u = aboutSiteTexts(language);
    const n = aboutAppTexts(language).nav;
    const legal = legalPaths(language);
    const usage = [...mainPart(f.pfade.einsatz).querySelectorAll('p:not(.einschub)')].map((p) => p.textContent).join(' ');
    expect(usage).toContain(u.purposeText);
    const technology = mainPart(f.pfade.technik);
    for (const text of [...u.accessShort.split(/(?<=[.。])\s*/).filter(Boolean), u.voiceNotice]) expect(technology.textContent).toContain(text);
    expect(routesFrom(f.pfade.technik)).toEqual(['https://github.com/marcschraepler/tapforwords', f.pfade.lizenzen, legal.privacy]);
    expect(technology.querySelectorAll('.app-paths a')[2]!.textContent).toContain(n.datenschutzerklaerung);
    const origins = mainPart(f.pfade.entstehung);
    origins.querySelectorAll('.sr-only').forEach((e) => e.remove());
    expect(origins.textContent).toContain(u.originsText);
    expect([...origins.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toContain(u.navigatorPath);
  });

  it.each(LANGUAGES)('puts the professional exchange behind „Für Fachpersonen“ and leaves it out of the feedback (%s)', (language) => {
    const f = appContent(language);
    expect(page(f.pfade.kontakt)).toContain(`href="${f.pfade.fachkraefte}" class="app-back"`);
    expect(mainPart(f.pfade.kontakt).querySelector('form')).not.toBeNull();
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

describe('Design principles: name only what the app offers', () => {
  it.each(Object.entries({
    de: 'Jede Kachel lässt sich dort bearbeiten, wo sie groß erscheint.',
    en: 'Each tile can be edited where it is shown large.',
    fr: 'Chaque case se modifie là où elle s’affiche en grand.',
    it: 'Ogni casella si modifica dove appare in grande.',
    sv: 'Varje ruta kan redigeras där den visas stort.',
    es: 'Cada casilla se edita donde aparece en grande.',
    pt: 'Cada bloco pode ser editado onde aparece em tamanho grande.',
    nl: 'Elke tegel is te bewerken waar hij groot verschijnt.',
    pl: 'Każdy kafelek można edytować tam, gdzie wyświetla się w powiększeniu.',
  }))('%s: editing in the large display', (language, sentence) => {
    const principle = backgroundTexts(language as Parameters<typeof backgroundTexts>[0]).prinzipien.find((p) => p.evidence.includes('ireadmore2022'))!;
    expect(principle.text[1]).toBe(sentence);
  });
});

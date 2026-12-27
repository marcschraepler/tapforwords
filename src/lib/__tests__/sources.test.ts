// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '../app';
import { WEB_TEXTS } from '../web-texts';
import { ICON_LABEL_SHARES, PICTURE_STUDIES, STUDY_TEXTS } from '../study-texts';
import { DESIGN_EVIDENCE, PRACTICE, sourceById, STUDIES, wordSearchNote } from '../about';
import { PROFESSIONAL_TEXTS } from '../professional-texts';

const page = (path: string) => readFileSync(resolve(process.cwd(), `dist${path}index.html`), 'utf8');
const backgroundPath = (language: string) => (language === 'en' ? '/background/' : `/${language}/background/`);

describe('Quellenverzeichnis', () => {
  it('lists identifiers and addresses only once', () => {
    const ids = [...STUDIES, ...PRACTICE].flatMap((q) => (q.id ? [q.id] : []));
    expect(new Set(ids).size).toBe(ids.length);
    const hrefs = [...STUDIES, ...PRACTICE].map((q) => q.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it('finds the new sources under studies and practice, but not the internal pilot study', () => {
    expect(sourceById('petroi2014')?.href).toContain('24575783');
    expect(sourceById('russo2017')?.href).toContain('28446056');
    expect(sourceById('ashaAac')?.href).toBe('https://www.asha.org/practice-portal/professional-issues/augmentative-and-alternative-communication/');
    expect(sourceById('nakkawita2023')).toBeUndefined();
    expect(STUDIES.some((q) => /big cactus/i.test(q.quote))).toBe(false);
  });

  it('backs every design decision and the word search only with findable sources', () => {
    expect(DESIGN_EVIDENCE).toHaveLength(PROFESSIONAL_TEXTS.de.design.sections.length);
    for (const id of [...DESIGN_EVIDENCE.flat(), ...wordSearchNote('de').evidence]) expect(sourceById(id), id).toBeDefined();
  });

  it('keeps the sources with the decision they support', () => {
    const [choices, personal, ways, access, partners] = DESIGN_EVIDENCE;
    expect(choices).toEqual(expect.arrayContaining(['petroi2014', 'gomez2023', 'rose2011']));
    expect(personal).toEqual(['mckelvey2010', 'light2019', 'azevedo2023', 'worrall2011', 'ireadmore2022', 'ashaAac']);
    expect(ways).toEqual(['ashaAac', 'sacchett1999', 'brown2019', 'hux2020', 'knollman2022']);
    expect(access).toEqual(expect.arrayContaining(['liu2021', 'wildenbos2018']));
    expect(partners).toEqual(['kagan2001', 'simmons2010', 'simmons2016']);
  });
});

describe('Statements on research and effect', () => {
  const LOCK: Record<'de' | 'en', RegExp> = {
    de: /klinisch|nachweislich|bewiesen|wirksam|zertifiziert|validiert|Gütesiegel|besser als/i,
    en: /clinically|proven|proves|effective|certified|validated|superior|better than/i,
  };
  it.each(['de', 'en'] as const)('promises no effect in the changed texts (%s)', (language) => {
    const w = WEB_TEXTS[language];
    const word = wordSearchNote(language);
    const texts = [
      ...w.ueber.eintraege.flat(),
      ...w.ueber.daten,
      STUDY_TEXTS[language].heading, STUDY_TEXTS[language].intro,
      ...STUDY_TEXTS[language].studies.flatMap((s) => [s.result, s.use]),
      word.title, ...word.text,
    ];
    for (const t of texts) expect(t, t).not.toMatch(LOCK[language]);
  });

  it.each(LANGUAGES)('shows every picture study with people, limits and source, and the chart with its caveat beside it (%s)', (language) => {
    const t = STUDY_TEXTS[language];
    const dok = new DOMParser().parseFromString(page(backgroundPath(language)), 'text/html');
    const cards = [...dok.querySelectorAll('[data-study]')];
    expect(cards.map((c) => c.getAttribute('data-study'))).toEqual([...PICTURE_STUDIES]);
    // The numbers of participants are the same in every language.
    const people = [['33', '33', '128'], ['8'], ['4'], ['21'], ['65', '18', '18']];
    for (const [i, card] of cards.entries()) {
      const s = t.studies[i]!;
      for (const text of [s.people, s.result, s.limit, s.use]) expect(card.textContent).toContain(text);
      expect((s.people.match(/\d+/g) ?? []).sort(), `${language} ${i}`).toEqual([...people[i]!].sort());
      expect(card.querySelector('a')!.getAttribute('href')).toBe(sourceById(PICTURE_STUDIES[i]!)!.href);
    }
    const chart = dok.querySelector('figure[data-study-chart]')!;
    for (const share of ICON_LABEL_SHARES) expect(chart.textContent).toContain(`${share} %`);
    expect(chart.querySelector('figcaption')!.textContent).toContain(t.chartNote);
    expect(dok.body.textContent).toContain(t.open);
  });
});

describe('Website: Forschungsseite', () => {
  it.each(LANGUAGES)('shows every design decision with its sources, in the order of the app (%s)', (language) => {
    const dok = new DOMParser().parseFromString(page(backgroundPath(language)), 'text/html');
    const word = wordSearchNote(language);
    const expected = [...PROFESSIONAL_TEXTS[language].design.sections.map(([title, text], i) => ({ title, text: [text], evidence: [...DESIGN_EVIDENCE[i]!] as string[] })), word];
    expect([...dok.querySelectorAll('.uh-prinzip')].map((li) => ({
      title: li.querySelector('.uh-prinzip-titel')!.textContent,
      text: [...li.querySelectorAll('.uh-prinzip-text')].map((p) => p.textContent),
      evidence: [...li.querySelectorAll('.uh-prinzip-belege a')].map((a) => a.getAttribute('href')),
    }))).toEqual(expected.map((e) => ({ ...e, evidence: e.evidence.map((id) => sourceById(id)!.href) })));
    expect(dok.querySelectorAll('.uh-prinzip > svg')).toHaveLength(expected.length);
  });

  it.each(LANGUAGES)('keeps evidence, studies, guidelines and sources in the page, each in its section (%s)', (language) => {
    const dok = new DOMParser().parseFromString(page(backgroundPath(language)), 'text/html');
    const inside = (id: string, selector: string) => dok.querySelectorAll(`details#${id} ${selector}`).length;
    expect(inside('uh-design', '.uh-prinzip')).toBe(DESIGN_EVIDENCE.length + 1);
    expect(inside('uh-studien', '[data-study]')).toBe(PICTURE_STUDIES.length);
    expect(inside('uh-studien', 'figure[data-study-chart]')).toBe(1);
    expect(inside('uh-leitlinien', '.uh-leitlinien a')).toBe(3);
    expect(inside('uh-quellen', '.uh-literatur > li')).toBe(STUDIES.length + PRACTICE.length);
    for (const id of ['uh-first-use', 'uh-aphasia-card', 'uh-word-finding']) expect(inside('uh-design', `#${id}`), id).toBe(1);
  });
});

it('no principle cites a study that speaks against it (Urbano 2020: older adults did worse with flat design)', () => {
  expect(readFileSync('src/lib/about.ts', 'utf8')).not.toMatch(/urbano/i);
});

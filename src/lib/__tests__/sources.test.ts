// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '../app';
import { WEB_TEXTS } from '../web-texts';
import { ICON_LABEL_SHARES, PICTURE_STUDIES, STUDY_TEXTS } from '../study-texts';
import { backgroundTexts, PRACTICE, sourceById, STUDIES } from '../about';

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

  it.each(LANGUAGES)('backs every principle only with findable sources (%s)', (language) => {
    for (const p of backgroundTexts(language).prinzipien) {
      for (const id of p.evidence) expect(sourceById(id), `${language} ${p.titel} ${id}`).toBeDefined();
    }
  });

  it.each(LANGUAGES)('bases principles 1, 3 and 4 on the new sources (%s)', (language) => {
    const [p1, , p3, p4] = backgroundTexts(language).prinzipien;
    expect(p1!.evidence).toEqual(['petroi2014', 'gomez2023', 'rose2011']);
    expect(p3!.evidence).toEqual(['ashaAac', 'sacchett1999', 'brown2019', 'hux2020', 'knollman2022']);
    expect(p4!.evidence).toEqual(['mckelvey2010', 'light2019', 'azevedo2023', 'worrall2011', 'ireadmore2022', 'ashaAac']);
  });

  it('gives principles 3 and 4 new, distinct titles in every language', () => {
    const alt = ['Sehen, hören und zeigen', 'See, hear and show', 'Eigene Sätze und Bilder', 'Own phrases and pictures'];
    for (const language of LANGUAGES) {
      const title = backgroundTexts(language).prinzipien.map((p) => p.titel);
      expect(new Set(title).size).toBe(title.length);
      for (const a of alt) expect(title).not.toContain(a);
    }
  });
});

describe('Statements on research and effect', () => {
  const LOCK: Record<'de' | 'en', RegExp> = {
    de: /klinisch|nachweislich|bewiesen|wirksam|zertifiziert|validiert|Gütesiegel|besser als/i,
    en: /clinically|proven|proves|effective|certified|validated|superior|better than/i,
  };
  it.each(['de', 'en'] as const)('promises no effect in the changed texts (%s)', (language) => {
    const w = WEB_TEXTS[language];
    const h = backgroundTexts(language);
    const texts = [
      ...w.forschung.kurz.flat(),
      ...w.ueber.eintraege.flat(),
      ...w.ueber.daten,
      STUDY_TEXTS[language].columnText, STUDY_TEXTS[language].heading, STUDY_TEXTS[language].intro,
      ...STUDY_TEXTS[language].studies.flatMap((s) => [s.result, s.use]),
      ...h.prinzipien.flatMap((p) => [p.titel, ...p.text]),
    ];
    for (const t of texts) expect(t, t).not.toMatch(LOCK[language]);
  });

  it.each(LANGUAGES)('shows every picture study with people, limits and source, and the chart with its caveat beside it (%s)', (language) => {
    const t = STUDY_TEXTS[language];
    expect(t.columnText).not.toMatch(/\d/);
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
  it('has symbols for all seven principles', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/components/app/Background.astro'), 'utf8');
    const list = /const symbols = \[([^\]]*)\]/.exec(source)![1]!;
    expect((list.match(/'ph:/g) ?? []).length).toBeGreaterThanOrEqual(7);
  });

  it.each(LANGUAGES)('shows title and short text per principle in this order (%s)', (language) => {
    const text = new DOMParser().parseFromString(page(backgroundPath(language)), 'text/html').querySelector('main')!.textContent!.replace(/\s+/g, ' ');
    const h = backgroundTexts(language);
    const short = WEB_TEXTS[language].forschung.kurz;
    let from = 0;
    for (let i = 0; i < 4; i++) {
      const t = text.indexOf(h.prinzipien[i]!.titel.replace(/\u00ad/g, ''), from);
      expect(t, `${language} title ${i}`).toBeGreaterThanOrEqual(from);
      const k = text.indexOf(short[i]!.join(' ').replace(/\s+/g, ' '), t);
      expect(k, `${language} short text ${i}`).toBeGreaterThan(t);
      from = k;
    }
  });
});

it('no principle cites a study that speaks against it (Urbano 2020: older adults did worse with flat design)', () => {
  expect(readFileSync('src/lib/about.ts', 'utf8')).not.toMatch(/urbano/i);
});

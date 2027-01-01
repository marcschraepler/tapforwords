/** The languages compared with each other, and the export of all texts for reviewers (`npm run partners`). */
import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { aboutAppTexts, backgroundTexts } from '../about';
import { appContent, LANGUAGES, type Language } from '../app';
import { APPEARANCE_TEXTS } from '../appearance-texts';
import { BOARD_TEXTS } from '../board-texts';
import { DATA_TEXTS } from '../data-texts';
import { DRAW_TEXTS } from '../draw-texts';
import { helpTexts } from '../help-texts';
import { DICTATION_TEXTS } from '../dictation-texts';
import { RECORDING_TEXTS } from '../recording-texts';
import { PARTNER_TEXTS } from '../partner-texts';
import { PROFESSIONAL_TEXTS } from '../professional-texts';
import { SCOPE_TEXTS } from '../scope-texts';
import { STUDY_TEXTS } from '../study-texts';
import { de } from '../texts/de';
import { en } from '../texts/en';
import { es } from '../texts/es';
import { fr } from '../texts/fr';
import { it as italian } from '../texts/it';
import { nl } from '../texts/nl';
import { pl } from '../texts/pl';
import { pt } from '../texts/pt';
import { ru } from '../texts/ru';
import { sv } from '../texts/sv';
import { tr } from '../texts/tr';
import { uk } from '../texts/uk';
import { zh } from '../texts/zh';
import { TILE_SHARE_TEXTS } from '../tile-share-texts';
import { WEB_TEXTS } from '../web-texts';

const APP_TEXTS: Record<Language, unknown> = { de, en, es, fr, it: italian, nl, pl, pt, ru, sv, tr, uk, zh };

interface Row { part: string; id: string; context: string; text: string }

function strings(value: unknown, path: string): [string, string][] {
  if (typeof value === 'string') return value.trim() ? [[path, value.replace(/\u00ad/g, '')]] : [];
  if (Array.isArray(value)) return value.flatMap((v, i) => strings(v, `${path}.${i + 1}`));
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => strings(v, path ? `${path}.${k}` : k));
  return [];
}

const phrases = (language: Language) => appContent(language).library.phrases;
const PARTS: [part: string, context: string, texts: (language: Language) => unknown][] = [
  ['2 App', 'buttons, notices and pages of the app', (l) => APP_TEXTS[l]],
  ['2 App', 'situation boards', (l) => BOARD_TEXTS[l]],
  ['2 App', 'My data', (l) => DATA_TEXTS[l]],
  ['2 App', 'passing on tiles', (l) => TILE_SHARE_TEXTS[l]],
  ['2 App', 'own recordings', (l) => RECORDING_TEXTS[l]],
  ['2 App', 'dictation', (l) => DICTATION_TEXTS[l]],
  ['2 App', 'drawing', (l) => DRAW_TEXTS[l]],
  ['2 App', 'light and dark', (l) => APPEARANCE_TEXTS[l]],
  ['3 Help', 'help pages', helpTexts],
  ['4 Website', 'use and limits', (l) => SCOPE_TEXTS[l]],
  ['4 Website', 'About and Research pages', (l) => WEB_TEXTS[l]],
  ['4 Website', 'research and limits', backgroundTexts],
  ['4 Website', 'studies on pictures', (l) => STUDY_TEXTS[l]],
  ['4 Website', 'short texts for professionals', aboutAppTexts],
  ['3 Help', 'pages for professionals', (l) => PROFESSIONAL_TEXTS[l]],
  ['2 App', 'notice of an organisation that passes on the app', (l) => PARTNER_TEXTS[l]],
];
const NAMES = ['texts', 'boards', 'data', 'share', 'recording', 'dictation', 'draw', 'appearance', 'help', 'scope', 'web', 'background', 'studies', 'about', 'professional', 'partner'];
/** Addresses and source keys, nothing to translate. */
const TECHNICAL = /(^|\.)(path|id|evidence(\.\d+)?)$/;

function rows(language: Language): Row[] {
  const categories = new Map(appContent('en').library.categories.map((c) => [c.id, c.titel]));
  return [
    ...phrases(language).flatMap((p) => {
      const context = `${p.categories.map((c) => categories.get(c)).join(', ')}${p.defaultOnStartPage ? ' (on the first board)' : ''}`;
      return [
        { part: '1 Phrases', id: `phrase.${p.id}.tile`, context: `word on the tile: ${context}`, text: p.wort.replace(/\u00ad/g, '') },
        { part: '1 Phrases', id: `phrase.${p.id}.spoken`, context: `spoken sentence: ${context}`, text: p.text },
      ];
    }),
    ...PARTS.flatMap(([part, context, texts], i) => strings(texts(language), NAMES[i]!).filter(([id]) => !TECHNICAL.test(id)).map(([id, text]) => ({ part, id, context, text }))),
  ];
}

it('exports the texts for reviewers', () => {
  const target = process.env.LANGUAGE_REVIEW;
  const all = Object.fromEntries(LANGUAGES.map((l) => [l, rows(l)]));
  if (target) writeFileSync(target, JSON.stringify(all));
  const ids = all.en!.map((r) => r.id);
  expect(new Set(ids).size).toBe(ids.length);
});

it.each(['en', 'de', 'fr'])('states the current figures in the pack for partners (%s)', (language) => {
  const text = readFileSync(`docs/partners/${language}.md`, 'utf8');
  expect(text).toContain(`| ${phrases('en').length} `);
  expect(text).toMatch(new RegExp(`\\| ${LANGUAGES.length} ?:`));
  expect(text).not.toMatch(/\{\w+\}/);
});

describe.each(LANGUAGES)('Languages compared (%s)', (language) => {
  const own = phrases(language);
  const english = phrases('en');

  it('has the same phrases in the same order, none twice and none left in English', () => {
    expect(own.map((p) => p.id)).toEqual(english.map((p) => p.id));
    expect(new Set(own.map((p) => p.text)).size).toBe(own.length);
    if (language !== 'en') expect(own.filter((p, i) => p.text === english[i]!.text).map((p) => p.id)).toEqual([]);
  });

  it('asks where English asks', () => {
    const asks = (t: string) => /[?？]\s*$/.test(t);
    expect(own.filter((p, i) => asks(p.text) !== asks(english[i]!.text)).map((p) => `${p.id}: ${p.text}`)).toEqual([]);
  });

  it('writes its phrases in its own script', () => {
    const foreign = { uk: /[A-Za-zыэъё]/i, ru: /[A-Za-zіїєґ]/i, zh: /[A-Za-zÀ-ÿА-я]/ }[language as string] ?? /[\u0400-\u04ff\u4e00-\u9fff]/;
    expect(own.filter((p) => foreign.test(p.wort + p.text)).map((p) => `${p.id}: ${p.wort} | ${p.text}`)).toEqual([]);
  });

  it('stays short enough for a tile and for the large view', () => {
    expect(own.filter((p) => p.wort.replace(/\u00ad/g, '').length > 30 || p.text.length > 80).map((p) => `${p.id}: ${p.text}`)).toEqual([]);
  });

  it('leaves no placeholder of the help unfilled', () => {
    expect(strings(helpTexts(language), '').filter(([, t]) => /\{\w+\}/.test(t))).toEqual([]);
  });
});

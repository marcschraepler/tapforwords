// @vitest-environment jsdom
/** Product glossary (AGENTS.md): one concept, one name, one symbol, in every language. If a name changes on purpose, it changes everywhere. */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import icons from '@iconify-json/ph/icons.json';
import { appContent } from '../app';
import { LANGUAGES } from '../bases';
import { boardsPath, boardsPrintPath } from '../board-templates';
import { BOARD_TEXTS } from '../board-texts';
import { helpTexts } from '../help-texts';
import { NAV_ICONS, TERMS } from '../terms';
import { TOPIC_TEXTS } from '../topic-texts';
import { workerSource } from '../worker';

const dist = resolve(__dirname, '../../../dist');
const read = (path: string) => new DOMParser().parseFromString(readFileSync(join(dist, path, 'index.html'), 'utf8'), 'text/html');
const text = (e: Element | null | undefined) => e?.textContent?.trim();
const shape = (name: string) => / d="([^"]+)"/.exec((icons.icons as Record<string, { body: string }>)[name.replace('ph:', '')]!.body)![1]!;
/** astro-icon repeats an icon as <use>; the first one on the page carries the drawing. */
const drawing = (d: Document, inside: Element) => {
  const use = inside.querySelector('svg use');
  const source = use ? d.getElementById(use.getAttribute('href')!.slice(1))! : inside.querySelector('svg')!;
  return source.querySelector('path')!.getAttribute('d');
};

/** Names given up on 30.12.2026. */
const RETIRED: Record<(typeof LANGUAGES)[number], RegExp> = {
  de: /Mehr Wörter|Meine Kacheln|Meine Tafel|Themenbereich|Kommunikationsset|Auf Startseite/,
  en: /More words|My tiles|My start page|Print my board|[Cc]ommunication set/,
  fr: /Plus de mots|Mes cases|Ma page d’accueil|Imprimer mon tableau/,
  it: /Altre parole|Le mie caselle|Stampa la mia tavola/,
  sv: /Fler ord|Mina rutor|Skriv ut min tavla/,
  es: /Más palabras|Mis casillas|Imprimir mi tablero/,
  pt: /Mais palavras|Meus blocos|Imprimir minha prancha/,
  nl: /Meer woorden|Mijn tegels|Mijn bord printen/,
  pl: /Więcej słów|Moje kafelki|Wydrukuj moją tablicę/,
  tr: /Daha fazla kelime|Kutucuklarım|Panomu yazdır/,
  uk: /Більше слів|Мої плитки|Надрукувати мою дошку/,
  ru: /Больше слов|Мои плитки|Распечатать мою доску/,
  zh: /更多词|我的图卡|打印我的沟通板/,
};

it('keeps the approved German and English names', () => {
  expect(TERMS.de).toEqual({ home: 'Startseite', myHome: 'Meine Startseite', printHome: 'Startseite drucken', topics: 'Themen', myTopics: 'Meine Themen' });
  expect([TERMS.en.home, TERMS.en.topics, TERMS.fr.home, TERMS.fr.topics]).toEqual(['Home', 'Topics', 'Accueil', 'Thèmes']);
  expect(TOPIC_TEXTS.de.show).toBe('Anzeigen');
});

it('has one symbol per destination', () => {
  expect(NAV_ICONS).toEqual({ home: 'ph:squares-four-bold', topics: 'ph:list-bullets-bold', card: 'ph:identification-card-bold' });
});

it('draws the app shortcut of the topics from the same symbol', () => {
  expect(readFileSync(resolve(__dirname, '../../../scripts/generate-og.mjs'), 'utf8')).toContain(`tafeln: '${shape(NAV_ICONS.topics)}'`);
});

describe.skipIf(!existsSync(dist)).each(LANGUAGES)('Names and symbols in the build (%s)', (language) => {
  const f = appContent(language);
  const t = TERMS[language];
  const settings = () => read(f.pfade.hilfe);
  const entry = (d: Document, href: string) => d.querySelector(`.app-paths a[href="${href}"]`)!;

  it('gives every concept its own name', () => {
    expect(new Set(Object.values(t)).size).toBe(5);
    expect(Object.values(BOARD_TEXTS[language].names).flatMap((n) => [n.name, n.short])).not.toContain(t.home);
  });

  it('calls the topics the same on the home page, on their page and in the settings', () => {
    const link = read(f.pfade.tafel).querySelector('[data-app-boards-link]')!;
    expect([text(link), link.getAttribute('aria-label')]).toEqual([t.topics, null]);
    expect(text(read(boardsPath(language)).querySelector('.app-bar h1'))).toBe(t.topics);
    expect(text(entry(settings(), f.pfade.themen))).toBe(t.myTopics);
    expect(text(read(f.pfade.themen).querySelector('.app-bar h1'))).toBe(t.myTopics);
  });

  it('calls the home page the same in the settings, in its editor and for printing', () => {
    expect(text(entry(settings(), `${f.pfade.tafel}#kacheln-anordnen`))).toBe(t.myHome);
    expect(read(f.pfade.tafel).querySelector('[data-app-arrange]')!.getAttribute('data-title')).toBe(t.myHome);
    expect(text(read(boardsPrintPath(language)).querySelector('.app-boards-print-mine a'))).toBe(t.printHome);
    expect(text(read(f.pfade.tafelDrucken).querySelector('.app-bar h1'))).toBe(t.printHome);
  });

  it('leads from a board missing offline to the home page by its name', () => {
    expect(workerSource(language)).toContain(`>${t.home}</a></main>`);
  });

  it('shows the same symbol for the same destination', () => {
    const home = read(f.pfade.tafel);
    const page = settings();
    expect(drawing(home, home.querySelector('[data-app-boards-link]')!)).toBe(shape(NAV_ICONS.topics));
    expect(drawing(page, entry(page, f.pfade.themen))).toBe(shape(NAV_ICONS.topics));
    expect(drawing(page, entry(page, `${f.pfade.tafel}#kacheln-anordnen`))).toBe(shape(NAV_ICONS.home));
    expect(drawing(home, home.querySelector('.app-idcard-banner')!)).toBe(shape(NAV_ICONS.card));
    expect(drawing(page, entry(page, f.pfade.karteVerwalten))).toBe(shape(NAV_ICONS.card));
  });

  it('names both in the help exactly as on the buttons', () => {
    const help = JSON.stringify(helpTexts(language));
    for (const name of [t.topics, t.myHome, t.printHome]) expect(help).toContain(name);
    expect(help).not.toMatch(/\{[a-zA-Z]+\}/);
  });

  it('uses no retired name on any page, label or description', () => {
    const pages = readdirSync(join(dist, f.pfade.tafel), { recursive: true, encoding: 'utf8' }).filter((p) => p.endsWith('index.html') && (language !== 'en' || !LANGUAGES.some((l) => l !== 'en' && p.startsWith(`${l}/`))));
    expect(pages.length).toBeGreaterThan(20);
    const found = pages.filter((p) => RETIRED[language].test(readFileSync(join(dist, f.pfade.tafel, p), 'utf8')));
    expect(found).toEqual([]);
  });
});

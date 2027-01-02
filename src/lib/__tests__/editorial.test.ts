// @vitest-environment jsdom
/** App, help, website and professional pages say the same (AGENTS.md, “Help, website and marketing”). */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { appContent, LANGUAGES } from '../app';
import { boardsPath, boardsPrintPath } from '../board-templates';
import { BOARD_TEXTS } from '../board-texts';
import { helpTexts } from '../help-texts';
import { PROFESSIONAL_TEXTS } from '../professional-texts';
import { siteTexts } from '../site-shell';
import { SORT_TEXTS } from '../sort-texts';
import { featureTitles } from '../structured-data';
import { NAV_ICONS, TERMS } from '../terms';
import { TOPIC_TEXTS } from '../topic-texts';
import { WEB_TEXTS } from '../web-texts';

const page = (path: string) => new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${path}index.html`), 'utf8'), 'text/html');
const hint = (path: string, selector: string) => page(path).querySelector<HTMLElement>(selector)!.dataset.hint;
const words = (value: unknown): string => JSON.stringify(value);

it('explains changing places in Marc’s words, only the noun differs', () => {
  const { tiles, topics, statements } = SORT_TEXTS.de;
  expect(tiles.join(' ')).toBe('Tippen Sie nacheinander auf die sechs Punkte zweier Kacheln, um ihre Plätze zu tauschen. Sie können die Kacheln auch ziehen.');
  expect(topics.map((x) => x.replace('Themen', 'Kacheln'))).toEqual(tiles);
  expect(statements.map((x) => x.replace('Aussagen', 'Kacheln'))).toEqual(tiles);
});

it('has every sorting sentence once per language', () => {
  const every = LANGUAGES.flatMap((language) => Object.values(SORT_TEXTS[language]).flat());
  expect(every).toHaveLength(13 * 6);
  expect(new Set(every).size).toBe(every.length);
});

describe.skipIf(!existsSync(resolve(process.cwd(), 'dist/index.html'))).each(LANGUAGES)('One wording on every surface (%s)', (language) => {
  const f = appContent(language);
  const sort = SORT_TEXTS[language];
  const { topics: help } = helpTexts(language);
  const t = TERMS[language];

  it('says on screen and in the help the same about changing places', () => {
    expect(hint(f.pfade.tafel, '.app-arrange-text')).toBe(sort.tiles[0]);
    expect(hint(f.pfade.themen, '[data-topics-hint]')).toBe(sort.topics[0]);
    expect(hint(f.pfade.themen, '[data-tiles-hint]')).toBe(sort.tiles[0]);
    for (const list of page(f.pfade.karteBearbeiten).querySelectorAll<HTMLElement>('[data-app-card-sort-hint]')) expect(list.dataset.hint).toBe(sort.statements[0]);
    for (const x of sort.tiles) for (const topic of ['hilfeEigene', 'hilfeThemen'] as const) expect(words(help[topic])).toContain(x);
    for (const x of sort.topics) expect(words(help.hilfeThemen)).toContain(x);
    for (const x of sort.statements) expect(words(help.hilfeKarte)).toContain(x);
  });

  it('names in the help the buttons that are on the page', () => {
    const o = TOPIC_TEXTS[language];
    for (const x of [t.myTopics, t.topics, o.newTopic, o.addTiles, o.apply, o.remove, o.chooseSet, f.myPage.undo, f.client.fertig]) expect(words(help.hilfeThemen), x).toContain(x);
    for (const x of [t.myHome, f.myPage.add, f.boardTools.perPage, f.myPage.undo, f.client.fertig, f.client.speichern]) expect(words(help.hilfeEigene), x).toContain(x);
    expect(words(help.hilfeKarte)).toContain(f.cardPage.editTitle);
  });

  it('gives both help pages the name and symbol of the settings entry', () => {
    const row = (path: string, href: string) => page(path).querySelector(`.app-paths a[href="${href}"]`)!.textContent!.trim();
    for (const [entry, guide] of [[`${f.pfade.tafel}#kacheln-anordnen`, f.pfade.hilfeEigene], [f.pfade.themen, f.pfade.hilfeThemen]] as const) {
      expect(row(f.pfade.anleitung, guide)).toBe(row(f.pfade.hilfe, entry));
      const symbol = (path: string, href: string) => {
        const d = page(path);
        const svg = d.querySelector(`.app-paths a[href="${href}"] svg`)!;
        return svg.getAttribute('data-icon') ?? d.querySelector(svg.querySelector('use')!.getAttribute('href')!)!.outerHTML;
      };
      expect(symbol(f.pfade.anleitung, guide)).toBe(symbol(f.pfade.hilfe, entry));
    }
    expect(NAV_ICONS.home).not.toBe(NAV_ICONS.topics);
  });

  it('calls a link after the page it opens, for topics and for printable boards', () => {
    const material = page(siteTexts(language).pfade.forschung);
    const label = (href: string) => material.querySelector(`.uh-material a[href="${href}"]`)!.textContent;
    expect(label(boardsPath(language))).toBe(t.topics);
    expect(label(boardsPrintPath(language))).toBe(BOARD_TEXTS[language].printTitle);
    for (const path of [f.pfade.tafel, f.pfade.schreiben, f.pfade.hilfe]) expect(page(path).querySelector(`.app-column-rows a[href="${boardsPath(language)}"]`)!.textContent!.trim(), path).toBe(t.topics);
  });

  it('lists every feature in “About the app”, each once', () => {
    const list = [...page(siteTexts(language).pfade.ueber).querySelectorAll('#us-funktionen .us-welt-liste h3, .us-welt-liste h3')].map((x) => x.textContent);
    expect(new Set(list)).toEqual(new Set(featureTitles(language)));
    expect(WEB_TEXTS[language].ueber.eintraege).toHaveLength(9);
    expect(page(siteTexts(language).pfade.ueber).querySelectorAll('.us-welt-liste svg')).toHaveLength(featureTitles(language).length);
  });

  it('describes the stable order as a principle, before the list, and keeps the limits', () => {
    const { principles } = PROFESSIONAL_TEXTS[language].overview;
    expect(principles.text).toHaveLength(4);
    if (language === 'de') expect(principles.text[2]).toBe('Kacheln und Themen lassen sich individuell auswählen und anordnen. Ihre Positionen bleiben unverändert, bis die Person sie selbst neu anordnet.');
    expect(page(siteTexts(language).pfade.forschung).querySelector('#uh-design, details')!.closest('main, article, body')!.textContent).toContain(principles.text[2]);
  });
});

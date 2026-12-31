// @vitest-environment jsdom
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { checkSheet, CHECKSUMS, missingSheets, plain, SHEET_COUNT, SHEET_LIST } from '../../../scripts/lib/board-pdfs.mjs';
import { appContent, LANGUAGES, type Language } from '../app';
import { languageTag } from '../bases';
import { BOARD_IDS, boardPath, boardPdfPath, boardPhrases, boardSheets, boardsPath, boardsPrintPath, cardPdfPath, cardSheets } from '../board-templates';
import { TERMS } from '../terms';
import { BOARD_TEXTS } from '../board-texts';
import { SETTINGS_TEXTS } from '../settings-texts';
import { offlineCore, offlinePages, workerSource } from '../worker';
import { readingPaths } from '../reading-paths';

const html = (path: string) => readFileSync(join('dist', path, 'index.html'), 'utf8');
const read = (path: string) => new DOMParser().parseFromString(html(path), 'text/html');
const texts = (d: Document, selector: string) => [...d.querySelectorAll(selector)].map((e) => e.textContent!.replace(/\s+/g, ' ').trim());

/** Fixed here on purpose: a changed selection or order must be a decision, not a side effect. */
const GERMAN: Record<string, string[]> = {
  hospital: ['Aufstehen', 'Erklären', 'Kalt', 'Warm', 'Hilfe', 'Toilette', 'Durst', 'Schmerzen', 'Hunger'],
  doctor: ['Schmerzen', 'Verstehe nicht', 'Langsam', 'Aufschreiben', 'Mit mir reden', 'Was nun?', 'Rezept', 'Überweisung', 'Therapie'],
  pharmacy: ['Rezept', 'Abholen', 'Das suche ich', 'Preis', 'Karte', 'Betrag zeigen', 'Verstehe nicht', 'Nicht gemeint', 'Mehr Zeit'],
  office: ['Antrag', 'Brief', 'Verstehe nicht', 'Mehr Zeit', 'Einfach', 'Schriftlich', 'Begleitung', 'Neuer Termin', 'Ja oder Nein'],
  home: ['Freude', 'Traurig', 'Angst', 'Gefällt mir', 'Gefällt nicht', 'Mitreden', 'Entscheiden', 'Erzählen', 'Zusammen'],
  travel: ['Hilfe', 'Verlaufen', 'Weg zeigen', 'Haltestelle', 'Toilette', 'Nach Hause', 'Taxi', 'Langsamer', 'Danke'],
};

describe('Ready-made boards: content', () => {
  it('has the agreed nine words in the agreed order', () => {
    for (const id of BOARD_IDS) expect(boardPhrases('de', id).map((p) => p.wort.replace(/\u00ad/g, '')), id).toEqual(GERMAN[id]);
  });

  it('lists every sheet once, with its own file and address', () => {
    const sheets = [...boardSheets(), ...cardSheets()];
    expect(sheets).toHaveLength(SHEET_COUNT);
    expect(new Set(sheets.map((s) => s.file)).size).toBe(SHEET_COUNT);
    expect(new Set(sheets.map((s) => s.url)).size).toBe(SHEET_COUNT);
    expect(JSON.parse(readFileSync(join('dist', SHEET_LIST), 'utf8'))).toEqual(sheets);
  });

  it.each(LANGUAGES)('has every text in %s', (language) => {
    const flat = (value: unknown): string[] => (typeof value === 'string' ? [value] : Object.values(value as object).flatMap(flat));
    for (const text of flat(BOARD_TEXTS[language])) {
      expect(text.trim()).not.toBe('');
      if (language !== 'de') expect(flat(BOARD_TEXTS.de).filter((t) => t.length > 14)).not.toContain(text);
    }
  });
});

describe.each(LANGUAGES)('Ready-made boards: pages in %s', (language: Language) => {
  const t = BOARD_TEXTS[language];
  const f = appContent(language);

  it('leads from the personal board to the selection and on to all six boards', () => {
    const link = read(f.pfade.tafel).querySelector('[data-app-boards-link]')!;
    expect(link.getAttribute('href')).toBe(boardsPath(language));
    expect(link.textContent!.trim()).toBe(t.boards);
    // Voice control and screen readers use the visible word.
    expect(link.hasAttribute('aria-label')).toBe(false);
    const d = read(boardsPath(language));
    expect(d.querySelector('.app-bar h1')!.textContent!.trim()).toBe(t.boards);
    expect(d.querySelector('[data-app-back]')!.textContent!.trim()).toBe(f.frame.zurueck);
    expect([...d.querySelectorAll('.app-boards a')].map((a) => a.getAttribute('href'))).toEqual(BOARD_IDS.map((id) => boardPath(language, id)));
    expect(texts(d, '.app-boards a')).toEqual(BOARD_IDS.map((id) => t.names[id].name));
    // One place for printing: the settings.
    expect(d.querySelector(`main a[href="${boardsPrintPath(language)}"], main a[href$=".pdf"]`)).toBeNull();
    expect(d.querySelector('[data-app-back]')!.getAttribute('href')).toBe(f.pfade.tafel);
  });

  it.each(BOARD_IDS)('shows the phrases of %s on the screen and on paper', (id) => {
    const d = read(boardPath(language, id));
    const phrases = boardPhrases(language, id);
    const grid = d.querySelector('[data-app-tiles]')!;
    expect(grid.hasAttribute('data-app-template')).toBe(true);
    expect(grid.hasAttribute('data-app-order')).toBe(false);
    expect([...grid.querySelectorAll('[data-sentence]')].map((b) => b.getAttribute('data-sentence'))).toEqual(phrases.map((p) => p.text));
    expect(texts(d, '[data-app-tiles] .app-word').map(plain)).toEqual(phrases.map((p) => plain(p.wort)));
    const sheet = d.querySelector('[data-app-board-sheet]')!;
    let position = 0;
    for (const p of phrases) {
      position = plain(sheet.textContent!).indexOf(plain(p.wort), position);
      expect(position, p.wort).toBeGreaterThanOrEqual(0);
    }
    // One heading on the screen, one on paper; never both at once.
    expect([...d.querySelectorAll('h1')].map((h) => !!h.closest('[data-app-board-sheet]')).sort()).toEqual([false, true]);
    expect(d.documentElement.lang).toBe(languageTag(language));
    expect(d.querySelector('[data-app-back]')!.getAttribute('href')).toBe(boardsPath(language));
    const f = appContent(language);
    // The same four places at the bottom as on the personal board.
    expect([...d.querySelectorAll('.app-dock [data-app-actions] a')].map((a) => a.getAttribute('href'))).toEqual([f.pfade.schreiben, f.pfade.zeichnen, readingPaths(language).read, f.pfade.hilfe]);
    expect(d.querySelector('[data-app-tile-new]')).toBeNull();
    for (const image of grid.querySelectorAll('image')) expect(existsSync(join('dist', image.getAttribute('href')!))).toBe(true);
  });

  it('has its own title, description, canonical address and counterparts on every page', () => {
    const pages: [(l: Language) => string][] = [[boardsPath], [boardsPrintPath], ...BOARD_IDS.map((id): [(l: Language) => string] => [(l) => boardPath(l, id)])];
    const seen = new Set<string>();
    for (const [path] of pages) {
      const d = read(path(language));
      seen.add(d.title);
      seen.add(d.querySelector('meta[name="description"]')!.getAttribute('content')!);
      expect(d.querySelector('link[rel="canonical"]')!.getAttribute('href')).toBe(`https://tapforwords.app${path(language)}`);
      const alternates = [...d.querySelectorAll('link[rel="alternate"][hreflang]')].map((l) => [l.getAttribute('hreflang'), l.getAttribute('href')]);
      expect(alternates.sort()).toEqual([...LANGUAGES.map((l) => [languageTag(l), `https://tapforwords.app${path(l)}`]), ['x-default', `https://tapforwords.app${path('en')}`]].sort());
      expect(d.querySelector('meta[name="robots"]')?.getAttribute('content') ?? '').not.toContain('noindex');
    }
    expect(seen.size).toBe(pages.length * 2);
  });

  it('has one place for printing, reached from the settings: the personal board, then the ready-made ones', () => {
    const [settings, hub, own] = [f.pfade.hilfe, boardsPrintPath(language), f.pfade.tafelDrucken].map(read);
    expect(settings!.querySelectorAll(`main a[href="${boardsPrintPath(language)}"]`)).toHaveLength(1);
    expect(hub!.querySelector('.app-bar h1')!.textContent!.trim()).toBe(SETTINGS_TEXTS[language].printBoards);
    expect(hub!.querySelector('[data-app-back]')!.getAttribute('href')).toBe(f.pfade.hilfe);
    const mine = hub!.querySelector('.app-boards-print-mine a')!;
    expect([mine.getAttribute('href'), mine.textContent!.trim()]).toEqual([f.pfade.tafelDrucken, TERMS[language].printHome]);
    expect(texts(hub!, 'main h2').slice(0, 2)).toEqual([t.mine, t.pdfs]);
    expect(own!.querySelector('.app-bar h1')!.textContent!.trim()).toBe(TERMS[language].printHome);
    expect(own!.querySelector('[data-app-back]')!.getAttribute('href')).toBe(boardsPrintPath(language));
    expect(own!.querySelector('[data-app-board-print] a')).toBeNull();
  });

  it('offers one PDF per board, in this language', () => {
    const links = [...read(boardsPrintPath(language)).querySelectorAll('.app-boards-print a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual(BOARD_IDS.map((id) => boardPdfPath(language, id)));
    links.forEach((a, i) => expect(a.getAttribute('aria-label')).toContain(t.names[BOARD_IDS[i]!].name));
  });

  it('works offline without making the installation depend on it, and without the PDF files', () => {
    const boards = [boardsPath(language), boardsPrintPath(language), ...BOARD_IDS.map((id) => boardPath(language, id))];
    expect(offlinePages(language)).toEqual(expect.arrayContaining(boards));
    expect(offlineCore(language).filter((p) => boards.includes(p))).toEqual([]);
    expect(workerSource(language)).not.toContain('.pdf');
  });
});

it('lists all board pages in the sitemap', () => {
  const map = readFileSync('dist/sitemap-0.xml', 'utf8');
  for (const l of LANGUAGES) for (const p of [boardsPath(l), boardsPrintPath(l), ...BOARD_IDS.map((id) => boardPath(l, id))]) expect(map).toContain(`<loc>https://tapforwords.app${p}</loc>`);
});

describe('Printed boards: the check itself', () => {
  const sheet = boardSheets().find((s) => s.language === 'de' && s.id === 'hospital')!;
  const file = join('dist', sheet.file);
  const other = boardSheets().find((s) => s.language === 'de' && s.id === 'doctor')!;

  it('accepts the finished sheet', async () => expect(await checkSheet(readFileSync(file), sheet)).toEqual([]));

  it('accepts the card without personal entries and notices a wrong one', async () => {
    const [card] = cardSheets();
    const data = readFileSync(join('dist', card.file));
    expect(card.file).toBe(cardPdfPath(card.language));
    expect(await checkSheet(data, card)).toEqual([]);
    expect(await checkSheet(data, { ...card, texts: [...card.texts, 'Erika'] })).toEqual([expect.stringContaining('Erika')]);
  });

  it('notices the wrong board, language and address', async () => {
    const problems = await checkSheet(readFileSync(file), { ...other, lang: 'fr' });
    expect(problems).toEqual(expect.arrayContaining([expect.stringContaining('language'), expect.stringContaining('Überweisung'), 'address missing', expect.stringContaining('QR code')]));
  });

  it('notices a missing word although its sentence contains it', async () => {
    const phrases = sheet.phrases.map((p) => (p.id === 'durst' ? { ...p, word: 'Habe Durst' } : p));
    expect(await checkSheet(readFileSync(file), { ...sheet, phrases })).toEqual([expect.stringContaining('Habe Durst')]);
  });

  describe('before a deployment', () => {
    let folder = '';
    beforeEach(() => {
      folder = mkdtempSync(join(tmpdir(), 'tfw-pdf-'));
      mkdirSync(join(folder, 'pdf'));
      for (const path of [SHEET_LIST, CHECKSUMS, 'build.json', ...[...boardSheets(), ...cardSheets()].map((s) => s.file)]) copyFileSync(join('dist', path), join(folder, path));
    });
    afterEach(() => rmSync(folder, { recursive: true, force: true }));

    it('lets the complete set through', () => expect(missingSheets(folder)).toEqual([]));
    it('stops when nothing was produced', () => {
      rmSync(join(folder, CHECKSUMS));
      expect(missingSheets(folder)).toEqual([expect.stringContaining('boards:pdf')]);
    });
    it('names a missing and a replaced file', () => {
      rmSync(join(folder, sheet.file));
      copyFileSync(join(folder, other.file), join(folder, boardPdfPath('fr', 'home')));
      expect(missingSheets(folder)).toEqual([`${sheet.file} is missing`, expect.stringContaining(`${boardPdfPath('fr', 'home')} is not the file`)].sort());
    });
    it('rejects files of another build', () => {
      writeFileSync(join(folder, 'build.json'), '{"build":"other"}');
      expect(missingSheets(folder)).toEqual(['the printable boards belong to another build']);
    });
    it('rejects a shorter list', () => {
      writeFileSync(join(folder, SHEET_LIST), JSON.stringify([...boardSheets(), ...cardSheets()].slice(1)));
      expect(missingSheets(folder)).toEqual([expect.stringContaining('90 printable boards')]);
    });
  });
});

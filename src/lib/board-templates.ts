/**
 * The six ready-made boards for everyday situations. One definition feeds the digital boards, the printed sheets, the PDF
 * files, the offline worker and the checks; sentences and pictures stay in the library and are only referenced by ID.
 *
 * The order is an editorial choice that has not been tried out with people with aphasia yet.
 */
import { appContent, LANGUAGES, type Language, type LibraryPhrase } from './app';
import { languageTag } from './bases';
import { cardContent, DEFAULT_CARD } from './card';
import { BOARD_IDS, BOARD_TILES, type BoardId } from './board-ids';
import { BOARD_TEXTS } from './board-texts';
import { TOPIC_TEXTS } from './topic-texts';
import { isBoardId, MORE_TOPIC_SYMBOLS, type TemplateId } from './topics';
import type { SituationText } from './texts/de';

export { BOARD_IDS, type BoardId };

export interface BoardTemplate {
  id: BoardId;
  /** The situation of the app whose picture stands for this board. */
  kind: SituationText['art'];
  /** Read from left to right, then from top to bottom, on the screen and on paper. */
  phrases: readonly string[];
}

export const PHRASES_PER_BOARD = 9;

/** Every default tile outside the six of a new start page has to be on one of these boards, or a new device cannot reach it. */
export const BOARD_TEMPLATES: readonly BoardTemplate[] = [
  { id: 'hospital', kind: 'station', phrases: BOARD_TILES.hospital },
  { id: 'doctor', kind: 'arzt', phrases: BOARD_TILES.doctor },
  { id: 'pharmacy', kind: 'einkauf', phrases: BOARD_TILES.pharmacy },
  { id: 'office', kind: 'amt', phrases: BOARD_TILES.office },
  { id: 'home', kind: 'zuhause', phrases: BOARD_TILES.home },
  { id: 'travel', kind: 'unterwegs', phrases: BOARD_TILES.travel },
];

export function boardTemplate(id: BoardId): BoardTemplate {
  return BOARD_TEMPLATES.find((b) => b.id === id)!;
}

/** The library entries of a board. Anything missing stops the build instead of leaving a gap on a board. */
export function boardPhrases(language: Language, id: BoardId): (LibraryPhrase & { symbol: string })[] {
  const { phrases } = boardTemplate(id);
  if (phrases.length !== PHRASES_PER_BOARD || new Set(phrases).size !== PHRASES_PER_BOARD) throw new Error(`Board ${id}: needs ${PHRASES_PER_BOARD} different phrases`);
  const { byId } = appContent(language).library;
  return phrases.map((phraseId) => {
    const phrase = byId.get(phraseId);
    if (!phrase?.wort || !phrase.text || !phrase.symbol) throw new Error(`Board ${id} (${language}): “${phraseId}” is missing or incomplete`);
    return { ...phrase, symbol: phrase.symbol };
  });
}

/** Picture of the situation, found by its kind and never by its position. */
export function boardSymbol(language: Language, id: BoardId): string {
  const { kind } = boardTemplate(id);
  const situation = appContent(language).situationen.find((s) => s.art === kind);
  if (!situation) throw new Error(`Board ${id} (${language}): no situation “${kind}”`);
  return situation.symbol;
}

/** Picture and name of every ready-made topic, with or without a public board. */
export const topicSymbol = (language: Language, id: TemplateId): string => (isBoardId(id) ? boardSymbol(language, id) : `bild:${MORE_TOPIC_SYMBOLS[id]}`);
export const topicName = (language: Language, id: TemplateId): string => (isBoardId(id) ? BOARD_TEXTS[language].names[id].name : TOPIC_TEXTS[language].names[id].name);

export const SITE_ORIGIN = 'https://tapforwords.app';

/** `/boards/` in English, `/de/boards/` in German: the paths are English in every language, like all others. */
export const boardsPath = (language: Language) => `${appContent(language).basis}boards/`;
export const boardPath = (language: Language, id: BoardId) => `${boardsPath(language)}${id}/`;
/** One page for all personal topics; which one is open stands after `#` and stays on the device. */
export const myTopicPath = (language: Language) => `${boardsPath(language)}mine/`;
export const boardsPrintPath = (language: Language) => `${boardsPath(language)}print/`;

/** Apart from the pages: `/boards/` is already the English selection. */
export const PDF_FOLDER = '/pdf/';
export const boardPdfPath = (language: Language, id: BoardId) => `${PDF_FOLDER}tapforwords-${id}-${language}.pdf`;

/** The card without any personal entry, printed from the page “Print or save card”. */
export const cardPdfPath = (language: Language) => `${PDF_FOLDER}aphasia-card-${language}.pdf`;

export const cardAddress = (language: Language) => (SITE_ORIGIN + appContent(language).pfade.karte).replace(/^https:\/\/|\/$/g, '');

/** What QR code, visible address and “Copy link” of a board all lead to. */
export const boardUrl = (language: Language, id: BoardId) => SITE_ORIGIN + boardPath(language, id);
/** The same address as it is written on paper. */
export const boardAddress = (language: Language, id: BoardId) => boardUrl(language, id).replace(/^https:\/\/|\/$/g, '');

/** Every sheet that has to exist, with everything that must be readable on it: the source for producing and checking the PDF files. */
export const boardSheets = () =>
  LANGUAGES.flatMap((language) =>
    BOARD_IDS.map((id) => ({
      language,
      lang: languageTag(language),
      id,
      page: boardPath(language, id),
      url: boardUrl(language, id),
      file: boardPdfPath(language, id),
      answers: appContent(language).antworten.map((a) => a.wort ?? a.text),
      phrases: boardPhrases(language, id).map((p) => ({ id: p.id, word: p.wort, text: p.text })),
    })),
  );

/** The ready-made cards for the same script: everything that must be readable on each. */
export const cardSheets = () =>
  LANGUAGES.map((language) => {
    const f = appContent(language);
    const card = cardContent(f.karte, DEFAULT_CARD);
    return {
      language,
      lang: languageTag(language),
      card: true as const,
      page: f.pfade.karteDrucken,
      url: `${SITE_ORIGIN}${f.pfade.karte}?von=druck`,
      address: cardAddress(language),
      title: `${card.aphasiaCardTitle} – Tap for Words`,
      file: cardPdfPath(language),
      texts: [card.aphasiaCardTitle, card.titel, card.kurz, card.bitte, ...card.bitten.map((b) => b.text)],
    };
  });

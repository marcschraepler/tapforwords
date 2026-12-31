/**
 * Turns a foreign text into paragraphs to read and pieces to speak. Structure only: no character of the source is dropped,
 * replaced or reordered within a line, so names, numbers, prices, dates, times and negations stay as they were found.
 */

/** One recognised line, in pixels of the picture, in reading order. */
export interface ReadLine {
  text: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** 0 to 100. */
  confidence: number;
}

/**
 * A recognised line as an upright rectangle, after turning the page by the angle of its text. A photo is rarely level:
 * unturned, each slanted line reaches into the height of the next one, and lines of two paragraphs end up in one row.
 */
export function levelLine(text: string, corners: readonly (readonly [number, number])[], degrees: number, confidence: number): ReadLine {
  const turn = (degrees * Math.PI) / 180;
  const xs = corners.map(([x, y]) => x * Math.cos(turn) + y * Math.sin(turn));
  const ys = corners.map(([x, y]) => y * Math.cos(turn) - x * Math.sin(turn));
  return { text, left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys), confidence };
}

export interface ReadText {
  /** A paragraph keeps `\n` where the source had short lines (address, list, menu). */
  paragraphs: string[];
  /** The recognition may be wrong in more than a detail: low confidence, or text side by side whose order is a guess. */
  unsure: boolean;
  /** Longer than `MAX_CHARS`: only the beginning is kept. */
  cut: boolean;
}

/** About eight pages. Longer texts are cut at a paragraph: nobody listens to more, and old phones keep responding. */
export const MAX_CHARS = 20_000;
/** Below this mean confidence a text is shown with the request to compare it with the original. */
export const SURE_FROM = 80;

/** Words that follow a hyphen left hanging at the end of a line (“Ein- und Ausgang”); there the line break was a space. */
const AFTER_HANGING_HYPHEN = /^(?:und|oder|bzw|sowie|and|or|et|ou|e|o|y|u|en|of|och|eller|i|lub|oraz|ve|veya|і|й|та|або|и|или)\b/u;
const CJK = /[\u3000-\u303f\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uff00-\uffef]/u;
const ENDS_SENTENCE = /[.!?…:。！？]["”»’')\]]*$/u;

const median = (values: number[]): number => {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)]!;
};

/** A word divided at the end of a line keeps its hyphen: whether it belongs to the word (“well-known”) cannot be told. */
function joined(lines: string[]): string {
  let text = lines[0] ?? '';
  for (const line of lines.slice(1)) {
    const hyphenated = /\p{Ll}-$/u.test(text) && /^\p{Ll}/u.test(line) && !AFTER_HANGING_HYPHEN.test(line);
    const noSpace = hyphenated || (CJK.test(text.slice(-1)) && CJK.test(line.slice(0, 1)));
    text += (noSpace ? '' : ' ') + line;
  }
  return text;
}

const length = (line: string): number => [...line].reduce((n, sign) => n + (CJK.test(sign) ? 2 : 1), 0);

/** Lines of about the same length that fill the width were broken by the page, not by the writer. */
function wrappedText(lines: string[]): boolean {
  if (lines.length < 2) return false;
  const widest = Math.max(...lines.map(length));
  return widest >= 35 && lines.slice(0, -1).every((line) => length(line) >= widest * 0.7);
}

const clean = (text: string): string => text.replace(/\r\n?/g, '\n').replace(/[^\S\n]+$/gm, '').replace(/^[^\S\n]+/gm, '');

function limited(all: string[]): { paragraphs: string[]; cut: boolean } {
  const paragraphs: string[] = [];
  let total = 0;
  for (const paragraph of all) {
    total += paragraph.length;
    if (total > MAX_CHARS && paragraphs.length > 0) break;
    paragraphs.push(paragraph.slice(0, MAX_CHARS));
  }
  return { paragraphs, cut: paragraphs.length < all.length || (all[0]?.length ?? 0) > MAX_CHARS };
}

/** Text that was typed, pasted or corrected by hand: blank lines divide paragraphs. */
export function textOfInput(raw: string): ReadText {
  const paragraphs = clean(raw)
    .split(/\n{2,}/)
    .map((block) => block.split('\n').filter(Boolean))
    .filter((lines) => lines.length > 0)
    .map((lines) => (wrappedText(lines) ? joined(lines) : lines.join('\n')));
  return { ...limited(paragraphs), unsure: false };
}

/** What the paragraphs look like in the text field, and what is copied. */
export const textOfParagraphs = (paragraphs: readonly string[]): string => paragraphs.join('\n\n');

const height = (line: ReadLine): number => line.bottom - line.top;
const overlapsInHeight = (a: ReadLine, b: ReadLine): boolean => Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5 * Math.min(height(a), height(b));

/** Pieces on one line of the page (a dish and its price, two cells of a table), from left to right. */
function rows(lines: ReadLine[]): ReadLine[][] {
  const result: ReadLine[][] = [];
  for (const line of lines) {
    const row = result.find((r) => r.every((other) => overlapsInHeight(other, line)));
    if (row) row.push(line);
    else result.push([line]);
  }
  return result.map((row) => row.sort((a, b) => a.left - b.left)).sort((a, b) => Math.min(...a.map((l) => l.top)) - Math.min(...b.map((l) => l.top)));
}

/**
 * Two columns of running text: a gap at the same place over several rows, with long lines on both sides. Dishes with prices
 * and tables have short pieces on one side and stay rows.
 */
function gutter(grid: ReadLine[][], lineHeight: number): number | null {
  const pairs = grid.filter((row) => row.length === 2 && row[1]!.left - row[0]!.right > lineHeight);
  if (pairs.length < 3) return null;
  const middle = median(pairs.map((row) => (row[0]!.right + row[1]!.left) / 2));
  const steady = pairs.filter((row) => row[0]!.right < middle && row[1]!.left > middle);
  const long = (line: ReadLine) => line.right - line.left > 6 * lineHeight && /\p{L}{2,}.*\s.*\p{L}{2,}/u.test(line.text);
  return steady.length >= 3 && steady.length >= 0.8 * pairs.length && steady.filter((row) => long(row[0]!) && long(row[1]!)).length >= 0.6 * steady.length ? middle : null;
}

/** A row of several pieces is a line of its own for good: the dish stays with its price. */
type Row = ReadLine & { cells: number };

function merged(row: ReadLine[]): Row {
  return {
    cells: row.length,
    text: row.map((line) => line.text.trim()).filter(Boolean).join(' '),
    left: Math.min(...row.map((l) => l.left)),
    top: Math.min(...row.map((l) => l.top)),
    right: Math.max(...row.map((l) => l.right)),
    bottom: Math.max(...row.map((l) => l.bottom)),
    confidence: Math.min(...row.map((l) => l.confidence)),
  };
}

function paragraphsOfColumn(lines: (ReadLine | Row)[], lineHeight: number): string[] {
  const groups: ReadLine[][] = [];
  for (const line of lines) {
    const group = groups.at(-1);
    const before = group?.at(-1);
    // Measured on recognised photos: the boxes hug the letters, so their height changes with every “g” and “T”, and the
    // distance between the middles of two lines tells a paragraph apart more reliably than the gap between the boxes.
    const pitch = before ? (line.top + line.bottom) / 2 - (before.top + before.bottom) / 2 : 0;
    const sameSize = before && Math.max(height(line), height(before)) < 1.45 * Math.min(height(line), height(before));
    const ok = before && pitch < 1.7 * lineHeight && (sameSize || line.top - before.bottom < 0.45 * lineHeight);
    if (group && before && ok && line.top > before.top) group.push(line);
    else groups.push([line]);
  }
  return groups.map((group) => {
    const right = Math.max(...group.map((l) => l.right));
    const left = Math.min(...group.map((l) => l.left));
    const fills = (line: ReadLine) => right - line.right < Math.max(0.12 * (right - left), 1.5 * lineHeight);
    const texts = group.map((l) => l.text.trim());
    const table = group.some((line) => ((line as Partial<Row>).cells ?? 1) > 1);
    const wrapped = !table && group.length > 1 && right - left > 12 * lineHeight && group.slice(0, -1).every((line, i) => fills(line) && !(ENDS_SENTENCE.test(texts[i]!) && !fills(group[i + 1]!) && i + 1 < group.length - 1));
    return wrapped ? joined(texts) : texts.join('\n');
  });
}

/** Recognised lines become paragraphs by their place in the picture: distance, size and how far a line runs to the right. */
export function textOfLines(found: readonly ReadLine[]): ReadText {
  const lines = found.map((line) => ({ ...line, text: line.text.trim() })).filter((line) => line.text.length > 0 && line.bottom > line.top);
  if (lines.length === 0) return { paragraphs: [], unsure: false, cut: false };
  const lineHeight = median(lines.map(height));
  const grid = rows(lines);
  const middle = gutter(grid, lineHeight);
  const centre = (line: ReadLine) => (line.left + line.right) / 2;
  // A heading across both columns stays with the left one, above its text.
  const columns = middle === null ? [grid.map(merged)] : [lines.filter((l) => centre(l) < middle || l.left < middle - 2 * lineHeight), lines.filter((l) => centre(l) >= middle && l.left >= middle - 2 * lineHeight)];
  const signs = lines.reduce((n, l) => n + l.text.length, 0);
  const confidence = lines.reduce((n, l) => n + l.confidence * l.text.length, 0) / Math.max(1, signs);
  return {
    ...limited(columns.flatMap((column) => paragraphsOfColumn([...column].sort((a, b) => a.top - b.top), lineHeight))),
    unsure: middle !== null || confidence < SURE_FROM,
  };
}

/** Longest piece handed to a voice at once: device voices cut off or stall on long utterances, a computed voice needs seconds per sentence. */
const PIECE_MAX = 220;

/** A full stop after a number, a single letter or a title does not end a sentence: “14. März”, “z. B.”, “Dr. Beispiel”. */
const NO_SENTENCE_END = /(?:\p{N}|(?:^|[\s(])(?:\p{L}|Dr|Prof|Nr|Str|Tel|ca|bzw|inkl|zzgl|evtl|ggf|Mr|Mrs|Ms|St|No|vs|Mme|Sr|Sra|Av))\.\s+$/u;

function segments(text: string, language: string): string[] {
  if (typeof Intl.Segmenter === 'function') {
    try {
      return [...new Intl.Segmenter(language, { granularity: 'sentence' }).segment(text)].map((s) => s.segment);
    } catch {
      // Unknown language tag: the plain rule below.
    }
  }
  return text.match(/[^.!?…。！？]+[.!?…。！？]*["”»’')\]]*\s*/gu) ?? [text];
}

function sentences(text: string, language: string): string[] {
  const result: string[] = [];
  for (const segment of segments(text, language)) {
    if (result.length > 0 && NO_SENTENCE_END.test(result.at(-1)!)) result[result.length - 1] += segment;
    else result.push(segment);
  }
  return result;
}

const lastOf = (piece: string, marks: string[]): number => Math.max(...marks.map((mark) => {
  const at = piece.lastIndexOf(mark, PIECE_MAX - mark.length);
  return at > PIECE_MAX / 3 ? at + mark.length : -1;
}));

function shortened(piece: string): string[] {
  if (piece.length <= PIECE_MAX) return [piece];
  const pause = lastOf(piece, [', ', '; ', ': ', ' – ', '，', '；', '、']);
  const space = lastOf(piece, [' ']);
  const at = pause > 0 ? pause : space > 0 ? space : PIECE_MAX;
  return [piece.slice(0, at), ...shortened(piece.slice(at))];
}

/** A paragraph as the pieces a voice says one after the other: lines, sentences, and parts of very long sentences. */
export function speechPieces(paragraph: string, language: string): string[] {
  return paragraph
    .split('\n')
    .flatMap((line) => sentences(line, language))
    .flatMap(shortened)
    .map((piece) => piece.trim())
    // A line of dots or dashes alone is not said.
    .filter((piece) => /[\p{L}\p{N}]/u.test(piece));
}

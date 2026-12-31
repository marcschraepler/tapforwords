import { describe, expect, it } from 'vitest';
import { aiFor } from '../ai';
import { LANGUAGES } from '../bases';
import { MAX_CHARS, levelLine, speechPieces, textOfInput, textOfLines, textOfParagraphs, type ReadLine } from '../reading';
import { readingTexts } from '../reading-texts';

/** Lines as a recognition reports them: 40 px high, 16 px between lines, about 20 px per letter. */
const line = (text: string, row: number, left = 100, confidence = 95): ReadLine => ({ text, left, top: 100 + row * 56, right: left + text.length * 20, bottom: 140 + row * 56, confidence });
const letters = (text: string) => text.replace(/\s+/g, '');

describe('Typed or pasted text', () => {
  it('divides paragraphs at blank lines and keeps short lines as they are', () => {
    const { paragraphs, unsure, cut } = textOfInput('Einladung\n\n\nMaria Beispiel\nMusterweg 12\n12345 Musterstadt\r\n\r\nBis bald');
    expect(paragraphs).toEqual(['Einladung', 'Maria Beispiel\nMusterweg 12\n12345 Musterstadt', 'Bis bald']);
    expect(unsure).toBe(false);
    expect(cut).toBe(false);
  });

  it('joins lines that only the width of a page has broken', () => {
    const { paragraphs } = textOfInput('Wir laden Sie herzlich zu unserem Sommerfest am Samstag ein\nund freuen uns, wenn Sie Ihre Familie und Freunde mitbringen.\nBeginn ist um 15 Uhr.');
    expect(paragraphs).toEqual(['Wir laden Sie herzlich zu unserem Sommerfest am Samstag ein und freuen uns, wenn Sie Ihre Familie und Freunde mitbringen. Beginn ist um 15 Uhr.']);
  });

  it('keeps every letter, number and sign', () => {
    const raw = 'Termin: 14.03.2027, 14:30 Uhr – nicht am 15.!\nKosten: 3,50 € (nicht 35 €)\n\nBitte KEINE Tabletten vor 8 Uhr.\nTel. 0123 456789';
    expect(letters(textOfParagraphs(textOfInput(raw).paragraphs))).toBe(letters(raw));
  });

  it('is empty for nothing but spaces', () => {
    expect(textOfInput(' \n\n \t ').paragraphs).toEqual([]);
  });

  it('cuts a very long text at a paragraph and says so', () => {
    const paragraph = 'Wort '.repeat(400).trim();
    const { paragraphs, cut } = textOfInput(Array.from({ length: 20 }, () => paragraph).join('\n\n'));
    expect(cut).toBe(true);
    expect(paragraphs.length).toBeLessThan(20);
    expect(paragraphs.join('').length).toBeLessThanOrEqual(MAX_CHARS);
    expect(paragraphs.every((p) => p === paragraph)).toBe(true);
  });

  it('round-trips through the text field', () => {
    const first = textOfInput('Titel\n\nZeile eins\nZeile zwei\n\nEnde').paragraphs;
    expect(textOfInput(textOfParagraphs(first)).paragraphs).toEqual(first);
  });
});

describe('Recognised lines', () => {
  it('divides paragraphs where the distance grows', () => {
    const lines = [line('Liebe Frau Beispiel,', 0), line('wir treffen uns am Sonntag um 14 Uhr im Garten', 2), line('hinter dem Haus. Bitte bringen Sie Kuchen mit.', 3), line('Herzliche Grüße', 5)];
    expect(textOfLines(lines)).toEqual({ paragraphs: ['Liebe Frau Beispiel,', 'wir treffen uns am Sonntag um 14 Uhr im Garten hinter dem Haus. Bitte bringen Sie Kuchen mit.', 'Herzliche Grüße'], unsure: false, cut: false });
  });

  it('keeps an address and a list line by line', () => {
    const lines = [line('Maria Beispiel', 0), line('Musterweg 12', 1), line('12345 Musterstadt', 2)];
    expect(textOfLines(lines).paragraphs).toEqual(['Maria Beispiel\nMusterweg 12\n12345 Musterstadt']);
  });

  it('keeps the hyphen of a divided word and joins it without a space', () => {
    const lines = [line('Bitte bringen Sie Ihre Karte der Kranken-', 0), line('versicherung und den Ausweis zum Termin mit.', 1)];
    expect(textOfLines(lines).paragraphs).toEqual(['Bitte bringen Sie Ihre Karte der Kranken-versicherung und den Ausweis zum Termin mit.']);
  });

  it('keeps the space after a hanging hyphen', () => {
    const lines = [line('Der Zugang ist nur über den hinteren Ein-', 0), line('und Ausgang des Gebäudes möglich, nicht vorn.', 1)];
    expect(textOfLines(lines).paragraphs[0]).toContain('Ein- und Ausgang');
  });

  it('puts a dish and its price on one line', () => {
    const dish = (name: string, price: string, row: number) => [line(name, row), line(price, row, 900)];
    const { paragraphs, unsure } = textOfLines([...dish('Tomatensuppe', '4,50 €', 0), ...dish('Schnitzel mit Kartoffeln', '12,90 €', 1), ...dish('Apfelkuchen', '3,80 €', 2)]);
    expect(paragraphs).toEqual(['Tomatensuppe 4,50 €\nSchnitzel mit Kartoffeln 12,90 €\nApfelkuchen 3,80 €']);
    expect(unsure).toBe(false);
  });

  it('reads two columns one after the other and says that the order is a guess', () => {
    const left = ['Der Verein lädt alle Mitglieder', 'herzlich zum Sommerfest ein.', 'Es gibt Kaffee und Kuchen.', 'Wir freuen uns auf Sie.'];
    const right = ['Die Bücherei bleibt im August', 'wegen Urlaub geschlossen.', 'Ab September gelten wieder', 'die gewohnten Zeiten.'];
    const { paragraphs, unsure } = textOfLines(left.flatMap((text, i) => [line(text, i), line(right[i]!, i, 900)]));
    const text = paragraphs.join(' ').replace(/\n/g, ' ');
    expect(text.indexOf('Wir freuen uns auf Sie.')).toBeLessThan(text.indexOf('Die Bücherei'));
    expect(text).toContain('Sommerfest ein. Es gibt');
    expect(unsure).toBe(true);
  });

  it('warns when the recognition was not sure', () => {
    expect(textOfLines([line('Anmeldung bis Freitag', 0, 100, 62)]).unsure).toBe(true);
    expect(textOfLines([line('Anmeldung bis Freitag', 0, 100, 91)]).unsure).toBe(false);
  });

  it('changes no character of what was recognised', () => {
    const texts = ['Rechnung Nr. 2027-0042', 'Betrag: 1.234,56 € bis 31.01.2027', 'Nicht vor 8:00 Uhr einnehmen!', 'IBAN wird NICHT abgebucht'];
    const { paragraphs } = textOfLines(texts.map((text, i) => line(text, i * 2)));
    expect(paragraphs).toEqual(texts);
  });

  it('is empty when nothing was found', () => {
    expect(textOfLines([]).paragraphs).toEqual([]);
    expect(textOfLines([line('   ', 0)]).paragraphs).toEqual([]);
  });

  it('joins Chinese lines without a space', () => {
    const wide = (text: string, row: number): ReadLine => ({ ...line(text, row), right: 100 + text.length * 40 });
    expect(textOfLines([wide('我们邀请您参加星期六下午的夏季聚会请带上家人', 0), wide('和朋友一起来我们准备了咖啡和蛋糕欢迎大家参加', 1)]).paragraphs[0]).toBe('我们邀请您参加星期六下午的夏季聚会请带上家人和朋友一起来我们准备了咖啡和蛋糕欢迎大家参加');
  });
});

describe('A photo taken at an angle', () => {
  /** The corners of a line as the engine reports them on a page turned by `degrees`: 40 px high, 56 px from line to line. */
  const slanted = (text: string, row: number, degrees: number): [string, [number, number][]] => {
    const turn = (degrees * Math.PI) / 180;
    const at = (x: number, y: number): [number, number] => [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)];
    const top = 100 + row * 56 + (row > 1 ? 60 : 0);
    return [text, [at(100, top), at(100 + text.length * 20, top), at(100 + text.length * 20, top + 40), at(100, top + 40)]];
  };
  const page = (degrees: number) => [slanted('Der Termin ist am Dienstag um 8:45 Uhr in der Praxis.', 0, degrees), slanted('Bitte kommen Sie nicht nüchtern zu uns.', 1, degrees), slanted('Die Untersuchung dauert etwa 40 Minuten lang.', 2, degrees), slanted('Fahren Sie danach nicht selbst mit dem Auto.', 3, degrees)];
  const expected = ['Der Termin ist am Dienstag um 8:45 Uhr in der Praxis. Bitte kommen Sie nicht nüchtern zu uns.', 'Die Untersuchung dauert etwa 40 Minuten lang. Fahren Sie danach nicht selbst mit dem Auto.'];

  it.each([0, 8, -8, 90])('turned by %s°: the lines are put level, and the paragraphs are those of the page', (degrees) => {
    const lines = page(degrees).map(([text, corners]) => levelLine(text, corners, degrees, 97));
    expect(lines.every((l) => Math.abs(l.bottom - l.top - 40) < 0.001)).toBe(true);
    expect(textOfLines(lines).paragraphs).toEqual(expected);
  });

  it('left as it is, a slanted page would lose its paragraphs', () => {
    const lines = page(8).map(([text, corners]) => levelLine(text, corners, 0, 97));
    expect(textOfLines(lines).paragraphs).not.toEqual(expected);
  });
});

describe('Pieces for the voice', () => {
  it('says sentence by sentence and line by line', () => {
    expect(speechPieces('Wir treffen uns morgen. Bitte kommen Sie pünktlich!\nMaria', 'de-DE')).toEqual(['Wir treffen uns morgen.', 'Bitte kommen Sie pünktlich!', 'Maria']);
  });

  it('does not tear a date, an abbreviation or a title apart', () => {
    expect(speechPieces('Wir treffen uns am 14. März um 14 Uhr.', 'de-DE')).toEqual(['Wir treffen uns am 14. März um 14 Uhr.']);
    expect(speechPieces('Fragen Sie Dr. Beispiel, z. B. am Montag.', 'de-DE')).toEqual(['Fragen Sie Dr. Beispiel, z. B. am Montag.']);
  });

  it('divides a very long sentence at a pause and loses nothing', () => {
    const long = `${'Bitte bringen Sie den Ausweis, die Karte der Versicherung und alle Unterlagen mit, '.repeat(6)}danke.`;
    const pieces = speechPieces(long, 'de-DE');
    expect(pieces.length).toBeGreaterThan(1);
    expect(pieces.every((piece) => piece.length <= 220)).toBe(true);
    expect(letters(pieces.join(''))).toBe(letters(long));
  });

  it('skips lines without anything to say', () => {
    expect(speechPieces('Menü\n- - - - -\n......\n12 €', 'de-DE')).toEqual(['Menü', '12 €']);
  });
});

describe('Texts of “Read”', () => {
  const PLACEHOLDER = /\{(?!text\})[a-zA-Z]+\}/;

  it.each(LANGUAGES)('%s: every text is filled, and only the prompt keeps its place for the text', (language) => {
    const t = readingTexts(language);
    const { prompt, help, ...plain } = t;
    for (const [key, value] of Object.entries(plain)) {
      expect(value, key).toBeTruthy();
      expect(value, key).not.toMatch(/\{[a-zA-Z]+\}/);
    }
    // The service is named where the text leaves the app and, with its operator, in the help.
    const service = aiFor('text-simplification').provider;
    expect(t.explainHint).toContain(service.name);
    expect(JSON.stringify(help)).toContain(service.betreiber);
    expect(prompt.split('{text}')).toHaveLength(2);
    expect(prompt).not.toMatch(PLACEHOLDER);
    expect(help.length).toBeGreaterThanOrEqual(3);
    expect(JSON.stringify(help)).not.toMatch(/\{[a-zA-Z]+\}/);
  });

  it.each(LANGUAGES)('%s: the text comes last in the prompt, after everything the app asks for', (language) => {
    expect(readingTexts(language).prompt.endsWith('\n"""\n{text}\n"""')).toBe(true);
  });

  it('never calls the feature by a technical name', () => {
    for (const language of LANGUAGES) expect(JSON.stringify(readingTexts(language))).not.toMatch(/\bOCR\b|Texterkennungs-?Engine|Tesseract|Paddle/i);
  });
});

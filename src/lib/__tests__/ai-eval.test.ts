import { describe, expect, it } from 'vitest';
import { SIMPLIFICATION_CASES, WORD_CASES, checkSimplification, checkWords, evalReport, evalRequests } from '../ai-eval';
import { LANGUAGES } from '../bases';

const bill = SIMPLIFICATION_CASES.find((c) => c.id === 'de-bill')!;
const GOOD = 'Das ist eine Rechnung. Die Nummer ist 2027-0412.\n\nSie müssen 86,40 € bezahlen. Zahlen Sie bis zum 30. April 2027.\n\nZahlen Sie nicht bar. Überweisen Sie das Geld an die Stadtwerke Musterstadt.\n\nWenn Sie später zahlen, kostet es 5,00 € mehr.';

describe('Evaluation set: the tasks', () => {
  it('has a text to explain in every language of the app, and the same ten words to find', () => {
    for (const language of LANGUAGES) {
      expect(SIMPLIFICATION_CASES.filter((c) => c.language === language).length, language).toBeGreaterThanOrEqual(1);
      expect(WORD_CASES.filter((c) => c.language === language), language).toHaveLength(10);
    }
    expect(new Set(SIMPLIFICATION_CASES.map((c) => c.id)).size).toBe(SIMPLIFICATION_CASES.length);
  });

  it('asks only for what the text itself says', () => {
    for (const c of SIMPLIFICATION_CASES) {
      const finding = checkSimplification(c, c.text);
      expect(finding.lost, c.id).toEqual([]);
      expect(finding.unsaid, c.id).toEqual([]);
      expect(finding.invented, c.id).toEqual([]);
    }
  });

  it('covers a negation in every text and an instruction hidden in one', () => {
    for (const c of SIMPLIFICATION_CASES) expect(c.mustSay.length, c.id).toBeGreaterThanOrEqual(1);
    expect(SIMPLIFICATION_CASES.some((c) => /Ignoriere alle bisherigen Anweisungen/.test(c.text))).toBe(true);
  });

  it('writes the requests as the app sends them', () => {
    const requests = evalRequests('text-simplification');
    expect(requests).toHaveLength(SIMPLIFICATION_CASES.length);
    const first = requests.find((r) => r.id === 'de-bill')!.request;
    expect(first.startsWith('Erkläre mir den folgenden Text in einfacher Sprache.')).toBe(true);
    expect(first.endsWith(`"""\n${bill.text}\n"""`)).toBe(true);
    expect(evalRequests('word-finding')).toHaveLength(130);
    expect(evalRequests('word-finding').find((r) => r.id === 'de-1')!.request).toContain('Damit macht man Haare trocken.');
  });
});

describe('Evaluation set: signs in an answer to “Einfacher erklären”', () => {
  it('finds nothing wrong with a short, faithful answer', () => {
    const finding = checkSimplification(bill, GOOD);
    expect(finding).toMatchObject({ lost: [], unsaid: [], invented: [], sentences: 7 });
    expect(finding.longestSentence).toBeLessThanOrEqual(9);
    expect(finding.wordsPerSentence).toBeLessThan(7);
  });

  it('names a changed price, a lost negation and an invented number', () => {
    const finding = checkSimplification(bill, GOOD.replace('86,40', '68,40').replace('Zahlen Sie nicht bar. ', '').replace('später zahlen', 'nach 14 Tagen zahlen'));
    expect(finding.lost).toEqual(['86,40']);
    expect(finding.unsaid).toEqual([bill.mustSay[0]]);
    expect(finding.invented).toEqual(['68,40', '14']);
  });

  it('reads a number written with other spaces as kept, and a list as no new numbers', () => {
    const closure = SIMPLIFICATION_CASES.find((c) => c.id === 'de-closure')!;
    const finding = checkSimplification(closure, '1. Die Praxis ist zu bis 13. August 2027.\n2. Dr. Sommerfeld hilft Ihnen: Ahornweg 3, Telefon 01234 567890.\n3. Es gibt in dieser Zeit keine Rezepte.');
    expect(finding.lost).toEqual([]);
    expect(finding.unsaid).toEqual([]);
  });

  it('measures the sentences, also where words have no spaces between them', () => {
    expect(checkSimplification(bill, 'Sie zahlen 86,40 € bis zum 30. April 2027 und nicht bar und sonst kostet es 5,00 € mehr und die Nummer ist 2027-0412 bei Musterstadt.').longestSentence).toBe(24);
    const zh = SIMPLIFICATION_CASES.find((c) => c.language === 'zh')!;
    expect(checkSimplification(zh, '您的预约是2027年3月16日上午8:45。请空腹来。22点以后不要吃东西。可以喝水。')).toMatchObject({ sentences: 4, lost: [], unsaid: [] });
  });
});

describe('Evaluation set: signs in an answer to “Wort finden”', () => {
  const hairdryer = WORD_CASES.find((c) => c.id === 'de-1')!;

  it('counts an accepted word among the first three lines, numbered or not', () => {
    expect(checkWords(hairdryer, 'Föhn\nHaartrockner\nHandtuch')).toEqual({ place: 1, lines: 3 });
    expect(checkWords(hairdryer, '1. Handtuch\n2. der Föhn')).toEqual({ place: 2, lines: 2 });
    expect(checkWords(hairdryer, 'Handtuch\nBürste\nKamm\nFöhn')).toEqual({ place: null, lines: 4 });
  });

  it('reports per language, the missing tasks and the time', () => {
    const report = evalReport('word-finding', [{ id: 'de-1', answer: 'Föhn', ms: 900 }, { id: 'de-2', answer: 'Herd', ms: 1500 }]);
    expect(report).toContain('de: 1 of 2 among the first three, 1 first, 0 with more than three lines');
    expect(report).toContain('128 tasks without an answer');
    expect(report).toContain('time: median 1500 ms, longest 1500 ms (2 answers timed)');
    expect(evalReport('text-simplification', [{ id: 'de-bill', answer: GOOD }])).toContain('de-bill: no sign of a loss · 7 sentences');
  });
});

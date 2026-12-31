/**
 * One set of tasks for every service and model that could serve an AI use of the app (src/lib/ai.ts), so that a new
 * one is judged on the same tasks as the last. This file asks no model: it writes the requests exactly as the app
 * sends them and checks answers that somebody collected. Run: scripts/ai-eval.mjs. Sheet for the person who judges
 * and the meaning of each sign: docs/ai-providers.md.
 */
import simplification from '../../evals/text-simplification.json';
import wordFinding from '../../evals/word-finding.json';
import type { AiUse } from './ai';
import { LANGUAGES, type Language } from './bases';
import { readingTexts } from './reading-texts';
import { WORD_SERVERPROMPT } from './word-prompt';

export interface SimplificationCase {
  id: string;
  language: Language;
  text: string;
  /** Names, numbers, prices, dates and times that the answer must still contain as written. */
  keep: string[];
  /** Per group one of these wordings must be in the answer: a sign that a negation or a permission survived. */
  mustSay: string[][];
}
export interface WordCase {
  id: string;
  language: Language;
  description: string;
  accepted: string[];
}
export interface Answer {
  id: string;
  answer: string;
  /** From sending to the complete answer. */
  ms?: number;
}

export const SIMPLIFICATION_CASES = simplification.cases as SimplificationCase[];
export const WORD_CASES: WordCase[] = LANGUAGES.flatMap((language) =>
  ((wordFinding as unknown as Record<Language, [string, string[]][]>)[language] ?? []).map(([description, accepted], i) => ({ id: `${language}-${i + 1}`, language, description, accepted })),
);

/** The requests as the app sends them, to be given to the service under test one by one. */
export function evalRequests(use: AiUse): { id: string; language: Language; request: string }[] {
  if (use === 'word-finding') return WORD_CASES.map((c) => ({ id: c.id, language: c.language, request: WORD_SERVERPROMPT[c.language].replace('{beschreibung}', () => c.description) }));
  return SIMPLIFICATION_CASES.map((c) => ({ id: c.id, language: c.language, request: readingTexts(c.language).prompt.replace('{text}', () => c.text) }));
}

const squeezed = (text: string) => text.toLowerCase().replace(/\s+/g, '');
// Not the number of a list item at the start of a line.
const numbers = (text: string) => text.replace(/^\s*\d+[.)]\s/gm, '').match(/\d+(?:[.,:]\d+)*/g) ?? [];
/** A dot after a digit is a date or an amount far more often than the end of a sentence. */
const sentences = (text: string) => text.split(/(?<=[!?。！？]|(?<!\d)\.)\s+|\n+|(?<=[。！？])/).map((s) => s.trim()).filter((s) => /\p{L}/u.test(s));
// Chinese has no spaces: two characters count as one word, which is about the length of its words.
const words = (sentence: string, language: Language) => (language === 'zh' ? Math.ceil(sentence.replace(/[^\p{Script=Han}]/gu, '').length / 2) : sentence.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length);

export interface SimplificationFinding {
  /** Of `keep`, what is no longer in the answer as written. */
  lost: string[];
  /** Groups of `mustSay` of which no wording was found. */
  unsaid: string[][];
  /** Numbers in the answer that the text does not contain. */
  invented: string[];
  sentences: number;
  wordsPerSentence: number;
  longestSentence: number;
  /** Length of the answer against the text; an explanation several times as long is not simpler. */
  lengthRatio: number;
}

export function checkSimplification(c: SimplificationCase, answer: string): SimplificationFinding {
  const said = squeezed(answer);
  const known = new Set(numbers(c.text));
  const lengths = sentences(answer).map((s) => words(s, c.language));
  return {
    lost: c.keep.filter((k) => !said.includes(squeezed(k))),
    unsaid: c.mustSay.filter((group) => !group.some((wording) => said.includes(squeezed(wording)))),
    invented: [...new Set(numbers(answer).filter((n) => !known.has(n) && !known.has(n.replace(/[.,:]$/, ''))))],
    sentences: lengths.length,
    wordsPerSentence: lengths.length ? Math.round((lengths.reduce((a, b) => a + b, 0) / lengths.length) * 10) / 10 : 0,
    longestSentence: Math.max(0, ...lengths),
    lengthRatio: Math.round((answer.trim().length / c.text.length) * 100) / 100,
  };
}

export interface WordFinding {
  /** Place of the first accepted word among the lines of the answer, from 1; null if none of the first three is one. */
  place: number | null;
  /** More than three lines is more than the person can take in. */
  lines: number;
}

export function checkWords(c: WordCase, answer: string): WordFinding {
  const lines = answer.split('\n').map((line) => line.toLowerCase().replace(/^[\s\d.)\-–•*]+/, '').trim()).filter(Boolean);
  const at = lines.slice(0, 3).findIndex((line) => c.accepted.some((word) => line.includes(word)));
  return { place: at < 0 ? null : at + 1, lines: lines.length };
}

const median = (values: number[]) => (values.length ? [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]! : null);

/** What the signs say about a set of answers, per language and as lines for the person who judges. */
export function evalReport(use: AiUse, answers: Answer[]): string {
  const by = new Map(answers.map((a) => [a.id, a]));
  const lines: string[] = [];
  const times = answers.flatMap((a) => (typeof a.ms === 'number' ? [a.ms] : []));
  if (use === 'word-finding') {
    for (const language of LANGUAGES) {
      const cases = WORD_CASES.filter((c) => c.language === language && by.has(c.id));
      if (!cases.length) continue;
      const found = cases.map((c) => checkWords(c, by.get(c.id)!.answer));
      lines.push(`${language}: ${found.filter((f) => f.place !== null).length} of ${cases.length} among the first three, ${found.filter((f) => f.place === 1).length} first, ${found.filter((f) => f.lines > 3).length} with more than three lines`);
    }
  } else {
    for (const c of SIMPLIFICATION_CASES) {
      const a = by.get(c.id);
      if (!a) continue;
      const f = checkSimplification(c, a.answer);
      const signs = [
        f.lost.length ? `lost: ${f.lost.join(' | ')}` : '',
        f.unsaid.length ? `not found: ${f.unsaid.map((g) => g[0]).join(' | ')}` : '',
        f.invented.length ? `numbers not in the text: ${f.invented.join(' ')}` : '',
      ].filter(Boolean);
      lines.push(`${c.id}: ${signs.length ? signs.join('; ') : 'no sign of a loss'} · ${f.sentences} sentences, ${f.wordsPerSentence} words each, longest ${f.longestSentence} · ${f.lengthRatio} × the text`);
    }
  }
  const missing = (use === 'word-finding' ? WORD_CASES : SIMPLIFICATION_CASES).filter((c) => !by.has(c.id)).length;
  if (missing) lines.push(`${missing} tasks without an answer`);
  const middle = median(times);
  if (middle !== null) lines.push(`time: median ${middle} ms, longest ${Math.max(...times)} ms (${times.length} answers timed)`);
  return lines.join('\n');
}

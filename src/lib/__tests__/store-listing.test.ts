import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOARD_TEXTS } from '../board-texts';
import { TERMS } from '../terms';

const [, ...languages] = readFileSync('docs/store-listing.md', 'utf8').split(/^## /m);

const names = languages.map((part) => part.slice(0, part.indexOf('\n')).trim());

it('the store texts exist in all 13 languages', () => {
  expect(names.sort()).toEqual(Object.keys(TERMS).sort());
});

it('the search title of the topics page names what its heading says', () => {
  for (const [language, { topics }] of Object.entries(TERMS)) expect(BOARD_TEXTS[language as keyof typeof TERMS].seoTitle.toLowerCase(), language).toContain(topics.toLowerCase());
});

describe.each(languages.map((part) => [part.slice(0, part.indexOf('\n')).trim(), part] as const))('Store listing: %s', (_, part) => {
  const texts = Object.fromEntries(part.split(/^### /m).slice(1).map((s) => [s.slice(0, s.indexOf('\n')).split(' (')[0]!, s.slice(s.indexOf('\n')).trim()]));

  it.each([
    ['Name', 30],
    ['Subtitle', 30],
    ['Short description', 80],
    ['Description', 4000],
  ])('%s has at most %i characters', (field, most) => {
    expect(texts[field]!.length).toBeGreaterThan(0);
    expect(texts[field]!.length).toBeLessThanOrEqual(most);
  });

  it('the keywords fit into 100 bytes', () => {
    expect(texts.Keywords).toBeTruthy();
    expect(Buffer.byteLength(texts.Keywords!)).toBeLessThanOrEqual(100);
  });

  it('names no price and no other platform', () => {
    expect(Object.values(texts).join('\n')).not.toMatch(/kostenlos|gratis|gratuit|gratuito|bezpłatn|ücretsiz|безкоштовн|бесплатн|免费|\bfree\b|android|google|iphone|ipad|apple|browser/i);
  });
});

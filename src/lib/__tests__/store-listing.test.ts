import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const [, ...languages] = readFileSync('docs/store-listing.md', 'utf8').split(/^## /m);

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
    expect(Object.values(texts).join('\n')).not.toMatch(/kostenlos|gratis|\bfree\b|android|google|iphone|ipad|apple|browser/i);
  });
});

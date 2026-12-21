import { describe, expect, it } from 'vitest';
import { backTarget } from '../../../native/web/return-link';
import { fontFactor } from '../../../native/web/font-size';

describe('Return link into the app', () => {
  it.each(['', 'de/', 'fr/', 'it/', 'sv/', 'es/', 'pt/', 'nl/', 'pl/'])('leads /app/%swrite/ to the write page', (language) => {
    expect(backTarget(`https://tapforwords.app/app/${language}write/#wort=Apfel`)).toBe(`/${language}write/#wort=Apfel`);
  });

  it.each([
    'https://example.com/app/de/write/#wort=Apfel',
    'http://tapforwords.app/app/de/write/#wort=Apfel',
    'https://tapforwords.app/app/de/help/#wort=Apfel',
    'https://tapforwords.app/de/write/#wort=Apfel',
    'https://tapforwords.app/app/de/write/',
    `https://tapforwords.app/app/de/write/#wort=${'a'.repeat(400)}`,
    'javascript:alert(1)',
    'kein Link',
  ])('rejects %s', (address) => expect(backTarget(address)).toBeNull());
});

describe('iPhone text size', () => {
  it.each([
    [17, 100],
    [25.5, 150],
    [53, 200],
    [14, 100],
    [NaN, 100],
  ])('%s px gives %s %%', (px, factor) => expect(fontFactor(px!)).toBe(factor));
});

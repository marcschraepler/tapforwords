import { describe, expect, it } from 'vitest';
import { parseAcceptLanguage, sprechhilfeZielFuerSprachen } from '../sprechhilfe-sprache';

describe('Speech aid language detection', () => {
  it('parses Accept-Language by descending priority', () => {
    expect(parseAcceptLanguage('de-CH;q=0.7, fr-CH, en;q=0.8')).toEqual(['fr-ch', 'en', 'de-ch']);
    expect(parseAcceptLanguage('*')).toEqual([]);
    expect(parseAcceptLanguage(null)).toEqual([]);
  });

  it('recognises Swiss and international languages and falls back to English for unknown ones', () => {
    expect(sprechhilfeZielFuerSprachen(['fr-ch', 'de-ch'])).toBe('fr');
    expect(sprechhilfeZielFuerSprachen(['it-ch'])).toBe('it');
    expect(sprechhilfeZielFuerSprachen(['de-ch'])).toBe('de');
    expect(sprechhilfeZielFuerSprachen(['pt-br', 'en'])).toBe('pt');
    expect(sprechhilfeZielFuerSprachen(['es-419'])).toBe('es');
    expect(sprechhilfeZielFuerSprachen(['nl-be'])).toBe('nl');
    expect(sprechhilfeZielFuerSprachen(['pl-pl'])).toBe('pl');
    expect(sprechhilfeZielFuerSprachen(['uk', 'ja'])).toBe('en');
    expect(sprechhilfeZielFuerSprachen(['uk', 'de'])).toBe('de');
    expect(sprechhilfeZielFuerSprachen([])).toBe('de');
  });
});

import { describe, expect, it } from 'vitest';
import { parseAcceptLanguage, appTargetForLanguages } from '../language';

describe('Speech aid language detection', () => {
  it('parses Accept-Language by descending priority', () => {
    expect(parseAcceptLanguage('de-CH;q=0.7, fr-CH, en;q=0.8')).toEqual(['fr-ch', 'en', 'de-ch']);
    expect(parseAcceptLanguage('*')).toEqual([]);
    expect(parseAcceptLanguage(null)).toEqual([]);
  });

  it('recognises Swiss and international languages and falls back to English for unknown ones', () => {
    expect(appTargetForLanguages(['fr-ch', 'de-ch'])).toBe('fr');
    expect(appTargetForLanguages(['it-ch'])).toBe('it');
    expect(appTargetForLanguages(['de-ch'])).toBe('de');
    expect(appTargetForLanguages(['pt-br', 'en'])).toBe('pt');
    expect(appTargetForLanguages(['es-419'])).toBe('es');
    expect(appTargetForLanguages(['nl-be'])).toBe('nl');
    expect(appTargetForLanguages(['pl-pl'])).toBe('pl');
    expect(appTargetForLanguages(['ko', 'ja'])).toBe('en');
    expect(appTargetForLanguages(['ko', 'de'])).toBe('de');
    expect(appTargetForLanguages(['uk-UA', 'de'])).toBe('uk');
    expect(appTargetForLanguages(['tr-TR', 'de'])).toBe('tr');
    expect(appTargetForLanguages(['ru-RU', 'de'])).toBe('ru');
    expect(appTargetForLanguages(['zh-Hans-CN', 'de'])).toBe('zh');
    expect(appTargetForLanguages([])).toBe('de');
  });
});

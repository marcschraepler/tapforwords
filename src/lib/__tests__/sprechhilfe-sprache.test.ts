import { describe, expect, it } from 'vitest';
import { parseAcceptLanguage, sprechhilfeZielFuerSprachen } from '../sprechhilfe-sprache';

describe('Sprechhilfe Spracherkennung', () => {
  it('parst Accept-Language nach absteigender Priorität', () => {
    expect(parseAcceptLanguage('de-CH;q=0.7, fr-CH, en;q=0.8')).toEqual(['fr-ch', 'en', 'de-ch']);
    expect(parseAcceptLanguage('*')).toEqual([]);
    expect(parseAcceptLanguage(null)).toEqual([]);
  });

  it('erkennt Schweizer und internationale Sprachen und fällt bei unbekannten Sprachen auf Englisch zurück', () => {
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

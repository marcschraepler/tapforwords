import { describe, expect, it } from 'vitest';
import { entscheideStimme, geschlecht } from '../sprechhilfe-stimme';

const stimme = (voiceURI: string, lang = 'de-DE') => ({ voiceURI, name: 'Deutsch 1', lang, localService: true });

describe('Android-Stimmen', () => {
  it('kennt das Geschlecht aus der Kennung', () => {
    expect(geschlecht(stimme('de-de-x-deb-local'))).toBe('m');
    expect(geschlecht(stimme('de-DE-language'))).toBe('w');
    expect(geschlecht(stimme('de-de-x-neu-local'))).toBeNull();
  });

  it('spricht eigene Sätze männlich, wenn männlich gewählt ist', () => {
    const stimmen = [stimme('de-de-x-dea-local'), stimme('de-de-x-deb-local')];
    expect(entscheideStimme(stimmen, 'de', null, 'm')).toEqual({ typ: 'geraet', stimme: stimmen[1] });
  });
});

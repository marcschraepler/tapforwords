import { describe, expect, it } from 'vitest';
import { decideVoice, gender } from '../voice';

const voice = (voiceURI: string, lang = 'de-DE') => ({ voiceURI, name: 'Deutsch 1', lang, localService: true });

describe('Android voices', () => {
  it('knows the gender from the identifier', () => {
    expect(gender(voice('de-de-x-deb-local'))).toBe('m');
    expect(gender(voice('de-DE-language'))).toBe('w');
    expect(gender(voice('de-de-x-neu-local'))).toBeNull();
  });

  it('speaks custom sentences in a male voice when male is selected', () => {
    const voices = [voice('de-de-x-dea-local'), voice('de-de-x-deb-local')];
    expect(decideVoice(voices, 'de', null, 'm')).toEqual({ typ: 'geraet', stimme: voices[1] });
  });
});

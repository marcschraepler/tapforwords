import { describe, expect, it } from 'vitest';
import { entscheideStimme } from '../sprechhilfe-stimme';

const stimme = (name: string, voiceURI = name, lang = 'de-DE') => ({ name, voiceURI, lang, localService: true });
const android = [stimme('Deutsch Deutschland')];
const iphone = [stimme('Anna', 'com.apple.voice.compact.de-DE.Anna')];

describe('Sprechhilfe: das gewünschte Geschlecht geht vor', () => {
  it('bleibt ohne Wunsch bei der Gerätestimme', () => {
    expect(entscheideStimme(android, 'de')).toEqual({ typ: 'geraet', stimme: android[0] });
    expect(entscheideStimme([], 'de')).toBeNull();
  });

  it('nimmt die mitgelieferte Stimme, wenn das Gerät kein Geschlecht ausweist', () => {
    expect(entscheideStimme(android, 'de', null, 'w')).toEqual({ typ: 'sprechhilfe', art: 'w' });
    expect(entscheideStimme(android, 'de', null, 'm')).toEqual({ typ: 'sprechhilfe', art: 'm' });
    expect(entscheideStimme([], 'de', null, 'm')).toEqual({ typ: 'sprechhilfe', art: 'm' });
  });

  it('nimmt die passende Gerätestimme, sonst die mitgelieferte', () => {
    expect(entscheideStimme(iphone, 'de', null, 'w')).toEqual({ typ: 'geraet', stimme: iphone[0] });
    expect(entscheideStimme(iphone, 'de', null, 'm')).toEqual({ typ: 'sprechhilfe', art: 'm' });
  });

  it('achtet die ausdrückliche Wahl, aber nie gegen das gewünschte Geschlecht', () => {
    expect(entscheideStimme(iphone, 'de', 'sprechhilfe:w', 'w')).toEqual({ typ: 'sprechhilfe', art: 'w' });
    expect(entscheideStimme(iphone, 'de', 'sprechhilfe:m', 'w')).toEqual({ typ: 'geraet', stimme: iphone[0] });
  });
});

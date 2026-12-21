import { describe, expect, it } from 'vitest';
import { entscheideStimme } from '../sprechhilfe-stimme';

const stimme = (name: string, voiceURI = name, lang = 'de-DE') => ({ name, voiceURI, lang, localService: true });
const android = [stimme('Deutsch Deutschland')];
const iphone = [stimme('Anna', 'com.apple.voice.compact.de-DE.Anna')];

describe('Sprechhilfe: the wanted gender takes precedence', () => {
  it('stays with the device voice without a preference', () => {
    expect(entscheideStimme(android, 'de')).toEqual({ typ: 'geraet', stimme: android[0] });
    expect(entscheideStimme([], 'de')).toBeNull();
  });

  it('takes the bundled voice when the device states no gender', () => {
    expect(entscheideStimme(android, 'de', null, 'w')).toEqual({ typ: 'sprechhilfe', art: 'w' });
    expect(entscheideStimme(android, 'de', null, 'm')).toEqual({ typ: 'sprechhilfe', art: 'm' });
    expect(entscheideStimme([], 'de', null, 'm')).toEqual({ typ: 'sprechhilfe', art: 'm' });
  });

  it('takes the matching device voice, otherwise the bundled one', () => {
    expect(entscheideStimme(iphone, 'de', null, 'w')).toEqual({ typ: 'geraet', stimme: iphone[0] });
    expect(entscheideStimme(iphone, 'de', null, 'm')).toEqual({ typ: 'sprechhilfe', art: 'm' });
  });

  it('respects the explicit choice, but never against the wanted gender', () => {
    expect(entscheideStimme(iphone, 'de', 'sprechhilfe:w', 'w')).toEqual({ typ: 'sprechhilfe', art: 'w' });
    expect(entscheideStimme(iphone, 'de', 'sprechhilfe:m', 'w')).toEqual({ typ: 'geraet', stimme: iphone[0] });
  });
});

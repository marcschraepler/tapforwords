import { describe, expect, it } from 'vitest';
import { decideVoice } from '../voice';

const voice = (name: string, voiceURI = name, lang = 'de-DE') => ({ name, voiceURI, lang, localService: true });
const android = [voice('Deutsch Deutschland')];
const iphone = [voice('Anna', 'com.apple.voice.compact.de-DE.Anna')];

describe('Sprechhilfe: the wanted gender takes precedence', () => {
  it('stays with the device voice without a preference', () => {
    expect(decideVoice(android, 'de')).toEqual({ typ: 'geraet', stimme: android[0] });
    expect(decideVoice([], 'de')).toBeNull();
  });

  it('takes the bundled voice when the device states no gender', () => {
    expect(decideVoice(android, 'de', null, 'w')).toEqual({ typ: 'sprechhilfe', art: 'w' });
    expect(decideVoice(android, 'de', null, 'm')).toEqual({ typ: 'sprechhilfe', art: 'm' });
    expect(decideVoice([], 'de', null, 'm')).toEqual({ typ: 'sprechhilfe', art: 'm' });
  });

  it('takes the matching device voice, otherwise the bundled one', () => {
    expect(decideVoice(iphone, 'de', null, 'w')).toEqual({ typ: 'geraet', stimme: iphone[0] });
    expect(decideVoice(iphone, 'de', null, 'm')).toEqual({ typ: 'sprechhilfe', art: 'm' });
  });

  it('respects the explicit choice, but never against the wanted gender', () => {
    expect(decideVoice(iphone, 'de', 'sprechhilfe:w', 'w')).toEqual({ typ: 'sprechhilfe', art: 'w' });
    expect(decideVoice(iphone, 'de', 'sprechhilfe:m', 'w')).toEqual({ typ: 'geraet', stimme: iphone[0] });
  });
});

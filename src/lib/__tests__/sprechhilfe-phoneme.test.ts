import { describe, expect, it } from 'vitest';
import { lauteZuNummern, zerlege } from '../sprechhilfe-phoneme';

describe('Tap for Words: preparation for the on-device voice', () => {
  it('splits at punctuation and keeps it', () => {
    expect(zerlege('I need help, please.')).toEqual([{ stueck: 'I need help', zeichen: ',' }, { stueck: 'please', zeichen: '.' }]);
    expect(zerlege('Wo ist … ?!')).toEqual([{ stueck: 'Wo ist', zeichen: '…' }]);
    expect(zerlege('Hallo')).toEqual([{ stueck: 'Hallo', zeichen: '' }]);
  });

  it('sets start, pauses and end like Piper and omits unknown symbols', () => {
    const tabelle = { _: [0], '^': [1], $: [2], a: [14], '̃': [99] };
    expect(lauteZuNummern('a§', tabelle)).toEqual([1, 0, 14, 0, 2]);
    expect(lauteZuNummern('ã', tabelle)).toEqual([1, 0, 14, 0, 99, 0, 2]);
  });
});

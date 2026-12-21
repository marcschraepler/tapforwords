import { describe, expect, it } from 'vitest';
import { soundsToNumbers, split } from '../phonemes';

describe('Tap for Words: preparation for the on-device voice', () => {
  it('splits at punctuation and keeps it', () => {
    expect(split('I need help, please.')).toEqual([{ piece: 'I need help', sign: ',' }, { piece: 'please', sign: '.' }]);
    expect(split('Wo ist … ?!')).toEqual([{ piece: 'Wo ist', sign: '…' }]);
    expect(split('Hallo')).toEqual([{ piece: 'Hallo', sign: '' }]);
  });

  it('sets start, pauses and end like Piper and omits unknown symbols', () => {
    const table = { _: [0], '^': [1], $: [2], a: [14], '̃': [99] };
    expect(soundsToNumbers('a§', table)).toEqual([1, 0, 14, 0, 2]);
    expect(soundsToNumbers('ã', table)).toEqual([1, 0, 14, 0, 99, 0, 2]);
  });
});

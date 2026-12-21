import { describe, expect, it } from 'vitest';
import { VOICES_FRONT, partsVoices } from '../voice';

const s = (name: string, lang: string) => ({ name, lang, localService: true, voiceURI: name });

describe('teileStimmen', () => {
  it('shows all voices when there are few', () => {
    const all = [s('A', 'en-US'), s('B', 'en-GB')];
    expect(partsVoices(all)).toEqual({ front: all, rest: [] });
  });

  it('shows the region of the first voice up front, at most five', () => {
    const all = [...'ABCDEFG'.split('').map((n) => s(n, 'en-US')), s('Daniel', 'en-GB'), s('Moira', 'en-IE')];
    const { front, rest } = partsVoices(all);
    expect(front.map((v) => v.name)).toEqual(['A', 'B', 'C', 'D', 'E']);
    expect(front).toHaveLength(VOICES_FRONT);
    expect(rest.map((v) => v.name)).toEqual(['F', 'G', 'Daniel', 'Moira']);
  });

  it('fills up to three and keeps the chosen voice up front', () => {
    const all = [s('Samantha', 'en-US'), s('Daniel', 'en-GB'), s('Moira', 'en-IE'), s('Karen', 'en-AU'), s('Rishi', 'en-IN'), s('Tessa', 'en-ZA')];
    const { front, rest } = partsVoices(all, 'Tessa');
    expect(front.map((v) => v.name)).toEqual(['Samantha', 'Daniel', 'Moira', 'Tessa']);
    expect(rest.map((v) => v.name)).toEqual(['Karen', 'Rishi']);
  });
});

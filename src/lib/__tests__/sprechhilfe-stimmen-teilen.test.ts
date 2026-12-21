import { describe, expect, it } from 'vitest';
import { STIMMEN_VORN, teileStimmen } from '../sprechhilfe-stimme';

const s = (name: string, lang: string) => ({ name, lang, localService: true, voiceURI: name });

describe('teileStimmen', () => {
  it('shows all voices when there are few', () => {
    const alle = [s('A', 'en-US'), s('B', 'en-GB')];
    expect(teileStimmen(alle)).toEqual({ vorn: alle, rest: [] });
  });

  it('shows the region of the first voice up front, at most five', () => {
    const alle = [...'ABCDEFG'.split('').map((n) => s(n, 'en-US')), s('Daniel', 'en-GB'), s('Moira', 'en-IE')];
    const { vorn, rest } = teileStimmen(alle);
    expect(vorn.map((v) => v.name)).toEqual(['A', 'B', 'C', 'D', 'E']);
    expect(vorn).toHaveLength(STIMMEN_VORN);
    expect(rest.map((v) => v.name)).toEqual(['F', 'G', 'Daniel', 'Moira']);
  });

  it('fills up to three and keeps the chosen voice up front', () => {
    const alle = [s('Samantha', 'en-US'), s('Daniel', 'en-GB'), s('Moira', 'en-IE'), s('Karen', 'en-AU'), s('Rishi', 'en-IN'), s('Tessa', 'en-ZA')];
    const { vorn, rest } = teileStimmen(alle, 'Tessa');
    expect(vorn.map((v) => v.name)).toEqual(['Samantha', 'Daniel', 'Moira', 'Tessa']);
    expect(rest.map((v) => v.name)).toEqual(['Karen', 'Rishi']);
  });
});

import { describe, expect, it } from 'vitest';
import { STIMMEN_VORN, teileStimmen } from '../sprechhilfe-stimme';

const s = (name: string, lang: string) => ({ name, lang, localService: true, voiceURI: name });

describe('teileStimmen', () => {
  it('zeigt bei wenigen Stimmen alle', () => {
    const alle = [s('A', 'en-US'), s('B', 'en-GB')];
    expect(teileStimmen(alle)).toEqual({ vorn: alle, rest: [] });
  });

  it('zeigt vorn die Region der ersten Stimme, höchstens fünf', () => {
    const alle = [...'ABCDEFG'.split('').map((n) => s(n, 'en-US')), s('Daniel', 'en-GB'), s('Moira', 'en-IE')];
    const { vorn, rest } = teileStimmen(alle);
    expect(vorn.map((v) => v.name)).toEqual(['A', 'B', 'C', 'D', 'E']);
    expect(vorn).toHaveLength(STIMMEN_VORN);
    expect(rest.map((v) => v.name)).toEqual(['F', 'G', 'Daniel', 'Moira']);
  });

  it('füllt auf drei auf und hält die gewählte Stimme vorn', () => {
    const alle = [s('Samantha', 'en-US'), s('Daniel', 'en-GB'), s('Moira', 'en-IE'), s('Karen', 'en-AU'), s('Rishi', 'en-IN'), s('Tessa', 'en-ZA')];
    const { vorn, rest } = teileStimmen(alle, 'Tessa');
    expect(vorn.map((v) => v.name)).toEqual(['Samantha', 'Daniel', 'Moira', 'Tessa']);
    expect(rest.map((v) => v.name)).toEqual(['Karen', 'Rishi']);
  });
});

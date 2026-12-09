import { describe, expect, it } from 'vitest';
import { lauteZuNummern, zerlege } from '../sprechhilfe-phoneme';

describe('Sprechhilfe: Vorbereitung für die Stimme auf dem Gerät', () => {
  it('trennt an Satzzeichen und behält sie', () => {
    expect(zerlege('I need help, please.')).toEqual([{ stueck: 'I need help', zeichen: ',' }, { stueck: 'please', zeichen: '.' }]);
    expect(zerlege('Wo ist … ?!')).toEqual([{ stueck: 'Wo ist', zeichen: '…' }]);
    expect(zerlege('Hallo')).toEqual([{ stueck: 'Hallo', zeichen: '' }]);
  });

  it('setzt Anfang, Pausen und Ende wie Piper und lässt Unbekanntes aus', () => {
    const tabelle = { _: [0], '^': [1], $: [2], a: [14], '̃': [99] };
    expect(lauteZuNummern('a§', tabelle)).toEqual([1, 0, 14, 0, 2]);
    expect(lauteZuNummern('ã', tabelle)).toEqual([1, 0, 14, 0, 99, 0, 2]);
  });
});

import { describe, expect, it } from 'vitest';
import { mengen } from '../client/sprechhilfe-texte';
import { sprechhilfe } from '../sprechhilfe';

describe('Sprechhilfe: Mehrzahl', () => {
  it('nutzt im Polnischen die Form für 2–4', () => {
    const t = sprechhilfe('pl').client;
    expect(mengen(t, 1, 1, 'pl')).toEqual({ saetze: '1 zdanie', fotos: '1 zdjęcie' });
    expect(mengen(t, 3, 22, 'pl')).toEqual({ saetze: '3 zdania', fotos: '22 zdjęcia' });
    expect(mengen(t, 5, 12, 'pl')).toEqual({ saetze: '5 zdań', fotos: '12 zdjęć' });
  });

  it('bleibt in Sprachen ohne eigene Form bei „viele“', () => {
    expect(mengen(sprechhilfe('de').client, 3, 2, 'de').saetze).toBe('3 Sätze');
  });
});

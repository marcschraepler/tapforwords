import { describe, expect, it } from 'vitest';
import { quantities } from '../client/texts';
import { appContent } from '../app';

describe('Sprechhilfe: plurals', () => {
  it('uses the form for 2–4 in Polish', () => {
    const t = appContent('pl').client;
    expect(quantities(t, 1, 1, 'pl')).toEqual({ saetze: '1 zdanie', fotos: '1 zdjęcie' });
    expect(quantities(t, 3, 22, 'pl')).toEqual({ saetze: '3 zdania', fotos: '22 zdjęcia' });
    expect(quantities(t, 5, 12, 'pl')).toEqual({ saetze: '5 zdań', fotos: '12 zdjęć' });
  });

  it('stays with “viele” in languages without their own form', () => {
    expect(quantities(appContent('de').client, 3, 2, 'de').saetze).toBe('3 Sätze');
  });
});

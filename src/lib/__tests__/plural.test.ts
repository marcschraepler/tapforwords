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

  it('uses the forms for 2–4 and for 21 in Ukrainian', () => {
    const t = appContent('uk').client;
    expect(quantities(t, 1, 1, 'uk')).toEqual({ saetze: '1 фраза', fotos: '1 фото' });
    expect(quantities(t, 3, 2, 'uk')).toEqual({ saetze: '3 фрази', fotos: '2 фото' });
    expect(quantities(t, 5, 12, 'uk')).toEqual({ saetze: '5 фраз', fotos: '12 фото' });
    expect(quantities(t, 21, 21, 'uk')).toEqual({ saetze: '21 фраза', fotos: '21 фото' });
  });

  it('uses the forms for 2–4 and for 21 in Russian', () => {
    const t = appContent('ru').client;
    expect(quantities(t, 1, 1, 'ru')).toEqual({ saetze: '1 фраза', fotos: '1 фото' });
    expect(quantities(t, 3, 2, 'ru')).toEqual({ saetze: '3 фразы', fotos: '2 фото' });
    expect(quantities(t, 5, 12, 'ru')).toEqual({ saetze: '5 фраз', fotos: '12 фото' });
    expect(quantities(t, 21, 21, 'ru')).toEqual({ saetze: '21 фраза', fotos: '21 фото' });
  });

  it('stays with “viele” in languages without their own form', () => {
    expect(quantities(appContent('de').client, 3, 2, 'de').saetze).toBe('3 Sätze');
  });
});

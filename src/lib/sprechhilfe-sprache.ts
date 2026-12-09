import { SPRACHEN, type Sprache } from './sprechhilfe-basen';

const UNTERSTUETZT = new Set<string>(SPRACHEN);

/** Parst den HTTP-Header `Accept-Language` nach absteigender Gewichtung (`q`). */
export function parseAcceptLanguage(header: string | null | undefined): string[] {
  if (!header) return [];
  return header
    .split(',')
    .map((teil, index) => {
      const [rawLang, ...params] = teil.trim().split(';');
      const lang = rawLang.trim().toLowerCase();
      let q = 1;
      for (const p of params) {
        const m = p.trim().match(/^q=([0-9.]+)$/);
        if (m) q = Number.parseFloat(m[1]);
      }
      return { lang, q: Number.isFinite(q) ? q : 0, index };
    })
    .filter((e) => e.lang && e.lang !== '*' && e.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index)
    .map((e) => e.lang);
}

/**
 * Ermittelt aus einer priorisierten Sprachliste (`Accept-Language` oder `navigator.languages`)
 * die passende unterstützte Sprechhilfe-Sprache; unbekannte Sprachen fallen auf Englisch (`en`) zurück.
 */
export function sprechhilfeZielFuerSprachen(sprachen: readonly string[]): Sprache {
  for (const eintrag of sprachen) {
    const basis = eintrag.trim().toLowerCase().split(/[-_]/)[0];
    if (UNTERSTUETZT.has(basis)) return basis as Sprache;
  }
  return sprachen.length > 0 ? 'en' : 'de';
}

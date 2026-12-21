import { LANGUAGES, type Language } from './bases';

const SUPPORTED = new Set<string>(LANGUAGES);

/** Parses the HTTP header `Accept-Language` by descending weight (`q`). */
export function parseAcceptLanguage(header: string | null | undefined): string[] {
  if (!header) return [];
  return header
    .split(',')
    .map((part, index) => {
      const [rawLang, ...params] = part.trim().split(';');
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
 * Determines the matching supported Tap for Words language from a prioritised language list
 * (`Accept-Language` or `navigator.languages`); unknown languages fall back to English (`en`).
 */
export function appTargetForLanguages(languages: readonly string[]): Language {
  for (const entry of languages) {
    const base = entry.trim().toLowerCase().split(/[-_]/)[0];
    if (SUPPORTED.has(base)) return base as Language;
  }
  return languages.length > 0 ? 'en' : 'de';
}

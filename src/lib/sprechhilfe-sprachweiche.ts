import { SPRECHHILFE_BASEN } from './sprechhilfe-basen';
import { parseAcceptLanguage, sprechhilfeZielFuerSprachen } from './sprechhilfe-sprache';

/**
 * Server-side language switch for the start page `/` (Cloudflare middleware).
 * Returns the target, or null if the English start page should remain.
 * An own language choice (cookie `sh_lang`) takes precedence over `Accept-Language`.
 * No redirect when the installed app starts (`?von=`), on navigation within the site
 * (Safari deletes the cookie after 7 days), without a language header (search engines) and for English.
 */
export function sprachweicheZiel(url: URL, methode: string, acceptLanguage: string | null, cookie: string | null, referer: string | null = null): string | null {
  if (methode !== 'GET' && methode !== 'HEAD') return null;
  if (url.pathname !== '/') return null;
  if (url.searchParams.has('von')) return null;
  if (referer?.startsWith(`${url.origin}/`)) return null;
  const gewaehlt = cookie?.match(/(?:^|;\s*)sh_lang=([a-z]{2})\b/)?.[1];
  if (gewaehlt) return gewaehlt !== 'en' && Object.hasOwn(SPRECHHILFE_BASEN, gewaehlt) ? SPRECHHILFE_BASEN[gewaehlt as keyof typeof SPRECHHILFE_BASEN] + url.search : null;
  const sprachen = parseAcceptLanguage(acceptLanguage);
  if (!sprachen.length) return null;
  const ziel = sprechhilfeZielFuerSprachen(sprachen);
  if (ziel === 'en') return null;
  return SPRECHHILFE_BASEN[ziel] + url.search;
}

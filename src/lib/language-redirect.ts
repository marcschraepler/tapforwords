import { APP_BASES } from './bases';
import { parseAcceptLanguage, appTargetForLanguages } from './language';

/**
 * Server-side language switch for the start page `/` (Cloudflare middleware).
 * Returns the target, or null if the English start page should remain.
 * An own language choice (cookie `sh_lang`) takes precedence over `Accept-Language`.
 * No redirect when the installed app starts (`?von=`), on navigation within the site
 * (Safari deletes the cookie after 7 days), without a language header (search engines) and for English.
 */
export function languageRedirectTarget(url: URL, method: string, acceptLanguage: string | null, cookie: string | null, referer: string | null = null): string | null {
  if (method !== 'GET' && method !== 'HEAD') return null;
  if (url.pathname !== '/') return null;
  if (url.searchParams.has('von')) return null;
  if (referer?.startsWith(`${url.origin}/`)) return null;
  const chosen = cookie?.match(/(?:^|;\s*)sh_lang=([a-z]{2})\b/)?.[1];
  if (chosen) return chosen !== 'en' && Object.hasOwn(APP_BASES, chosen) ? APP_BASES[chosen as keyof typeof APP_BASES] + url.search : null;
  const languages = parseAcceptLanguage(acceptLanguage);
  if (!languages.length) return null;
  const target = appTargetForLanguages(languages);
  if (target === 'en') return null;
  return APP_BASES[target] + url.search;
}

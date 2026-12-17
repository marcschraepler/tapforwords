import { SPRECHHILFE_BASEN } from './sprechhilfe-basen';
import { parseAcceptLanguage, sprechhilfeZielFuerSprachen } from './sprechhilfe-sprache';

/**
 * Serverseitige Sprachweiche für die Startseite `/` (Cloudflare-Middleware).
 * Gibt das Ziel zurück oder null, wenn die englische Startseite bleiben soll.
 * Eine eigene Sprachwahl (Cookie `sh_lang`) geht vor `Accept-Language`.
 * Keine Weiterleitung beim Start der installierten App (`?von=`), beim Wechsel innerhalb der Seite
 * (Safari löscht das Cookie nach 7 Tagen), ohne Sprachangabe (Suchmaschinen) und für Englisch.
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

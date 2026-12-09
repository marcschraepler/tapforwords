/** Einheitliche Site-Origin für Canonicals, JSON-LD und OG-URLs (Fallback: Produktion). */
export function siteOriginFrom(site: URL | string | undefined): string {
  if (!site) return 'https://tapforwords.app';
  try {
    return new URL(site).origin;
  } catch {
    return 'https://tapforwords.app';
  }
}

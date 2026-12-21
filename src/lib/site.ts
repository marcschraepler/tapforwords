/** Uniform site origin for canonicals, JSON-LD and OG URLs (fallback: production). */
export function siteOriginFrom(site: URL | string | undefined): string {
  if (!site) return 'https://tapforwords.app';
  try {
    return new URL(site).origin;
  } catch {
    return 'https://tapforwords.app';
  }
}

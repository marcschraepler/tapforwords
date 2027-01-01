import { APP_BASES, LANGUAGES, type Language } from '../../src/lib/bases';
import { INSTALL_PARAMETER } from '../../src/lib/partner-context';
import { isPartnerId } from '../../src/lib/partners';
import { json, type PartnerContext } from '../../src/lib/server/env';

/**
 * The manifest of a language with the partner in its start address. An app on the home screen of an iPhone has a storage of its
 * own, and this address is all it learns from Safari. `id` stays the same, so it is the same app for the system.
 */
export async function onRequestGet({ request, env }: PartnerContext): Promise<Response> {
  const url = new URL(request.url);
  const language = url.searchParams.get('language') as Language;
  const id = url.searchParams.get('partner');
  if (!LANGUAGES.includes(language) || !isPartnerId(id) || !env.ASSETS) return json({ error: 'unknown' }, 404);
  const response = await env.ASSETS.fetch(new URL(`${APP_BASES[language]}manifest.webmanifest`, url));
  if (!response.ok) return json({ error: 'unavailable' }, 503);
  const manifest = (await response.json()) as { start_url: string };
  manifest.start_url += `&${INSTALL_PARAMETER}=${id}`;
  return json(manifest, 200, { 'Content-Type': 'application/manifest+json; charset=utf-8' });
}

import { publicPartner } from '../../../../../src/lib/partners';
import { json, type PartnerContext } from '../../../../../src/lib/server/env';
import { hasPreview, previewPage, previewPolicy } from '../../../../../src/lib/server/partner-preview';
import { PartnerError, partnerStore } from '../../../../../src/lib/server/partner-store';

/** A page of the website with the draft of one partner, for the frame in the administration. Behind functions/intern/_middleware.ts. */
export async function onRequestGet({ request, env, params }: PartnerContext): Promise<Response> {
  const url = new URL(request.url);
  const parts = [params.path ?? []].flat().filter(Boolean);
  const path = parts.length ? `/${parts.join('/')}/` : '/';
  if (!env.PARTNERS_DB || !env.ASSETS) return json({ error: 'Die Datenbank ist nicht verbunden.' }, 503);
  if (!hasPreview(path) || !/^[1-9]\d{0,9}$/.test(String(params.key))) return json({ error: 'Nicht gefunden.' }, 404);
  try {
    const partner = await partnerStore(env.PARTNERS_DB, env.TFW_DEMO_PARTNERS === '1').get(Number(params.key));
    const page = await env.ASSETS.fetch(new URL(path, url));
    if (!page.ok) return json({ error: 'Die Seite fehlt in diesem Stand der Website.' }, 503);
    const headers = new Headers(page.headers);
    for (const name of ['Content-Length', 'Content-Encoding', 'ETag', 'Last-Modified']) headers.delete(name);
    headers.set('X-Frame-Options', 'SAMEORIGIN');
    headers.set('Content-Security-Policy', previewPolicy(headers.get('Content-Security-Policy')));
    return new Response(previewPage(await page.text(), path, publicPartner(partner.id, partner.draft, partner.revision), url.searchParams.has('print')), { headers });
  } catch (error) {
    if (error instanceof PartnerError) return json({ error: error.message }, error.status);
    throw error;
  }
}

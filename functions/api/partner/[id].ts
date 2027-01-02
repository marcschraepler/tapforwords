import { isDemo, isPartnerId } from '../../../src/lib/partners';
import { json, type PartnerContext } from '../../../src/lib/server/env';
import { partnerStore } from '../../../src/lib/server/partner-store';

/** One published profile. Says nothing about drafts: to the outside they are as unknown as an id nobody ever used. */
export async function onRequestGet({ request, env, params }: PartnerContext): Promise<Response> {
  const unknown = () => json({ error: 'unknown-partner' }, 404);
  const id = params.id;
  const demos = env.TFW_DEMO_PARTNERS === '1';
  if (!isPartnerId(id) || (isDemo(id) && !demos)) return unknown();
  if (!env.PARTNERS_DB) return json({ error: 'unavailable' }, 503);
  try {
    const found = await partnerStore(env.PARTNERS_DB, demos).published(id);
    if (!found) return unknown();
    const { partner, state } = found;
    const tag = `"${id}-${state}"`;
    // The browser asks every time, but gets name and logo again only when they have changed.
    const headers = { 'Cache-Control': 'private, no-cache', ETag: tag };
    const known = request.headers.get('If-None-Match')?.split(',').map((t) => t.trim().replace(/^W\//, ''));
    return known?.includes(tag) ? new Response(null, { status: 304, headers }) : json(partner, 200, headers);
  } catch (error) {
    console.error('Partner:', error);
    return json({ error: 'unavailable' }, 503);
  }
}

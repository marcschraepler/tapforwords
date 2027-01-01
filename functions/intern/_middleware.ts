import { allowed, sameOrigin } from '../../src/lib/server/access';
import { json, type PartnerContext } from '../../src/lib/server/env';
import { PREVIEW_PATH } from '../../src/lib/server/partner-preview';

const POLICY = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; frame-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'";

/** In front of everything below /intern: page, preview and data. */
export async function onRequest({ request, env, next }: PartnerContext): Promise<Response> {
  if (!(await allowed(request, env))) return json({ error: 'No access. Please sign in through Cloudflare Access.' }, 403);
  if (!['GET', 'HEAD'].includes(request.method) && !sameOrigin(request)) return json({ error: 'The request did not come from the administration.' }, 403);
  const response = await next();
  const answer = new Response(response.body, response);
  answer.headers.set('Cache-Control', 'no-store');
  answer.headers.set('X-Robots-Tag', 'noindex, nofollow');
  answer.headers.set('Referrer-Policy', 'same-origin');
  if (!new URL(request.url).pathname.startsWith(PREVIEW_PATH)) answer.headers.set('Content-Security-Policy', POLICY);
  return answer;
}

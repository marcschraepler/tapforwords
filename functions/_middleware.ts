import { languageRedirectTarget } from '../src/lib/language-redirect';
import { hiddenInternal } from '../src/lib/server/access';

interface MiddlewareContext {
  request: Request;
  next: () => Promise<Response>;
}

export async function onRequest(context: MiddlewareContext): Promise<Response> {
  const { request } = context;
  const url = new URL(request.url);
  // www.tapforwords.app is connected as a custom domain; without a redirect there would be a second presence with the same content.
  // Not for tapforwords.pages.dev: phrases and photos saved there would become unreachable. The canonical tag is enough for search engines.
  if (url.hostname === 'www.tapforwords.app') {
    url.hostname = 'tapforwords.app';
    return Response.redirect(url.toString(), 301);
  }
  if (hiddenInternal(url.pathname)) return new Response('Not found', { status: 404 });
  // Redirect first visits to / according to the browser language before the English page loads.
  const target = languageRedirectTarget(url, request.method, request.headers.get('Accept-Language'), request.headers.get('Cookie'), request.headers.get('Referer'));
  if (target) {
    return new Response(null, {
      status: 302,
      headers: { Location: target, 'Cache-Control': 'private, no-store', Vary: 'Accept-Language, Cookie' },
    });
  }
  const response = await context.next();
  if (url.pathname === '/') {
    const updated = new Response(response.body, response);
    updated.headers.append('Vary', 'Accept-Language, Cookie');
    return updated;
  }
  return response;
}

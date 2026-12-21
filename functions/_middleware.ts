import { sprachweicheZiel } from '../src/lib/sprechhilfe-sprachweiche';

interface MiddlewareContext {
  request: Request;
  next: () => Promise<Response>;
}

export async function onRequest(context: MiddlewareContext): Promise<Response> {
  const { request } = context;
  const url = new URL(request.url);
  // www.tapforwords.app is connected as a custom domain; without a redirect there would be a second presence with the same content.
  if (url.hostname === 'www.tapforwords.app') {
    url.hostname = 'tapforwords.app';
    return Response.redirect(url.toString(), 301);
  }
  // Redirect first visits to / according to the browser language before the English page loads.
  const ziel = sprachweicheZiel(url, request.method, request.headers.get('Accept-Language'), request.headers.get('Cookie'), request.headers.get('Referer'));
  if (ziel) {
    return new Response(null, {
      status: 302,
      headers: { Location: ziel, 'Cache-Control': 'private, no-store', Vary: 'Accept-Language, Cookie' },
    });
  }
  const antwort = await context.next();
  if (url.pathname === '/') {
    const neu = new Response(antwort.body, antwort);
    neu.headers.append('Vary', 'Accept-Language, Cookie');
    return neu;
  }
  return antwort;
}

import { sprachweicheZiel } from '../src/lib/sprechhilfe-sprachweiche';

interface MiddlewareContext {
  request: Request;
  next: () => Promise<Response>;
}

export async function onRequest(context: MiddlewareContext): Promise<Response> {
  const { request } = context;
  const url = new URL(request.url);
  // www.tapforwords.app ist als Custom Domain verbunden; ohne Weiterleitung entstünde ein zweiter Auftritt mit gleichem Inhalt.
  if (url.hostname === 'www.tapforwords.app') {
    url.hostname = 'tapforwords.app';
    return Response.redirect(url.toString(), 301);
  }
  // Erstbesuch auf / nach Browsersprache weiterleiten, bevor die englische Seite lädt.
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

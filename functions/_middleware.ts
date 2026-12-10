interface MiddlewareContext {
  request: Request;
  next: () => Promise<Response>;
}

// www.tapforwords.app ist als Custom Domain verbunden; ohne Weiterleitung entstünde ein zweiter Auftritt mit gleichem Inhalt.
export async function onRequest(context: MiddlewareContext): Promise<Response> {
  const url = new URL(context.request.url);
  if (url.hostname === 'www.tapforwords.app') {
    url.hostname = 'tapforwords.app';
    return Response.redirect(url.toString(), 301);
  }
  return context.next();
}

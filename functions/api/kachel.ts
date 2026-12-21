import { istKachel } from '../../src/lib/kachel-zaehlung';

const UMAMI = 'https://stats.msvg.eu/api/send';
// Separate list „Tap for Words – Kacheln“, apart from the page statistics.
const WEBSITE_ID = 'ad0e735d-ba08-46fa-b75e-579624bc11a7';
/*
 * Fixed values instead of the visitor's: this way Umami puts all reports into the same collective entry, without
 * country or device. 192.0.2.1 is reserved for documentation. A browser identifier is needed because Umami discards bots.
 */
const IP = '192.0.2.1';
const KENNUNG = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

interface PagesContext {
  request: Request;
  waitUntil: (p: Promise<unknown>) => void;
}

const leer = (status: number) => new Response(null, { status });

export async function onRequestPost({ request, waitUntil }: PagesContext): Promise<Response> {
  if (request.headers.get('Origin') !== new URL(request.url).origin) return leer(403);
  if (request.headers.get('Sec-GPC') === '1' || request.headers.get('DNT') === '1') return leer(204);
  const kachel = await request.text();
  if (!istKachel(kachel)) return leer(400);
  waitUntil(
    fetch(UMAMI, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': KENNUNG },
      body: JSON.stringify({
        type: 'event',
        payload: { website: WEBSITE_ID, hostname: 'tapforwords.app', url: '/', name: kachel, ip: IP, userAgent: KENNUNG },
      }),
      signal: AbortSignal.timeout(5_000),
    }).then(
      (res) => void (res.ok || console.error('Tile count:', res.status)),
      (err) => console.error('Tile count:', err),
    ),
  );
  return leer(204);
}

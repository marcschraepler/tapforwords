/** Serves dist and simulates outages on request: network faults reach the service worker only from the server side. */
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';

const ROOT = resolve(process.env.E2E_DIST ?? 'dist');
const TYPEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.m4a': 'audio/mp4' };
let fault = {};

createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  if (pathname === '/__stoerung') {
    let data = '';
    request.on('data', (part) => (data += part));
    request.on('end', () => {
      fault = JSON.parse(data || '{}');
      response.end('ok');
    });
    return;
  }
  if (fault.aus) return void request.socket.destroy();
  const page = pathname.endsWith('/');
  if ((fault.astro503 && pathname.startsWith('/_astro/')) || (fault.page503 && page)) {
    response.writeHead(503, { 'Content-Type': TYPEN['.html'] });
    return void response.end('<h1>Serverfehler</h1>');
  }
  const file = join(ROOT, page ? `${pathname}index.html` : pathname);
  if (!file.startsWith(ROOT) || !statSync(file, { throwIfNoEntry: false })?.isFile()) {
    response.writeHead(404);
    return void response.end();
  }
  response.writeHead(200, { 'Content-Type': TYPEN[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  if (fault.worker && pathname.endsWith('/sw.js')) {
    return void response.end(readFileSync(file, 'utf8').replace(/(const VERSION = ['"][^'"]+)/, `$1-${fault.worker}`));
  }
  createReadStream(file).pipe(response);
}).listen(Number(process.env.E2E_PORT ?? 4173), '127.0.0.1');

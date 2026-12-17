/** Liefert dist aus und spielt auf Wunsch Ausfälle: Störungen am Netz erreichen den Service Worker nur vom Server aus. */
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';

const WURZEL = resolve(process.env.E2E_DIST ?? 'dist');
const TYPEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.m4a': 'audio/mp4' };
let stoerung = {};

createServer((anfrage, antwort) => {
  const { pathname } = new URL(anfrage.url, 'http://localhost');
  if (pathname === '/__stoerung') {
    let daten = '';
    anfrage.on('data', (teil) => (daten += teil));
    anfrage.on('end', () => {
      stoerung = JSON.parse(daten || '{}');
      antwort.end('ok');
    });
    return;
  }
  if (stoerung.aus) return void anfrage.socket.destroy();
  const seite = pathname.endsWith('/');
  if ((stoerung.astro503 && pathname.startsWith('/_astro/')) || (stoerung.seiten503 && seite)) {
    antwort.writeHead(503, { 'Content-Type': TYPEN['.html'] });
    return void antwort.end('<h1>Serverfehler</h1>');
  }
  const datei = join(WURZEL, seite ? `${pathname}index.html` : pathname);
  if (!datei.startsWith(WURZEL) || !statSync(datei, { throwIfNoEntry: false })?.isFile()) {
    antwort.writeHead(404);
    return void antwort.end();
  }
  antwort.writeHead(200, { 'Content-Type': TYPEN[extname(datei)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  if (stoerung.worker && pathname.endsWith('/sw.js')) {
    return void antwort.end(readFileSync(datei, 'utf8').replace(/(const VERSION = ['"][^'"]+)/, `$1-${stoerung.worker}`));
  }
  createReadStream(datei).pipe(antwort);
}).listen(Number(process.env.E2E_PORT ?? 4173), '127.0.0.1');

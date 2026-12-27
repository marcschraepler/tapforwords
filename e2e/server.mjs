/** Serves dist and simulates outages on request: network faults reach the service worker only from the server side. */
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';

const ROOT = resolve(process.env.E2E_DIST ?? 'dist');
const TYPEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.m4a': 'audio/mp4', '.pdf': 'application/pdf' };
let fault = {};
/** This build and its version; `fault.release` turns them into those of another deployment, everywhere they are named. */
const OWN = JSON.parse(readFileSync(join(ROOT, 'build.json'), 'utf8'));
const released = (text) => (fault.release ? text.replaceAll(OWN.build, fault.release.build).replaceAll(OWN.version, fault.release.version ?? OWN.version) : text);

/** A later deployment: same content, but every script and style has a new hashed name and the old names are gone. */
const NEW = '.neu.';
const renamed = (text) => text.replace(/(\/_astro\/|["'`]\.\/)([\w.@-]+?)\.(js|css)(?=["'`)])/g, `$1$2${NEW}$3`);

const server = createServer(async (request, response) => {
  let { pathname } = new URL(request.url, 'http://localhost');
  if (pathname === '/__stoerung') {
    let data = '';
    request.on('data', (part) => (data += part));
    request.on('end', () => {
      fault = JSON.parse(data || '{}');
      response.end('ok');
    });
    return;
  }
  if (fault.aus || fault.abort?.some((part) => pathname.includes(part))) return void request.socket.destroy();
  // Connected, but nothing ever arrives, as in an overloaded clinic network.
  if (fault.hang?.some((part) => pathname.includes(part))) return;
  if (fault.slow === pathname) await new Promise((done) => setTimeout(done, 4000));
  if (fault.foreign && pathname.endsWith('/')) {
    response.writeHead(200, { 'Content-Type': TYPEN['.html'] });
    return void response.end('<h1>Wi-Fi sign-in</h1>');
  }
  // Something between the device and the site answers everything with its own page and calls it a success.
  if ((fault.intercepted === true && !pathname.endsWith('/sw.js')) || (Array.isArray(fault.intercepted) && fault.intercepted.some((part) => pathname.includes(part)))) {
    response.writeHead(200, { 'Content-Type': TYPEN['.html'] });
    return void response.end('<h1>Wi-Fi sign-in</h1>');
  }
  const script = /^\/_astro\/.*\.(js|css)$/.test(pathname);
  if (fault.deployed && script) {
    if (!pathname.includes(NEW)) {
      response.writeHead(404);
      return void response.end();
    }
    pathname = pathname.replace(NEW, '.');
  }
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
  if (fault.release && (page || /(^|\/)(sw\.js|build\.json)$/.test(pathname))) {
    const text = released(readFileSync(file, 'utf8'));
    return void response.end(fault.deployed && page ? renamed(text) : text);
  }
  if (fault.deployed && (page || script)) return void response.end(renamed(readFileSync(file, 'utf8')));
  createReadStream(file).pipe(response);
});
// Node closes idle connections after five seconds; a request on its way at that moment ends in ECONNRESET.
server.keepAliveTimeout = 0;
server.listen(Number(process.env.E2E_PORT ?? 4173), '127.0.0.1');

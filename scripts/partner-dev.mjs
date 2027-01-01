/**
 * `npm run partners:dev`: the finished build (`npm run build:web` first) with its functions and a database of its own on this
 * computer, filled with the two invented organisations. Nothing here reaches Cloudflare.
 *
 * In front of it stands a small stand-in for Cloudflare Access with a key made at every start: open /__access to be signed in and
 * /__access?out to be signed out. The functions have no way around the check, here either. The browser tests use the same server, with one
 * port per worker (PARTNER_PORTS) and the faults of e2e/server.mjs that concern the network.
 */
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer, request as ask } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { seed } from './partner-seed.mjs';

const ports = (process.env.PARTNER_PORTS ?? '4990').split(',').map(Number);
const inner = Number(process.env.PARTNER_INNER_PORT ?? ports[0] - 1);
const dist = resolve(process.env.PARTNER_DIST ?? 'dist');
if (!existsSync(join(dist, 'index.html'))) throw new Error(`${dist} is missing: run \`npm run build:web\` first.`);

const TEAM = `http://localhost:${ports[0]}`;
const AUDIENCE = 'local';
const { publicKey, privateKey } = await generateKeyPair('RS256');
const certs = JSON.stringify({ keys: [{ ...(await exportJWK(publicKey)), kid: 'local', alg: 'RS256', use: 'sig' }] });
const token = () => new SignJWT({ email: 'local@example.org' }).setProtectedHeader({ alg: 'RS256', kid: 'local' }).setIssuer(TEAM).setAudience(AUDIENCE).setIssuedAt().setExpirationTime('5m').sign(privateKey);

const folder = mkdtempSync(join(tmpdir(), 'tfw-partners-'));
const config = join(folder, 'wrangler.json');
const DATABASE = 'partners-local';
writeFileSync(config, JSON.stringify({ name: 'partners-local', compatibility_date: '2026-12-09', d1_databases: [{ binding: 'PARTNERS_DB', database_name: DATABASE, database_id: DATABASE, migrations_dir: resolve('migrations') }] }));
writeFileSync(join(folder, 'seed.sql'), await seed());
const env = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' };
const state = join(folder, 'state');
const d1 = (...args) => execFileSync('npx', ['wrangler', 'd1', ...args, '--local', '--persist-to', state, '--config', config], { env, stdio: ['ignore', 'ignore', 'inherit'] });
d1('migrations', 'apply', DATABASE);
d1('execute', DATABASE, '--file', join(folder, 'seed.sql'), '--yes');

// Started from the folder of its own, so that it does not take over the AI binding of wrangler.jsonc, which would reach Cloudflare.
symlinkSync(resolve('functions'), join(folder, 'functions'));
const worker = spawn(resolve('node_modules/.bin/wrangler'), ['pages', 'dev', dist, '--compatibility-date', '2026-12-09', '--port', String(inner), '--ip', '127.0.0.1', '--inspector-port', '0', '--persist-to', state, '--d1', `PARTNERS_DB=${DATABASE}`, '--binding', 'TFW_DEMO_PARTNERS=1', `ACCESS_TEAM_DOMAIN=${TEAM}`, `ACCESS_AUD=${AUDIENCE}`, '--log-level', 'warn'], { cwd: folder, env, stdio: ['ignore', 'inherit', 'inherit'] });
const end = () => {
  worker.kill();
  rmSync(folder, { recursive: true, force: true });
  process.exit();
};
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, end);
worker.on('exit', end);

const COOKIE = 'local-access';
function listen(port) {
  let fault = {};
  const server = createServer(async (request, response) => {
    const url = new URL(request.url, `http://localhost:${port}`);
    if (url.pathname === '/cdn-cgi/access/certs') return void response.writeHead(200, { 'Content-Type': 'application/json' }).end(certs);
    if (url.pathname === '/__stoerung') {
      let data = '';
      for await (const part of request) data += part;
      fault = JSON.parse(data || '{}');
      return void response.end('ok');
    }
    if (url.pathname === '/__access') {
      const out = url.searchParams.has('out');
      return void response.writeHead(302, { 'Set-Cookie': `${COOKIE}=1; Path=/; HttpOnly; SameSite=Lax${out ? '; Max-Age=0' : ''}`, Location: out ? '/' : '/intern/partner/' }).end();
    }
    if (fault.aus || fault.abort?.some((part) => url.pathname.includes(part))) return void request.socket.destroy();
    if (fault.hang?.some((part) => url.pathname.includes(part))) return;
    if (fault.intercepted?.some((part) => url.pathname.includes(part))) return void response.writeHead(200, { 'Content-Type': 'text/html' }).end('<h1>Wi-Fi sign-in</h1>');
    if (fault.broken?.some((part) => url.pathname.includes(part))) return void response.writeHead(503).end();
    const headers = { ...request.headers };
    delete headers['cf-access-jwt-assertion'];
    if (url.pathname.startsWith('/intern') && headers.cookie?.includes(`${COOKIE}=1`)) headers['cf-access-jwt-assertion'] = await token();
    const passed = ask({ host: '127.0.0.1', port: inner, path: request.url, method: request.method, headers }, (answer) => {
      response.writeHead(answer.statusCode, answer.headers);
      answer.pipe(response);
    });
    passed.on('error', () => response.destroy());
    request.pipe(passed);
  });
  server.keepAliveTimeout = 0;
  server.listen(port, '127.0.0.1');
}

for (let i = 0; i < 300; i++) {
  if (await fetch(`http://127.0.0.1:${inner}/build.json`).then((r) => r.ok, () => false)) break;
  await new Promise((done) => setTimeout(done, 200));
}
ports.forEach(listen);
console.log(`Administration: http://localhost:${ports[0]}/__access`);

/** The functions of partner management with a real SQLite behind them (docs/partners/management.md). */
import { readdirSync, readFileSync } from 'node:fs';
import { restore } from '../../../scripts/partner-restore.mjs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import sharp from 'sharp';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { onRequestGet as manifest } from '../../../functions/api/partner-manifest';
import { onRequestGet as readPublic } from '../../../functions/api/partner/[id]';
import { hiddenInternal } from '../server/access';
import { onRequest as guard } from '../../../functions/intern/_middleware';
import { onRequest as admin } from '../../../functions/intern/api/[[path]]';
import { onRequestGet as preview } from '../../../functions/intern/partner/preview/[key]/[[path]]';
import { onlyPicture } from '../../admin/logo';
import { LOGO_START, type PartnerRecord } from '../partners';
import type { PartnerContext, PartnerEnv } from '../server/env';
import { logoProblem } from '../server/logo';
import type { Database } from '../server/partner-store';

const ORIGIN = 'https://tapforwords.app';
const AUDIENCE = 'test-audience';
let team = '';
let server: Server;
let sign: (claims?: { issuer?: string; audience?: string; expires?: string }, key?: CryptoKey) => Promise<string>;
let foreign: CryptoKey;
let env: PartnerEnv;
let logo = '';
let sqlite: DatabaseSync;
const picture = (width: number, height = width, colour = '#17665b') => sharp({ create: { width, height, channels: 4, background: colour } }).png().toBuffer();
const coded = (bytes: Uint8Array) => LOGO_START + Buffer.from(bytes).toString('base64');

beforeAll(async () => {
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  foreign = (await generateKeyPair('RS256')).privateKey;
  const keys = JSON.stringify({ keys: [{ ...(await exportJWK(publicKey)), kid: 'k', alg: 'RS256' }] });
  server = createServer((_, response) => response.end(keys)).listen(0, '127.0.0.1');
  await new Promise((done) => server.once('listening', done));
  team = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  sign = ({ issuer = team, audience = AUDIENCE, expires = '5m' } = {}, key = privateKey) => new SignJWT({}).setProtectedHeader({ alg: 'RS256', kid: 'k' }).setIssuer(issuer).setAudience(audience).setIssuedAt().setExpirationTime(expires).sign(key);
  logo = coded(await picture(64));
});
afterAll(() => server.close());

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  sqlite = new DatabaseSync(':memory:');
  for (const file of readdirSync('migrations').sort()) sqlite.exec(readFileSync(`migrations/${file}`, 'utf8'));
  const db: Database = {
    prepare: (sql) => ({
      bind: (...values) => ({
        first: async <T>() => (sqlite.prepare(sql).get(...(values as SQLInputValue[])) as T | undefined) ?? null,
        all: async <T>() => ({ results: sqlite.prepare(sql).all(...(values as SQLInputValue[])) as T[] }),
      }),
    }),
  };
  env = { PARTNERS_DB: db, ACCESS_TEAM_DOMAIN: team, ACCESS_AUD: AUDIENCE, ASSETS: { fetch: async (r) => new Response(String(r).endsWith('manifest.webmanifest') ? '{"id":"/de/","start_url":"/de/?von=startbildschirm"}' : '<html><head><title>x</title></head></html>', { headers: { 'Content-Security-Policy': "connect-src 'self' https://stats.msvg.eu; frame-ancestors 'none'", 'X-Frame-Options': 'DENY' } }) } };
});

/** Through the guard, as on the server. */
async function call(method: string, path: string, body?: unknown, { token, headers = {}, raw }: { token?: string | null; headers?: Record<string, string>; raw?: string } = {}) {
  const access = token === undefined ? await sign() : token;
  const request = new Request(`${ORIGIN}/intern/api/${path}`, {
    method,
    headers: { ...(access && { 'Cf-Access-Jwt-Assertion': access }), ...(method !== 'GET' && { Origin: ORIGIN, 'Content-Type': 'application/json' }), ...headers },
    body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  const context = { request, env, params: { path: path.split('/') } };
  const response = await guard({ ...context, next: () => admin({ ...context, next: async () => new Response() }) });
  return { status: response.status, headers: response.headers, data: (await response.json()) as PartnerRecord & { error?: string; problems?: { field: string; text: string }[] } };
}
const publicly = async (id: string, headers: Record<string, string> = {}) => {
  const response = await readPublic({ request: new Request(`${ORIGIN}/api/partner/${id}`, { headers }), env, params: { id } } as unknown as PartnerContext);
  return { status: response.status, headers: response.headers, data: response.status === 304 ? null : await response.json() };
};
const content = (change: object = {}) => ({ name: 'Netzwerk', language: 'de', logo, introductions: { de: 'Ein Satz.' }, board: 'hospital', publicPrint: true, ...change });
const create = async (id = 'netzwerk', change: object = {}) => (await call('POST', 'partners', { id, content: content(change) })).data;
const publish = async (p: PartnerRecord) => (await call('POST', `partners/${p.key}/publish`, { version: p.version, consent: true })).data;

describe('Who gets in', () => {
  it('nobody without a valid note from Access, for any method', async () => {
    const bad = [null, 'a.b.c', await sign({ issuer: 'https://other.cloudflareaccess.com' }), await sign({ audience: 'another application' }), await sign({ expires: '-1m' }), await sign({}, foreign)];
    for (const token of bad) for (const [method, path] of [['GET', 'partners'], ['GET', 'export'], ['POST', 'partners'], ['PUT', 'partners/1'], ['POST', 'partners/1/publish'], ['POST', 'partners/1/deactivate'], ['POST', 'partners/1/delete']]) expect((await call(method!, path!, method === 'GET' ? undefined : {}, { token })).status, `${method} ${path}`).toBe(403);
    expect((await call('GET', 'partners')).status).toBe(200);
  });
  it('nobody at all where Access is not set up', async () => {
    for (const missing of ['ACCESS_AUD', 'ACCESS_TEAM_DOMAIN'] as const) {
      const before = env[missing];
      delete env[missing];
      expect((await call('GET', 'partners')).status).toBe(403);
      env[missing] = before;
    }
  });
  it('no other website through a signed-in browser', async () => {
    for (const headers of [{ Origin: 'https://evil.test' }, { Origin: 'null' }, { 'Content-Type': 'text/plain' }] as Record<string, string>[]) expect((await call('POST', 'partners', { id: 'x', content: content() }, { headers })).status).toBe(403);
    expect((await call('GET', 'partners')).data).toEqual([]);
  });
  it('and nothing of it is stored on the way', async () => {
    const { headers } = await call('GET', 'partners');
    expect(headers.get('Cache-Control')).toBe('no-store');
    expect(headers.get('X-Robots-Tag')).toContain('noindex');
    expect(headers.get('Content-Security-Policy')).toContain("script-src 'self';");
  });
});

describe('From draft to end', () => {
  it('shows the public only what is published, and a draft looks like an unknown id', async () => {
    const draft = await create();
    expect(draft).toMatchObject({ status: 'draft', revision: 0, published: null, publishedAt: null });
    expect(await publicly('netzwerk')).toMatchObject({ status: 404, data: (await publicly('nobody')).data });
    const active = await publish(draft);
    expect(active).toMatchObject({ status: 'active', revision: 1 });
    const { status, data } = await publicly('netzwerk');
    expect(status).toBe(200);
    expect(data).toEqual({ id: 'netzwerk', name: 'Netzwerk', logo, introductions: { de: 'Ein Satz.' }, publicPrint: true, revision: 1 });
  });
  it('keeps the published one until the change is published, name and logo together', async () => {
    const active = await publish(await create());
    const other = coded(await picture(32, 32, '#fff'));
    const changed = (await call('PUT', `partners/${active.key}`, { version: active.version, id: 'netzwerk', content: content({ name: 'Neu', logo: other }) })).data;
    expect(changed).toMatchObject({ status: 'active', draft: { name: 'Neu' }, published: { name: 'Netzwerk' } });
    expect((await publicly('netzwerk')).data).toMatchObject({ name: 'Netzwerk', logo, revision: 1 });
    await publish(changed);
    expect((await publicly('netzwerk')).data).toMatchObject({ name: 'Neu', logo: other, revision: 2 });
  });
  it('ends a partner and can bring it back under the same id', async () => {
    const active = await publish(await create());
    const ended = (await call('POST', `partners/${active.key}/deactivate`, { version: active.version })).data;
    expect(ended.status).toBe('inactive');
    expect((await publicly('netzwerk')).status).toBe(404);
    expect((await call('POST', `partners/${active.key}/deactivate`, { version: ended.version })).status).toBe(409);
    await publish(ended);
    expect((await publicly('netzwerk')).data).toMatchObject({ revision: 2 });
  });
  it('deletes a draft and an ended partner, never an active one', async () => {
    const remove = (p: PartnerRecord, version = p.version) => call('POST', `partners/${p.key}/delete`, { version });
    const other = await create('bleibt');
    const draft = await create();
    expect((await remove(draft, draft.version + 1)).status).toBe(409);
    expect((await remove(draft)).status).toBe(200);
    expect((await remove(draft)).status).toBe(404);
    const active = await publish(await create());
    expect((await remove(active)).status).toBe(409);
    const tag = (await publicly('netzwerk')).headers.get('ETag')!;
    const ended = (await call('POST', `partners/${active.key}/deactivate`, { version: active.version })).data;
    expect((await remove(ended)).status).toBe(200);
    expect((await call('GET', 'partners')).data).toEqual([other]);
    // The id is free again, and a browser that knew the first partner gets the new one.
    await publish(await create('netzwerk', { name: 'Anderer Verein' }));
    expect(await publicly('netzwerk', { 'If-None-Match': tag })).toMatchObject({ status: 200, data: { name: 'Anderer Verein', revision: 1 } });
  });
  it('needs the written consent once, before the first publication', async () => {
    const draft = await create();
    for (const consent of [undefined, false, 'true', 1]) {
      const { status, data } = await call('POST', `partners/${draft.key}/publish`, { version: draft.version, consent });
      expect([status, data.error]).toEqual([400, expect.stringContaining('written consent')]);
    }
    expect((await publicly('netzwerk')).status).toBe(404);
    const active = await publish(draft);
    expect(active.consentAt).toBe(active.publishedAt);
    const changed = (await call('PUT', `partners/${active.key}`, { version: active.version, id: 'netzwerk', content: content({ name: 'Neu' }) })).data;
    const again = (await call('POST', `partners/${active.key}/publish`, { version: changed.version })).data;
    expect(again).toMatchObject({ revision: 2, consentAt: active.consentAt });
    expect(JSON.stringify((await publicly('netzwerk')).data)).not.toContain('consent');
  });
  it('refuses to publish without a logo, and leaves everything as it was', async () => {
    const draft = await create('ohne', { logo: '' });
    const { status, data } = await call('POST', `partners/${draft.key}/publish`, { version: draft.version });
    expect([status, data.problems?.map((p) => p.field)]).toEqual([400, ['logo']]);
    expect((await publicly('ohne')).status).toBe(404);
  });
  it('publishes exactly what was looked at: an older version is refused', async () => {
    const draft = await create();
    await call('PUT', `partners/${draft.key}`, { version: draft.version, id: 'netzwerk', content: content({ name: 'Später' }) });
    for (const [method, path] of [['POST', '/publish'], ['PUT', '']] as const) expect((await call(method, `partners/${draft.key}${path}`, { version: draft.version, id: 'netzwerk', content: content() })).status).toBe(409);
    expect((await publicly('netzwerk')).status).toBe(404);
  });
  it('keeps the id after the first publication, not before', async () => {
    const draft = await create();
    const renamed = (await call('PUT', `partners/${draft.key}`, { version: draft.version, id: 'anders', content: content() })).data;
    expect(renamed.id).toBe('anders');
    const active = await publish(renamed);
    const { status, data } = await call('PUT', `partners/${active.key}`, { version: active.version, id: 'wieder-anders', content: content() });
    expect([status, data.problems?.[0]?.field]).toEqual([409, 'id']);
  });
  it('refuses an id twice', async () => {
    await create();
    const second = await call('POST', 'partners', { id: 'netzwerk', content: content() });
    expect([second.status, second.data.problems?.[0]?.field]).toEqual([409, 'id']);
    const other = await create('anders');
    expect((await call('PUT', `partners/${other.key}`, { version: other.version, id: 'netzwerk', content: content() })).status).toBe(409);
  });
  it('exports everything as one file', async () => {
    await publish(await create());
    await create('zweiter');
    const { headers, data } = await call('GET', 'export');
    expect(headers.get('Content-Disposition')).toMatch(/attachment; filename="tap-for-words-partner-\d{4}-\d\d-\d\d\.json"/);
    expect((data as unknown as { partners: PartnerRecord[] }).partners.map((p) => [p.id, p.draft.logo === logo])).toEqual([['netzwerk', true], ['zweiter', true]]);
  });
});

it('a backup brings everything back into an empty database', async () => {
  await publish(await create('zitat', { name: `O'Neil` }));
  await create('zweiter');
  const before = (await call('GET', 'partners')).data;
  const { data } = await call('GET', 'export');
  sqlite.exec('DELETE FROM partners');
  sqlite.exec(restore(data as unknown as { partners: PartnerRecord[] }));
  expect((await call('GET', 'partners')).data).toEqual(before);
  expect((await publicly('zitat')).data).toMatchObject({ name: `O'Neil`, logo });
});

describe('Links of the organisation', () => {
  const links = { website: 'https://a.example/', additional: [{ url: 'https://a.example/b', labels: { de: 'Beratung' } }, { url: 'https://a.example/c', label: 'Groups', labels: { fr: 'Groupes' } }] };
  it('reach the public with the next publication only, in their order, and can go again', async () => {
    const active = await publish(await create());
    const save = async (p: PartnerRecord, change: object) => (await call('PUT', `partners/${p.key}`, { version: p.version, id: 'netzwerk', content: content(change) })).data;
    const changed = await save(active, { links });
    expect(changed.draft.links).toEqual(links);
    expect((await publicly('netzwerk')).data).not.toHaveProperty('links');
    const again = await publish(changed);
    expect((await publicly('netzwerk')).data).toMatchObject({ links, revision: 2 });
    await publish(await save(again, { links: { website: '', additional: [] } }));
    expect((await publicly('netzwerk')).data).not.toHaveProperty('links');
  });
  it('are refused when one is wrong, and nobody is asked behind them', async () => {
    const asked = vi.spyOn(globalThis, 'fetch');
    const token = await sign();
    asked.mockClear();
    for (const bad of [{ website: 'javascript:alert(1)' }, { additional: [{ url: 'https://a.example', labels: { de: '<img src=x onerror=alert(1)>' } }] }]) expect((await call('POST', 'partners', { id: 'x', content: content({ links: bad }) }, { token })).status).toBe(400);
    expect((await call('POST', 'partners', { id: 'y', content: content({ links }) }, { token })).status).toBe(201);
    expect(asked.mock.calls.filter(([to]) => String(to).includes('a.example'))).toEqual([]);
    asked.mockRestore();
  });
  it('are in a backup, and a backup from before there were links still comes back', async () => {
    await publish(await create('mit', { links }));
    await publish(await create('ohne'));
    const before = (await call('GET', 'partners')).data;
    const backup = (await call('GET', 'export')).data as unknown as { partners: PartnerRecord[] };
    expect(backup.partners.map((p) => p.draft.links)).toEqual([links, undefined]);
    sqlite.exec('DELETE FROM partners');
    sqlite.exec(restore(backup));
    expect((await call('GET', 'partners')).data).toEqual(before);
    expect((await publicly('mit')).data).toMatchObject({ links });
    expect((await publicly('ohne')).status).toBe(200);
  });
});

describe('What comes in', () => {
  it('has no markup, and quotes are only text', async () => {
    for (const change of [{ name: '<script>alert(1)</script>' }, { introductions: { de: '<img src=x onerror=alert(1)>' } }]) expect((await call('POST', 'partners', { id: 'x', content: content(change) })).status).toBe(400);
    const name = `O'Neil"); DROP TABLE partners;--`;
    await publish(await create('zitat', { name }));
    expect((await publicly('zitat')).data).toMatchObject({ name });
  });
  it('drops fields nobody knows', async () => expect(Object.keys((await create('mehr', { website: 'https://example.org', colour: 'red' })).draft)).not.toContain('website'));
  it('refuses wrong ids, invented partners, broken and oversized requests', async () => {
    for (const id of ['', 'A', 'a b', 'none', '../x', 'demo-x']) expect((await call('POST', 'partners', { id, content: content() })).status, id).toBe(400);
    for (const raw of ['', '{', '"text"', 'null', `{"id":"${'x'.repeat(200_000)}"}`]) expect((await call('POST', 'partners', undefined, { raw })).status).toBe(400);
    for (const path of ['partners/0', 'partners/1e3', "partners/1'", 'partners/1/publish/x', 'other', 'partners/1/delete']) expect([404, 400]).toContain((await call('POST', path, { version: 1 })).status);
    expect((await call('GET', 'partners')).data).toEqual([]);
  });
  it('takes only a small, clean PNG as a logo', async () => {
    const png = await picture(64);
    const text = Buffer.concat([Buffer.from([0, 0, 0, 4]), Buffer.from('tEXtabcd'), Buffer.from([0, 0, 0, 0])]);
    const withText = Buffer.concat([png.subarray(0, 33), text, png.subarray(33)]);
    for (const [what, bytes] of Object.entries({
      svg: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>'), jpeg: await sharp(png).jpeg().toBuffer(), html: Buffer.from('<html>'), large: await picture(513), cut: png.subarray(0, -6), more: Buffer.concat([png, Buffer.from('<script>')]),
      withText, heavy: await sharp(Buffer.from(Array.from({ length: 250 * 250 * 3 }, (_, i) => (i * 7919 * (i % 251)) % 256)), { raw: { width: 250, height: 250, channels: 3 } }).png({ compressionLevel: 0 }).toBuffer(),
    })) {
      expect(logoProblem(coded(bytes)), what).not.toBeNull();
      expect((await call('POST', 'partners', { id: 'x', content: content({ logo: coded(bytes) }) })).status, what).toBe(400);
    }
    expect(logoProblem(coded(png))).toBeNull();
    // What the administration does with the additions of a browser.
    expect(logoProblem(coded(onlyPicture(withText)))).toBeNull();
  });
});

describe('What everybody can read', () => {
  it('asks the database only for real ids, and for invented ones only in the preview', async () => {
    const prepare = vi.spyOn(env.PARTNERS_DB!, 'prepare');
    for (const id of ['none', 'A', "x'--", 'x'.repeat(41), 'demo-bruecke']) expect((await publicly(id)).status).toBe(404);
    expect(prepare).not.toHaveBeenCalled();
    env.TFW_DEMO_PARTNERS = '1';
    await publicly('demo-bruecke');
    expect(prepare).toHaveBeenCalledOnce();
  });
  it('tells an outage from an unknown partner', async () => {
    env.PARTNERS_DB = { prepare: () => { throw new Error('limit'); } };
    expect(await publicly('netzwerk')).toMatchObject({ status: 503, data: { error: 'unavailable' } });
    delete env.PARTNERS_DB;
    expect((await publicly('netzwerk')).status).toBe(503);
  });
  it('sends the logo again only after a change', async () => {
    const active = await publish(await create());
    const tag = (await publicly('netzwerk')).headers.get('ETag')!;
    expect((await publicly('netzwerk', { 'If-None-Match': `W/${tag}` })).status).toBe(304);
    await publish(active);
    expect((await publicly('netzwerk', { 'If-None-Match': tag })).status).toBe(200);
  });
  it('gives a home-screen app its partner and stays the same app', async () => {
    const read = async (query: string) => {
      const response = await manifest({ request: new Request(`${ORIGIN}/api/partner-manifest?${query}`), env, params: {} } as unknown as PartnerContext);
      return [response.status, await response.json()];
    };
    expect(await read('language=de&partner=netzwerk')).toEqual([200, { id: '/de/', start_url: '/de/?von=startbildschirm&partner-install=netzwerk' }]);
    for (const query of ['', 'language=xx&partner=a', 'language=constructor&partner=a', 'language=de&partner=%22%3E']) expect((await read(query))[0]).toBe(404);
  });
});

describe('Preview of a draft', () => {
  const open = async (key: number, path: string, token?: string | null, query = '') => {
    const access = token === undefined ? await sign() : token;
    const request = new Request(`${ORIGIN}/intern/partner/preview/${key}/${path}${query}`, { headers: access ? { 'Cf-Access-Jwt-Assertion': access } : {} });
    const context = { request, env, params: { key: String(key), path: path.split('/').filter(Boolean) } };
    const response = await guard({ ...context, next: () => preview({ ...context, next: async () => new Response() }) });
    return { status: response.status, headers: response.headers, text: await response.text() };
  };
  it('shows a real page with the draft, in a frame of the administration only, without statistics', async () => {
    const draft = await create('netzwerk', { name: 'Brücke & Co' });
    const { status, headers, text } = await open(draft.key, 'de/help/about/');
    expect(status).toBe(200);
    expect(text).toContain('"name":"Brücke & Co"');
    expect(text.indexOf('tfwPartner')).toBeLessThan(text.indexOf('<title>'));
    expect(headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
    expect(headers.get('Content-Security-Policy')).toBe("connect-src 'self'; frame-ancestors 'self'");
    expect(headers.get('Cache-Control')).toBe('no-store');
    expect((await open(draft.key, 'de/boards/hospital/', undefined, '?print')).text).toContain('mediaText');
  });
  it('is closed to everybody else, and to pages where no partner can be seen', async () => {
    const { key } = await create();
    expect((await open(key, 'de/', null)).status).toBe(403);
    for (const path of ['de/my-card/', 'intern/partner/', '../x', 'de/help/']) expect((await open(key, path)).status, path).toBe(404);
    expect((await open(99, 'de/')).status).toBe(404);
  });
});

describe('Other spellings of the internal address', () => {
  it('do not lead past the gate, and leave everything else alone', () => {
    for (const path of ['/%69ntern/partner/', '/intern%2Fpartner/', '/%49NTERN/partner/', '/intern/%70artner/']) expect(hiddenInternal(path), path).toBe(true);
    for (const path of ['/intern/partner/', '/de/', '/de/boards/hospital/', '/internal/', '/%E4%B8%AD/', '/%']) expect(hiddenInternal(path), path).toBe(false);
  });
});

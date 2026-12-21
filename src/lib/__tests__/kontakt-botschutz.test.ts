import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequestPost } from '../../../functions/api/kontakt';

const env = { CLOUDFLARE_ACCOUNT_ID: 'a', CLOUDFLARE_EMAIL_TOKEN: 't', TURNSTILE_SECRET: 's', KONTAKT_EMPFAENGER: 'name@example.com' };

function anfrage(token?: string): Request {
  const daten = new FormData();
  daten.set('anlass', 'allgemein');
  daten.set('nachricht', 'Hallo');
  if (token) daten.set('cf-turnstile-response', token);
  return new Request('https://tapforwords.app/api/kontakt', { method: 'POST', body: daten });
}

function antworten(pruefung: object) {
  const holen = vi.fn(async (url: string) => Response.json(url.includes('siteverify') ? pruefung : {}));
  vi.stubGlobal('fetch', holen);
  return holen;
}

describe('bot check in the contact form', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('rejects without a token and sends nothing', async () => {
    const holen = antworten({ success: true });
    expect((await onRequestPost({ request: anfrage(), env })).status).toBe(403);
    expect(holen).not.toHaveBeenCalled();
  });

  it('rejects a token for a foreign site', async () => {
    const holen = antworten({ success: true, action: 'kontakt', hostname: 'example.com' });
    expect((await onRequestPost({ request: anfrage('x'), env })).status).toBe(403);
    expect(holen).toHaveBeenCalledTimes(1);
  });

  it('sends after a passed check', async () => {
    const holen = antworten({ success: true, action: 'kontakt', hostname: 'tapforwords.app' });
    expect((await onRequestPost({ request: anfrage('x'), env })).status).toBe(200);
    expect(holen).toHaveBeenCalledTimes(2);
  });
});

describe('missing Turnstile secret', () => {
  afterEach(() => vi.unstubAllGlobals());
  const ohne = { ...env, TURNSTILE_SECRET: undefined };

  it('blocks the form on the live domain and sends nothing', async () => {
    const holen = antworten({});
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect((await onRequestPost({ request: anfrage(), env: ohne })).status).toBe(503);
    expect(holen).not.toHaveBeenCalled();
  });

  it('keeps it usable locally', async () => {
    antworten({});
    const lokal = new Request('http://localhost/api/kontakt', anfrage());
    expect((await onRequestPost({ request: lokal, env: ohne })).status).toBe(200);
  });
});

describe('Functions routes', () => {
  it('let pages and API run through the middleware', () => {
    const { include, exclude } = JSON.parse(readFileSync('public/_routes.json', 'utf8')) as { include: string[]; exclude: string[] };
    expect(include).toEqual(['/*']);
    for (const pfad of ['/', '/api/kontakt', '/api/kachel']) expect(exclude.some((m) => pfad.startsWith(m.replace('*', '')))).toBe(false);
  });
});


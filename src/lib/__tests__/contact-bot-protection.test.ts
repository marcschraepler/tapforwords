import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequestPost } from '../../../functions/api/kontakt';

const env = { CLOUDFLARE_ACCOUNT_ID: 'a', CLOUDFLARE_EMAIL_TOKEN: 't', TURNSTILE_SECRET: 's', CONTACT_RECIPIENT: 'name@example.com' };

function request(token?: string): Request {
  const data = new FormData();
  data.set('anlass', 'allgemein');
  data.set('nachricht', 'Hallo');
  if (token) data.set('cf-turnstile-response', token);
  return new Request('https://tapforwords.app/api/kontakt', { method: 'POST', body: data });
}

function answers(check: object) {
  const retrieve = vi.fn(async (url: string) => Response.json(url.includes('siteverify') ? check : {}));
  vi.stubGlobal('fetch', retrieve);
  return retrieve;
}

describe('bot check in the contact form', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('rejects without a token and sends nothing', async () => {
    const retrieve = answers({ success: true });
    expect((await onRequestPost({ request: request(), env })).status).toBe(403);
    expect(retrieve).not.toHaveBeenCalled();
  });

  it('rejects a token for a foreign site', async () => {
    const retrieve = answers({ success: true, action: 'kontakt', hostname: 'example.com' });
    expect((await onRequestPost({ request: request('x'), env })).status).toBe(403);
    expect(retrieve).toHaveBeenCalledTimes(1);
  });

  it('sends after a passed check', async () => {
    const retrieve = answers({ success: true, action: 'kontakt', hostname: 'tapforwords.app' });
    expect((await onRequestPost({ request: request('x'), env })).status).toBe(200);
    expect(retrieve).toHaveBeenCalledTimes(2);
  });
});

describe('missing Turnstile secret', () => {
  afterEach(() => vi.unstubAllGlobals());
  const without = { ...env, TURNSTILE_SECRET: undefined };

  it('blocks the form on the live domain and sends nothing', async () => {
    const retrieve = answers({});
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect((await onRequestPost({ request: request(), env: without })).status).toBe(503);
    expect(retrieve).not.toHaveBeenCalled();
  });

  it('keeps it usable locally', async () => {
    answers({});
    const local = new Request('http://localhost/api/kontakt', request());
    expect((await onRequestPost({ request: local, env: without })).status).toBe(200);
  });
});

describe('Functions routes', () => {
  it('let pages and API run through the middleware', () => {
    const { include, exclude } = JSON.parse(readFileSync('public/_routes.json', 'utf8')) as { include: string[]; exclude: string[] };
    expect(include).toEqual(['/*']);
    for (const path of ['/', '/api/kontakt', '/api/kachel']) expect(exclude.some((m) => path.startsWith(m.replace('*', '')))).toBe(false);
  });
});


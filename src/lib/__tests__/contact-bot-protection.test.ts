import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequestPost } from '../../../functions/api/kontakt';
import { SPAM_MARK, looksLikePitch } from '../contact';

const env = { CLOUDFLARE_ACCOUNT_ID: 'a', CLOUDFLARE_EMAIL_TOKEN: 't', TURNSTILE_SECRET: 's', CONTACT_RECIPIENT: 'name@example.com' };

function request(token?: string): Request {
  const data = new FormData();
  data.set('anlass', 'allgemein');
  data.set('nachricht', 'Hallo');
  if (token) data.set('cf-turnstile-response', token);
  return new Request('https://tapforwords.app/api/kontakt', { method: 'POST', body: data });
}

function answers(check: object) {
  const retrieve = vi.fn(async (url: string, _init?: RequestInit) => Response.json(url.includes('siteverify') ? check : {}));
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

  it('sends with the former name of the recipient too', async () => {
    const retrieve = answers({ success: true, action: 'kontakt', hostname: 'tapforwords.app' });
    const { CONTACT_RECIPIENT, ...rest } = env;
    expect((await onRequestPost({ request: request('x'), env: { ...rest, KONTAKT_EMPFAENGER: CONTACT_RECIPIENT } })).status).toBe(200);
    expect(String(retrieve.mock.calls[1]![1]!.body)).toContain(CONTACT_RECIPIENT);
  });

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


describe('sales pitch marking', () => {
  afterEach(() => vi.unstubAllGlobals());

  const pitch =
    'Once your website went live, we ran a check on the back end and found several errors, mainly around SEO (search engine optimization). ' +
    'Just reply with your phone number and a time that works for you, and I’ll call to go over what we found.';

  it('recognises a typical SEO offer', () => {
    expect(looksLikePitch({ nachricht: pitch, name: 'Daniel Edwards', email: 'daniel.websolutions05@gmail.com' })).toBe(true);
  });

  it('leaves ordinary feedback alone, even with one matching word', () => {
    expect(looksLikePitch({ nachricht: 'Ihre Webseite gefällt mir sehr. Mein Mann nutzt die App jeden Tag.' })).toBe(false);
    expect(looksLikePitch({ nachricht: 'Ich habe die App über die Google Suchmaschine gefunden.' })).toBe(false);
    expect(looksLikePitch({ nachricht: 'kein ton  bitte hilfe', email: 'oma.web@example.com' })).toBe(false);
  });

  it('still sends the mail, with a marked subject', async () => {
    const retrieve = answers({ success: true, action: 'kontakt', hostname: 'tapforwords.app' });
    const data = new FormData();
    data.set('anlass', 'allgemein');
    data.set('nachricht', pitch);
    data.set('cf-turnstile-response', 'x');
    const response = await onRequestPost({ request: new Request('https://tapforwords.app/api/kontakt', { method: 'POST', body: data }), env });
    expect(response.status).toBe(200);
    const mail = JSON.parse(retrieve.mock.calls[1]?.[1]?.body as string) as { subject: string };
    expect(mail.subject.startsWith(`${SPAM_MARK} [Kontakt]`)).toBe(true);
  });

  it('leaves the subject of ordinary messages unchanged', async () => {
    const retrieve = answers({ success: true, action: 'kontakt', hostname: 'tapforwords.app' });
    await onRequestPost({ request: request('x'), env });
    const mail = JSON.parse(retrieve.mock.calls[1]?.[1]?.body as string) as { subject: string };
    expect(mail.subject).toBe('[Kontakt] Hallo');
  });
});

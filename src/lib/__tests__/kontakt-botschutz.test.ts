import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequestPost } from '../../../functions/api/kontakt';
import { WERBUNG_MARKE, wirktWieWerbung } from '../kontakt';

const env = { CLOUDFLARE_ACCOUNT_ID: 'a', CLOUDFLARE_EMAIL_TOKEN: 't', TURNSTILE_SECRET: 's', KONTAKT_EMPFAENGER: 'name@example.com' };

function anfrage(token?: string): Request {
  const daten = new FormData();
  daten.set('anlass', 'allgemein');
  daten.set('nachricht', 'Hallo');
  if (token) daten.set('cf-turnstile-response', token);
  return new Request('https://tapforwords.app/api/kontakt', { method: 'POST', body: daten });
}

function antworten(pruefung: object) {
  const holen = vi.fn(async (url: string, _init?: RequestInit) => Response.json(url.includes('siteverify') ? pruefung : {}));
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


describe('sales pitch marking', () => {
  afterEach(() => vi.unstubAllGlobals());

  const pitch =
    'Once your website went live, we ran a check on the back end and found several errors, mainly around SEO (search engine optimization). ' +
    'Just reply with your phone number and a time that works for you, and I’ll call to go over what we found.';

  it('recognises a typical SEO offer', () => {
    expect(wirktWieWerbung({ nachricht: pitch, name: 'Daniel Edwards', email: 'daniel.websolutions05@gmail.com' })).toBe(true);
  });

  it('leaves ordinary feedback alone, even with one matching word', () => {
    expect(wirktWieWerbung({ nachricht: 'Ihre Webseite gefällt mir sehr. Mein Mann nutzt die App jeden Tag.' })).toBe(false);
    expect(wirktWieWerbung({ nachricht: 'Ich habe die App über die Google Suchmaschine gefunden.' })).toBe(false);
    expect(wirktWieWerbung({ nachricht: 'kein ton  bitte hilfe', email: 'oma.web@example.com' })).toBe(false);
  });

  it('still sends the mail, with a marked subject', async () => {
    const holen = antworten({ success: true, action: 'kontakt', hostname: 'tapforwords.app' });
    const daten = new FormData();
    daten.set('anlass', 'allgemein');
    daten.set('nachricht', pitch);
    daten.set('cf-turnstile-response', 'x');
    const antwort = await onRequestPost({ request: new Request('https://tapforwords.app/api/kontakt', { method: 'POST', body: daten }), env });
    expect(antwort.status).toBe(200);
    const mail = JSON.parse(holen.mock.calls[1]?.[1]?.body as string) as { subject: string };
    expect(mail.subject.startsWith(`${WERBUNG_MARKE} [Kontakt]`)).toBe(true);
  });

  it('leaves the subject of ordinary messages unchanged', async () => {
    const holen = antworten({ success: true, action: 'kontakt', hostname: 'tapforwords.app' });
    await onRequestPost({ request: anfrage('x'), env });
    const mail = JSON.parse(holen.mock.calls[1]?.[1]?.body as string) as { subject: string };
    expect(mail.subject).toBe('[Kontakt] Hallo');
  });
});

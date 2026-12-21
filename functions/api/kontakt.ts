import { ANLIEGEN, FALLE, TURNSTILE_AKTION, TURNSTILE_FELD, WERBUNG_MARKE, alleFelder, dankeText, pruefeKontakt, wirktWieWerbung, type Anlass } from '../../src/lib/kontakt';

interface Env {
  CLOUDFLARE_ACCOUNT_ID?: string;
  CLOUDFLARE_EMAIL_TOKEN?: string;
  TURNSTILE_SECRET?: string;
  // Secret, so that the private address is not in the public repo.
  KONTAKT_EMPFAENGER?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

const ERLAUBTE_ANLAESSE = new Set<Anlass>(['sprechhilfe', 'allgemein']);
const ABSENDER = { address: 'contact@tapforwords.app', name: 'Tap for Words' };
const HOSTNAME = 'tapforwords.app';

function json(daten: unknown, status = 200): Response {
  return new Response(JSON.stringify(daten), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

async function istMensch(secret: string, token: unknown, ip: string | null): Promise<boolean> {
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token, ...(ip ? { remoteip: ip } : {}) }),
      signal: AbortSignal.timeout(10_000),
    });
    const ergebnis = (await res.json()) as { success?: boolean; action?: string; hostname?: string };
    return ergebnis.success === true && ergebnis.action === TURNSTILE_AKTION && ergebnis.hostname === HOSTNAME;
  } catch (err) {
    console.error('Turnstile siteverify failed:', err);
    return false;
  }
}

function baueText(anlass: Anlass, werte: Record<string, string>): string {
  const zeilen: string[] = [];
  for (const feld of alleFelder(anlass)) {
    const wert = werte[feld.name];
    if (!wert) {
      if (feld.typ === 'checkbox' && feld.nein) zeilen.push(`${feld.mail ?? feld.label}: ${feld.nein}`);
      continue;
    }
    const label = feld.mail ?? feld.label;
    const text = feld.optionen?.find((o) => o.wert === wert)?.text ?? wert;
    zeilen.push(`${label}: ${text}`);
  }
  if (werte.seite) zeilen.push(`Seite: ${werte.seite}`);
  return zeilen.join('\n\n');
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  let daten: FormData;
  try {
    daten = await context.request.formData();
  } catch {
    return json({ ok: false, fehler: [{ feld: 'nachricht', text: 'Invalid request.' }] }, 400);
  }

  // Honeypot: silently acknowledge bots without sending an e-mail.
  const falle = daten.get(FALLE);
  if (typeof falle === 'string' && falle.trim().length > 0) {
    return json({ ok: true, danke: 'Vielen Dank!' });
  }

  const anlassRoh = daten.get('anlass');
  const anlass: Anlass = typeof anlassRoh === 'string' && ERLAUBTE_ANLAESSE.has(anlassRoh as Anlass) ? (anlassRoh as Anlass) : 'allgemein';

  const { werte, fehler } = pruefeKontakt(anlass, (feld) => daten.get(feld));
  if (fehler.length > 0) {
    return json({ ok: false, fehler }, 400);
  }

  // Without the secret (preview, local) the form stays usable.
  const secret = context.env.TURNSTILE_SECRET;
  // Live, a missing secret must not silently switch off bot protection.
  if (!secret && new URL(context.request.url).hostname === HOSTNAME) {
    console.error('TURNSTILE_SECRET missing.');
    return json({ ok: false, fehler: [{ feld: 'nachricht', text: 'Could not send message.' }] }, 503);
  }
  if (secret && !(await istMensch(secret, daten.get(TURNSTILE_FELD), context.request.headers.get('CF-Connecting-IP')))) {
    return json({ ok: false, fehler: [{ feld: 'nachricht', text: 'Verification failed.' }] }, 403);
  }

  const accountId = context.env.CLOUDFLARE_ACCOUNT_ID;
  const token = context.env.CLOUDFLARE_EMAIL_TOKEN;
  const empfaenger = context.env.KONTAKT_EMPFAENGER;
  if (!accountId || !token || !empfaenger) {
    console.error('CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_EMAIL_TOKEN or KONTAKT_EMPFAENGER missing.');
    return json({ ok: false, fehler: [{ feld: 'nachricht', text: 'Email sending is currently not configured.' }] }, 500);
  }

  const betreff = `${wirktWieWerbung(werte) ? `${WERBUNG_MARKE} ` : ''}${ANLIEGEN[anlass].betreff(werte)}`;
  const text = baueText(anlass, werte);

  try {
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/email/sending/send`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: ABSENDER,
        to: empfaenger,
        ...(werte.email ? { reply_to: werte.email } : {}),
        subject: betreff,
        text,
      }),
    });
    if (!res.ok) {
      console.error('Email Sending API error:', res.status, await res.text());
      return json({ ok: false, fehler: [{ feld: 'nachricht', text: 'Could not send message.' }] }, 502);
    }
  } catch (err) {
    console.error('Email Sending request failed:', err);
    return json({ ok: false, fehler: [{ feld: 'nachricht', text: 'Could not send message.' }] }, 502);
  }

  return json({ ok: true, danke: dankeText(anlass, werte.email ?? '') });
}

import { CONCERN, TRAP, TURNSTILE_ACTION, TURNSTILE_FIELD, allFields, thanksText, SPAM_MARK, checkContact, looksLikePitch, type Occasion } from '../../src/lib/contact';

interface Env {
  CLOUDFLARE_ACCOUNT_ID?: string;
  CLOUDFLARE_EMAIL_TOKEN?: string;
  TURNSTILE_SECRET?: string;
  // Secret, so that the private address is not in the public repo.
  CONTACT_RECIPIENT?: string;
  /** Former name of the same secret. Production still has it, and the value of a secret cannot be read to move it. */
  KONTAKT_EMPFAENGER?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

const ALLOWED_OCCASIONS = new Set<Occasion>(['sprechhilfe', 'allgemein']);
const SENDER = { address: 'contact@tapforwords.app', name: 'Tap for Words' };
const HOSTNAME = 'tapforwords.app';

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

async function isPerson(secret: string, token: unknown, ip: string | null): Promise<boolean> {
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token, ...(ip ? { remoteip: ip } : {}) }),
      signal: AbortSignal.timeout(10_000),
    });
    const result = (await res.json()) as { success?: boolean; action?: string; hostname?: string };
    return result.success === true && result.action === TURNSTILE_ACTION && result.hostname === HOSTNAME;
  } catch (err) {
    console.error('Turnstile siteverify failed:', err);
    return false;
  }
}

function buildText(occasion: Occasion, values: Record<string, string>): string {
  const lines: string[] = [];
  for (const field of allFields(occasion)) {
    const value = values[field.name];
    if (!value) {
      if (field.typ === 'checkbox' && field.nein) lines.push(`${field.mail ?? field.label}: ${field.nein}`);
      continue;
    }
    const label = field.mail ?? field.label;
    const text = field.optionen?.find((o) => o.wert === value)?.text ?? value;
    lines.push(`${label}: ${text}`);
  }
  if (values.seite) lines.push(`Seite: ${values.seite}`);
  return lines.join('\n\n');
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  let data: FormData;
  try {
    data = await context.request.formData();
  } catch {
    return json({ ok: false, fehler: [{ feld: 'nachricht', text: 'Invalid request.' }] }, 400);
  }

  // Honeypot: silently acknowledge bots without sending an e-mail.
  const trap = data.get(TRAP);
  if (typeof trap === 'string' && trap.trim().length > 0) {
    return json({ ok: true, danke: 'Vielen Dank!' });
  }

  const occasionRaw = data.get('anlass');
  const occasion: Occasion = typeof occasionRaw === 'string' && ALLOWED_OCCASIONS.has(occasionRaw as Occasion) ? (occasionRaw as Occasion) : 'allgemein';

  const { values, fehler: error } = checkContact(occasion, (field) => data.get(field));
  if (error.length > 0) {
    return json({ ok: false, fehler: error }, 400);
  }

  // Without the secret (preview, local) the form stays usable.
  const secret = context.env.TURNSTILE_SECRET;
  // Live, a missing secret must not silently switch off bot protection.
  if (!secret && new URL(context.request.url).hostname === HOSTNAME) {
    console.error('TURNSTILE_SECRET missing.');
    return json({ ok: false, fehler: [{ feld: 'nachricht', text: 'Could not send message.' }] }, 503);
  }
  if (secret && !(await isPerson(secret, data.get(TURNSTILE_FIELD), context.request.headers.get('CF-Connecting-IP')))) {
    return json({ ok: false, fehler: [{ feld: 'nachricht', text: 'Verification failed.' }] }, 403);
  }

  const accountId = context.env.CLOUDFLARE_ACCOUNT_ID;
  const token = context.env.CLOUDFLARE_EMAIL_TOKEN;
  const recipient = context.env.CONTACT_RECIPIENT ?? context.env.KONTAKT_EMPFAENGER;
  if (!accountId || !token || !recipient) {
    console.error('CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_EMAIL_TOKEN or CONTACT_RECIPIENT missing.');
    return json({ ok: false, fehler: [{ feld: 'nachricht', text: 'Email sending is currently not configured.' }] }, 500);
  }

  const subject = `${looksLikePitch(values) ? `${SPAM_MARK} ` : ''}${CONCERN[occasion].subject(values)}`;
  const text = buildText(occasion, values);

  try {
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/email/sending/send`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: SENDER,
        to: recipient,
        ...(values.email ? { reply_to: values.email } : {}),
        subject: subject,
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

  return json({ ok: true, danke: thanksText(occasion, values.email ?? '') });
}

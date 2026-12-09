import { ANLIEGEN, FALLE, alleFelder, dankeText, pruefeKontakt, type Anlass } from '../../src/lib/kontakt';

interface Env {
  CLOUDFLARE_ACCOUNT_ID?: string;
  CLOUDFLARE_EMAIL_TOKEN?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

const ERLAUBTE_ANLAESSE = new Set<Anlass>(['sprechhilfe', 'allgemein']);
const ABSENDER = { address: 'contact@tapforwords.app', name: 'Tap for Words' };
const EMPFAENGER = 'marc@marcschraepler.com';

function json(daten: unknown, status = 200): Response {
  return new Response(JSON.stringify(daten), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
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
    return json({ ok: false, fehler: [{ feld: 'nachricht', text: 'Ungültige Anfrage.' }] }, 400);
  }

  // Honeypot: Bots still bestätigen, ohne eine E-Mail zu senden.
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

  const accountId = context.env.CLOUDFLARE_ACCOUNT_ID;
  const token = context.env.CLOUDFLARE_EMAIL_TOKEN;
  if (!accountId || !token) {
    console.error('CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_EMAIL_TOKEN missing.');
    return json({ ok: false, fehler: [{ feld: 'nachricht', text: 'E-Mail-Versand ist derzeit nicht konfiguriert.' }] }, 500);
  }

  const betreff = ANLIEGEN[anlass].betreff(werte);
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
        to: EMPFAENGER,
        ...(werte.email ? { reply_to: werte.email } : {}),
        subject: betreff,
        text,
      }),
    });
    if (!res.ok) {
      console.error('Email Sending API error:', res.status, await res.text());
      return json({ ok: false, fehler: [{ feld: 'nachricht', text: 'Nachricht konnte nicht gesendet werden.' }] }, 502);
    }
  } catch (err) {
    console.error('Email Sending request failed:', err);
    return json({ ok: false, fehler: [{ feld: 'nachricht', text: 'Nachricht konnte nicht gesendet werden.' }] }, 502);
  }

  return json({ ok: true, danke: dankeText(anlass, werte.email ?? '') });
}

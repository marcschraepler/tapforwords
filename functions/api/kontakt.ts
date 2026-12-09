import { ANLIEGEN, FALLE, alleFelder, dankeText, pruefeKontakt, type Anlass } from '../../src/lib/kontakt';

interface EmailBinding {
  send(message: {
    from: string | { email: string; name: string };
    to: string | { email: string; name: string };
    replyTo?: string | { email: string; name: string };
    subject: string;
    text: string;
  }): Promise<{ messageId: string }>;
}

interface Env {
  EMAIL?: EmailBinding;
}

interface PagesContext {
  request: Request;
  env: Env;
}

const ERLAUBTE_ANLAESSE = new Set<Anlass>(['sprechhilfe', 'allgemein']);
const ABSENDER = { email: 'contact@tapforwords.app', name: 'Tap for Words' };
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

  if (!context.env.EMAIL) {
    console.error('EMAIL binding missing in Cloudflare Pages environment.');
    return json({ ok: false, fehler: [{ feld: 'nachricht', text: 'E-Mail-Versand ist derzeit nicht konfiguriert.' }] }, 500);
  }

  const betreff = ANLIEGEN[anlass].betreff(werte);
  const text = baueText(anlass, werte);

  try {
    await context.env.EMAIL.send({
      from: ABSENDER,
      to: EMPFAENGER,
      ...(werte.email ? { replyTo: werte.email } : {}),
      subject: betreff,
      text,
    });
  } catch (err) {
    console.error('EMAIL.send failed:', err);
    return json({ ok: false, fehler: [{ feld: 'nachricht', text: 'Nachricht konnte nicht gesendet werden.' }] }, 502);
  }

  return json({ ok: true, danke: dankeText(anlass, werte.email ?? '') });
}

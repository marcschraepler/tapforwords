import { SPRACHEN, type Sprache } from '../../src/lib/sprechhilfe-basen';
import { WORTSUCHE_INTERN } from '../../src/lib/sprechhilfe-wortanbieter';
import { erstellePrompt, leseWortliste, normalisiereBeschreibung } from '../../src/lib/sprechhilfe-wortfinden';
import { WORT_SERVERPROMPT, WORT_SYSTEM } from '../../src/lib/sprechhilfe-wortprompt';

interface Env {
  AI?: { run(modell: string, eingabe: unknown): Promise<unknown> };
}

interface PagesContext {
  request: Request;
  env: Env;
}

const MAX_BODY = 2048;
// Die Rate-Limiting-Regel hängt an der Zone tapforwords.app; über *.pages.dev würde sie nicht greifen.
const ERLAUBTE_HERKUNFT = new Set(['https://tapforwords.app', 'https://www.tapforwords.app']);
const LOKAL = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/;
const ZEITGRENZE_MS = 8_000;

const antwort = (status: number, daten?: unknown): Response =>
  new Response(daten === undefined ? null : JSON.stringify(daten), {
    status,
    headers: { 'Cache-Control': 'no-store', ...(daten === undefined ? {} : { 'Content-Type': 'application/json; charset=utf-8' }) },
  });

/*
 * Beschreibung und Wörter dürfen nirgends landen: kein Log, keine Statistik, kein Cache.
 * Fehler melden nur die Art, nie den Inhalt.
 */
export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  if (!WORTSUCHE_INTERN.aktiv) return antwort(404);
  const herkunft = request.headers.get('Origin') ?? '';
  if (!ERLAUBTE_HERKUNFT.has(herkunft) && !LOKAL.test(herkunft)) return antwort(403);

  const text = await request.text();
  if (text.length > MAX_BODY) return antwort(400);
  let daten: unknown;
  try {
    daten = JSON.parse(text);
  } catch {
    return antwort(400);
  }
  const { sprache, beschreibung } = (daten ?? {}) as { sprache?: unknown; beschreibung?: unknown };
  if (typeof sprache !== 'string' || !(SPRACHEN as readonly string[]).includes(sprache)) return antwort(400);
  if (typeof beschreibung !== 'string') return antwort(400);
  const bereinigt = normalisiereBeschreibung(beschreibung);
  if (!bereinigt) return antwort(400);

  if (!env.AI) return antwort(503);
  let zeitgeber: ReturnType<typeof setTimeout> | undefined;
  try {
    const lauf = env.AI.run(WORTSUCHE_INTERN.modell, {
      messages: [
        { role: 'system', content: WORT_SYSTEM },
        { role: 'user', content: erstellePrompt(WORT_SERVERPROMPT[sprache as Sprache], bereinigt) },
      ],
      max_tokens: 60,
      temperature: 0.2,
      // Ohne diese Angabe denkt Gemma 4 zuerst und die 60 Tokens sind aufgebraucht, bevor ein Wort kommt.
      chat_template_kwargs: { enable_thinking: false },
    });
    const zeit = new Promise<never>((_, nein) => {
      zeitgeber = setTimeout(() => nein(new Error('zeit')), ZEITGRENZE_MS);
    });
    const ergebnis = (await Promise.race([lauf, zeit])) as { choices?: { message?: { content?: unknown } }[]; response?: unknown };
    const inhalt = ergebnis?.choices?.[0]?.message?.content ?? ergebnis?.response;
    return antwort(200, { woerter: leseWortliste(inhalt) });
  } catch (fehler) {
    console.error('Wortsuche:', fehler instanceof Error && fehler.message === 'zeit' ? 'zeitgrenze' : 'modellfehler');
    return antwort(503);
  } finally {
    clearTimeout(zeitgeber);
  }
}

import { TURNSTILE_AKTION, TURNSTILE_FELD, TURNSTILE_SITEKEY } from '../contact';

interface Turnstile {
  render: (ziel: HTMLElement, optionen: Record<string, unknown>) => string;
  execute: (id: string) => void;
  remove: (id: string) => void;
}

const SKRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const WARTEN_MS = 15_000;

let geladen: Promise<Turnstile> | undefined;

function lade(): Promise<Turnstile> {
  geladen ??= new Promise((fertig, fehler) => {
    const skript = document.createElement('script');
    skript.src = SKRIPT;
    skript.onload = () => fertig((window as unknown as { turnstile: Turnstile }).turnstile);
    skript.onerror = () => {
      geladen = undefined;
      skript.remove();
      fehler(new Error('turnstile'));
    };
    document.head.append(skript);
  });
  return geladen;
}

/**
 * Invisible bot check. The script loads only when someone uses the form.
 * The returned function puts a fresh token into the data before sending.
 */
export function botSchutz(form: HTMLFormElement, signal: AbortSignal): (daten: FormData) => Promise<void> {
  if (!TURNSTILE_SITEKEY) return async () => {};
  form.addEventListener('focusin', () => void lade().catch(() => {}), { signal, once: true });

  return async (daten) => {
    let turnstile: Turnstile;
    try {
      // Without a deadline the button would stay on „Wird gesendet“ with a hanging connection.
      turnstile = await Promise.race([
        lade(),
        new Promise<never>((_, fehler) => setTimeout(() => fehler(new Error('turnstile')), WARTEN_MS)),
      ]);
    } catch {
      return;
    }
    const ziel = document.createElement('div');
    form.append(ziel);
    let id = '';
    // Each token is valid only once, hence a new widget per attempt.
    const token = await new Promise<string>((fertig) => {
      const uhr = setTimeout(() => fertig(''), WARTEN_MS);
      const ende = (wert: string) => {
        clearTimeout(uhr);
        fertig(wert);
      };
      id = turnstile.render(ziel, {
        sitekey: TURNSTILE_SITEKEY,
        action: TURNSTILE_AKTION,
        execution: 'execute',
        callback: ende,
        'error-callback': () => ende(''),
      });
      turnstile.execute(id);
    });
    turnstile.remove(id);
    ziel.remove();
    if (token) daten.set(TURNSTILE_FELD, token);
  };
}

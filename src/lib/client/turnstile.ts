import { TURNSTILE_ACTION, TURNSTILE_FIELD, TURNSTILE_SITEKEY } from '../contact';

interface Turnstile {
  render: (target: HTMLElement, optionen: Record<string, unknown>) => string;
  execute: (id: string) => void;
  remove: (id: string) => void;
}

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const WAIT_MS = 15_000;

let loaded: Promise<Turnstile> | undefined;

function load(): Promise<Turnstile> {
  loaded ??= new Promise((done, error) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.onload = () => done((window as unknown as { turnstile: Turnstile }).turnstile);
    script.onerror = () => {
      loaded = undefined;
      script.remove();
      error(new Error('turnstile'));
    };
    document.head.append(script);
  });
  return loaded;
}

/**
 * Invisible bot check. The script loads only when someone uses the form.
 * The returned function puts a fresh token into the data before sending.
 */
export function botProtection(form: HTMLFormElement, signal: AbortSignal): (data: FormData) => Promise<void> {
  if (!TURNSTILE_SITEKEY) return async () => {};
  form.addEventListener('focusin', () => void load().catch(() => {}), { signal, once: true });

  return async (data) => {
    let turnstile: Turnstile;
    try {
      // Without a deadline the button would stay on „Wird gesendet“ with a hanging connection.
      turnstile = await Promise.race([
        load(),
        new Promise<never>((_, error) => setTimeout(() => error(new Error('turnstile')), WAIT_MS)),
      ]);
    } catch {
      return;
    }
    const target = document.createElement('div');
    form.append(target);
    let id = '';
    // Each token is valid only once, hence a new widget per attempt.
    const token = await new Promise<string>((done) => {
      const clock = setTimeout(() => done(''), WAIT_MS);
      const end = (value: string) => {
        clearTimeout(clock);
        done(value);
      };
      id = turnstile.render(target, {
        sitekey: TURNSTILE_SITEKEY,
        action: TURNSTILE_ACTION,
        execution: 'execute',
        callback: end,
        'error-callback': () => end(''),
      });
      turnstile.execute(id);
    });
    turnstile.remove(id);
    target.remove();
    if (token) data.set(TURNSTILE_FIELD, token);
  };
}

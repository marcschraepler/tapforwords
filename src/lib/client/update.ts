/**
 * Manual update of the installed app, hidden behind a long press on the version.
 * The loading itself is done by the offline worker (`worker.ts`); own content stays untouched.
 */
const PRINT_DURATION = 600;
/** How far the finger may wander while holding before it counts as a swipe. */
const LEEWAY = 10;

type State = 'neu' | 'aktuell';

class Offline extends Error {}

function within<T>(ms: number, promise: Promise<T>): Promise<T> {
  return new Promise((done, error) => {
    const clock = setTimeout(() => error(new Error('Timed out')), ms);
    promise.then(done, error).finally(() => clearTimeout(clock));
  });
}

const activated = (worker: ServiceWorker) =>
  new Promise<void>((done, error) => {
    const check = () => {
      if (worker.state === 'activated') done();
      if (worker.state === 'redundant') error(new Error('Installation failed'));
    };
    worker.addEventListener('statechange', check);
    check();
  });

const question = (worker: ServiceWorker, force: boolean) =>
  new Promise<string>((done) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = (e: MessageEvent<{ stand: string }>) => {
      channel.port1.close();
      done(e.data.stand);
    };
    worker.postMessage({ typ: 'auffrischen', erzwingen: force }, [channel.port2]);
  });

export async function retrieveLatestVersion(loaded: string, base: string): Promise<State> {
  let latest: string;
  try {
    const response = await fetch('/build.json', { cache: 'no-store', signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(String(response.status));
    latest = ((await response.json()) as { build: string }).build;
  } catch {
    throw new Offline();
  }
  const state: State = latest === loaded ? 'aktuell' : 'neu';

  const registration = await navigator.serviceWorker?.getRegistration(base);
  if (!registration) return state;
  const before = registration.active;
  await within(30_000, registration.update());
  // The worker activates itself (skipWaiting), even if it is still waiting right now.
  const coming = registration.installing ?? registration.waiting;
  if (coming) await within(90_000, activated(coming));
  const active = registration.active;
  if (!active) throw new Error('No worker');
  const switched = active !== before;
  const response = await within(90_000, question(active, switched));
  if (response === 'fehler') throw new Error('Refresh failed');
  return switched || response === 'neu' ? 'neu' : state;
}

export function hiddenUpdate(dialog: HTMLDialogElement, signal: AbortSignal, newLoad: () => void = () => location.reload()): void {
  const version = document.querySelector<HTMLElement>('[data-app-version]');
  const load = dialog.querySelector<HTMLButtonElement>('[data-app-update-load]');
  const message = dialog.querySelector<HTMLElement>('[data-app-update-message]');
  if (!version || !load || !message) return;
  const { build = '', basis: base = '/', running = '', aktuell: current = '', offline = '', fehler: error = '' } = dialog.dataset;
  let working = false;
  // Every opening counts anew: after „Abbrechen“ a still running process does not reload either.
  let pass = 0;

  const open = () => {
    message.textContent = working ? running : '';
    dialog.showModal();
  };
  let clock: ReturnType<typeof setTimeout> | undefined;
  let start = { x: 0, y: 0 };
  const cancel = () => clearTimeout(clock);
  version.addEventListener(
    'pointerdown',
    (e) => {
      cancel();
      if (!e.isPrimary || e.button !== 0) return;
      start = { x: e.clientX, y: e.clientY };
      clock = setTimeout(open, PRINT_DURATION);
    },
    { signal },
  );
  version.addEventListener('pointermove', (e) => Math.hypot(e.clientX - start.x, e.clientY - start.y) > LEEWAY && cancel(), { signal });
  for (const kind of ['pointerup', 'pointercancel', 'pointerleave']) version.addEventListener(kind, cancel, { signal });
  window.addEventListener('scroll', cancel, { capture: true, passive: true, signal });
  version.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  // Keyboard and screen reader (detail 0) have no long press; a short tap with the finger has no effect.
  version.addEventListener('click', (e) => e.detail === 0 && !dialog.open && open(), { signal });
  signal.addEventListener('abort', cancel);
  dialog.querySelector('[data-app-update-close]')?.addEventListener('click', () => dialog.close(), { signal });
  dialog.addEventListener('close', () => pass++, { signal });

  load.addEventListener(
    'click',
    async () => {
      if (working) return;
      working = true;
      load.disabled = true;
      message.textContent = running;
      const my = pass;
      let result: string;
      try {
        result = await retrieveLatestVersion(build, base);
      } catch (e) {
        result = e instanceof Offline || !navigator.onLine ? 'offline' : 'fehler';
      }
      if (signal.aborted) return;
      if (result === 'neu' && my === pass && dialog.open) return newLoad();
      working = false;
      load.disabled = false;
      message.textContent = result === 'offline' ? offline : result === 'fehler' ? error : result === 'aktuell' ? current : '';
    },
    { signal },
  );
}

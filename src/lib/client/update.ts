/**
 * App updates: one state for settings and “About the app”, kept while the pages change (ClientRouter).
 * Checking only compares the running build with `/build.json` and changes nothing. Updating lets the offline worker
 * (`worker.ts`) load everything and reloads once; what is really running afterwards decides about success.
 * Own content lives in localStorage and IndexedDB and is never touched here.
 */
import { STORAGE_KEYS } from '../constants';

export interface Release { build: string; version: string }

export type UpdateState =
  | { kind: 'unknown' | 'checking' | 'offline' | 'check-failed' }
  | { kind: 'up-to-date'; completed?: boolean }
  | { kind: 'available' | 'updating' | 'ready' | 'update-failed'; latest: Release };

/** How long a result counts when pages are opened; the button always asks anew. */
const FRESH = 5 * 60_000;

/** Rejects after `ms`; `stop` then ends what is still waiting. */
function within<T>(ms: number, start: (stopped: AbortSignal) => Promise<T>): Promise<T> {
  const stop = new AbortController();
  return new Promise<T>((done, error) => {
    const clock = setTimeout(() => error(new Error('Timed out')), ms);
    start(stop.signal).then(done, error).finally(() => clearTimeout(clock));
  }).finally(() => stop.abort());
}

let own: Release | undefined;
/** Read once: the scripts running here belong to the page loaded first, whatever page is shown later. */
export function runningRelease(): Release {
  const mark = own ? null : document.querySelector<HTMLMetaElement>('meta[name="app-build"]');
  return (own ??= { build: mark?.content ?? '', version: mark?.dataset.version ?? '' });
}

/** A sign-in page of a public Wi-Fi also answers with “200 OK”. */
export async function latestRelease(): Promise<Release> {
  const response = await within(10_000, (signal) => fetch('/build.json', { cache: 'no-store', redirect: 'error', signal }).then(async (r) => ({ ok: r.ok, data: (await r.json()) as Partial<Release> | null })));
  const { build, version } = response.data ?? {};
  if (!response.ok || typeof build !== 'string' || !build.trim() || typeof version !== 'string' || !/^\d+\.\d+\.\d+/.test(version)) throw new Error('Not a release');
  return { build, version };
}

let state: UpdateState = { kind: 'unknown' };
let latest: Release | null = null;
let checkedAt = 0;
let checking: Promise<void> | null = null;
/** Every check counts anew; an update started meanwhile makes its answer worthless. */
let round = 0;
/** Every update counts anew, so that one that was left can no longer reload the page. */
let attempt = 0;
const listeners = new Set<(s: UpdateState) => void>();

export const updateState = (): UpdateState => state;
/** What the server offered at the last successful check. */
export const knownLatest = (): Release | null => latest;

function set(next: UpdateState): void {
  state = next;
  listeners.forEach((tell) => tell(state));
}

export function onUpdateState(tell: (s: UpdateState) => void, signal: AbortSignal): void {
  listeners.add(tell);
  signal.addEventListener('abort', () => listeners.delete(tell));
  tell(state);
}

async function ask(completed: boolean, my: number): Promise<void> {
  try {
    const found = await latestRelease();
    if (my !== round) return;
    latest = found;
    checkedAt = Date.now();
    // The build decides, not the version: previews and rollbacks can carry the same or a lower number.
    set(found.build === runningRelease().build ? { kind: 'up-to-date', completed } : { kind: 'available', latest: found });
  } catch {
    if (my !== round) return;
    checkedAt = 0;
    // An update found earlier stays on offer when a check in the background fails.
    if ('latest' in state) return;
    latest = null;
    set({ kind: navigator.onLine ? 'check-failed' : 'offline' });
  }
}

const busy = () => state.kind === 'updating' || state.kind === 'ready';

/** `manual`: someone asked for it, so the wait is shown and an earlier result does not count. */
export function checkForUpdate({ manual = false, completed = false } = {}): Promise<void> {
  if (busy()) return Promise.resolve();
  if (!manual && !checking && Date.now() - checkedAt < FRESH) return Promise.resolve();
  if (manual || state.kind === 'unknown') set({ kind: 'checking' });
  if (checking) return checking;
  const run = ask(completed, ++round).finally(() => {
    if (checking === run) checking = null;
  });
  return (checking = run);
}

const activated = (worker: ServiceWorker, stopped: AbortSignal) =>
  new Promise<void>((done, error) => {
    const check = () => {
      if (worker.state === 'activated') done();
      if (worker.state === 'redundant') error(new Error('Installation failed'));
    };
    worker.addEventListener('statechange', check, { signal: stopped });
    check();
  });

function question<T>(worker: ServiceWorker, message: object, stopped: AbortSignal): Promise<T> {
  return new Promise((done) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = (e: MessageEvent<T>) => done(e.data);
    stopped.addEventListener('abort', () => channel.port1.close());
    worker.postMessage(message, [channel.port2]);
  });
}

/** The worker of this language only: without an own one, the browser would name the worker of the English app at `/`. */
async function ownRegistration(base: string): Promise<ServiceWorkerRegistration | undefined> {
  const registration = await navigator.serviceWorker?.getRegistration(base);
  return registration && new URL(registration.scope).pathname === base ? registration : undefined;
}

async function load(base: string): Promise<void> {
  const registration = await ownRegistration(base);
  // Without a worker there is no stored copy; reloading alone brings the new version.
  if (!registration) return;
  // The worker activates itself (skipWaiting), even if it is still waiting right now.
  const arrive = async () => {
    const coming = registration.installing ?? registration.waiting;
    if (coming) await within(90_000, (stopped) => activated(coming, stopped));
  };
  // Opening the app has often started an installation already, and Safari puts `update()` in line behind it.
  await arrive();
  await within(30_000, () => registration.update());
  await arrive();
  const { active } = registration;
  if (!active) throw new Error('No worker');
  // Normally the new worker has everything already; it loads again only if its copy belongs to another build.
  const { stand } = await within(90_000, (stopped) => question<{ stand: string }>(active, { typ: 'auffrischen', erzwingen: false }, stopped));
  if (stand === 'fehler') throw new Error('Refresh failed');
}

/** One preparation at a time for each language, also when someone leaves the page and starts again. */
const loading = new Map<string, Promise<void>>();
function prepare(base: string): Promise<void> {
  const run = loading.get(base) ?? load(base).finally(() => loading.delete(base));
  loading.set(base, run);
  return run;
}

/** Same shape as before 1.19: a page of the old version leaves it for the first page of the new one. */
interface Memo { before: Release; latest: Release }

function remember(memo: Memo): void {
  try {
    sessionStorage.setItem(STORAGE_KEYS.UPDATE, JSON.stringify(memo));
  } catch {
    /* without storage only the confirmation after reloading is missing */
  }
}

/** Once: the next visit starts without it. */
function recall(): Memo | null {
  try {
    const memo = JSON.parse(sessionStorage.getItem(STORAGE_KEYS.UPDATE) ?? 'null') as Memo | null;
    sessionStorage.removeItem(STORAGE_KEYS.UPDATE);
    return typeof memo?.before?.build === 'string' && typeof memo.latest?.build === 'string' ? memo : null;
  } catch {
    return null;
  }
}

const restart = (target: Release, reload: () => void) => {
  remember({ before: runningRelease(), latest: target });
  reload();
};

/** `mayReload` answers `false` while something unsaved would be lost: then the person decides. */
export async function performUpdate(base: string, signal: AbortSignal, mayReload: () => boolean, reload: () => void = () => location.reload()): Promise<void> {
  if (busy() || !('latest' in state)) return;
  const known = state.latest;
  const my = ++attempt;
  round++;
  checking = null;
  set({ kind: 'updating', latest: known });
  // Leaving the page gives up the restart, not the download.
  signal.addEventListener('abort', () => {
    if (my === attempt && busy()) postpone();
  });
  let target = known;
  try {
    target = await latestRelease();
    latest = target;
    if (target.build !== runningRelease().build) await prepare(base);
  } catch {
    if (my !== attempt) return;
    // Otherwise the network coming back would replace the message before anyone has read it.
    checkedAt = Date.now();
    return set({ kind: 'update-failed', latest: target });
  }
  if (my !== attempt) return;
  if (target.build === runningRelease().build) {
    checkedAt = Date.now();
    return set({ kind: 'up-to-date' });
  }
  if (!mayReload()) return set({ kind: 'ready', latest: target });
  restart(target, reload);
}

export function finishUpdate(reload: () => void = () => location.reload()): void {
  if (state.kind === 'ready') restart(state.latest, reload);
}

/** “Later”, or the page was left: nothing reloads any more. */
export function postpone(): void {
  attempt++;
  if ('latest' in state) set({ kind: 'available', latest: state.latest });
}

/** After the restart: `true` if an update was under way. The running build decides, not the promise from before. */
export function verifyRestart(): boolean {
  const memo = recall();
  if (!memo) return false;
  const { build } = runningRelease();
  if (build === memo.latest.build) {
    latest = memo.latest;
    checkedAt = Date.now();
    set({ kind: 'up-to-date', completed: true });
  } else if (build === memo.before.build) {
    // Counts as looked up: an immediate check would replace the message before anyone has read it.
    latest = memo.latest;
    checkedAt = Date.now();
    set({ kind: 'update-failed', latest });
  }
  // Another deployment came in between: only the server knows whether this is the newest one.
  else void checkForUpdate({ manual: true, completed: true });
  return true;
}

/** Build of the stored offline copy; older workers do not answer. */
export async function workerInfo(base: string): Promise<{ active: boolean; build: string }> {
  const worker = (await ownRegistration(base).catch(() => undefined))?.active;
  if (!worker) return { active: false, build: '' };
  const build = await within(2000, (stopped) => question<{ build?: string }>(worker, { typ: 'build' }, stopped)).then((a) => a.build ?? '', () => '');
  return { active: true, build };
}

export type Environment = 'production' | 'preview' | 'local' | 'unknown';
export function environment(host: string): Environment {
  if (host === 'tapforwords.app' || host === 'www.tapforwords.app') return 'production';
  if (host.endsWith('.tapforwords.pages.dev')) return 'preview';
  return host === 'localhost' || host === '127.0.0.1' ? 'local' : 'unknown';
}

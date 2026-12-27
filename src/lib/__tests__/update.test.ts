// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LANGUAGES } from '../app';
import { STORAGE_KEYS } from '../constants';
import { UPDATE_TEXTS } from '../update-texts';

const OLD = { build: 'b1', version: '1.0.0' };
const NEW = { build: 'b2', version: '1.1.0' };
const answer = (body: unknown, status = 200) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });
const server = (...answers: (() => Response | Promise<Response>)[]) => {
  const fetched = vi.fn(async () => (answers.length > 1 ? answers.shift()! : answers[0])());
  vi.stubGlobal('fetch', fetched);
  return fetched;
};

/** A page load: the module starts anew, as after a real reload. */
async function page(running = OLD) {
  vi.resetModules();
  document.head.innerHTML = `<meta name="app-build" content="${running.build}" data-version="${running.version}">`;
  return import('../client/update');
}

type FakeWorker = EventTarget & { state: string; postMessage: ReturnType<typeof vi.fn> };
function worker(state: string, stand: string | null = 'aktuell'): FakeWorker {
  return Object.assign(new EventTarget(), { state, postMessage: vi.fn((_: unknown, [port]: MessagePort[]) => stand && port.postMessage({ stand })) });
}
function registered(parts: { active?: FakeWorker | null; installing?: FakeWorker; update?: () => Promise<unknown>; scope?: string }) {
  const registration = { active: worker('activated'), installing: null, waiting: null, ...parts, scope: `http://localhost:3000${parts.scope ?? '/de/'}`, update: vi.fn(parts.update ?? (async () => undefined)) };
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { getRegistration: async () => registration } });
  return registration;
}

const online = (value: boolean) => vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(value);

beforeEach(() => {
  sessionStorage.clear();
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: undefined });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('App update: checking', () => {
  it.each([
    ['same build', OLD, 'up-to-date'],
    ['new version', NEW, 'available'],
    ['new build of the same version', { build: 'b1-x', version: '1.0.0' }, 'available'],
    ['rollback', { build: 'b0', version: '0.9.0' }, 'available'],
  ])('%s', async (_, latest, kind) => {
    server(() => answer(latest));
    const u = await page();
    await u.checkForUpdate();
    expect(u.updateState().kind).toBe(kind);
  });

  it.each<[string, () => Response | Promise<Response>]>([
    ['a sign-in page', () => answer('<h1>Wi-Fi</h1>')],
    ['a server error', () => answer(NEW, 503)],
    ['an empty build', () => answer({ build: ' ', version: '1.1.0' })],
    ['no version', () => answer({ build: 'b2' })],
    ['null', () => answer('null')],
    ['no answer', () => Promise.reject(new TypeError('failed'))],
  ])('%s is never “up to date”', async (_, reply) => {
    server(reply);
    const u = await page();
    await u.checkForUpdate();
    expect(u.updateState().kind).toBe('check-failed');
    expect(u.knownLatest()).toBeNull();
  });

  it('gives up after ten seconds', async () => {
    vi.useFakeTimers();
    server(() => new Promise<Response>(() => {}));
    const u = await page();
    const run = u.checkForUpdate();
    await vi.advanceTimersByTimeAsync(10_000);
    await run;
    expect(u.updateState().kind).toBe('check-failed');
  });

  it('says offline, also after an earlier “up to date”', async () => {
    server(() => answer(OLD), () => Promise.reject(new TypeError('failed')));
    const u = await page();
    await u.checkForUpdate();
    online(false);
    await u.checkForUpdate({ manual: true });
    expect(u.updateState().kind).toBe('offline');
  });

  it('asks once for simultaneous checks, not again while fresh, but always on request', async () => {
    const fetched = server(() => answer(OLD));
    const u = await page();
    await Promise.all([u.checkForUpdate(), u.checkForUpdate(), u.checkForUpdate({ manual: true })]);
    expect(fetched).toHaveBeenCalledTimes(1);
    await u.checkForUpdate();
    expect(fetched).toHaveBeenCalledTimes(1);
    await u.checkForUpdate({ manual: true });
    expect(fetched).toHaveBeenCalledTimes(2);
  });

  it('touches neither worker nor caches', async () => {
    server(() => answer(NEW));
    const r = registered({});
    const u = await page();
    await u.checkForUpdate({ manual: true });
    expect(r.update).not.toHaveBeenCalled();
    expect(r.active!.postMessage).not.toHaveBeenCalled();
  });

  it('keeps an offer when a later check in the background fails', async () => {
    vi.useFakeTimers();
    server(() => answer(NEW), () => Promise.reject(new TypeError('failed')));
    const u = await page();
    await u.checkForUpdate();
    await vi.advanceTimersByTimeAsync(6 * 60_000);
    await u.checkForUpdate();
    expect(u.updateState()).toEqual({ kind: 'available', latest: NEW });
  });
});

describe('App update: updating', () => {
  const offered = async (latest = NEW) => {
    server(() => answer(latest));
    const u = await page();
    await u.checkForUpdate();
    return { u, reload: vi.fn(), leave: new AbortController() };
  };

  it('prepares the worker, then reloads once', async () => {
    const r = registered({});
    const { u, reload, leave } = await offered();
    await Promise.all([u.performUpdate('/de/', leave.signal, () => true, reload), u.performUpdate('/de/', leave.signal, () => true, reload)]);
    expect(r.update).toHaveBeenCalledTimes(1);
    expect(r.active!.postMessage.mock.calls[0][0]).toEqual({ typ: 'auffrischen', erzwingen: false });
    expect(reload).toHaveBeenCalledTimes(1);
    expect(JSON.parse(sessionStorage.getItem(STORAGE_KEYS.UPDATE)!)).toEqual({ before: OLD, latest: NEW });
  });

  it('leaves the worker of the English app alone', async () => {
    const r = registered({ scope: '/' });
    const { u, reload, leave } = await offered();
    await u.performUpdate('/de/', leave.signal, () => true, reload);
    expect(r.update).not.toHaveBeenCalled();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it.each<[string, () => void]>([
    ['the worker cannot be fetched', () => registered({ update: () => Promise.reject(new TypeError('failed')) })],
    ['the installation fails', () => registered({ installing: worker('redundant') })],
    ['the refresh fails', () => registered({ active: worker('activated', 'fehler') })],
    ['there is no active worker', () => registered({ active: null })],
  ])('says that it failed when %s', async (_, prepare) => {
    prepare();
    const { u, reload, leave } = await offered();
    await u.performUpdate('/de/', leave.signal, () => true, reload);
    expect(u.updateState()).toEqual({ kind: 'update-failed', latest: NEW });
    expect(reload).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(STORAGE_KEYS.UPDATE)).toBeNull();
  });

  it('waits for an installation already under way before it searches', async () => {
    const installing = worker('installing');
    const r = registered({ installing });
    const { u, reload, leave } = await offered();
    const run = u.performUpdate('/de/', leave.signal, () => true, reload);
    await new Promise((done) => setTimeout(done));
    expect(r.update).not.toHaveBeenCalled();
    installing.state = 'activated';
    installing.dispatchEvent(new Event('statechange'));
    await run;
    expect(r.update).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('gives up on a worker that never answers and stops listening', async () => {
    const installing = worker('installing');
    const listened = vi.spyOn(installing, 'addEventListener');
    registered({ installing });
    const { u, reload, leave } = await offered();
    vi.useFakeTimers();
    const run = u.performUpdate('/de/', leave.signal, () => true, reload);
    await vi.advanceTimersByTimeAsync(90_000);
    await run;
    expect(u.updateState().kind).toBe('update-failed');
    expect((listened.mock.calls[0][2] as AddEventListenerOptions).signal!.aborted).toBe(true);
    installing.state = 'activated';
    installing.dispatchEvent(new Event('statechange'));
    await vi.advanceTimersByTimeAsync(1000);
    expect(reload).not.toHaveBeenCalled();
  });

  it.each<[string, number, () => void]>([
    ['a worker that activates but does not answer', 90_000, () => registered({ active: worker('activated', null) })],
    ['a search for the worker that never ends', 30_000, () => registered({ update: () => new Promise(() => {}) })],
  ])('gives up on %s', async (_, limit, prepare) => {
    prepare();
    const { u, reload, leave } = await offered();
    vi.useFakeTimers();
    const run = u.performUpdate('/de/', leave.signal, () => true, reload);
    await vi.advanceTimersByTimeAsync(limit);
    await run;
    expect(u.updateState().kind).toBe('update-failed');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('prepares the worker of each language, also while another one is still loading', async () => {
    registered({ update: () => new Promise(() => {}) });
    const { u, reload, leave } = await offered();
    void u.performUpdate('/de/', leave.signal, () => true, vi.fn());
    await new Promise((done) => setTimeout(done));
    leave.abort();
    const french = registered({ scope: '/fr/' });
    await u.performUpdate('/fr/', new AbortController().signal, () => true, reload);
    expect(french.update).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('a check from before a failed update changes nothing, and neither does a failed one after it', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    let late!: (r: Response) => void;
    server(() => answer(NEW), () => new Promise<Response>((done) => (late = done)), () => Promise.reject(new TypeError('failed')));
    const u = await page();
    await u.checkForUpdate();
    vi.setSystemTime(Date.now() + 6 * 60_000);
    const check = u.checkForUpdate();
    await u.performUpdate('/de/', new AbortController().signal, () => true, vi.fn());
    late(answer(OLD));
    await check;
    expect(u.updateState()).toEqual({ kind: 'update-failed', latest: NEW });
    vi.setSystemTime(Date.now() + 6 * 60_000);
    await u.checkForUpdate();
    expect(u.updateState()).toEqual({ kind: 'update-failed', latest: NEW });
  });

  it('never reloads after the page was left, and can be started again', async () => {
    let go!: () => void;
    const r = registered({ update: () => new Promise<void>((done) => (go = done)) });
    const { u, reload, leave } = await offered();
    const first = u.performUpdate('/de/', leave.signal, () => true, reload);
    await vi.waitFor(() => expect(r.update).toHaveBeenCalled());
    leave.abort();
    expect(u.updateState().kind).toBe('available');
    const again = u.performUpdate('/de/', new AbortController().signal, () => true, reload);
    go();
    await Promise.all([first, again]);
    expect(r.update).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('does not reload over something unsaved, but asks', async () => {
    const { u, reload, leave } = await offered();
    await u.performUpdate('/de/', leave.signal, () => false, reload);
    expect(u.updateState().kind).toBe('ready');
    expect(reload).not.toHaveBeenCalled();
    u.postpone();
    u.finishUpdate(reload);
    expect(reload).not.toHaveBeenCalled();
    await u.performUpdate('/de/', leave.signal, () => false, reload);
    u.finishUpdate(reload);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('a check still under way does not overwrite a running update', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    let late!: (r: Response) => void;
    server(() => answer(NEW), () => new Promise<Response>((done) => (late = done)), () => new Promise<Response>(() => {}));
    const u = await page();
    await u.checkForUpdate();
    vi.setSystemTime(Date.now() + 6 * 60_000);
    const check = u.checkForUpdate();
    void u.performUpdate('/de/', new AbortController().signal, () => true, vi.fn());
    late(answer(OLD));
    await check;
    expect(u.updateState().kind).toBe('updating');
  });
});

describe('App update: after the restart', () => {
  const memo = () => sessionStorage.setItem(STORAGE_KEYS.UPDATE, JSON.stringify({ before: OLD, latest: NEW }));

  it('confirms only the build that is really running, and only once', async () => {
    memo();
    const u = await page(NEW);
    expect(u.verifyRestart()).toBe(true);
    expect(u.updateState()).toEqual({ kind: 'up-to-date', completed: true });
    expect((await page(NEW)).verifyRestart()).toBe(false);
  });

  it('admits that the old build is still running and does not reload again', async () => {
    memo();
    const fetched = server(() => answer(NEW));
    const u = await page(OLD);
    expect(u.verifyRestart()).toBe(true);
    await u.checkForUpdate();
    expect(u.updateState()).toEqual({ kind: 'update-failed', latest: NEW });
    expect(fetched).not.toHaveBeenCalled();
  });

  it.each([
    ['it is the newest one', { build: 'b3', version: '1.2.0' }, { kind: 'up-to-date', completed: true }],
    ['a newer one exists', { build: 'b4', version: '1.3.0' }, { kind: 'available', latest: { build: 'b4', version: '1.3.0' } }],
  ])('asks the server about an unexpected build: %s', async (_, latest, state) => {
    memo();
    server(() => answer(latest));
    const u = await page({ build: 'b3', version: '1.2.0' });
    u.verifyRestart();
    await vi.waitFor(() => expect(u.updateState()).toEqual(state));
  });

  it('claims nothing about an unexpected build without the server', async () => {
    memo();
    server(() => Promise.reject(new TypeError('failed')));
    const u = await page({ build: 'b3', version: '1.2.0' });
    u.verifyRestart();
    await vi.waitFor(() => expect(u.updateState().kind).toBe('check-failed'));
  });

  it.each(['{', 'null', '5', '{}', '{"before":null}'])('ignores a damaged note: %s', async (text) => {
    sessionStorage.setItem(STORAGE_KEYS.UPDATE, text);
    expect((await page()).verifyRestart()).toBe(false);
  });
});

describe('App update: details and texts', () => {
  it('names the environment by its address', async () => {
    const { environment } = await page();
    expect(['tapforwords.app', 'vorschau.tapforwords.pages.dev', 'localhost', 'example.org'].map(environment)).toEqual(['production', 'preview', 'local', 'unknown']);
  });

  it.each(LANGUAGES)('has every text in its own language (%s)', (language) => {
    const own = UPDATE_TEXTS[language];
    expect(Object.keys(own)).toEqual(Object.keys(UPDATE_TEXTS.en));
    expect(Object.values(own).every((t) => t.trim())).toBe(true);
    if (language === 'en') return;
    const sentences = ['upToDate', 'available', 'check', 'checking', 'now', 'running', 'wait', 'kept', 'ready', 'readyText', 'drawing', 'restart', 'completed', 'offline', 'checkFailed', 'failed', 'failedOffline', 'details', 'copy'] as const;
    for (const key of sentences) expect(own[key], key).not.toBe(UPDATE_TEXTS.en[key]);
  });
});

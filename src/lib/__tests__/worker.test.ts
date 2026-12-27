import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LANGUAGES } from '../app';
import { offlineCore, offlinePages, workerSource } from '../worker';

const ORIGIN = 'https://tapforwords.app';
const pathFrom = (a: unknown) => new URL(typeof a === 'string' ? a : (a as { url: string }).url, ORIGIN).pathname;

interface Reply {
  ok: boolean;
  type?: string;
  headers: { get: () => string };
  content: string;
  text: () => Promise<string>;
  json: () => Promise<unknown>;
  clone: () => Reply;
}
const response = (content: string, ok = true, type = 'basic'): Reply => ({ ok, type, headers: { get: () => '' }, content, text: async () => content, json: async () => JSON.parse(content), clone: () => response(content, ok, type) });

function build() {
  const source = workerSource('de');
  const version = source.match(/const VERSION = "([^"]+)"/)![1];
  const pages = offlinePages('de');
  const storage = new Map<string, Map<string, Reply>>();
  const network = vi.fn(async (request: unknown): Promise<Reply> => {
    const path = pathFrom(request);
    if (path === '/build.json') return response('{"build":"b2"}');
    if (pages.includes(path)) return response('<script src="/_astro/a.js"></script>');
    if (path === '/_astro/a.js') return response('import"./b.js"');
    return response('x');
  });
  const puts: string[] = [];
  let openFails = false;
  const cacheFrom = (name: string) => {
    if (!storage.has(name)) storage.set(name, new Map());
    const m = storage.get(name)!;
    return {
      add: async (a: unknown) => {
        const r = await network(a);
        if (!r.ok) throw new Error('not ok');
        m.set(pathFrom(a), r);
      },
      put: async (a: unknown, r: Reply) => {
        puts.push(`${name} ${pathFrom(a)}`);
        m.set(pathFrom(a), r);
      },
      match: async (a: unknown) => m.get(pathFrom(a)),
      keys: async () => [...m.keys()].map((p) => ({ url: ORIGIN + p })),
    };
  };
  const caches = {
    open: async (name: string) => {
      if (openFails) throw new Error('broken');
      return cacheFrom(name);
    },
    has: async (name: string) => storage.has(name),
    delete: async (name: string) => storage.delete(name),
    keys: async () => [...storage.keys()],
    match: async (a: unknown) => {
      for (const m of storage.values()) if (m.has(pathFrom(a))) return m.get(pathFrom(a));
      return undefined;
    },
  };
  const handler: Record<string, (e: unknown) => void> = {};
  const self = { location: { origin: ORIGIN }, addEventListener: (kind: string, f: (e: unknown) => void) => (handler[kind] = f), skipWaiting: vi.fn(async () => undefined), clients: { claim: async () => undefined } };
  class IncomingRequest {
    url: string;
    constructor(path: string) {
      this.url = ORIGIN + path;
    }
  }
  new Function('self', 'caches', 'fetch', 'Request', 'Response', source)(self, caches, network, IncomingRequest, class {
    constructor(content: string) {
      return response(content) as never;
    }
  });
  const install = async () => {
    let run!: Promise<unknown>;
    handler.install({ waitUntil: (p: Promise<unknown>) => (run = p) });
    await run;
  };
  const retrieve = (path: string, mode = 'navigate', accept = 'text/html') => {
    let result!: Promise<Reply>;
    handler.fetch({ request: { method: 'GET', mode, url: ORIGIN + path, headers: { get: () => accept } }, waitUntil: (p: Promise<unknown>) => void p.catch(() => {}), respondWith: (p: Promise<Reply>) => (result = p) });
    return result;
  };
  const remember = (path: string, content: string, name = version) => {
    cacheFrom(name);
    storage.get(name)!.set(path, response(content));
  };
  return { version, pages, storage, netz: network, self, handler, install, retrieve, remember, puts, lockOpen: () => (openFails = true) };
}

afterEach(() => vi.useRealTimers());

describe('Sprechhilfe-Worker: Installation', () => {
  const disturb = (w: ReturnType<typeof build>, file: string, male: number) => {
    const real = w.netz.getMockImplementation()!;
    let error = 0;
    w.netz.mockImplementation(async (a) => (pathFrom(a) === file && error++ < male ? response('', false) : real(a)));
  };

  it('keeps the old cache when a file is missing', async () => {
    const w = build();
    w.remember('/de/', 'alt', 'sprechhilfe-alt');
    disturb(w, '/_astro/b.js', 2);
    await expect(w.install()).rejects.toThrow();
    expect(w.storage.has(w.version)).toBe(false);
    expect(w.storage.get('sprechhilfe-alt')!.size).toBe(1);
    expect(w.self.skipWaiting).not.toHaveBeenCalled();
  });

  it('survives a single dropout and a missing picture', async () => {
    const w = build();
    disturb(w, '/_astro/b.js', 1);
    disturb(w, '/sprechhilfe-bilder/brand-mark.svg', 9);
    await w.install();
    expect(w.storage.get(w.version)!.has('/_astro/b.js')).toBe(true);
    expect(w.self.skipWaiting).toHaveBeenCalled();
  });

  it('deletes no cache that existed before installation', async () => {
    const w = build();
    w.remember('/de/', 'alt');
    disturb(w, w.pages[1], 2);
    await expect(w.install()).rejects.toThrow();
    expect(w.storage.has(w.version)).toBe(true);
  });

  it('installs without an optional page and adds it on the next visit with a network', async () => {
    const w = build();
    const help = w.pages.find((p) => !offlineCore('de').includes(p))!;
    disturb(w, help, 4);
    await w.install();
    const stored = w.storage.get(w.version)!;
    expect(w.self.skipWaiting).toHaveBeenCalled();
    expect(offlineCore('de').every((p) => stored.has(p))).toBe(true);
    expect(stored.has(help)).toBe(false);
    await w.retrieve('/de/');
    await vi.waitFor(() => expect(stored.has(help)).toBe(true));
  });

  it('refuses a foreign page in place of the board and keeps the old cache', async () => {
    const w = build();
    w.remember('/de/', 'alt', 'sprechhilfe-alt');
    w.netz.mockImplementation(async () => response('<h1>Wi-Fi sign-in</h1>'));
    await expect(w.install()).rejects.toThrow();
    expect(w.storage.has(w.version)).toBe(false);
    expect(w.storage.get('sprechhilfe-alt')!.get('/de/')!.content).toBe('alt');
  });

  it('stores no page whose files are missing', async () => {
    const w = build();
    const help = w.pages.find((p) => !offlineCore('de').includes(p))!;
    const real = w.netz.getMockImplementation()!;
    w.netz.mockImplementation(async (a) => (pathFrom(a) === help ? response('<script src="/_astro/c.js"></script>') : pathFrom(a) === '/_astro/c.js' ? response('', false) : real(a)));
    await w.install();
    expect(w.storage.get(w.version)!.has(help)).toBe(false);
    expect(w.storage.get(w.version)!.has(w.pages.at(-1)!)).toBe(true);
  });

  it('does not fetch an already cached file from the network again', async () => {
    const w = build();
    w.remember('/_astro/b.js', 'x', 'sprechhilfe-alt');
    await w.install();
    expect(w.netz.mock.calls.map(([a]) => pathFrom(a))).not.toContain('/_astro/b.js');
    expect(w.storage.get(w.version)!.has('/_astro/b.js')).toBe(true);
  });
});

describe('Sprechhilfe-Worker: Seitenabruf', () => {
  const withPage = () => {
    const w = build();
    w.remember('/de/', 'gespeichert');
    return w;
  };

  it.each([503, 404])('shows the cached page instead of error %i', async () => {
    const w = withPage();
    w.netz.mockResolvedValue(response('Fehler', false));
    expect((await w.retrieve('/de/')).content).toBe('gespeichert');
  });

  it('answers the page requests of the ClientRouter as well, which carry no mode and no accept header of their own', async () => {
    vi.useFakeTimers();
    const w = withPage();
    w.netz.mockImplementation(() => new Promise<Reply>(() => {}));
    const run = w.retrieve('/de/', 'cors', '*/*');
    await vi.advanceTimersByTimeAsync(3000);
    expect((await run).content).toBe('gespeichert');
  });

  it('does not store the page from the network: it may already belong to the next deployment', async () => {
    const w = withPage();
    expect((await w.retrieve('/de/')).content).toContain('_astro');
    await new Promise((done) => setTimeout(done));
    expect(w.storage.get(w.version)!.get('/de/')!.content).toBe('gespeichert');
  });

  it('passes a redirect through', async () => {
    const w = withPage();
    w.netz.mockResolvedValue(response('', false, 'opaqueredirect'));
    expect((await w.retrieve('/de/')).type).toBe('opaqueredirect');
  });

  it('shows the cached page after 3 s when the network stalls', async () => {
    vi.useFakeTimers();
    const w = withPage();
    w.netz.mockImplementation(() => new Promise<Reply>(() => {}));
    const run = w.retrieve('/de/');
    await vi.advanceTimersByTimeAsync(3000);
    expect((await run).content).toBe('gespeichert');
  });

  it('delivers the page even when storage is faulty', async () => {
    const broken = withPage();
    broken.lockOpen();
    expect((await broken.retrieve('/de/')).content).toContain('_astro');
  });

  it('falls back to the start page without a cached page, otherwise the request fails', async () => {
    const w = withPage();
    w.netz.mockRejectedValue(new Error('offline'));
    expect((await w.retrieve(w.pages[1])).content).toBe('gespeichert');
    const empty = build();
    empty.netz.mockRejectedValue(new Error('offline'));
    await expect(empty.retrieve('/de/')).rejects.toThrow('offline');
  });
});

describe('Sprechhilfe-Worker: Auffrischen', () => {
  it('takes over all files before the first page', async () => {
    const w = build();
    let run!: Promise<unknown>;
    const state: unknown[] = [];
    w.handler.message({ data: { typ: 'auffrischen', erzwingen: true }, ports: [{ postMessage: (n: unknown) => state.push(n) }], waitUntil: (p: Promise<unknown>) => (run = p) });
    await run;
    expect(state).toEqual([{ stand: 'neu' }]);
    const custom = w.puts.filter((p) => p.startsWith(`${w.version} `)).map((p) => p.split(' ')[1]);
    const firstPage = custom.findIndex((p) => w.pages.includes(p));
    expect(custom.findLastIndex((p) => p.startsWith('/_astro/'))).toBeLessThan(firstPage);
  });
});

describe('Sprechhilfe-Worker: one build only', () => {
  const send = async (w: ReturnType<typeof build>, data: object) => {
    let run!: Promise<unknown>;
    const answers: unknown[] = [];
    w.handler.message({ data, ports: [{ postMessage: (n: unknown) => answers.push(n) }], waitUntil: (p: Promise<unknown>) => (run = p) });
    await run;
    return answers;
  };
  /** The server moves on to `b3` as soon as `path` has been asked for. */
  const deployAfter = (w: ReturnType<typeof build>, path: string) => {
    const real = w.netz.getMockImplementation()!;
    let moved = false;
    w.netz.mockImplementation(async (a) => {
      if (pathFrom(a) === path) moved = true;
      return pathFrom(a) === '/build.json' && moved ? response('{"build":"b3"}') : real(a);
    });
  };

  it('gives up an installation during which another deployment arrived', async () => {
    const w = build();
    w.remember('/de/', 'alt', 'sprechhilfe-alt');
    deployAfter(w, '/de/draw/');
    await expect(w.install()).rejects.toThrow('Build changed');
    expect(w.storage.has(w.version)).toBe(false);
    expect(w.storage.get('sprechhilfe-alt')!.get('/de/')!.content).toBe('alt');
    expect(w.self.skipWaiting).not.toHaveBeenCalled();
  });

  it('installs without an answer from build.json', async () => {
    const w = build();
    const real = w.netz.getMockImplementation()!;
    w.netz.mockImplementation(async (a) => (pathFrom(a) === '/build.json' ? response('', false) : real(a)));
    await w.install();
    expect(w.self.skipWaiting).toHaveBeenCalled();
    expect(await send(w, { typ: 'build' })).toEqual([{ build: '' }]);
  });

  it('gives up a refresh during which another deployment arrived, keeps the pages and removes the staging state', async () => {
    const w = build();
    w.remember('/de/', 'alt');
    deployAfter(w, '/de/draw/');
    expect(await send(w, { typ: 'auffrischen', erzwingen: true })).toEqual([{ stand: 'fehler' }]);
    expect(w.storage.get(w.version)!.get('/de/')!.content).toBe('alt');
    expect([...w.storage.keys()].filter((n) => n.endsWith('-neu'))).toEqual([]);
  });

  it('names the build of its copy and loads nothing twice after installing', async () => {
    const w = build();
    await w.install();
    expect(await send(w, { typ: 'build' })).toEqual([{ build: 'b2' }]);
    const before = w.netz.mock.calls.length;
    expect(await send(w, { typ: 'auffrischen', erzwingen: false })).toEqual([{ stand: 'aktuell' }]);
    expect(w.netz.mock.calls.length).toBe(before + 1);
  });

  it('answers a page of the version before, which always asks for a complete refresh', async () => {
    const w = build();
    await w.install();
    expect(await send(w, { typ: 'auffrischen', erzwingen: true })).toEqual([{ stand: 'neu' }]);
  });

  it('says “aktuell” although a missing page hangs', async () => {
    const w = build();
    await w.install();
    const help = w.pages.find((p) => !offlineCore('de').includes(p))!;
    w.storage.get(w.version)!.delete(help);
    const real = w.netz.getMockImplementation()!;
    w.netz.mockImplementation((a) => (pathFrom(a) === help ? new Promise(() => {}) : real(a)));
    await w.retrieve('/de/');
    await vi.waitFor(() => expect(w.netz.mock.calls.filter(([a]) => pathFrom(a) === help).length).toBeGreaterThan(1));
    expect(await send(w, { typ: 'auffrischen', erzwingen: false })).toEqual([{ stand: 'aktuell' }]);
  });

  it('refreshes once for two requests at the same time', async () => {
    const w = build();
    await Promise.all([send(w, { typ: 'auffrischen', erzwingen: true }), send(w, { typ: 'auffrischen', erzwingen: true })]);
    expect(w.netz.mock.calls.filter(([a]) => pathFrom(a) === '/de/draw/')).toHaveLength(1);
  });

  it('adds no missing page of a later deployment', async () => {
    const w = build();
    await w.install();
    const stored = w.storage.get(w.version)!;
    const help = w.pages.find((p) => !offlineCore('de').includes(p))!;
    stored.delete(help);
    deployAfter(w, '/de/');
    await w.retrieve('/de/');
    await vi.waitFor(() => expect(w.netz.mock.calls.filter(([a]) => pathFrom(a) === '/build.json').length).toBe(3));
    await new Promise((done) => setTimeout(done, 20));
    expect(stored.has(help)).toBe(false);
  });

  it('removes only its own old copies, not those of other languages or the recordings', async () => {
    const w = build();
    for (const name of ['sprechhilfe-alt', 'communication-aid-alt', 'sh-stimmen-de']) w.remember('/x', 'x', name);
    await w.install();
    let run!: Promise<unknown>;
    w.handler.activate({ waitUntil: (p: Promise<unknown>) => (run = p) });
    await run;
    expect([...w.storage.keys()].sort()).toEqual(['communication-aid-alt', 'sh-stimmen-de', w.version].sort());
  });
});

describe.skipIf(!existsSync('dist/index.html'))('Sprechhilfe-Worker: alles Verlangte liegt im Build', () => {
  it.each(LANGUAGES)('%s', (language) => {
    const source = workerSource(language);
    const references = new Function('self', `${source.match(/function verweise[\s\S]*?\n}\n/)![0]} return verweise;`)({ location: { origin: ORIGIN } }) as (t: string, p: string) => string[];
    const seen = new Set<string>();
    let open = offlinePages(language);
    while (open.length) {
      const next: string[] = [];
      for (const path of open) {
        if (seen.has(path)) continue;
        seen.add(path);
        const file = join('dist', path.endsWith('/') ? `${path}index.html` : path);
        expect(existsSync(file), file).toBe(true);
        if (!/\.(woff2?|ttf|png|svg|webp|wasm)$/.test(path)) next.push(...references(readFileSync(file, 'utf8'), path));
      }
      open = next.filter((p) => !seen.has(p));
    }
  });
});

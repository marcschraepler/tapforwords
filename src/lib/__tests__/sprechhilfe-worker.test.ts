import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SPRACHEN } from '../sprechhilfe';
import { offlineSeiten, workerQuelle } from '../sprechhilfe-worker';

const ORIGIN = 'https://tapforwords.app';
const pfadVon = (a: unknown) => new URL(typeof a === 'string' ? a : (a as { url: string }).url, ORIGIN).pathname;

interface Antwort {
  ok: boolean;
  type?: string;
  inhalt: string;
  text: () => Promise<string>;
  json: () => Promise<unknown>;
  clone: () => Antwort;
}
const antwort = (inhalt: string, ok = true, type = 'basic'): Antwort => ({ ok, type, inhalt, text: async () => inhalt, json: async () => JSON.parse(inhalt), clone: () => antwort(inhalt, ok, type) });

function baue() {
  const quelle = workerQuelle('de');
  const version = quelle.match(/const VERSION = "([^"]+)"/)![1];
  const seiten = offlineSeiten('de');
  const speicher = new Map<string, Map<string, Antwort>>();
  const netz = vi.fn(async (anfrage: unknown): Promise<Antwort> => {
    const pfad = pfadVon(anfrage);
    if (pfad === '/build.json') return antwort('{"build":"b2"}');
    if (seiten.includes(pfad)) return antwort('<script src="/_astro/a.js"></script>');
    if (pfad === '/_astro/a.js') return antwort('import"./b.js"');
    return antwort('x');
  });
  const puts: string[] = [];
  let putScheitert = false;
  let openScheitert = false;
  const cacheVon = (name: string) => {
    if (!speicher.has(name)) speicher.set(name, new Map());
    const m = speicher.get(name)!;
    return {
      add: async (a: unknown) => {
        const r = await netz(a);
        if (!r.ok) throw new Error('nicht ok');
        m.set(pfadVon(a), r);
      },
      put: async (a: unknown, r: Antwort) => {
        if (putScheitert) throw new DOMException('voll', 'QuotaExceededError');
        puts.push(`${name} ${pfadVon(a)}`);
        m.set(pfadVon(a), r);
      },
      match: async (a: unknown) => m.get(pfadVon(a)),
      keys: async () => [...m.keys()].map((p) => ({ url: ORIGIN + p })),
    };
  };
  const caches = {
    open: async (name: string) => {
      if (openScheitert) throw new Error('kaputt');
      return cacheVon(name);
    },
    has: async (name: string) => speicher.has(name),
    delete: async (name: string) => speicher.delete(name),
    keys: async () => [...speicher.keys()],
    match: async (a: unknown) => {
      for (const m of speicher.values()) if (m.has(pfadVon(a))) return m.get(pfadVon(a));
      return undefined;
    },
  };
  const handler: Record<string, (e: unknown) => void> = {};
  const self = { location: { origin: ORIGIN }, addEventListener: (art: string, f: (e: unknown) => void) => (handler[art] = f), skipWaiting: vi.fn(async () => undefined), clients: { claim: async () => undefined } };
  class Anfrage {
    url: string;
    constructor(pfad: string) {
      this.url = ORIGIN + pfad;
    }
  }
  new Function('self', 'caches', 'fetch', 'Request', 'Response', quelle)(self, caches, netz, Anfrage, class {
    constructor(inhalt: string) {
      return antwort(inhalt) as never;
    }
  });
  const installiere = async () => {
    let lauf!: Promise<unknown>;
    handler.install({ waitUntil: (p: Promise<unknown>) => (lauf = p) });
    await lauf;
  };
  const hole = (pfad: string) => {
    let ergebnis!: Promise<Antwort>;
    handler.fetch({ request: { method: 'GET', mode: 'navigate', url: ORIGIN + pfad, headers: { get: () => 'text/html' } }, waitUntil: (p: Promise<unknown>) => void p.catch(() => {}), respondWith: (p: Promise<Antwort>) => (ergebnis = p) });
    return ergebnis;
  };
  const merke = (pfad: string, inhalt: string, name = version) => {
    cacheVon(name);
    speicher.get(name)!.set(pfad, antwort(inhalt));
  };
  return { version, seiten, speicher, netz, self, handler, installiere, hole, merke, puts, sperrePut: () => (putScheitert = true), sperreOpen: () => (openScheitert = true) };
}

afterEach(() => vi.useRealTimers());

describe('Sprechhilfe-Worker: Installation', () => {
  const stoere = (w: ReturnType<typeof baue>, datei: string, male: number) => {
    const echt = w.netz.getMockImplementation()!;
    let fehler = 0;
    w.netz.mockImplementation(async (a) => (pfadVon(a) === datei && fehler++ < male ? antwort('', false) : echt(a)));
  };

  it('behält den alten Speicher, wenn eine Datei fehlt', async () => {
    const w = baue();
    w.merke('/de/', 'alt', 'sprechhilfe-alt');
    stoere(w, '/_astro/b.js', 2);
    await expect(w.installiere()).rejects.toThrow();
    expect(w.speicher.has(w.version)).toBe(false);
    expect(w.speicher.get('sprechhilfe-alt')!.size).toBe(1);
    expect(w.self.skipWaiting).not.toHaveBeenCalled();
  });

  it('übersteht einen einzelnen Aussetzer und ein fehlendes Bild', async () => {
    const w = baue();
    stoere(w, '/_astro/b.js', 1);
    stoere(w, '/sprechhilfe-bilder/brand-mark.svg', 9);
    await w.installiere();
    expect(w.speicher.get(w.version)!.has('/_astro/b.js')).toBe(true);
    expect(w.self.skipWaiting).toHaveBeenCalled();
  });

  it('löscht keinen Speicher, den es schon vor der Installation gab', async () => {
    const w = baue();
    w.merke('/de/', 'alt');
    stoere(w, w.seiten[1], 2);
    await expect(w.installiere()).rejects.toThrow();
    expect(w.speicher.has(w.version)).toBe(true);
  });

  it('holt eine schon gespeicherte Datei nicht noch einmal aus dem Netz', async () => {
    const w = baue();
    w.merke('/_astro/b.js', 'x', 'sprechhilfe-alt');
    await w.installiere();
    expect(w.netz.mock.calls.map(([a]) => pfadVon(a))).not.toContain('/_astro/b.js');
    expect(w.speicher.get(w.version)!.has('/_astro/b.js')).toBe(true);
  });
});

describe('Sprechhilfe-Worker: Seitenabruf', () => {
  const mitSeite = () => {
    const w = baue();
    w.merke('/de/', 'gespeichert');
    return w;
  };

  it.each([503, 404])('zeigt statt Fehler %i die gespeicherte Seite', async () => {
    const w = mitSeite();
    w.netz.mockResolvedValue(antwort('Fehler', false));
    expect((await w.hole('/de/')).inhalt).toBe('gespeichert');
  });

  it('reicht eine Weiterleitung durch', async () => {
    const w = mitSeite();
    w.netz.mockResolvedValue(antwort('', false, 'opaqueredirect'));
    expect((await w.hole('/de/')).type).toBe('opaqueredirect');
  });

  it('zeigt nach 3 s die gespeicherte Seite, wenn das Netz hängt', async () => {
    vi.useFakeTimers();
    const w = mitSeite();
    w.netz.mockImplementation(() => new Promise<Antwort>(() => {}));
    const lauf = w.hole('/de/');
    await vi.advanceTimersByTimeAsync(3000);
    expect((await lauf).inhalt).toBe('gespeichert');
  });

  it('liefert die Seite auch, wenn der Speicher voll oder gestört ist', async () => {
    const voll = mitSeite();
    voll.sperrePut();
    expect((await voll.hole('/de/')).inhalt).toContain('_astro');
    const kaputt = mitSeite();
    kaputt.sperreOpen();
    expect((await kaputt.hole('/de/')).inhalt).toContain('_astro');
  });

  it('fällt ohne gespeicherte Seite auf die Startseite zurück, sonst scheitert der Abruf', async () => {
    const w = mitSeite();
    w.netz.mockRejectedValue(new Error('offline'));
    expect((await w.hole(w.seiten[1])).inhalt).toBe('gespeichert');
    const leer = baue();
    leer.netz.mockRejectedValue(new Error('offline'));
    await expect(leer.hole('/de/')).rejects.toThrow('offline');
  });
});

describe('Sprechhilfe-Worker: Auffrischen', () => {
  it('übernimmt alle Dateien vor der ersten Seite', async () => {
    const w = baue();
    let lauf!: Promise<unknown>;
    const stand: unknown[] = [];
    w.handler.message({ data: { typ: 'auffrischen', erzwingen: true }, ports: [{ postMessage: (n: unknown) => stand.push(n) }], waitUntil: (p: Promise<unknown>) => (lauf = p) });
    await lauf;
    expect(stand).toEqual([{ stand: 'neu' }]);
    const eigene = w.puts.filter((p) => p.startsWith(`${w.version} `)).map((p) => p.split(' ')[1]);
    const ersteSeite = eigene.findIndex((p) => w.seiten.includes(p));
    expect(eigene.findLastIndex((p) => p.startsWith('/_astro/'))).toBeLessThan(ersteSeite);
  });
});

describe.skipIf(!existsSync('dist/index.html'))('Sprechhilfe-Worker: alles Verlangte liegt im Build', () => {
  it.each(SPRACHEN)('%s', (sprache) => {
    const quelle = workerQuelle(sprache);
    const verweise = new Function('self', `${quelle.match(/function verweise[\s\S]*?\n}\n/)![0]} return verweise;`)({ location: { origin: ORIGIN } }) as (t: string, p: string) => string[];
    const gesehen = new Set<string>();
    let offen = offlineSeiten(sprache);
    while (offen.length) {
      const naechste: string[] = [];
      for (const pfad of offen) {
        if (gesehen.has(pfad)) continue;
        gesehen.add(pfad);
        const datei = join('dist', pfad.endsWith('/') ? `${pfad}index.html` : pfad);
        expect(existsSync(datei), datei).toBe(true);
        if (!/\.(woff2?|ttf|png|svg|webp|wasm)$/.test(pfad)) naechste.push(...verweise(readFileSync(datei, 'utf8'), pfad));
      }
      offen = naechste.filter((p) => !gesehen.has(p));
    }
  });
});

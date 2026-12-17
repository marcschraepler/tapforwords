// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TONFEHLER_EREIGNIS, initStimme, sprich, sprichtGerade, stoppe } from '../client/sprechhilfe-sprechen';
import { haltOffline, spieleAudio, stoppeAudio } from '../client/sprechhilfe-audio';
import { aktualisiereLaufzeit, bereinigeWaisen, entferne } from '../client/sprechhilfe-laden';
import { sperreNachOeffnen } from '../client/sprechhilfe-sperre';
import { STORAGE_KEYS } from '../constants';

type Aeusserung = { onend: () => void; onerror: (e?: { error: string }) => void; onstart?: () => void };

// Das Audio-Modul hält ein einziges <audio> für alle Ansagen; deshalb dasselbe Objekt in allen Tests nutzen.
const audio = {
  src: '',
  paused: true,
  ended: false,
  currentTime: 0,
  play: vi.fn(() => Promise.resolve()),
  pause: vi.fn(() => {
    audio.paused = true;
  }),
  onended: null as unknown,
  onerror: null as unknown,
};

function resetAudio() {
  Object.assign(audio, { src: '', paused: true, ended: false, currentTime: 0, onended: null, onerror: null });
  audio.play.mockClear();
  audio.pause.mockClear();
  vi.stubGlobal('Audio', function () {
    return audio;
  });
}

describe('Sprechhilfe: Ansage, die nicht zustande kommt', () => {
  let gesprochen: Aeusserung[];
  let synth: { speaking: boolean; pending: boolean; getVoices: () => unknown[] };
  let fehler: ReturnType<typeof vi.fn<(e: Event) => void>>;
  let ab: AbortController;

  beforeEach(() => {
    vi.useFakeTimers();
    gesprochen = [];
    const stimme = { voiceURI: 'de-test', lang: 'de-DE', localService: true, name: 'Test', default: true };
    class Neu {
      onend = () => undefined;
      onerror = () => undefined;
      constructor(public text: string) {}
    }
    synth = Object.assign(
      { speaking: false, pending: false, paused: false },
      { getVoices: () => [stimme], speak: (a: Aeusserung) => gesprochen.push(a), cancel: vi.fn(), resume: vi.fn(), addEventListener: vi.fn() },
    );
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Neu, configurable: true });
    vi.stubGlobal('SpeechSynthesisUtterance', Neu);
    document.documentElement.lang = 'de';
    ab = new AbortController();
    fehler = vi.fn<(e: Event) => void>();
    document.addEventListener(TONFEHLER_EREIGNIS, fehler, { signal: ab.signal });
    initStimme(ab.signal, () => undefined);
  });

  afterEach(() => {
    stoppe();
    ab.abort();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('gibt „Stoppen“ frei und meldet den Fehler, wenn nichts zu hören beginnt', () => {
    sprich('Hilfe');
    vi.advanceTimersByTime(6000);
    expect(sprichtGerade()).toBe(true);
    vi.advanceTimersByTime(5000);
    expect(sprichtGerade()).toBe(false);
    expect(fehler).toHaveBeenCalledTimes(1);
  });

  it('gibt „Stoppen“ ohne Fehlermeldung frei, wenn das Ende nicht gemeldet wird', () => {
    sprich('Hilfe');
    synth.speaking = true;
    vi.advanceTimersByTime(20000);
    expect(sprichtGerade()).toBe(true);
    synth.speaking = false;
    vi.advanceTimersByTime(6000);
    expect(sprichtGerade()).toBe(false);
    expect(fehler).not.toHaveBeenCalled();
  });

  it('wartet auf eine Gerätestimme, die erst lädt, statt einen Fehler zu melden', () => {
    sprich('Hilfe');
    synth.pending = true;
    vi.advanceTimersByTime(30000);
    expect(sprichtGerade()).toBe(true);
    synth.pending = false;
    synth.speaking = true;
    vi.advanceTimersByTime(1000);
    synth.speaking = false;
    vi.advanceTimersByTime(6000);
    expect(sprichtGerade()).toBe(false);
    expect(fehler).not.toHaveBeenCalled();
  });

  it('zählt im Hintergrund nicht als Stille', () => {
    const versteckt = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    sprich('Hilfe');
    vi.advanceTimersByTime(60000);
    expect(sprichtGerade()).toBe(true);
    versteckt.mockRestore();
    vi.advanceTimersByTime(11000);
    expect(fehler).toHaveBeenCalledTimes(1);
  });

  it('meldet einen Fehler der Stimme, aber keinen Abbruch durch den Menschen', () => {
    sprich('Hilfe');
    gesprochen[0].onerror({ error: 'interrupted' });
    expect(fehler).not.toHaveBeenCalled();
    sprich('Hilfe');
    gesprochen[1].onerror({ error: 'synthesis-failed' });
    expect(fehler).toHaveBeenCalledTimes(1);
  });

  it('weicht auf die mitgelieferte Aufnahme aus, wenn die Gerätestimme stumm abbricht', () => {
    resetAudio();
    document.body.innerHTML = `<script type="application/json" id="sh-audio">${JSON.stringify({ sprache: 'de', w: { Hilfe: 'hilfe123' }, m: {}, laden: {} })}</script>`;
    sprich('Hilfe');
    expect(gesprochen).toHaveLength(1);
    gesprochen[0].onend();
    expect(audio.src).toBe('/sprechhilfe-audio/de/w/hilfe123.m4a');
    expect(audio.play).toHaveBeenCalledTimes(1);
    expect(fehler).not.toHaveBeenCalled();
    // Beim nächsten Satz derselben stummen Gerätestimme direkt über die Aufnahme sprechen.
    stoppe();
    sprich('Hilfe');
    expect(gesprochen).toHaveLength(1);
    expect(audio.play).toHaveBeenCalledTimes(2);
    document.body.innerHTML = '';
  });

  const eigeneStimmeMitAufnahme = () => {
    resetAudio();
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_STIMME, 'sprechhilfe:w');
    document.body.innerHTML = `<script type="application/json" id="sh-texte">{"sprache":"de"}</script><script type="application/json" id="sh-audio">${JSON.stringify({ sprache: 'de', w: { Hilfe: 'hilfe123' }, m: {}, laden: {} })}</script>`;
  };

  it('spricht mit der Gerätestimme, wenn die Aufnahme nach 3 s noch nicht beginnt', () => {
    eigeneStimmeMitAufnahme();
    sprich('Hilfe');
    expect(audio.src).toBe('/sprechhilfe-audio/de/w/hilfe123.m4a');
    vi.advanceTimersByTime(2500);
    expect(gesprochen).toHaveLength(0);
    vi.advanceTimersByTime(500);
    expect(gesprochen).toHaveLength(1);
    expect(fehler).not.toHaveBeenCalled();
    localStorage.clear();
    document.body.innerHTML = '';
  });

  it('wartet ohne Gerätestimme 8 s auf die Aufnahme, bevor sie den Fehler meldet', () => {
    eigeneStimmeMitAufnahme();
    synth.getVoices = () => [];
    sprich('Hilfe');
    vi.advanceTimersByTime(7500);
    expect(fehler).not.toHaveBeenCalled();
    vi.advanceTimersByTime(500);
    expect(fehler).toHaveBeenCalledTimes(1);
    localStorage.clear();
    document.body.innerHTML = '';
  });

  it('wartet nach stoppe() einer laufenden Ansage kurz, bevor die nächste startet', () => {
    sprich('Hilfe');
    expect(gesprochen).toHaveLength(1);
    synth.speaking = true;
    stoppe();
    synth.speaking = false;
    sprich('Danke');
    expect(gesprochen).toHaveLength(1);
    vi.advanceTimersByTime(80);
    expect(gesprochen).toHaveLength(2);
  });
});

describe('Sprechhilfe: mitgelieferte Aufnahme ohne Rückmeldung', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetAudio();
  });
  afterEach(() => {
    stoppeAudio();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('meldet einen Fehler, wenn die Aufnahme nie beginnt (hängendes Netz)', () => {
    const fertig = vi.fn();
    const fehler = vi.fn();
    spieleAudio('/x.m4a', 1, fertig, fehler);
    vi.advanceTimersByTime(9000);
    expect(fehler).toHaveBeenCalledTimes(1);
    expect(fertig).not.toHaveBeenCalled();
  });

  it('gilt als beendet, wenn das System sie anhält, ohne „ended“ zu melden', () => {
    const fertig = vi.fn();
    const fehler = vi.fn();
    spieleAudio('/x.m4a', 1, fertig, fehler);
    Object.assign(audio, { paused: false, currentTime: 0.4 });
    vi.advanceTimersByTime(20000);
    expect(fertig).not.toHaveBeenCalled();
    audio.paused = true;
    vi.advanceTimersByTime(6000);
    expect(fertig).toHaveBeenCalledTimes(1);
    expect(fehler).not.toHaveBeenCalled();
  });

  it('meldet nichts mehr nach „Stoppen“', () => {
    const fertig = vi.fn();
    const fehler = vi.fn();
    spieleAudio('/x.m4a', 1, fertig, fehler);
    stoppeAudio();
    vi.advanceTimersByTime(20000);
    expect(fertig).not.toHaveBeenCalled();
    expect(fehler).not.toHaveBeenCalled();
  });
});

describe('Sprechhilfe: Schutz vor ungewollten Eingaben', () => {
  const lies = (pfad: string) => readFileSync(resolve(process.cwd(), pfad), 'utf8');

  describe('Sperre nach dem Öffnen der Großanzeige', () => {
    let ab: AbortController;
    let dialog: HTMLElement;
    let knopf: HTMLButtonElement;
    let getroffen: ReturnType<typeof vi.fn<() => void>>;
    beforeEach(() => {
      vi.useFakeTimers();
      ab = new AbortController();
      dialog = document.createElement('div');
      knopf = document.createElement('button');
      dialog.append(knopf);
      document.body.append(dialog);
      getroffen = vi.fn<() => void>();
      knopf.addEventListener('click', getroffen);
      sperreNachOeffnen(dialog, ab.signal)();
    });
    afterEach(() => {
      ab.abort();
      dialog.remove();
      vi.useRealTimers();
    });
    const tipp = (detail: number) => knopf.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail }));

    it('schluckt einen Fingertipp in den ersten 500 ms', () => {
      tipp(1);
      expect(getroffen).not.toHaveBeenCalled();
      vi.advanceTimersByTime(500);
      tipp(1);
      expect(getroffen).toHaveBeenCalledTimes(1);
    });
    it('lässt Tastatur, Schaltersteuerung und Screenreader (detail 0) sofort durch', () => {
      tipp(0);
      expect(getroffen).toHaveBeenCalledTimes(1);
    });
    it('sperrt nichts, solange der Dialog nie geöffnet wurde', () => {
      ab.abort();
      ab = new AbortController();
      sperreNachOeffnen(dialog, ab.signal);
      tipp(1);
      expect(getroffen).toHaveBeenCalledTimes(1);
    });
  });

  it('das Vollbild fokussiert die Fläche, nicht den Rückweg', () => {
    const rahmen = lies('src/components/SprechhilfeRahmen.astro');
    expect(rahmen).toContain('<div class="sh-gross-innen" tabindex="-1" autofocus>');
    expect(rahmen).not.toMatch(/data-sh-schliessen autofocus/);
  });
  it('ein Foto wird nicht doppelt gespeichert', () => {
    expect(lies('src/lib/client/sprechhilfe-startseite.ts')).toContain('if (speichert) return;');
  });
  it('ein Tempowechsel startet die laufende Probe neu, statt sie nur zu beenden', () => {
    expect(lies('src/lib/client/sprechhilfe-meine.ts')).toMatch(/zeigeWahl\(\);\s*\/\/[^\n]*\s*stoppe\(\);/);
  });
});

describe('Sprechhilfe: Cache-Hygiene & Drosselung', () => {
  function mockCaches(initial: Record<string, string[]> = {}) {
    const store = new Map<string, Map<string, Response>>();
    for (const [name, paths] of Object.entries(initial)) {
      store.set(name, new Map(paths.map((p) => [`https://tapforwords.app${p}`, new Response('ok')])));
    }
    const open = async (name: string) => {
      if (!store.has(name)) store.set(name, new Map());
      const map = store.get(name)!;
      return {
        keys: async () => [...map.keys()].map((url) => ({ url }) as Request),
        match: async (req: RequestInfo | URL) => {
          const url = new URL(typeof req === 'string' ? req : req instanceof URL ? req.href : req.url, 'https://tapforwords.app').href;
          return map.get(url);
        },
        put: async (req: RequestInfo | URL, res: Response) => {
          const url = new URL(typeof req === 'string' ? req : req instanceof URL ? req.href : req.url, 'https://tapforwords.app').href;
          map.set(url, res);
        },
        add: async (req: RequestInfo | URL) => {
          const url = new URL(typeof req === 'string' ? req : req instanceof URL ? req.href : req.url, 'https://tapforwords.app').href;
          map.set(url, new Response('ok'));
        },
        delete: async (req: RequestInfo | URL) => {
          const url = new URL(typeof req === 'string' ? req : req instanceof URL ? req.href : req.url, 'https://tapforwords.app').href;
          return map.delete(url);
        },
      };
    };
    vi.stubGlobal('caches', {
      open,
      keys: async () => [...store.keys()],
      delete: async (name: string) => store.delete(name),
    });
    return store;
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  it('aktualisiereLaufzeit entfernt veraltete Hashes und lädt fehlende in sh-stimmen-laufzeit', async () => {
    const store = mockCaches({ 'sh-stimmen-laufzeit': ['/assets/veraltet.wasm'] });
    const fetchMock = vi.fn(async () => new Response('wasm'));
    vi.stubGlobal('fetch', fetchMock);
    await aktualisiereLaufzeit();
    const laufzeit = store.get('sh-stimmen-laufzeit')!;
    expect(laufzeit.has('https://tapforwords.app/assets/veraltet.wasm')).toBe(false);
    expect(laufzeit.size).toBe(3);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('aktualisiereLaufzeit behält die alte Laufzeit, wenn das Laden scheitert', async () => {
    const store = mockCaches({ 'sh-stimmen-laufzeit': ['/assets/veraltet.wasm'] });
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
    await expect(aktualisiereLaufzeit()).rejects.toThrow();
    expect(store.get('sh-stimmen-laufzeit')!.has('https://tapforwords.app/assets/veraltet.wasm')).toBe(true);
  });

  it('entferne löscht sh-stimmen-laufzeit erst, wenn keine Stimme anderer Sprachen mehr geladen ist', async () => {
    const store = mockCaches({
      'sh-stimmen-de': ['/sprechhilfe-stimmen/de-w/fertig', '/sprechhilfe-stimmen/de-w/teil-0.bin'],
      'sh-stimmen-en': ['/sprechhilfe-stimmen/en-w/fertig'],
      'sh-stimmen-laufzeit': ['/assets/ort.wasm'],
    });
    await entferne('de', 'w');
    expect(store.has('sh-stimmen-laufzeit')).toBe(true);
    await entferne('en', 'w');
    expect(store.has('sh-stimmen-laufzeit')).toBe(false);
  });

  it('haltOffline dedupliziert Hashes und lädt höchstens 4 Dateien gleichzeitig', async () => {
    const w: Record<string, string> = { dup1: 'h0', dup2: 'h0' };
    for (let i = 1; i <= 9; i++) w[`satz-${i}`] = `h${i}`;
    document.body.innerHTML = `<script type="application/json" id="sh-audio">${JSON.stringify({ sprache: 'de', w, m: {}, laden: {} })}</script>`;
    let aktiv = 0;
    let maxAktiv = 0;
    let calls = 0;
    vi.stubGlobal('caches', {
      open: async () => ({
        match: async () => undefined,
        add: async () => {
          aktiv++;
          maxAktiv = Math.max(maxAktiv, aktiv);
          calls++;
          await new Promise((r) => setTimeout(r, 5));
          aktiv--;
        },
      }),
    });
    await haltOffline('w');
    expect(calls).toBe(10);
    expect(maxAktiv).toBeLessThanOrEqual(4);
  });

  it('bereinigeWaisen löscht unvollständige Stimmen-Ordner ohne fertig-Marker', async () => {
    const store = mockCaches({
      'sh-stimmen-de': [
        '/sprechhilfe-stimmen/de-w/index.json',
        '/sprechhilfe-stimmen/de-w/teil-0.bin',
        '/sprechhilfe-stimmen/de-m/index.json',
        '/sprechhilfe-stimmen/de-m/fertig',
      ],
    });
    await bereinigeWaisen('de');
    const de = store.get('sh-stimmen-de')!;
    expect(de.has('https://tapforwords.app/sprechhilfe-stimmen/de-w/index.json')).toBe(false);
    expect(de.has('https://tapforwords.app/sprechhilfe-stimmen/de-w/teil-0.bin')).toBe(false);
    expect(de.has('https://tapforwords.app/sprechhilfe-stimmen/de-m/fertig')).toBe(true);
  });
});

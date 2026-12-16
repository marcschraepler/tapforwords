// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '../constants';
import { sprechhilfe, SPRACHEN } from '../sprechhilfe';
import { baueSicherung } from '../sprechhilfe-sicherung';
import { audioVerzeichnis } from '../sprechhilfe-stimmen-daten';
import { workerQuelle } from '../sprechhilfe-worker';
import { hatStimme, initStimme, kannFreiSprechen, sprich, stimmenStand, stoppe } from '../client/sprechhilfe-sprechen';
import { sicherung } from '../client/sprechhilfe-sicherung';
import { startseite } from '../client/sprechhilfe-startseite';
import { alleFotos, loescheFoto, speichereFoto, type Foto } from '../client/sprechhilfe-fotos';

vi.mock('../client/sprechhilfe-fotos', () => ({ alleFotos: vi.fn(async () => []), loescheFoto: vi.fn(async () => undefined), speichereFoto: vi.fn(async () => undefined), neuesFoto: vi.fn(async () => undefined) }));

let ab: AbortController;
beforeEach(() => {
  localStorage.clear();
  ab = new AbortController();
});
afterEach(() => {
  ab.abort();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Sprechhilfe: Gerät ohne eigene Stimme', () => {
  let gespielt: string[];
  const stelleSeite = (sprache: (typeof SPRACHEN)[number]) => {
    document.body.innerHTML = `<script type="application/json" id="sh-texte">${JSON.stringify({ sprache })}</script><script type="application/json" id="sh-audio">${audioVerzeichnis(sprache)}</script>`;
  };
  beforeEach(() => {
    gespielt = [];
    Reflect.deleteProperty(window, 'speechSynthesis');
    Reflect.deleteProperty(window, 'SpeechSynthesisUtterance');
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function (this: HTMLMediaElement) {
      gespielt.push(new URL(this.src).pathname);
    });
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
  });
  afterEach(() => stoppe());

  it.each(SPRACHEN)('spielt ohne vorherige Wahl die Aufnahme (%s)', (sprache) => {
    stelleSeite(sprache);
    initStimme(ab.signal, () => undefined);
    const satz = sprechhilfe(sprache).tafel[3].text;
    expect(stimmenStand()).toBe('bereit');
    expect(sprich(satz)).toBe(true);
    expect(gespielt.at(-1)).toMatch(new RegExp(`^/sprechhilfe-audio/${sprache}/${sprache === 'pt' ? 'm' : 'w'}/`));
  });

  it('spielt auch dann eine Aufnahme, wenn es die gewählte Art in dieser Sprache nicht gibt', () => {
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_GESCHLECHT, 'w');
    stelleSeite('pt');
    expect(sprich(sprechhilfe('pt').tafel[3].text)).toBe(true);
    expect(gespielt.at(-1)).toContain('/pt/m/');
  });

  it('verspricht für selbst geschriebene Sätze und andere Sprachen nichts', () => {
    stelleSeite('de');
    initStimme(ab.signal, () => undefined);
    expect(kannFreiSprechen()).toBe(false);
    expect(sprich('Das habe ich selbst geschrieben.')).toBe(false);
    expect(hatStimme('fr')).toBe(false);
    expect(gespielt).toEqual([]);
  });

  it('spielt bei leerer Gerätestimmen-Liste sofort die Aufnahme, ohne die 3-s-Frist abzuwarten', () => {
    vi.useFakeTimers();
    try {
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        value: {
          getVoices: () => [],
          speak: () => undefined,
          cancel: () => undefined,
          resume: () => undefined,
          speaking: false,
          pending: false,
          paused: false,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
        },
      });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: class {} });
      stelleSeite('de');
      initStimme(ab.signal, () => undefined);
      const satz = sprechhilfe('de').tafel[1].text;
      expect(sprich(satz)).toBe(true);
      expect(gespielt.at(-1)).toMatch(/^\/sprechhilfe-audio\/de\/w\//);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('Sprechhilfe: Laden einer Sicherung bei vollem Speicher', () => {
  const lade = async () => {
    const t = sprechhilfe('de').client;
    document.body.innerHTML = `<script type="application/json" id="sh-texte">${JSON.stringify({ sprache: 'de', t })}</script>
      <div id="root"><div data-sh-sicherung><input type="file" data-sh-sicherung-datei><p data-sh-sicherung-meldung hidden></p></div></div>`;
    const root = document.getElementById('root')!;
    sicherung(root, ab.signal);
    const wahl = root.querySelector('input')!;
    const inhalt = JSON.stringify(baueSicherung(['Ich trinke Tee.'], [], { start: { r: ['durst'], aus: [] } }, new Date()));
    Object.defineProperty(wahl, 'files', { value: [{ text: async () => inhalt }] });
    wahl.dispatchEvent(new Event('change'));
    const meldung = root.querySelector<HTMLElement>('[data-sh-sicherung-meldung]')!;
    await vi.waitFor(() => expect(meldung.hidden).toBe(false));
    return { t, meldung };
  };

  it('meldet den Fehler statt eines Erfolgs', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('voll', 'QuotaExceededError');
    });
    const { t, meldung } = await lade();
    expect(meldung.textContent).toContain(t.sicherungUnvollstaendig);
    expect(meldung.textContent).toContain('0 Sätze');
    expect(meldung.textContent).not.toContain(t.sicherungOrdnungGeladen);
    expect(meldung.classList.contains('sh-fehler')).toBe(true);
  });

  it('meldet sonst wie bisher, was dazukam', async () => {
    const { t, meldung } = await lade();
    expect(meldung.textContent).toBe(`Sicherung geladen: 1 Satz und 0 Fotos dazu. ${t.sicherungOrdnungGeladen}`);
    expect(meldung.classList.contains('sh-fehler')).toBe(false);
  });
});

describe('Sprechhilfe: Offline-Vorrat', () => {
  it('findet nachgeladene Skripte in jeder Schreibweise des Builds', () => {
    const verweise = new Function('self', `${workerQuelle('de').match(/function verweise[\s\S]*?\n}\n/)![0]} return verweise;`)({ location: { origin: 'https://tapforwords.app' } }) as (text: string, pfad: string) => string[];
    expect(verweise('import"./a.js";import(`./b.js`);import("./c.js")', '/_astro/x.js')).toEqual(['/_astro/a.js', '/_astro/b.js', '/_astro/c.js']);
  });
});

const seite = resolve(process.cwd(), 'dist/de/index.html');
describe.skipIf(!existsSync(seite))('Sprechhilfe: gelöschtes Foto zurückholen', () => {
  it('speichert eine Kopie, weil der Browser das gelöschte Bild nicht mehr herausgibt', async () => {
    const original = { type: 'image/jpeg', arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer } as unknown as Blob;
    const foto: Foto = { id: 'f1', bild: original, text: 'Mein Hund', erstellt: 1 };
    vi.mocked(alleFotos).mockResolvedValue([foto]);
    URL.createObjectURL = () => 'blob:test';
    URL.revokeObjectURL = () => undefined;
    const dok = new DOMParser().parseFromString(readFileSync(seite, 'utf8'), 'text/html');
    const root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    startseite(root, ab.signal, () => undefined);
    const kachel = () => root.querySelector<HTMLElement>('[data-sh-kacheln] > li[data-sh-eigen="foto"] .sh-kachel');
    await vi.waitFor(() => expect(kachel()).not.toBeNull());
    const bearbeiten = root.querySelector<HTMLElement>('[data-sh-gross-bearbeiten]')!;
    bearbeiten.dataset.shKennung = kachel()!.closest('li')!.dataset.shId;
    bearbeiten.click();
    root.querySelector<HTMLElement>('[data-sh-kachel-loeschen]')!.click();
    root.querySelector<HTMLElement>('[data-sh-loeschen-ja]')!.click();
    await vi.waitFor(() => expect(loescheFoto).toHaveBeenCalledWith('f1'));
    await vi.waitFor(() => expect(root.querySelector<HTMLElement>('[data-sh-rueckgaengig]')!.hidden).toBe(false));
    root.querySelector<HTMLElement>('[data-sh-rueck-knopf]')!.click();
    await vi.waitFor(() => expect(speichereFoto).toHaveBeenCalled());
    const zurueck = vi.mocked(speichereFoto).mock.calls[0][0];
    expect(zurueck).toMatchObject({ id: 'f1', text: 'Mein Hund' });
    expect(zurueck.bild).toBeInstanceOf(Blob);
    expect(zurueck.bild).not.toBe(original);
    vi.unstubAllGlobals();
  });
});

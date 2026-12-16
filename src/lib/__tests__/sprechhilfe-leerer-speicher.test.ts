// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { speichereNeuenSatz } from '../client/sprechhilfe-eigene-speichern';
import { startseite } from '../client/sprechhilfe-startseite';
import { schreibseite } from '../client/sprechhilfe-schreiben';
import { alleFotos, neuesFoto, type Foto } from '../client/sprechhilfe-fotos';
import { STORAGE_KEYS } from '../constants';
import { STANDARD_START_IDS } from '../sprechhilfe-bibliothek';
import { satzKennung } from '../sprechhilfe-ordnung';

vi.mock('../client/turnstile', () => ({ botSchutz: () => async () => {} }));
vi.mock('../client/bild-verkleinern', () => ({ verkleinere: async (b: Blob) => b }));
vi.mock('../client/sprechhilfe-fotos', () => ({
  alleFotos: vi.fn(async () => []),
  loescheFoto: vi.fn(async () => undefined),
  speichereFoto: vi.fn(async () => undefined),
  neuesFoto: vi.fn(async () => undefined),
}));

/** Frisches Gerät: Der erste eigene Eintrag darf Seite 1 nie berühren, er steht auf Seite 2. */
const startSeite = resolve(process.cwd(), 'dist/de/index.html');
const schreibSeite = resolve(process.cwd(), 'dist/de/write/index.html');
const tafel = () => JSON.parse(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG) ?? '{}').tafel as { r: string[]; aus: string[] };
const erwarteStandardVorn = () => {
  expect(tafel().r.slice(0, STANDARD_START_IDS.length)).toEqual([...STANDARD_START_IDS]);
  expect(tafel().aus).toEqual([]);
};

let ab: AbortController;
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  ab = new AbortController();
  URL.createObjectURL = () => 'blob:test';
  URL.revokeObjectURL = () => undefined;
});
afterEach(() => {
  ab.abort();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
  history.replaceState(null, '', '/');
});

const lade = (pfad: string) => {
  const dok = new DOMParser().parseFromString(readFileSync(pfad, 'utf8'), 'text/html');
  const root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
  document.body.append(root);
  return root;
};
const seite1 = (root: HTMLElement) => {
  const sicht = [...root.querySelectorAll<HTMLElement>('[data-sh-kacheln] > li')].filter((li) => !li.hasAttribute('data-sh-ausgeblendet') && !li.hidden);
  return sicht.slice(0, 6).map((li) => li.dataset.shId);
};

describe('Leerer Speicher: speichereNeuenSatz (Schreiben und „Wort speichern“)', () => {
  it('lässt die Standardordnung vorn und hängt den Satz hinten an', () => {
    expect(speichereNeuenSatz('Brille', [])).toBe('gespeichert');
    erwarteStandardVorn();
    expect(tafel().r.at(-1)).toBe(satzKennung('Brille'));
    expect(tafel().r).toHaveLength(STANDARD_START_IDS.length + 1);
  });
});

describe.skipIf(!existsSync(startSeite))('Leerer Speicher: Hinzufügen auf der Tafel', () => {
  it('Satz: Seite 1 bleibt exakt die Standardseite', () => {
    const root = lade(startSeite);
    startseite(root, ab.signal, () => undefined);
    root.querySelector<HTMLElement>('[data-sh-kachel-neu]')!.click();
    root.querySelector<HTMLInputElement>('#sh-neuer-satz')!.value = 'Brille';
    root.querySelector<HTMLFormElement>('[data-sh-neu]')!.requestSubmit();
    erwarteStandardVorn();
    expect(seite1(root)).toEqual(STANDARD_START_IDS.slice(0, 6));
    expect(root.querySelector('[data-sh-seitenstand], .sh-seitenstand')?.textContent ?? '').not.toMatch(/^1 von/);
  });

  it('Foto: Seite 1 bleibt exakt die Standardseite', async () => {
    vi.mocked(neuesFoto).mockImplementation(async (foto: Foto) => {
      vi.mocked(alleFotos).mockResolvedValue([foto]);
    });
    const root = lade(startSeite);
    startseite(root, ab.signal, () => undefined);
    root.querySelector<HTMLElement>('[data-sh-kachel-neu]')!.click();
    const wahl = root.querySelector<HTMLInputElement>('[data-sh-foto-wahl]')!;
    Object.defineProperty(wahl, 'files', { configurable: true, value: [new File(['x'], 'a.jpg', { type: 'image/jpeg' })] });
    wahl.dispatchEvent(new Event('change'));
    await new Promise((r) => setTimeout(r, 20));
    root.querySelector<HTMLInputElement>('#sh-neuer-satz')!.value = 'Hund';
    root.querySelector<HTMLFormElement>('[data-sh-neu]')!.requestSubmit();
    await vi.waitFor(() => expect(neuesFoto).toHaveBeenCalled());
    await vi.waitFor(() => expect(tafel()).toBeDefined());
    erwarteStandardVorn();
    expect(tafel().r.at(-1)).toMatch(/^f:/);
    expect(seite1(root)).toEqual(STANDARD_START_IDS.slice(0, 6));
  });
});

describe.skipIf(!existsSync(schreibSeite))('Leerer Speicher: „Speichern“ in Schreiben', () => {
  it('lässt die Standardordnung vorn', () => {
    const root = lade(schreibSeite);
    schreibseite(root, ab.signal, () => undefined);
    const feld = root.querySelector<HTMLTextAreaElement>('[data-sh-feld]')!;
    feld.value = 'Ich brauche Wasser.';
    feld.dispatchEvent(new Event('input'));
    root.querySelector<HTMLElement>('[data-sh-schreib-speichern]')!.click();
    erwarteStandardVorn();
    expect(tafel().r.at(-1)).toBe(satzKennung('Ich brauche Wasser.'));
  });
});

describe.skipIf(!existsSync(startSeite))('Leerer Speicher: weitere Schreibwege', () => {
  it('„Ausblenden“ schreibt eine vollständige Ordnung', () => {
    const root = lade(startSeite);
    startseite(root, ab.signal, () => undefined);
    root.querySelector<HTMLElement>('[data-sh-bearbeiten-knopf]')!.click();
    root.querySelector<HTMLElement>('[data-sh-kacheln] > li[data-sh-id="durst"] .sh-kachel')!.click();
    root.querySelector<HTMLElement>('[data-sh-kachel-ausblenden], [data-sh-ausblenden]')!.click();
    expect(tafel().r.slice(0, STANDARD_START_IDS.length)).toEqual([...STANDARD_START_IDS]);
    expect(tafel().aus).toEqual(['durst']);
  });
});

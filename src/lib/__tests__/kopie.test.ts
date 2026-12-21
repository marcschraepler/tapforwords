import { beforeEach, describe, expect, it } from 'vitest';
import { erzeugeKopie, OFFEN, ZAEHLER, type Ablage } from '../../../native/web/kopie';
import type { Foto } from '../client/sprechhilfe-fotos';

const SAETZE = 'navigator-sprechhilfe-saetze';

function neuerSpeicher() {
  const m = new Map<string, string>();
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    key: (i: number) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
  };
}

const dateien = new Map<string, string>();
let kaputt = false;
const ablage: Ablage = {
  liste: async () => [...dateien.keys()],
  lies: async (n) => dateien.get(n)!,
  liesBase64: async (n) => {
    if (!dateien.has(n)) throw new Error('fehlt');
    return dateien.get(n)!;
  },
  schreibe: async (n, d) => {
    if (kaputt) throw new Error('voll');
    dateien.set(n, d);
  },
  loesche: async (n) => void dateien.delete(n),
  leere: async () => dateien.clear(),
};

let speicher = neuerSpeicher();
let galerie: Foto[] = [];
const fotos = { alle: async () => [...galerie], speichere: async (f: Foto) => void galerie.push(f) };
const starte = () => erzeugeKopie({ ablage, speicher, fotos });
const foto = (id: string): Foto => ({ id, text: `Bild ${id}`, erstellt: 1, bild: new Blob([`inhalt-${id}`], { type: 'image/webp' }) });
const staende = () => [...dateien].filter(([n]) => n.endsWith('.json'));
const bilder = () => [...dateien.keys()].filter((n) => n.endsWith('.bin'));
/** Web storage gone, as after a clean-up by the system. */
const verliere = () => {
  speicher = neuerSpeicher();
  galerie = [];
};

async function mitDaten() {
  speicher.setItem(SAETZE, '["Hallo."]');
  speicher.setItem('sh_lang', 'de');
  speicher.setItem('navigator-sprechhilfe-verlauf', 'geheim');
  galerie = [foto('1'), foto('2')];
  const kopie = starte();
  await kopie.start(true);
  return kopie;
}

beforeEach(() => {
  dateien.clear();
  kaputt = false;
  verliere();
});

describe('Recovery copy', () => {
  it('brings back entries and photos, without the history', async () => {
    await mitDaten();
    verliere();
    expect(await starte().start(true)).toBe('daten');
    expect(speicher.getItem(SAETZE)).toBe('["Hallo."]');
    expect(speicher.getItem('sh_lang')).toBe('de');
    expect(speicher.getItem('navigator-sprechhilfe-verlauf')).toBeNull();
    expect(galerie.map((f) => f.id)).toEqual(['1', '2']);
    expect(await galerie[0]!.bild.text()).toBe('inhalt-1');
    expect(speicher.getItem(ZAEHLER)).not.toBeNull();
  });

  it('alternates the files and falls back to the older state if the newest is damaged', async () => {
    const kopie = await mitDaten();
    speicher.setItem(SAETZE, '["Neu."]');
    kopie.merke(1);
    await kopie.sichere();
    expect(staende()).toHaveLength(2);
    const neuester = staende().sort((a, b) => JSON.parse(b[1]).nr - JSON.parse(a[1]).nr)[0]!;
    dateien.set(neuester[0], '{"schema":1,');
    verliere();
    await starte().start(true);
    expect(speicher.getItem(SAETZE)).toBe('["Hallo."]');
  });

  it('starts normally if both states are broken', async () => {
    dateien.set('stand-a.json', 'x').set('stand-b.json', 'y');
    expect(await starte().start(true)).toBe('nichts');
    expect(speicher.getItem(SAETZE)).toBeNull();
  });

  it('does not touch a newer schema', async () => {
    const neu = '{"schema":2,"nr":9,"eintraege":{},"fotos":[]}';
    dateien.set('stand-b.json', neu);
    speicher.setItem(SAETZE, '["a"]');
    const kopie = starte();
    expect(await kopie.start(true)).toBe('nichts');
    await kopie.sichere();
    expect([...dateien]).toEqual([['stand-b.json', neu]]);
  });

  it('keeps existing data if only the counter is missing', async () => {
    await mitDaten();
    verliere();
    speicher.setItem(SAETZE, '["Lokal."]');
    expect(await starte().start(true)).toBe('nichts');
    expect(speicher.getItem(SAETZE)).toBe('["Lokal."]');
    expect(staende().some(([, s]) => s.includes('Lokal.'))).toBe(true);
  });

  it('does not reload if the copy contains nothing additional', async () => {
    speicher.setItem('sh_lang', 'de');
    await starte().start(true);
    speicher.removeItem(ZAEHLER);
    expect(await starte().start(true)).toBe('nichts');
  });

  it('brings back only lost photos', async () => {
    await mitDaten();
    galerie = [];
    expect(await starte().start(true)).toBe('fotos');
    expect(galerie).toHaveLength(2);
  });

  it('does not revive deleted photos and removes them from both states', async () => {
    const kopie = await mitDaten();
    galerie = [];
    kopie.merke(2);
    await kopie.sichere();
    expect(bilder()).toEqual([]);
    for (const [, s] of staende()) expect(s).not.toContain('Bild 1');
    expect(await starte().start(true)).toBe('nichts');
    expect(galerie).toEqual([]);
  });

  it('leaves nothing personal behind after deleting all data', async () => {
    const kopie = await mitDaten();
    speicher.removeItem(SAETZE);
    galerie = [];
    await kopie.allesGeloescht();
    expect(bilder()).toEqual([]);
    expect([...dateien.values()].join('')).not.toMatch(/Hallo|Bild/);
  });

  it('keeps the marker if writing fails and catches up later', async () => {
    const kopie = await mitDaten();
    speicher.setItem(SAETZE, '["Spät."]');
    kopie.merke(1);
    kaputt = true;
    await expect(kopie.sichere()).rejects.toThrow('voll');
    expect(speicher.getItem(OFFEN)).toBe('1');
    kaputt = false;
    await starte().start(true);
    expect(speicher.getItem(OFFEN)).toBeNull();
    expect(staende().some(([, s]) => s.includes('Spät.'))).toBe(true);
  });
});

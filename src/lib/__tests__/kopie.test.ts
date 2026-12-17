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
/** Web-Speicher weg, wie nach einem Aufräumen durch das System. */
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

describe('Wiederherstellungskopie', () => {
  it('holt Einträge und Fotos zurück, ohne den Verlauf', async () => {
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

  it('wechselt die Dateien und fällt bei beschädigtem neuestem Stand auf den älteren zurück', async () => {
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

  it('startet normal, wenn beide Stände kaputt sind', async () => {
    dateien.set('stand-a.json', 'x').set('stand-b.json', 'y');
    expect(await starte().start(true)).toBe('nichts');
    expect(speicher.getItem(SAETZE)).toBeNull();
  });

  it('rührt ein neueres Schema nicht an', async () => {
    const neu = '{"schema":2,"nr":9,"eintraege":{},"fotos":[]}';
    dateien.set('stand-b.json', neu);
    speicher.setItem(SAETZE, '["a"]');
    const kopie = starte();
    expect(await kopie.start(true)).toBe('nichts');
    await kopie.sichere();
    expect([...dateien]).toEqual([['stand-b.json', neu]]);
  });

  it('behält vorhandene Daten, wenn nur der Zähler fehlt', async () => {
    await mitDaten();
    verliere();
    speicher.setItem(SAETZE, '["Lokal."]');
    expect(await starte().start(true)).toBe('nichts');
    expect(speicher.getItem(SAETZE)).toBe('["Lokal."]');
    expect(staende().some(([, s]) => s.includes('Lokal.'))).toBe(true);
  });

  it('lädt nicht neu, wenn die Kopie nichts Zusätzliches enthält', async () => {
    speicher.setItem('sh_lang', 'de');
    await starte().start(true);
    speicher.removeItem(ZAEHLER);
    expect(await starte().start(true)).toBe('nichts');
  });

  it('holt nur verlorene Fotos zurück', async () => {
    await mitDaten();
    galerie = [];
    expect(await starte().start(true)).toBe('fotos');
    expect(galerie).toHaveLength(2);
  });

  it('belebt gelöschte Fotos nicht wieder und entfernt sie aus beiden Ständen', async () => {
    const kopie = await mitDaten();
    galerie = [];
    kopie.merke(2);
    await kopie.sichere();
    expect(bilder()).toEqual([]);
    for (const [, s] of staende()) expect(s).not.toContain('Bild 1');
    expect(await starte().start(true)).toBe('nichts');
    expect(galerie).toEqual([]);
  });

  it('lässt nach dem Löschen aller Daten nichts Persönliches übrig', async () => {
    const kopie = await mitDaten();
    speicher.removeItem(SAETZE);
    galerie = [];
    await kopie.allesGeloescht();
    expect(bilder()).toEqual([]);
    expect([...dateien.values()].join('')).not.toMatch(/Hallo|Bild/);
  });

  it('behält die Markierung, wenn das Schreiben scheitert, und holt es nach', async () => {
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

import { beforeEach, describe, expect, it } from 'vitest';
import { createCopy, OPEN, COUNTER, type Store } from '../../../native/web/copy';
import { NEW_START_STORED } from '../new-device';
import type { Photo } from '../client/photos';
import type { Recording } from '../client/recordings';

const SENTENCES = 'navigator-sprechhilfe-saetze';
const ORDER = 'navigator-sprechhilfe-ordnung';

function newStorage() {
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

const files = new Map<string, string>();
let broken = false;
const store: Store = {
  liste: async () => [...files.keys()],
  read: async (n) => files.get(n)!,
  readBase64: async (n) => {
    if (!files.has(n)) throw new Error('fehlt');
    return files.get(n)!;
  },
  write: async (n, d) => {
    if (broken) throw new Error('voll');
    files.set(n, d);
  },
  delete: async (n) => void files.delete(n),
  clear: async () => files.clear(),
};

let storage = newStorage();
let gallery: Photo[] = [];
const photos = { all: async () => [...gallery], save: async (f: Photo) => void (gallery = [...gallery.filter((g) => g.id !== f.id), f]) };
let voices: Recording[] = [];
const recordings = { all: async () => [...voices], save: async (r: Recording) => void (voices = [...voices.filter((v) => v.uid !== r.uid), r]) };
const voice = (uid: string): Recording => ({ uid, audio: new Blob([`stimme-${uid}`], { type: 'audio/wav' }) });
const start = () => createCopy({ store, storage, fotos: photos, recordings });
const photo = (id: string): Photo => ({ id, text: `Bild ${id}`, erstellt: 1, bild: new Blob([`inhalt-${id}`], { type: 'image/webp' }) });
const states = () => [...files].filter(([n]) => n.endsWith('.json'));
const images = () => [...files.keys()].filter((n) => n.endsWith('.bin'));
/** Web storage gone, as after a clean-up by the system. */
const lose = () => {
  storage = newStorage();
  gallery = [];
  voices = [];
};

async function withData() {
  storage.setItem(SENTENCES, '["Hallo."]');
  storage.setItem('sh_lang', 'de');
  storage.setItem('navigator-sprechhilfe-verlauf', 'geheim');
  gallery = [photo('1'), photo('2')];
  const copy = start();
  await copy.start(true);
  return copy;
}

beforeEach(() => {
  files.clear();
  broken = false;
  lose();
});

describe('Recovery copy', () => {
  it('brings back own recordings', async () => {
    voices = [voice('s:moin')];
    await withData();
    lose();
    expect(await start().start(true)).toBe('daten');
    expect(voices.map((r) => r.uid)).toEqual(['s:moin']);
    expect(await voices[0]!.audio.text()).toBe('stimme-s:moin');
    expect(voices[0]!.audio.type).toBe('audio/wav');
  });

  it('brings back own topics, and topics alone count as data of the person', async () => {
    const key = 'navigator-sprechhilfe-themen';
    const topics = '{"v":1,"topics":[{"id":"t:garten","name":"Mein Garten","symbol":"thema","tiles":["durst"]}]}';
    storage.setItem(key, topics);
    await start().start(true);
    lose();
    expect(await start().start(true)).toBe('daten');
    expect(storage.getItem(key)).toBe(topics);
    // Web storage with topics but without anything else is not empty: the copy must not replace it.
    storage = newStorage();
    storage.setItem(key, '{"v":1,"topics":[{"id":"travel","on":false}]}');
    await start().start(true);
    expect(storage.getItem(key)).toContain('travel');
  });

  it('brings back whichever database is lost alone', async () => {
    voices = [voice('s:moin')];
    await withData();
    voices = [];
    expect(await start().start(true)).toBe('fotos');
    expect(voices.map((r) => r.uid)).toEqual(['s:moin']);
    gallery = [];
    expect(await start().start(true)).toBe('fotos');
    expect(gallery.map((f) => f.id)).toEqual(['1', '2']);
  });

  it('reads a copy from before there were recordings', async () => {
    await withData();
    expect(JSON.parse(states()[0]![1])).not.toHaveProperty('aufnahmen');
    lose();
    expect(await start().start(true)).toBe('daten');
    expect(voices).toEqual([]);
    expect(gallery).toHaveLength(2);
  });

  it('brings back entries and photos, without the history', async () => {
    await withData();
    lose();
    expect(await start().start(true)).toBe('daten');
    expect(storage.getItem(SENTENCES)).toBe('["Hallo."]');
    expect(storage.getItem('sh_lang')).toBe('de');
    expect(storage.getItem('navigator-sprechhilfe-verlauf')).toBeNull();
    expect(gallery.map((f) => f.id)).toEqual(['1', '2']);
    expect(await gallery[0]!.bild.text()).toBe('inhalt-1');
    expect(storage.getItem(COUNTER)).not.toBeNull();
  });

  it('alternates the files and falls back to the older state if the newest is damaged', async () => {
    const copy = await withData();
    storage.setItem(SENTENCES, '["Neu."]');
    copy.remember(1);
    await copy.save();
    expect(states()).toHaveLength(2);
    const latest = states().sort((a, b) => JSON.parse(b[1]).nr - JSON.parse(a[1]).nr)[0]!;
    files.set(latest[0], '{"schema":1,');
    lose();
    await start().start(true);
    expect(storage.getItem(SENTENCES)).toBe('["Hallo."]');
  });

  it('starts normally if both states are broken', async () => {
    files.set('stand-a.json', 'x').set('stand-b.json', 'y');
    expect(await start().start(true)).toBe('nichts');
    expect(storage.getItem(SENTENCES)).toBeNull();
  });

  it('does not touch a newer schema', async () => {
    const updated = '{"schema":2,"nr":9,"eintraege":{},"fotos":[]}';
    files.set('stand-b.json', updated);
    storage.setItem(SENTENCES, '["a"]');
    const copy = start();
    expect(await copy.start(true)).toBe('nichts');
    await copy.save();
    expect([...files]).toEqual([['stand-b.json', updated]]);
  });

  it('keeps existing data if only the counter is missing', async () => {
    await withData();
    lose();
    storage.setItem(SENTENCES, '["Lokal."]');
    expect(await start().start(true)).toBe('nichts');
    expect(storage.getItem(SENTENCES)).toBe('["Lokal."]');
    expect(states().some(([, s]) => s.includes('Lokal.'))).toBe(true);
  });

  it('does not reload if the copy contains nothing additional', async () => {
    storage.setItem('sh_lang', 'de');
    await start().start(true);
    storage.removeItem(COUNTER);
    expect(await start().start(true)).toBe('nichts');
  });

  it('brings back only lost photos', async () => {
    await withData();
    gallery = [];
    expect(await start().start(true)).toBe('fotos');
    expect(gallery).toHaveLength(2);
  });

  it('does not revive deleted photos and removes them from both states', async () => {
    const copy = await withData();
    gallery = [];
    copy.remember(2);
    await copy.save();
    expect(images()).toEqual([]);
    for (const [, s] of states()) expect(s).not.toContain('Bild 1');
    expect(await start().start(true)).toBe('nichts');
    expect(gallery).toEqual([]);
  });

  it('leaves nothing personal behind after deleting all data', async () => {
    const copy = await withData();
    storage.removeItem(SENTENCES);
    gallery = [];
    await copy.everythingDeleted();
    expect(images()).toEqual([]);
    expect([...files.values()].join('')).not.toMatch(/Hallo|Bild/);
  });

  it('starts over without a copy and writes nothing before the next start', async () => {
    const copy = await withData();
    await copy.startOver();
    lose();
    copy.remember(1);
    await copy.save();
    expect(files.size).toBe(0);
    expect(storage.getItem(COUNTER)).toBeNull();
    storage.setItem(ORDER, NEW_START_STORED);
    expect(await start().start(true)).toBe('nichts');
    expect(storage.getItem(ORDER)).toBe(NEW_START_STORED);
  });

  it('keeps the marker if writing fails and catches up later', async () => {
    const copy = await withData();
    storage.setItem(SENTENCES, '["Spät."]');
    copy.remember(1);
    broken = true;
    await expect(copy.save()).rejects.toThrow('voll');
    expect(storage.getItem(OPEN)).toBe('1');
    broken = false;
    await start().start(true);
    expect(storage.getItem(OPEN)).toBeNull();
    expect(states().some(([, s]) => s.includes('Spät.'))).toBe(true);
  });

  it('is still restored when the page took the cleared device for a new one', async () => {
    await withData();
    await start().start(false);
    lose();
    storage.setItem(ORDER, NEW_START_STORED);
    expect(await start().start(false)).toBe('daten');
    expect(storage.getItem(SENTENCES)).toBe('["Hallo."]');
    expect(storage.getItem(ORDER)).toBeNull();
  });

  it('gives all tiles back to somebody who had stored nothing', async () => {
    await start().start(false);
    lose();
    storage.setItem(ORDER, NEW_START_STORED);
    expect(await start().start(false)).toBe('daten');
    expect(storage.getItem(ORDER)).toBeNull();
    expect(storage.getItem(COUNTER)).not.toBeNull();
  });

  it('keeps the six tiles of a new device', async () => {
    storage.setItem(ORDER, NEW_START_STORED);
    expect(await start().start(false)).toBe('nichts');
    expect(storage.getItem(ORDER)).toBe(NEW_START_STORED);
  });
});

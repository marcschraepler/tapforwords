/**
 * Recovery copy of the user's own data in the protected area of the app. Web storage remains
 * authoritative; the copy is read only if that is missing, and is never mixed with it.
 */
import type { Photo } from '../../src/lib/client/photos';
import type { Recording } from '../../src/lib/client/recordings';
import { STORAGE_KEYS } from '../../src/lib/constants';
import { COPY_COUNTER, untouchedStart } from '../../src/lib/new-device';
import { loadOrder } from '../../src/lib/order';

export interface Store {
  /** Creates the folder (if needed) and lists it; throws if the storage does not work. */
  liste(): Promise<string[]>;
  read(name: string): Promise<string>;
  /** `text`: UTF-8, otherwise Base64 (photo files). */
  write(name: string, data: string, kind: 'text' | 'base64'): Promise<void>;
  readBase64(name: string): Promise<string>;
  delete(name: string): Promise<void>;
  clear(): Promise<void>;
}

export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;
export interface PhotoAccess {
  all(): Promise<Photo[]>;
  save(photo: Photo): Promise<unknown>;
}

export interface RecordingAccess {
  all(): Promise<Recording[]>;
  save(recording: Recording): Promise<unknown>;
}

type RecordingEntry = { uid: string; typ: string; datei: string };
type PhotoEntry = { id: string; text: string; erstellt: number; wort?: string; typ: string; datei: string };
type State = { schema: number; nr: number; zeit: number; eintraege: Record<string, string>; fotos: PhotoEntry[]; aufnahmen?: RecordingEntry[] };

const SCHEMA = 1;
const STATES = ['stand-a.json', 'stand-b.json'] as const;
const stateFile = (nr: number) => STATES[nr % 2]!;
export const COUNTER = COPY_COUNTER;
export const OPEN = 'tfw-kopie-offen';
/** As long as one of these has a value, web storage counts as present. */
const OWN = ['saetze', 'satzbilder', 'kacheln', 'ordnung', 'karte', 'themen'].map((n) => `navigator-sprechhilfe-${n}`).concat('navigator-kommunikationskarte');

export const belongsToCopy = (k: string): boolean =>
  k === 'sh_lang' || k === 'navigator-kommunikationskarte' || (k.startsWith('navigator-sprechhilfe-') && k !== 'navigator-sprechhilfe-verlauf' && k !== STORAGE_KEYS.SUGGESTIONS);

function uid(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return `foto-${h.toString(16)}-${text.length}.bin`;
}

async function asBase64(image: Blob): Promise<string> {
  const bytes = new Uint8Array(await image.arrayBuffer());
  let raw = '';
  for (let i = 0; i < bytes.length; i += 0x8000) raw += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(raw);
}

const asBlob = (data: string, typ: string) => new Blob([Uint8Array.from(atob(data), (z) => z.charCodeAt(0))], { type: typ });

export function createCopy({ store, storage, fotos: photos, recordings }: { store: Store; storage: KeyValueStorage; fotos: PhotoAccess; recordings?: RecordingAccess }) {
  let last: State | null = null;
  let locked = true;
  let change = 0;
  let chain: Promise<unknown> = Promise.resolve();
  const row = <T>(work: () => Promise<T>): Promise<T> => {
    const run = chain.then(work);
    chain = run.catch(() => {});
    return run;
  };

  async function read(): Promise<{ stand: State | null; newer: boolean }> {
    const names = await store.liste();
    let state: State | null = null;
    let newer = false;
    for (const name of STATES.filter((n) => names.includes(n))) {
      try {
        const s = JSON.parse(await store.read(name)) as State;
        if (s.schema > SCHEMA) newer = true;
        else if (s.schema === SCHEMA && Number.isInteger(s.nr) && s.eintraege && Array.isArray(s.fotos) && (!state || s.nr > state.nr)) state = s;
      } catch {
        /* interrupted write: the other state is complete */
      }
    }
    return { stand: state, newer };
  }

  const entries = (): Record<string, string> => {
    const e: Record<string, string> = {};
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i)!;
      if (belongsToCopy(k)) e[k] = storage.getItem(k)!;
    }
    return e;
  };

  /** Marks a change: `1` entries, `2` also photos and recordings. */
  function remember(level: 1 | 2): void {
    change++;
    if (level === 2 || storage.getItem(OPEN) !== '2') storage.setItem(OPEN, String(level));
  }

  async function writeState(): Promise<void> {
    if (locked) return;
    const before = change;
    const withPhotos = storage.getItem(OPEN) === '2' || !last;
    let list: PhotoEntry[] = last?.fotos ?? [];
    let sounds: RecordingEntry[] = last?.aufnahmen ?? [];
    if (withPhotos) {
      const present = new Set(await store.liste());
      list = [];
      for (const f of await photos.all()) {
        const data = await asBase64(f.bild);
        const file = uid(data);
        if (!present.has(file)) await store.write(file, data, 'base64');
        list.push({ id: f.id, text: f.text, erstellt: f.erstellt, ...(f.wort && { wort: f.wort }), typ: f.bild.type, datei: file });
      }
      // Unreadable recordings must not stop the copy of texts and photos; the last known ones stay.
      const voices = await recordings?.all().catch(() => null);
      if (voices) sounds = [];
      for (const r of voices ?? []) {
        const data = await asBase64(r.audio);
        const file = uid(data);
        if (!present.has(file)) await store.write(file, data, 'base64');
        sounds.push({ uid: r.uid, typ: r.audio.type, datei: file });
      }
    }
    const state: State = { schema: SCHEMA, nr: (last?.nr ?? 0) + 1, zeit: Date.now(), eintraege: entries(), fotos: list, ...(sounds.length > 0 && { aufnahmen: sounds }) };
    const shrunk = !!last && (list.length < last.fotos.length || sounds.length < (last.aufnahmen?.length ?? 0) || Object.keys(last.eintraege).some((k) => !(k in state.eintraege)));
    await store.write(stateFile(state.nr), JSON.stringify(state), 'text');
    let other = last;
    // Deleted items must not live on in the older state either.
    if (shrunk) {
      other = state;
      state.nr++;
      await store.write(stateFile(state.nr), JSON.stringify(state), 'text');
    }
    last = state;
    storage.setItem(COUNTER, String(state.nr));
    if (change === before) storage.removeItem(OPEN);
    const needed = new Set([...state.fotos, ...(state.aufnahmen ?? []), ...(other?.fotos ?? []), ...(other?.aufnahmen ?? [])].map((f) => f.datei));
    for (const name of await store.liste()) if (name.endsWith('.bin') && !needed.has(name)) await store.delete(name);
  }

  /** Photos and recordings live in databases of their own; the system can lose either alone. */
  async function databaseLost(state: State): Promise<boolean> {
    if (state.fotos.length > 0 && (await photos.all()).length === 0) return true;
    return !!state.aufnahmen?.length && (await recordings?.all().catch(() => null))?.length === 0;
  }

  async function retrievePhotos(state: State): Promise<boolean> {
    let all = true;
    for (const f of state.fotos) {
      try {
        await photos.save({ id: f.id, text: f.text, erstellt: f.erstellt, ...(f.wort && { wort: f.wort }), bild: asBlob(await store.readBase64(f.datei), f.typ) });
      } catch {
        all = false;
      }
    }
    for (const r of state.aufnahmen ?? []) {
      try {
        await recordings?.save({ uid: r.uid, audio: asBlob(await store.readBase64(r.datei), r.typ) });
      } catch {
        all = false;
      }
    }
    return all;
  }

  return {
    remember,
    save: () => row(writeState),
    /**
     * At page start. `daten`: everything restored, `fotos`: only the photos; in both cases the
     * app reloads. Otherwise `nichts`.
     */
    start: (photosCheck: boolean) =>
      row(async (): Promise<'daten' | 'fotos' | 'nichts'> => {
        const { stand: state, newer } = await read();
        if (newer) return 'nichts';
        locked = false;
        last = state;
        // After the system has cleared web storage, the page looks new and has already stored its first six tiles.
        const looksNew = untouchedStart(loadOrder(storage.getItem(STORAGE_KEYS.ORDER)));
        const empty = OWN.every((k) => storage.getItem(k) === null || (looksNew && k === STORAGE_KEYS.ORDER));
        if (storage.getItem(COUNTER) === null) {
          // Restore nothing without a difference: a page change in the middle of the first write would otherwise reload.
          const missing = !!state && (state.fotos.length > 0 || !!state.aufnahmen?.length || (looksNew && !(STORAGE_KEYS.ORDER in state.eintraege)) || Object.entries(state.eintraege).some(([k, v]) => storage.getItem(k) !== v));
          if (state && empty && missing) {
            const complete = await retrievePhotos(state);
            if (looksNew) storage.removeItem(STORAGE_KEYS.ORDER);
            for (const [k, v] of Object.entries(state.eintraege)) if (belongsToCopy(k)) storage.setItem(k, v);
            storage.setItem(COUNTER, String(state.nr));
            if (complete) storage.removeItem(OPEN);
            return 'daten';
          }
          remember(2);
        } else if (photosCheck && state && storage.getItem(OPEN) !== '2' && (await databaseLost(state))) {
          // If a photo is missing, the copy is left untouched.
          if (!(await retrievePhotos(state))) locked = true;
          return 'fotos';
        }
        if (storage.getItem(OPEN)) await writeState();
        return 'nichts';
      }),
    /** The app starts over: no copy, and nothing is written until the next start, or the device would count as a known one. */
    startOver: () =>
      row(async () => {
        locked = true;
        await store.liste();
        await store.clear();
        last = null;
      }),
    everythingDeleted: () =>
      row(async () => {
        if (locked) return;
        await store.clear();
        await store.liste();
        last = null;
        remember(2);
        await writeState();
      }),
  };
}

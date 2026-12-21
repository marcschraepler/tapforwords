/**
 * Recovery copy of the user's own data in the protected area of the app. Web storage remains
 * authoritative; the copy is read only if that is missing, and is never mixed with it.
 */
import type { Foto } from '../../src/lib/client/sprechhilfe-fotos';

export interface Ablage {
  /** Creates the folder (if needed) and lists it; throws if the storage does not work. */
  liste(): Promise<string[]>;
  lies(name: string): Promise<string>;
  /** `text`: UTF-8, otherwise Base64 (photo files). */
  schreibe(name: string, daten: string, art: 'text' | 'base64'): Promise<void>;
  liesBase64(name: string): Promise<string>;
  loesche(name: string): Promise<void>;
  leere(): Promise<void>;
}

export type Speicher = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;
export interface Fotozugriff {
  alle(): Promise<Foto[]>;
  speichere(foto: Foto): Promise<unknown>;
}

type FotoEintrag = { id: string; text: string; erstellt: number; wort?: string; typ: string; datei: string };
type Stand = { schema: number; nr: number; zeit: number; eintraege: Record<string, string>; fotos: FotoEintrag[] };

const SCHEMA = 1;
const STAENDE = ['stand-a.json', 'stand-b.json'] as const;
const standDatei = (nr: number) => STAENDE[nr % 2]!;
export const ZAEHLER = 'tfw-kopie-nr';
export const OFFEN = 'tfw-kopie-offen';
/** As long as one of these has a value, web storage counts as present. */
const EIGENES = ['saetze', 'satzbilder', 'kacheln', 'ordnung', 'karte'].map((n) => `navigator-sprechhilfe-${n}`).concat('navigator-kommunikationskarte');

export const gehoertZurKopie = (k: string): boolean =>
  k === 'sh_lang' || k === 'navigator-kommunikationskarte' || (k.startsWith('navigator-sprechhilfe-') && k !== 'navigator-sprechhilfe-verlauf');

function kennung(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return `foto-${h.toString(16)}-${text.length}.bin`;
}

async function alsBase64(bild: Blob): Promise<string> {
  const bytes = new Uint8Array(await bild.arrayBuffer());
  let roh = '';
  for (let i = 0; i < bytes.length; i += 0x8000) roh += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(roh);
}

const alsBlob = (daten: string, typ: string) => new Blob([Uint8Array.from(atob(daten), (z) => z.charCodeAt(0))], { type: typ });

export function erzeugeKopie({ ablage, speicher, fotos }: { ablage: Ablage; speicher: Speicher; fotos: Fotozugriff }) {
  let letzter: Stand | null = null;
  let gesperrt = true;
  let aenderung = 0;
  let kette: Promise<unknown> = Promise.resolve();
  const reihe = <T>(arbeit: () => Promise<T>): Promise<T> => {
    const lauf = kette.then(arbeit);
    kette = lauf.catch(() => {});
    return lauf;
  };

  async function lese(): Promise<{ stand: Stand | null; neuer: boolean }> {
    const namen = await ablage.liste();
    let stand: Stand | null = null;
    let neuer = false;
    for (const name of STAENDE.filter((n) => namen.includes(n))) {
      try {
        const s = JSON.parse(await ablage.lies(name)) as Stand;
        if (s.schema > SCHEMA) neuer = true;
        else if (s.schema === SCHEMA && Number.isInteger(s.nr) && s.eintraege && Array.isArray(s.fotos) && (!stand || s.nr > stand.nr)) stand = s;
      } catch {
        /* interrupted write: the other state is complete */
      }
    }
    return { stand, neuer };
  }

  const eintraege = (): Record<string, string> => {
    const e: Record<string, string> = {};
    for (let i = 0; i < speicher.length; i++) {
      const k = speicher.key(i)!;
      if (gehoertZurKopie(k)) e[k] = speicher.getItem(k)!;
    }
    return e;
  };

  /** Marks a change: `1` entries, `2` also photos. */
  function merke(stufe: 1 | 2): void {
    aenderung++;
    if (stufe === 2 || speicher.getItem(OFFEN) !== '2') speicher.setItem(OFFEN, String(stufe));
  }

  async function schreibeStand(): Promise<void> {
    if (gesperrt) return;
    const vorher = aenderung;
    const mitFotos = speicher.getItem(OFFEN) === '2' || !letzter;
    let liste: FotoEintrag[] = letzter?.fotos ?? [];
    if (mitFotos) {
      const vorhanden = new Set(await ablage.liste());
      liste = [];
      for (const f of await fotos.alle()) {
        const daten = await alsBase64(f.bild);
        const datei = kennung(daten);
        if (!vorhanden.has(datei)) await ablage.schreibe(datei, daten, 'base64');
        liste.push({ id: f.id, text: f.text, erstellt: f.erstellt, ...(f.wort && { wort: f.wort }), typ: f.bild.type, datei });
      }
    }
    const stand: Stand = { schema: SCHEMA, nr: (letzter?.nr ?? 0) + 1, zeit: Date.now(), eintraege: eintraege(), fotos: liste };
    const geschrumpft = !!letzter && (liste.length < letzter.fotos.length || Object.keys(letzter.eintraege).some((k) => !(k in stand.eintraege)));
    await ablage.schreibe(standDatei(stand.nr), JSON.stringify(stand), 'text');
    let andere = letzter;
    // Deleted items must not live on in the older state either.
    if (geschrumpft) {
      andere = stand;
      stand.nr++;
      await ablage.schreibe(standDatei(stand.nr), JSON.stringify(stand), 'text');
    }
    letzter = stand;
    speicher.setItem(ZAEHLER, String(stand.nr));
    if (aenderung === vorher) speicher.removeItem(OFFEN);
    const gebraucht = new Set([...stand.fotos, ...(andere?.fotos ?? [])].map((f) => f.datei));
    for (const name of await ablage.liste()) if (name.endsWith('.bin') && !gebraucht.has(name)) await ablage.loesche(name);
  }

  async function holeFotos(stand: Stand): Promise<boolean> {
    let alle = true;
    for (const f of stand.fotos) {
      try {
        await fotos.speichere({ id: f.id, text: f.text, erstellt: f.erstellt, ...(f.wort && { wort: f.wort }), bild: alsBlob(await ablage.liesBase64(f.datei), f.typ) });
      } catch {
        alle = false;
      }
    }
    return alle;
  }

  return {
    merke,
    sichere: () => reihe(schreibeStand),
    /**
     * At page start. `daten`: everything restored, `fotos`: only the photos; in both cases the
     * app reloads. Otherwise `nichts`.
     */
    start: (fotosPruefen: boolean) =>
      reihe(async (): Promise<'daten' | 'fotos' | 'nichts'> => {
        const { stand, neuer } = await lese();
        if (neuer) return 'nichts';
        gesperrt = false;
        letzter = stand;
        const leer = EIGENES.every((k) => speicher.getItem(k) === null);
        if (speicher.getItem(ZAEHLER) === null) {
          // Restore nothing without a difference: a page change in the middle of the first write would otherwise reload.
          const fehlt = !!stand && (stand.fotos.length > 0 || Object.entries(stand.eintraege).some(([k, v]) => speicher.getItem(k) !== v));
          if (stand && leer && fehlt) {
            const vollstaendig = await holeFotos(stand);
            for (const [k, v] of Object.entries(stand.eintraege)) if (gehoertZurKopie(k)) speicher.setItem(k, v);
            speicher.setItem(ZAEHLER, String(stand.nr));
            if (vollstaendig) speicher.removeItem(OFFEN);
            return 'daten';
          }
          merke(2);
        } else if (fotosPruefen && stand?.fotos.length && speicher.getItem(OFFEN) !== '2' && (await fotos.alle()).length === 0) {
          // If a photo is missing, the copy is left untouched.
          if (!(await holeFotos(stand))) gesperrt = true;
          return 'fotos';
        }
        if (speicher.getItem(OFFEN)) await schreibeStand();
        return 'nichts';
      }),
    allesGeloescht: () =>
      reihe(async () => {
        if (gesperrt) return;
        await ablage.leere();
        await ablage.liste();
        letzter = null;
        merke(2);
        await schreibeStand();
      }),
  };
}

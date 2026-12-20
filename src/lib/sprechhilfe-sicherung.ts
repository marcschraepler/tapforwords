/**
 * Sicherung der eigenen Sätze, Fotos, Karte und Ordnung als Datei: Safari löscht Website-Daten
 * nach sieben Tagen ohne Besuch, und ein neues Handy fängt leer an. Die Datei
 * entsteht und bleibt auf dem Gerät; der Server sieht sie nie.
 */
import { FOTO_MAX_ANZAHL, bereinigeFotoText } from './sprechhilfe-fotos';
import { bereinigeSatz, bereinigeWort, pruefeSatzbilder, type Satzbilder } from './sprechhilfe-saetze';
import { EIGENE_MAX_ANZAHL } from './sprechhilfe-grenzen';
import { migriereStartOrdnung, pruefeOrdnung, type Ordnung } from './sprechhilfe-ordnung';
import { bereinigeKarte, type Karte } from './sprechhilfe-karte';
import { pruefeDarstellung, type Darstellung } from './sprechhilfe-darstellung';
import { pruefeGroesse, type Kachelgroesse } from './sprechhilfe-kachelgroesse';

export const SICHERUNG_ART = 'sprechhilfe-sicherung';

export interface SicherungFoto {
  id: string;
  text: string;
  erstellt: number;
  /** data:-URL; JSON trägt keine Binärdaten. */
  bild: string;
  wort?: string;
}

export interface StandardAenderung {
  w?: string;
  s?: string;
  b?: string;
}

export interface Sicherung {
  art: typeof SICHERUNG_ART;
  version: 1;
  erstellt: string;
  saetze: string[];
  fotos: SicherungFoto[];
  /** Fehlt in Dateien von vor dem 07.12.2026; die Version bleibt 1, damit alte Stände sie weiter lesen. */
  ordnung?: Ordnung;
  karte?: Karte;
  satzbilder?: Satzbilder;
  kacheln?: Record<string, StandardAenderung>;
  /** Nur gesetzt, wenn nicht „standard“; ältere Dateien kennen sie nicht. */
  groesse?: Exclude<Kachelgroesse, 'standard'>;
  /** Nur gesetzt, wenn nicht „hell“. */
  darstellung?: Exclude<Darstellung, 'hell'>;
}

/** Ein verkleinertes Foto (1200 px, JPEG) hat rund 300 KB; das Zehnfache fängt fremde Dateien ab. */
const BILD_MAX_ZEICHEN = 4_000_000;
const BILD_URL = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;

function pruefeKacheln(roh: unknown): Record<string, StandardAenderung> | undefined {
  if (!roh || typeof roh !== 'object' || Array.isArray(roh)) return undefined;
  const ergebnis: Record<string, StandardAenderung> = {};
  for (const [k, v] of Object.entries(roh as Record<string, unknown>)) {
    if (!k || k.length > 80 || k === '__proto__' || k === 'constructor' || k === 'prototype' || !v || typeof v !== 'object' || Array.isArray(v)) continue;
    const x = v as Record<string, unknown>;
    const eintrag: StandardAenderung = {};
    if (typeof x.w === 'string') {
      const w = bereinigeWort(x.w);
      if (w) eintrag.w = w;
    }
    if (typeof x.s === 'string') {
      const s = bereinigeSatz(x.s);
      if (s) eintrag.s = s;
    }
    if (typeof x.b === 'string' && /^(?:bild:)?[a-z0-9-]{0,40}$/.test(x.b)) eintrag.b = x.b;
    if (Object.keys(eintrag).length > 0) ergebnis[k] = eintrag;
  }
  return Object.keys(ergebnis).length > 0 ? ergebnis : undefined;
}

export function baueSicherung(
  saetze: readonly string[],
  fotos: readonly SicherungFoto[],
  ordnung: Ordnung = {},
  jetzt = new Date(),
  karte?: Karte,
  satzbilder: Satzbilder = {},
  kacheln?: Record<string, StandardAenderung>,
  groesse: Kachelgroesse = 'standard',
  darstellung: Darstellung = 'hell',
): Sicherung {
  return {
    art: SICHERUNG_ART,
    version: 1,
    erstellt: jetzt.toISOString(),
    saetze: [...saetze],
    fotos: [...fotos],
    ordnung,
    ...(Object.keys(satzbilder).length > 0 && { satzbilder }),
    ...(karte && { karte }),
    ...(kacheln && Object.keys(kacheln).length > 0 && { kacheln }),
    ...(groesse !== 'standard' && { groesse }),
    ...(darstellung !== 'hell' && { darstellung }),
  };
}

/** `null`, wenn die Datei keine Sicherung ist; sonst nur, was die Sprechhilfe selbst anlegen könnte. */
export function leseSicherung(text: string): { saetze: string[]; fotos: SicherungFoto[]; ordnung: Ordnung; satzbilder?: Satzbilder; karte?: Karte; kacheln?: Record<string, StandardAenderung>; groesse?: Exclude<Kachelgroesse, 'standard'>; darstellung?: Exclude<Darstellung, 'hell'> } | null {
  let roh: unknown;
  try {
    roh = JSON.parse(text);
  } catch {
    return null;
  }
  if (!roh || typeof roh !== 'object') return null;
  const s = roh as Partial<Record<keyof Sicherung, unknown>>;
  if (s.art !== SICHERUNG_ART || s.version !== 1) return null;
  const saetze = (Array.isArray(s.saetze) ? s.saetze : [])
    .filter((x): x is string => typeof x === 'string')
    .map(bereinigeSatz)
    .filter(Boolean)
    .slice(0, EIGENE_MAX_ANZAHL);
  const fotos = (Array.isArray(s.fotos) ? s.fotos : [])
    .filter((f): f is SicherungFoto => {
      if (!f || typeof f !== 'object') return false;
      const x = f as Record<string, unknown>;
      return (
        typeof x.id === 'string' &&
        x.id.length > 0 &&
        x.id.length <= 100 &&
        typeof x.text === 'string' &&
        typeof x.erstellt === 'number' &&
        Number.isFinite(x.erstellt) &&
        typeof x.bild === 'string' &&
        x.bild.length <= BILD_MAX_ZEICHEN &&
        BILD_URL.test(x.bild)
      );
    })
    .map((f) => {
      const wort = typeof f.wort === 'string' ? bereinigeWort(f.wort) : '';
      return { id: f.id, text: bereinigeFotoText(f.text), erstellt: f.erstellt, bild: f.bild, ...(wort && { wort }) };
    })
    .slice(0, FOTO_MAX_ANZAHL);
  const karte = bereinigeKarte(s.karte);
  const satzbilder = pruefeSatzbilder(s.satzbilder);
  const kacheln = pruefeKacheln(s.kacheln);
  const migriert = migriereStartOrdnung(pruefeOrdnung(s.ordnung), kacheln);
  const bereinigteKacheln = kacheln && Object.keys(kacheln).length > 0 ? kacheln : undefined;
  const groesse = pruefeGroesse(s.groesse);
  const darstellung = pruefeDarstellung(s.darstellung);
  return { saetze, fotos, ordnung: migriert.ordnung, ...(Object.keys(satzbilder).length > 0 && { satzbilder }), ...(karte && { karte }), ...(bereinigteKacheln && { kacheln: bereinigteKacheln }), ...(groesse !== 'standard' && { groesse }), ...(darstellung !== 'hell' && { darstellung }) };
}

export function dateiName(praefix: string, jetzt = new Date()): string {
  return `${praefix}-${jetzt.toISOString().slice(0, 10)}.json`;
}

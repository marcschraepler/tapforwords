import { alsBlob } from './bild-verkleinern';
import type { KarteInhalt } from '../sprechhilfe-karte';

/** Dieselbe Gestaltung wie die festen Bilder aus scripts/generate-sprechhilfe-og.mjs, hier aus der eigenen Karte. */
const B = 1290;
const H = 2796;
const INNEN = 970;
const OBEN = 880;
/** Kasten und Fußzeilen enden bei 2500 px: darunter liegen Taschenlampe, Kamera und Gestenleiste. */
const KASTEN_MAX = 1450;
/** 48 px im 1290 px breiten Bild sind 16 pt auf dem iPhone; kleiner wird nie gesetzt. */
export const SCHRIFT_MIN = 48;
const SKALA_MIN = SCHRIFT_MIN / 58;
const SCHRIFT = 'Inter, "Inter Variable", system-ui, sans-serif';

type Zeile = { z: string; g: number; gewicht: number; x: number; kopf?: boolean } | { abstand: number; linie?: boolean };

export interface SperrbildAngaben {
  inhalt: KarteInhalt;
  mitPerson: boolean;
  mehr: string;
  kurzadresse: string;
}

export function umbrechen(text: string, passt: (zeile: string) => boolean): string[] {
  const zeilen: string[] = [];
  let zeile = '';
  for (const wort of text.split(' ')) {
    const mit = zeile ? `${zeile} ${wort}` : wort;
    if (passt(mit)) zeile = mit;
    else {
      if (zeile) zeilen.push(zeile);
      zeile = wort;
      while (zeile.length > 1 && !passt(zeile)) {
        let n = zeile.length - 1;
        while (n > 1 && !passt(zeile.slice(0, n))) n--;
        zeilen.push(zeile.slice(0, n));
        zeile = zeile.slice(n);
      }
    }
  }
  if (zeile) zeilen.push(zeile);
  return zeilen;
}

function setze(ctx: CanvasRenderingContext2D, { inhalt: k, mitPerson }: SperrbildAngaben, skala: number): { zeilen: Zeile[]; kopfHoehe: number; hoehe: number } {
  const g = (n: number) => Math.round(n * skala);
  const s = (n: number) => Math.max(SCHRIFT_MIN, g(n));
  const block = (text: string, groesse: number, gewicht: number, punkt = false, kopf = false): Zeile[] => {
    const einzug = punkt ? g(44) : 0;
    ctx.font = `${gewicht} ${groesse}px ${SCHRIFT}`;
    return umbrechen(text, (z) => ctx.measureText(z).width <= INNEN - einzug).map((z, i) => ({
      z: punkt && i === 0 ? `•  ${z}` : z,
      g: groesse,
      gewicht,
      x: punkt && i > 0 ? einzug : 0,
      kopf,
    }));
  };
  const kopfZeilen: Zeile[] = [
    ...block(k.ausweisTitel, s(44), 600, false, true),
    { abstand: g(12) },
    ...block(k.titel, s(92), 800, false, true),
  ];
  if (k.kurz) kopfZeilen.push({ abstand: g(20) }, ...block(k.kurz, s(50), 500, false, true));
  const kopfHoehe = kopfZeilen.reduce((summe, z) => summe + ('abstand' in z ? z.abstand : z.g * 1.22), 0) + g(104);

  const koerperZeilen: Zeile[] = [];
  if (k.bitten.length) {
    koerperZeilen.push(...block(k.bitte, s(60), 700));
    for (const b of k.bitten) koerperZeilen.push({ abstand: g(16) }, ...block(b.text, s(58), 500, true));
  }
  if (k.schwer.length) {
    if (koerperZeilen.length) koerperZeilen.push({ abstand: g(52), linie: true });
    koerperZeilen.push(...block(k.schwerTitel, s(54), 700), ...block(k.schwer.join(' · '), s(52), 400));
  }
  if (k.dank) koerperZeilen.push({ abstand: g(36) }, ...block(k.dank, s(52), 600));
  if (mitPerson && (k.name || k.anrufen)) {
    koerperZeilen.push({ abstand: g(52), linie: true });
    if (k.name) koerperZeilen.push(...block(`${k.nameLabel}: ${k.name}`, s(56), 700));
    if (k.anrufen) koerperZeilen.push(...block(k.anrufen, s(54), 600));
  }
  const koerperHoehe = koerperZeilen.reduce((summe, z) => summe + ('abstand' in z ? z.abstand : z.g * 1.22), 0) + g(116);
  return { zeilen: [...kopfZeilen, { abstand: g(64) }, ...koerperZeilen], kopfHoehe, hoehe: kopfHoehe + koerperHoehe };
}

/** Liefert die Prüfung, ob eine Auswahl in lesbarer Größe auf das Bild passt. */
export async function sperrbildMass(): Promise<((angaben: SperrbildAngaben) => boolean) | null> {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return null;
  await ladeSchrift();
  return (angaben) => setze(ctx, angaben, SKALA_MIN).hoehe <= KASTEN_MAX;
}

const ladeSchrift = () => Promise.all([400, 500, 600, 700, 800].map((w) => document.fonts?.load(`${w} 60px Inter`))).catch(() => undefined);

export async function zeichneSperrbild(angaben: SperrbildAngaben): Promise<Blob | null> {
  const flaeche = document.createElement('canvas');
  flaeche.width = B;
  flaeche.height = H;
  const ctx = flaeche.getContext('2d');
  if (!ctx) return null;
  await ladeSchrift();

  let skala = 1;
  let satz = setze(ctx, angaben, skala);
  while (satz.hoehe > KASTEN_MAX && skala > SKALA_MIN) {
    skala = Math.max(SKALA_MIN, skala - 0.03);
    satz = setze(ctx, angaben, skala);
  }
  if (satz.hoehe > KASTEN_MAX) return null;

  ctx.fillStyle = '#07549A';
  ctx.fillRect(0, 0, B, H);

  ctx.save();
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(80, OBEN, 1130, satz.hoehe, 48);
  else ctx.rect(80, OBEN, 1130, satz.hoehe);
  ctx.clip();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(80, OBEN, 1130, satz.hoehe);

  ctx.fillStyle = '#063C70';
  ctx.fillRect(80, OBEN, 1130, satz.kopfHoehe);

  ctx.textBaseline = 'alphabetic';
  let y = OBEN + Math.round(56 * skala);
  for (const z of satz.zeilen) {
    if ('abstand' in z) {
      if (z.linie) {
        ctx.save();
        ctx.strokeStyle = '#C5CCD4';
        ctx.lineWidth = 4;
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.moveTo(160, y + z.abstand / 2);
        ctx.lineTo(160 + INNEN, y + z.abstand / 2);
        ctx.stroke();
        ctx.restore();
      }
      y += z.abstand;
      continue;
    }
    y += z.g * 1.22;
    ctx.fillStyle = z.kopf ? '#FFFFFF' : '#14283D';
    ctx.font = `${z.gewicht} ${z.g}px ${SCHRIFT}`;
    ctx.fillText(z.z, 160 + z.x, y - z.g * 0.25);
  }
  ctx.restore();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  const unten = OBEN + satz.hoehe;
  ctx.font = `400 42px ${SCHRIFT}`;
  ctx.fillText(angaben.mehr, B / 2, unten + 90, 1130);
  ctx.font = `700 46px ${SCHRIFT}`;
  ctx.fillText(angaben.kurzadresse, B / 2, unten + 150, 1130);

  try {
    return alsBlob(flaeche, 'image/png');
  } catch {
    return null;
  }
}

import type { KarteInhalt } from '../sprechhilfe-karte';

/** Dieselbe Gestaltung wie die festen Bilder aus scripts/generate-sprechhilfe-og.mjs, hier aus der eigenen Karte. */
const B = 1290;
const H = 2796;
const INNEN = 970;
const OBEN = 880;
const KASTEN_MAX = 1660;
const SCHRIFT = 'Inter, "Inter Variable", system-ui, sans-serif';

type Zeile = { z: string; g: number; gewicht: number; x: number } | { abstand: number; linie?: boolean };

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
    if (!zeile || passt(mit)) zeile = mit;
    else {
      zeilen.push(zeile);
      zeile = wort;
    }
  }
  if (zeile) zeilen.push(zeile);
  return zeilen;
}

function setze(ctx: CanvasRenderingContext2D, { inhalt: k, mitPerson }: SperrbildAngaben, skala: number): { zeilen: Zeile[]; hoehe: number } {
  const g = (n: number) => Math.round(n * skala);
  const block = (text: string, groesse: number, gewicht: number, punkt = false): Zeile[] => {
    const einzug = punkt ? g(44) : 0;
    ctx.font = `${gewicht} ${groesse}px ${SCHRIFT}`;
    return umbrechen(text, (z) => ctx.measureText(z).width <= INNEN - einzug).map((z, i) => ({ z: punkt && i === 0 ? `•  ${z}` : z, g: groesse, gewicht, x: punkt && i > 0 ? einzug : 0 }));
  };
  const zeilen: Zeile[] = [...block(k.titel, g(112), 800)];
  if (k.kurz) zeilen.push({ abstand: g(36) }, ...block(k.kurz, g(68), 600));
  if (k.schwer.length) zeilen.push({ abstand: g(56), linie: true }, ...block(k.schwerTitel, g(58), 700), ...block(k.schwer.join(' · '), g(56), 400));
  if (k.bitten.length) {
    zeilen.push({ abstand: g(56), linie: true }, ...block(k.bitte, g(64), 700));
    for (const b of k.bitten) zeilen.push({ abstand: g(16) }, ...block(b.text, g(60), 400, true));
  }
  if (k.dank) zeilen.push({ abstand: g(40) }, ...block(k.dank, g(54), 600));
  if (mitPerson && (k.name || k.anrufen)) {
    zeilen.push({ abstand: g(56), linie: true });
    if (k.name) zeilen.push(...block(k.name, g(60), 700));
    if (k.anrufen) zeilen.push(...block(k.anrufen, g(58), 600));
  }
  const hoehe = zeilen.reduce((summe, z) => summe + ('abstand' in z ? z.abstand : z.g * 1.22), 0) + 2 * 76 + 28;
  return { zeilen, hoehe };
}

export async function zeichneSperrbild(angaben: SperrbildAngaben): Promise<Blob | null> {
  const flaeche = document.createElement('canvas');
  flaeche.width = B;
  flaeche.height = H;
  const ctx = flaeche.getContext('2d');
  if (!ctx) return null;
  await Promise.all([400, 600, 700, 800].map((w) => document.fonts?.load(`${w} 60px Inter`))).catch(() => undefined);

  let skala = 1;
  let satz = setze(ctx, angaben, skala);
  while (satz.hoehe > KASTEN_MAX && skala > 0.5) {
    skala -= 0.03;
    satz = setze(ctx, angaben, skala);
  }

  ctx.fillStyle = '#07549A';
  ctx.fillRect(0, 0, B, H);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(80, OBEN, 1130, satz.hoehe);
  ctx.fillStyle = '#DCECF8';
  ctx.fillRect(80, OBEN, 1130, 28);

  ctx.textBaseline = 'alphabetic';
  let y = OBEN + 28 + 76;
  for (const z of satz.zeilen) {
    if ('abstand' in z) {
      if (z.linie) {
        ctx.fillStyle = '#D1D5DB';
        ctx.fillRect(160, y + z.abstand / 2 - 2, INNEN, 4);
      }
      y += z.abstand;
      continue;
    }
    y += z.g * 1.22;
    ctx.fillStyle = '#0F1419';
    ctx.font = `${z.gewicht} ${z.g}px ${SCHRIFT}`;
    ctx.fillText(z.z, 160 + z.x, y - z.g * 0.25);
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  const unten = OBEN + satz.hoehe;
  ctx.font = `400 42px ${SCHRIFT}`;
  ctx.fillText(angaben.mehr, B / 2, unten + 90, 1130);
  ctx.font = `700 46px ${SCHRIFT}`;
  ctx.fillText(angaben.kurzadresse, B / 2, unten + 150, 1130);

  return new Promise((fertig) => flaeche.toBlob(fertig, 'image/png'));
}

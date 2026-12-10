import type { KarteInhalt } from '../sprechhilfe-karte';

/** Dieselbe Gestaltung wie die festen Bilder aus scripts/generate-sprechhilfe-og.mjs, hier aus der eigenen Karte. */
const B = 1290;
const H = 2796;
const INNEN = 970;
const OBEN = 880;
const KASTEN_MAX = 1660;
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
    if (!zeile || passt(mit)) zeile = mit;
    else {
      zeilen.push(zeile);
      zeile = wort;
    }
  }
  if (zeile) zeilen.push(zeile);
  return zeilen;
}

function setze(ctx: CanvasRenderingContext2D, { inhalt: k, mitPerson }: SperrbildAngaben, skala: number): { zeilen: Zeile[]; kopfHoehe: number; hoehe: number } {
  const g = (n: number) => Math.round(n * skala);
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
  const kopfZeilen: Zeile[] = [...block(k.titel, g(104), 800, false, true)];
  if (k.kurz) kopfZeilen.push({ abstand: g(24) }, ...block(k.kurz, g(62), 600, false, true));
  const kopfHoehe = kopfZeilen.reduce((summe, z) => summe + ('abstand' in z ? z.abstand : z.g * 1.22), 0) + g(112);

  const koerperZeilen: Zeile[] = [];
  if (k.bitten.length) {
    koerperZeilen.push(...block(k.bitte, g(60), 700));
    for (const b of k.bitten) koerperZeilen.push({ abstand: g(16) }, ...block(b.text, g(58), 500, true));
  }
  if (k.schwer.length) {
    if (koerperZeilen.length) koerperZeilen.push({ abstand: g(52), linie: true });
    koerperZeilen.push(...block(k.schwerTitel, g(54), 700), ...block(k.schwer.join(' · '), g(52), 400));
  }
  if (k.dank) koerperZeilen.push({ abstand: g(36) }, ...block(k.dank, g(52), 600));
  if (mitPerson && (k.name || k.anrufen)) {
    koerperZeilen.push({ abstand: g(52), linie: true });
    if (k.name) koerperZeilen.push(...block(k.name, g(58), 700));
    if (k.anrufen) koerperZeilen.push(...block(k.anrufen, g(56), 600));
  }
  const koerperHoehe = koerperZeilen.reduce((summe, z) => summe + ('abstand' in z ? z.abstand : z.g * 1.22), 0) + g(116);
  return { zeilen: [...kopfZeilen, { abstand: g(64) }, ...koerperZeilen], kopfHoehe, hoehe: kopfHoehe + koerperHoehe };
}

export async function zeichneSperrbild(angaben: SperrbildAngaben): Promise<Blob | null> {
  const flaeche = document.createElement('canvas');
  flaeche.width = B;
  flaeche.height = H;
  const ctx = flaeche.getContext('2d');
  if (!ctx) return null;
  await Promise.all([400, 500, 600, 700, 800].map((w) => document.fonts?.load(`${w} 60px Inter`))).catch(() => undefined);

  let skala = 1;
  let satz = setze(ctx, angaben, skala);
  while (satz.hoehe > KASTEN_MAX && skala > 0.5) {
    skala -= 0.03;
    satz = setze(ctx, angaben, skala);
  }

  ctx.fillStyle = '#063C70';
  ctx.fillRect(0, 0, B, H);

  ctx.save();
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(80, OBEN, 1130, satz.hoehe, 48);
  else ctx.rect(80, OBEN, 1130, satz.hoehe);
  ctx.clip();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(80, OBEN, 1130, satz.hoehe);

  const grad = ctx.createLinearGradient(80, OBEN, 1210, OBEN + satz.kopfHoehe);
  grad.addColorStop(0, '#07549A');
  grad.addColorStop(1, '#063C70');
  ctx.fillStyle = grad;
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

  return new Promise((fertig) => flaeche.toBlob(fertig, 'image/png'));
}

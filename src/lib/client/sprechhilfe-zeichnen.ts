import { STORAGE_KEYS } from '../constants';
import { trackUmami } from '../umami-track';
import { haptik } from './haptik';
import { halteWachSolangeOffen } from './sprechhilfe-wakelock';

/** Zeichenfläche im Vollbild: Papier und Stift für beide Gesprächspartner. Die Striche bleiben nur bis zum Schließen des Tabs. */
type Punkt = { x: number; y: number };

export function zeichenflaeche(root: HTMLElement, signal: AbortSignal): void {
  const auf = root.querySelector<HTMLElement>('[data-sh-zeichnen-auf]');
  const dialog = root.querySelector<HTMLDialogElement>('[data-sh-zeichnen]');
  const leinwand = root.querySelector<HTMLCanvasElement>('[data-sh-leinwand]');
  const ctx = leinwand?.getContext?.('2d');
  if (!auf || !dialog || !leinwand || !ctx) return;

  let striche: Punkt[][] = [];
  let geleert: Punkt[][] = [];
  try {
    const gemerkt: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ZEICHNUNG) ?? '[]');
    if (Array.isArray(gemerkt)) striche = gemerkt.filter((s): s is Punkt[] => Array.isArray(s) && s.length > 0);
  } catch {
    /* ohne Sitzungsspeicher beginnt die Fläche leer */
  }
  const merke = () => {
    try {
      sessionStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ZEICHNUNG, JSON.stringify(striche));
    } catch {
      /* voll oder gesperrt: die Zeichnung bleibt nur auf dieser Seite */
    }
  };
  let aktuell: Punkt[] | null = null;
  // Nur ein Finger zeichnet: Eine aufliegende zweite Hand zöge sonst Striche quer über das Bild.
  let finger: number | null = null;
  let breite = 0;
  let hoehe = 0;

  const linie = (a: Punkt, b: Punkt) => {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  };

  const neuZeichnen = () => {
    ctx.clearRect(0, 0, breite, hoehe);
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0f1419';
    for (const strich of striche) {
      if (strich.length === 1) linie(strich[0], { x: strich[0].x + 0.1, y: strich[0].y });
      for (let i = 1; i < strich.length; i++) linie(strich[i - 1], strich[i]);
    }
  };

  const anpassen = () => {
    const r = leinwand.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    breite = r.width;
    hoehe = r.height;
    leinwand.width = Math.max(1, Math.round(r.width * dpr));
    leinwand.height = Math.max(1, Math.round(r.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    neuZeichnen();
  };

  const punkt = (e: PointerEvent): Punkt => {
    const r = leinwand.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const oeffneZeichnen = () => {
    haptik('leicht');
    dialog.showModal();
    requestAnimationFrame(anpassen);
    trackUmami('sprechhilfe-zeichnen');
  };
  halteWachSolangeOffen(dialog, signal);

  auf.addEventListener('click', oeffneZeichnen, { signal });
  if (location.hash === '#zeichnen') {
    history.replaceState(null, '', location.pathname + location.search);
    oeffneZeichnen();
  }
  window.addEventListener('resize', () => dialog.open && anpassen(), { signal });

  leinwand.addEventListener(
    'pointerdown',
    (e) => {
      if (finger !== null) return;
      finger = e.pointerId;
      leinwand.setPointerCapture?.(e.pointerId);
      aktuell = [punkt(e)];
      striche.push(aktuell);
      neuZeichnen();
    },
    { signal },
  );
  leinwand.addEventListener(
    'pointermove',
    (e) => {
      if (!aktuell || e.pointerId !== finger) return;
      const p = punkt(e);
      linie(aktuell[aktuell.length - 1], p);
      aktuell.push(p);
    },
    { signal },
  );
  const ende = (e?: PointerEvent) => {
    if (finger === null || (e && e.pointerId !== finger)) return;
    finger = null;
    aktuell = null;
    merke();
  };
  // Ohne „lostpointercapture“ und Schließen bliebe ein Finger hängen, dessen Ende das System verschluckt; danach zeichnete nichts mehr.
  for (const art of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) leinwand.addEventListener(art, ende, { signal });
  dialog.addEventListener('close', () => ende(), { signal });

  dialog.addEventListener(
    'click',
    (e) => {
      const ziel = e.target as HTMLElement;
      if (ziel.closest('[data-sh-strich-zurueck]')) {
        if (striche.length) striche.pop();
        else striche = geleert;
        geleert = [];
        merke();
        neuZeichnen();
      } else if (ziel.closest('[data-sh-strich-leeren]')) {
        if (striche.length) geleert = striche;
        striche = [];
        merke();
        neuZeichnen();
      } else if (ziel.closest('[data-sh-zeichnen-zu]')) {
        dialog.close();
      }
    },
    { signal },
  );
}

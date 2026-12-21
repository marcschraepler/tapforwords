import { STORAGE_KEYS } from '../constants';
import { beginneStrich, bildeAb, insBlatt, istLeer, kannRueckgaengig, ladeZeichnung, leere, neueZeichnung, rueckgaengig, setzeStrichFort, speicherbar, voll, type Abbildung, type Strich, type Zeichnung } from '../sprechhilfe-zeichnung';
import { haptik } from './haptik';
import { sageAn } from './sprechhilfe-ansage';
import { entferne, lies, schreibe } from './sprechhilfe-speicher';

/**
 * Drawing surface: draw immediately with finger, pen or mouse. Own Pointer Events instead of a library
 * (comparison in docs/ios-hig-audit-and-design-system.md, section “Zeichnen”): fixed line width, round ends,
 * only slightly smoothed, so that dots, short strokes and shaky lines stay as they were drawn.
 *
 * The draft stays only on this device (localStorage) until “Leeren”, not in the data backup, not in analytics.
 */
export function zeichenflaeche(root: HTMLElement, signal: AbortSignal): void {
  const flaeche = root.querySelector<HTMLCanvasElement>('[data-sh-zeichenflaeche]');
  const rahmen = flaeche?.parentElement;
  const zurueckKnopf = root.querySelector<HTMLButtonElement>('[data-sh-zeichnen-zurueck]');
  const leerenKnopf = root.querySelector<HTMLButtonElement>('[data-sh-zeichnen-leeren]');
  const ctx = flaeche?.getContext('2d');
  if (!flaeche || !rahmen || !zurueckKnopf || !leerenKnopf || !ctx) return;

  let z: Zeichnung | null = ladeZeichnung(lies(STORAGE_KEYS.SPRECHHILFE_ZEICHNUNG));
  let breite = 0;
  let hoehe = 0;
  let abbildung: Abbildung = { massstab: 1, x: 0, y: 0 };
  let aktiv: number | null = null;
  let geaendert = false;

  const farbe = (name: string, ersatz: string) => getComputedStyle(rahmen).getPropertyValue(name).trim() || ersatz;

  const pfad = (s: Strich) => {
    const p = new Path2D();
    const [x0, y0] = s[0];
    p.moveTo(x0, y0);
    // A single point needs a tiny stretch, otherwise the browser paints nothing with round ends.
    if (s.length === 1) p.lineTo(x0 + 0.01, y0);
    for (let i = 1; i < s.length - 1; i++) {
      const [x, y] = s[i];
      const [nx, ny] = s[i + 1];
      p.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    }
    if (s.length > 1) p.lineTo(...s.at(-1)!);
    return p;
  };

  const male = () => {
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, flaeche.width, flaeche.height);
    if (!z) return;
    ctx.setTransform(dpr * abbildung.massstab, 0, 0, dpr * abbildung.massstab, dpr * abbildung.x, dpr * abbildung.y);
    ctx.strokeStyle = farbe('--sh-tinte', '#14283d');
    ctx.lineWidth = z.breite;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of z.striche) ctx.stroke(pfad(s));
  };

  const knoepfe = () => {
    zurueckKnopf.setAttribute('aria-disabled', String(!z || !kannRueckgaengig(z)));
    leerenKnopf.setAttribute('aria-disabled', String(!z || istLeer(z)));
  };

  const merke = () => {
    if (!geaendert) return;
    geaendert = false;
    if (!z || (istLeer(z) && !kannRueckgaengig(z))) entferne(STORAGE_KEYS.SPRECHHILFE_ZEICHNUNG);
    else schreibe(STORAGE_KEYS.SPRECHHILFE_ZEICHNUNG, speicherbar(z));
  };

  const passeAn = () => {
    const r = flaeche.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    breite = r.width;
    hoehe = r.height;
    flaeche.width = Math.round(breite * dpr);
    flaeche.height = Math.round(hoehe * dpr);
    // Refit only on a new size: while drawing, the picture must not move under the finger.
    if (z) abbildung = bildeAb(z, breite, hoehe);
    male();
  };

  const punkt = (e: PointerEvent) => {
    const r = flaeche.getBoundingClientRect();
    return insBlatt(abbildung, e.clientX - r.left, e.clientY - r.top);
  };

  flaeche.addEventListener(
    'pointerdown',
    (e) => {
      // A second finger does not draw and does not zoom: the surface belongs to the first.
      if (aktiv !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      if (!z || (istLeer(z) && !kannRueckgaengig(z))) {
        z = neueZeichnung(breite, hoehe);
        abbildung = bildeAb(z, breite, hoehe);
      }
      if (voll(z)) return;
      aktiv = e.pointerId;
      flaeche.setPointerCapture?.(e.pointerId);
      beginneStrich(z, punkt(e));
      geaendert = true;
      male();
    },
    { signal },
  );
  flaeche.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerId !== aktiv || !z) return;
      let neu = false;
      for (const k of e.getCoalescedEvents?.() ?? [e]) neu = setzeStrichFort(z, punkt(k)) || neu;
      if (neu) male();
    },
    { signal },
  );
  const beende = (e: PointerEvent) => {
    if (e.pointerId !== aktiv) return;
    aktiv = null;
    knoepfe();
    merke();
  };
  flaeche.addEventListener('pointerup', beende, { signal });
  flaeche.addEventListener('pointercancel', beende, { signal });
  // Otherwise iOS Safari scrolls at the edges despite `touch-action`, and a double tap zooms.
  flaeche.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false, signal });

  zurueckKnopf.addEventListener(
    'click',
    () => {
      if (!z || !kannRueckgaengig(z)) return;
      const was = rueckgaengig(z);
      haptik('leicht');
      geaendert = true;
      male();
      knoepfe();
      merke();
      if (was === 'leeren') sageAn(zurueckKnopf.dataset.shWieder ?? '');
    },
    { signal },
  );
  leerenKnopf.addEventListener(
    'click',
    () => {
      if (!z || !leere(z)) return;
      haptik('leicht');
      geaendert = true;
      male();
      knoepfe();
      merke();
      sageAn(leerenKnopf.dataset.shGeleert ?? '');
    },
    { signal },
  );

  const groesse = new ResizeObserver(passeAn);
  groesse.observe(flaeche);
  // Light/dark changes the ink; without repainting the old colour would remain.
  const farbwechsel = new MutationObserver(male);
  farbwechsel.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', merke, { signal });
  window.addEventListener('pagehide', merke, { signal });
  signal.addEventListener('abort', () => {
    farbwechsel.disconnect();
    groesse.disconnect();
    merke();
  });

  passeAn();
  knoepfe();
}

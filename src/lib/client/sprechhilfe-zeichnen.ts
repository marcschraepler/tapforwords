import { STORAGE_KEYS } from '../constants';
import { beginneStrich, bildeAb, insBlatt, istLeer, kannRueckgaengig, ladeZeichnung, leere, neueZeichnung, rueckgaengig, setzeStrichFort, speicherbar, voll, type Abbildung, type Strich, type Zeichnung } from '../sprechhilfe-zeichnung';
import { haptik } from './haptik';
import { sageAn } from './sprechhilfe-ansage';
import { entferne, lies, schreibe } from './sprechhilfe-speicher';

/**
 * Zeichenfläche: sofort mit dem Finger, Stift oder der Maus zeichnen. Eigene Pointer Events statt einer Bibliothek
 * (Vergleich in docs/ios-hig-audit-and-design-system.md, Abschnitt „Zeichnen“): feste Linienbreite, runde Enden,
 * nur leicht geglättet, damit Punkte, kurze Striche und zittrige Linien so bleiben, wie sie gezeichnet wurden.
 *
 * Der Entwurf bleibt nur auf diesem Gerät (localStorage) bis „Leeren“, nicht in der Datensicherung, nicht in der Statistik.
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
    // Ein einzelner Punkt braucht eine winzige Strecke, sonst malt der Browser mit runden Enden nichts.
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
    // Nur bei neuer Größe neu einpassen: Während des Zeichnens darf das Bild nicht unter dem Finger wandern.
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
      // Ein zweiter Finger zeichnet nicht und zoomt nicht: Die Fläche gehört dem ersten.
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
  // iOS Safari scrollt sonst trotz `touch-action` an den Rändern, und ein Doppeltipp zoomt.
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
  // Hell/dunkel wechselt die Tinte; ohne neues Malen bliebe die alte Farbe stehen.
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

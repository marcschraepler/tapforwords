import { haptik } from './haptics';

const HALTEN_MS = 200;
/** This far a finger may tremble while holding; more counts as scrolling. */
const RUHE = 10;
const MAUSWEG = 6;
/** Released beside the tile still counts as the next one. */
const FANG = 24;
const RAND = 56;

interface Wirkung {
  signal: AbortSignal;
  behaelter: HTMLElement;
  auswahl: string;
  /** Visible strip between the fixed bars; at its edges the view scrolls along. */
  streifen: () => { oben: number; unten: number };
  beiAblage: (von: HTMLElement, auf: HTMLElement, rect: DOMRect) => void;
  /** Long hold without movement: Android then reports no click, slow tapping should still count. */
  beiTipp: (el: HTMLElement) => void;
}

function scroller(el: HTMLElement): Element {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement)
    if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight) return p;
  return document.scrollingElement ?? document.documentElement;
}

/** Dragging with finger, pen or mouse. Knows only elements, no tiles. */
export function ziehen(w: Wirkung): { abbrechen: () => boolean } {
  const { signal, behaelter } = w;
  let von: HTMLElement | null = null;
  let zeiger = -1;
  let maus = false;
  let start = { x: 0, y: 0 };
  let jetzt = { x: 0, y: 0 };
  let uhr: ReturnType<typeof setTimeout> | undefined;
  let schatten: HTMLElement | null = null;
  let griff = { x: 0, y: 0 };
  let bewegt = false;
  let ziel: HTMLElement | null = null;
  let bild = 0;
  let schluckeKlick = false;

  const findeZiel = (): HTMLElement | null => {
    const { oben, unten } = w.streifen();
    if (jetzt.y < oben || jetzt.y > unten) return null;
    let nah: HTMLElement | null = null;
    let weite = FANG;
    for (const el of behaelter.querySelectorAll<HTMLElement>(w.auswahl)) {
      const r = el.getBoundingClientRect();
      const d = Math.hypot(Math.max(r.left - jetzt.x, 0, jetzt.x - r.right), Math.max(r.top - jetzt.y, 0, jetzt.y - r.bottom));
      if (d === 0) return el === von ? null : el;
      if (d < weite && el !== von) [nah, weite] = [el, d];
    }
    return nah;
  };
  const setzeZiel = (neu: HTMLElement | null) => {
    if (neu === ziel) return;
    ziel?.removeAttribute('data-sh-ziel');
    neu?.setAttribute('data-sh-ziel', '');
    if (neu) haptik('leicht');
    ziel = neu;
  };
  const folge = () => {
    if (!schatten) return;
    schatten.style.left = `${jetzt.x - griff.x}px`;
    schatten.style.top = `${jetzt.y - griff.y}px`;
    if (bewegt) setzeZiel(findeZiel());
  };
  const scrolle = () => {
    if (!schatten) return;
    const { oben, unten } = w.streifen();
    const tiefe = jetzt.y < oben + RAND ? jetzt.y - oben - RAND : jetzt.y > unten - RAND ? jetzt.y - unten + RAND : 0;
    if (tiefe && bewegt) {
      const s = scroller(behaelter);
      const vorher = s.scrollTop;
      s.scrollTop += Math.max(-10, Math.min(10, tiefe / 5));
      if (s.scrollTop !== vorher) folge();
    }
    bild = requestAnimationFrame(scrolle);
  };

  const hebeAn = () => {
    if (!von) return;
    const r = von.getBoundingClientRect();
    griff = { x: start.x - r.left, y: start.y - r.top };
    schatten = von.cloneNode(true) as HTMLElement;
    schatten.classList.add('sh-anordnen-schatten');
    schatten.setAttribute('aria-hidden', 'true');
    schatten.tabIndex = -1;
    schatten.style.width = `${r.width}px`;
    schatten.style.height = `${r.height}px`;
    von.setAttribute('data-sh-gezogen', '');
    (behaelter.closest('[data-sprechhilfe]') ?? document.body).append(schatten);
    haptik('mittel');
    folge();
    bild = requestAnimationFrame(scrolle);
  };
  const raeumeAuf = () => {
    clearTimeout(uhr);
    cancelAnimationFrame(bild);
    setzeZiel(null);
    von?.removeAttribute('data-sh-gezogen');
    schatten?.remove();
    schatten = von = null;
    zeiger = -1;
    bewegt = false;
  };
  const abbrechen = () => {
    const lief = schatten !== null;
    if (lief) schluckeKlick = true;
    raeumeAuf();
    return lief;
  };

  behaelter.addEventListener(
    'pointerdown',
    (e) => {
      if (zeiger !== -1) return void abbrechen();
      schluckeKlick = false;
      const el = (e.target as HTMLElement).closest<HTMLElement>(w.auswahl);
      if (!el || e.button !== 0) return;
      von = el;
      zeiger = e.pointerId;
      maus = e.pointerType === 'mouse';
      start = jetzt = { x: e.clientX, y: e.clientY };
      if (!maus) uhr = setTimeout(hebeAn, HALTEN_MS);
    },
    { signal },
  );
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerId !== zeiger) return;
      jetzt = { x: e.clientX, y: e.clientY };
      const weg = Math.hypot(jetzt.x - start.x, jetzt.y - start.y);
      if (!schatten) {
        if (maus && weg > MAUSWEG) hebeAn();
        else if (!maus && weg > RUHE) return raeumeAuf();
      }
      if (weg > (maus ? MAUSWEG : RUHE)) bewegt = true;
      folge();
    },
    { signal },
  );
  window.addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerId !== zeiger) return;
      if (!schatten || !von) return raeumeAuf();
      const [quelle, ablage, rect, gezogen] = [von, ziel, schatten.getBoundingClientRect(), bewegt];
      schluckeKlick = true;
      raeumeAuf();
      if (!gezogen) w.beiTipp(quelle);
      else if (ablage) w.beiAblage(quelle, ablage, rect);
    },
    { signal },
  );
  window.addEventListener('pointercancel', (e) => e.pointerId === zeiger && abbrechen(), { signal });
  window.addEventListener('blur', () => abbrechen(), { signal });
  // Not passive and in place before the touch: only this way can scrolling still be stopped after holding.
  behaelter.addEventListener('touchmove', (e) => schatten && e.cancelable && e.preventDefault(), { passive: false, signal });
  behaelter.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  behaelter.addEventListener('dragstart', (e) => e.preventDefault(), { signal });
  behaelter.addEventListener(
    'click',
    (e) => {
      if (!schluckeKlick) return;
      schluckeKlick = false;
      e.preventDefault();
      e.stopPropagation();
    },
    { capture: true, signal },
  );
  signal.addEventListener('abort', raeumeAuf);
  return { abbrechen };
}

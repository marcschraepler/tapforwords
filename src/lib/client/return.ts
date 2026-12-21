import { STORAGE_KEYS } from '../constants';

interface Merker {
  blatt: number;
  ziel: string;
  zurueck?: boolean;
  /** Opened with finger or mouse: the restored focus stays without a ring. */
  still?: boolean;
}

const MAX_PFADE = 20;
/** How long the focus waits for a tile that only moves to its page once the photos arrive from the database. */
const FOKUS_FRIST = 3000;

function lade(): Record<string, Merker> {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEYS.SPRECHHILFE_RUECKKEHR) ?? '{}') as Record<string, Merker>;
  } catch {
    return {};
  }
}

function speichere(alles: Record<string, Merker>): void {
  try {
    sessionStorage.setItem(STORAGE_KEYS.SPRECHHILFE_RUECKKEHR, JSON.stringify(Object.fromEntries(Object.entries(alles).slice(-MAX_PFADE))));
  } catch {
    /* without storage the page starts at the beginning */
  }
}

/** „Zurück“ leads to the old spot on the board; a new visit starts on page 1. */
function kamZurueck(merker: Merker): boolean {
  const art = (performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
  return merker.zurueck === true || art === 'back_forward';
}

/** „Zurück“ sometimes leads not to the link but to the previous page (`zurueckAuch`), e.g. from the card form to the board. */
function zielVon(zurueck: HTMLAnchorElement): string {
  try {
    const auch = JSON.parse(zurueck.dataset.shZurueckAuch ?? '[]') as string[];
    const vorher = sessionStorage.getItem('sh-seite-vorher');
    if (vorher && auch.includes(vorher)) return vorher;
  } catch {
    /* without session storage the link applies */
  }
  return zurueck.pathname;
}

const LINKS = 'a.sh-ordner, a.sh-weg-link';
/** „Meine Kacheln“ in the settings opens the board like „Zurück“: on the page that was open before. */
const ZUR_TAFEL = 'a[href$="#kacheln-anordnen"]';

export function rueckkehr(root: HTMLElement, signal: AbortSignal): { blatt: number; fokus: () => void } {
  const pfad = location.pathname;
  const alles = lade();
  const merker = alles[pfad];
  const zurueckHier = merker && kamZurueck(merker);
  if (merker?.zurueck) {
    delete merker.zurueck;
    speichere(alles);
  }
  /** What was tapped during this visit; an older visit of the same page does not count. */
  let angetippt = '';
  let still = false;
  const merke = (ziel: string) => {
    const stand = lade();
    const raster = root.querySelector<HTMLElement>('[data-sh-kacheln][data-sh-seitennr]');
    delete stand[pfad];
    stand[pfad] = { blatt: Number(raster?.dataset.shSeitennr ?? 0), ziel, ...(still && { still }) };
    speichere(stand);
  };

  const fokus = () => {
    const { ziel, still: ohneRahmen } = lade()[pfad] ?? {};
    if (!ziel) return;
    const versuche = () => {
      const link = [...root.querySelectorAll<HTMLAnchorElement>(LINKS)].find((a) => a.getAttribute('href') === ziel);
      if (!link || link.closest('[data-sh-aus], [hidden]')) return false;
      if (ohneRahmen) {
        // Only the ring of this one focus: as soon as a key is pressed it is back.
        link.setAttribute('data-sh-fokus-still', '');
        const zeige = () => link.removeAttribute('data-sh-fokus-still');
        link.addEventListener('blur', zeige, { once: true, signal });
        root.ownerDocument.addEventListener('keydown', zeige, { once: true, capture: true, signal });
      }
      link.focus();
      link.scrollIntoView?.({ block: 'nearest' });
      return true;
    };
    if (versuche()) return;
    const waechter = new MutationObserver(() => versuche() && ende());
    const frist = setTimeout(() => ende(), FOKUS_FRIST);
    const ab = new AbortController();
    function ende() {
      waechter.disconnect();
      clearTimeout(frist);
      ab.abort();
    }
    waechter.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-sh-aus', 'hidden'] });
    // Whoever is already typing or paging keeps their focus.
    for (const art of ['pointerdown', 'keydown'] as const) root.addEventListener(art, ende, { signal: ab.signal });
    signal.addEventListener('abort', ende, { signal: ab.signal });
  };

  root.addEventListener(
    'click',
    (e) => {
      const ziel = e.target as HTMLElement;
      const link = ziel.closest<HTMLAnchorElement>(LINKS);
      if (link && !link.matches(ZUR_TAFEL)) {
        angetippt = link.getAttribute('href')!;
        still = e.detail > 0;
        merke(angetippt);
        return;
      }
      // Settings, Schreiben and card editing: remember the board page so that „Zurück“ returns to it.
      if (ziel.closest('a.sh-aktion, a.sh-gross-bearbeiten, a[data-sh-einstellungen-link]') && root.querySelector('[data-sh-kacheln][data-sh-seitennr]')) merke(angetippt);
      const zurueck = ziel.closest<HTMLAnchorElement>(`[data-sh-zurueck], ${ZUR_TAFEL}`);
      const stand = lade();
      const ort = zurueck && zielVon(zurueck);
      if (ort && stand[ort]) {
        stand[ort].zurueck = true;
        speichere(stand);
      }
    },
    { capture: true, signal },
  );
  // When leaving via a link or the browser, record the current page, otherwise „Zurück“ would restore the state of an earlier visit.
  window.addEventListener('pagehide', () => merke(angetippt), { signal });
  // From the bfcache the script does not run again: still consume the „Zurück“ marker,
  // otherwise the next visit via the board would also open the old page.
  window.addEventListener(
    'pageshow',
    (e) => {
      if (!e.persisted) return;
      const stand = lade();
      if (stand[pfad]?.zurueck) {
        delete stand[pfad].zurueck;
        speichere(stand);
      }
      fokus();
    },
    { signal },
  );

  if (zurueckHier) return { blatt: merker.blatt, fokus };
  return { blatt: 0, fokus: () => undefined };
}

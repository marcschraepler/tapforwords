import { STORAGE_KEYS } from '../constants';

interface Merker {
  blatt: number;
  ziel: string;
  zurueck?: boolean;
  reiter?: boolean;
}

const MAX_PFADE = 20;
/** So lange wartet der Fokus auf eine Kachel, die erst mit den Fotos aus der Datenbank auf ihre Seite rückt. */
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
    /* ohne Speicher beginnt die Seite vorn */
  }
}

/** „Zurück“ und der Wechsel über die Reiterleiste führen an die alte Stelle; ein neuer Aufruf beginnt auf Seite 1. */
function kamZurueck(merker: Merker): boolean {
  const art = (performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
  return merker.zurueck === true || art === 'back_forward';
}

const LINKS = 'a.sh-ordner, a.sh-weg-link';

export function rueckkehr(root: HTMLElement, signal: AbortSignal): { blatt: number; fokus: () => void } {
  const pfad = location.pathname;
  const alles = lade();
  const merker = alles[pfad];
  const zurueckHier = merker && kamZurueck(merker);
  const reiterHier = merker?.reiter === true;
  if (merker?.zurueck || merker?.reiter) {
    delete merker.zurueck;
    delete merker.reiter;
    speichere(alles);
  }
  /** Was in diesem Besuch angetippt wurde; ein älterer Besuch derselben Seite zählt nicht. */
  let angetippt = '';
  const merke = (ziel: string) => {
    const stand = lade();
    const raster = root.querySelector<HTMLElement>('[data-sh-kacheln][data-sh-seitennr]');
    delete stand[pfad];
    stand[pfad] = { blatt: Number(raster?.dataset.shSeitennr ?? 0), ziel };
    speichere(stand);
  };

  const fokus = () => {
    const ziel = lade()[pfad]?.ziel;
    if (!ziel) return;
    const versuche = () => {
      const link = [...root.querySelectorAll<HTMLAnchorElement>(LINKS)].find((a) => a.getAttribute('href') === ziel);
      if (!link || link.closest('[data-sh-aus], [hidden]')) return false;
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
    // Wer schon selbst tippt oder blättert, behält seinen Fokus.
    for (const art of ['pointerdown', 'keydown'] as const) root.addEventListener(art, ende, { signal: ab.signal });
    signal.addEventListener('abort', ende, { signal: ab.signal });
  };

  root.addEventListener(
    'click',
    (e) => {
      const ziel = e.target as HTMLElement;
      const link = ziel.closest<HTMLAnchorElement>(LINKS);
      if (link) {
        angetippt = link.getAttribute('href')!;
        merke(angetippt);
        return;
      }
      const reiter = ziel.closest<HTMLAnchorElement>('a.sh-reiter-link');
      if (reiter) {
        if (reiter.pathname === pfad) return;
        if (root.querySelector('[data-sh-kacheln][data-sh-seitennr]')) merke(angetippt);
        const reiterStand = lade();
        if (reiterStand[reiter.pathname]) {
          reiterStand[reiter.pathname].reiter = true;
          speichere(reiterStand);
        }
        return;
      }
      const zurueck = ziel.closest<HTMLAnchorElement>('[data-sh-zurueck]');
      const stand = lade();
      if (zurueck && stand[zurueck.pathname]) {
        stand[zurueck.pathname].zurueck = true;
        speichere(stand);
      }
    },
    { capture: true, signal },
  );
  // Beim Verlassen über Reiter oder Browser die aktuelle Seite festhalten, sonst stellte „Zurück“ den Stand eines früheren Besuchs her.
  window.addEventListener('pagehide', () => merke(angetippt), { signal });
  // Aus dem bfcache läuft das Skript nicht neu: den „Zurück“-Vermerk trotzdem verbrauchen,
  // sonst öffnete auch der nächste Aufruf über „Start“ die alte Seite.
  window.addEventListener(
    'pageshow',
    (e) => {
      if (!e.persisted) return;
      const stand = lade();
      if (stand[pfad]?.zurueck || stand[pfad]?.reiter) {
        delete stand[pfad].zurueck;
        delete stand[pfad].reiter;
        speichere(stand);
      }
      fokus();
    },
    { signal },
  );

  if (zurueckHier) return { blatt: merker.blatt, fokus };
  return { blatt: reiterHier ? merker.blatt : 0, fokus: () => undefined };
}

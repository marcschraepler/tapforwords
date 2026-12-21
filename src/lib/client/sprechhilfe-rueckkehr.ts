import { STORAGE_KEYS } from '../constants';

interface Merker {
  blatt: number;
  ziel: string;
  zurueck?: boolean;
  /** Mit dem Finger oder der Maus geöffnet: Der wiederhergestellte Fokus bleibt ohne Rahmen. */
  still?: boolean;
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

/** „Zurück“ führt an die alte Stelle der Tafel; ein neuer Aufruf beginnt auf Seite 1. */
function kamZurueck(merker: Merker): boolean {
  const art = (performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
  return merker.zurueck === true || art === 'back_forward';
}

/** „Zurück“ führt manchmal nicht zum Link, sondern zur vorigen Seite (`zurueckAuch`), etwa vom Kartenformular zur Tafel. */
function zielVon(zurueck: HTMLAnchorElement): string {
  try {
    const auch = JSON.parse(zurueck.dataset.shZurueckAuch ?? '[]') as string[];
    const vorher = sessionStorage.getItem('sh-seite-vorher');
    if (vorher && auch.includes(vorher)) return vorher;
  } catch {
    /* ohne Sitzungsspeicher gilt der Link */
  }
  return zurueck.pathname;
}

const LINKS = 'a.sh-ordner, a.sh-weg-link';
/** „Meine Kacheln“ in den Einstellungen öffnet die Tafel wie „Zurück“: auf der Seite, die vorher offen war. */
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
  /** Was in diesem Besuch angetippt wurde; ein älterer Besuch derselben Seite zählt nicht. */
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
        // Nur der Rahmen dieses einen Fokus: Sobald eine Taste fällt, ist er wieder da.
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
    // Wer schon selbst tippt oder blättert, behält seinen Fokus.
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
      // Einstellungen, Schreiben und Karte bearbeiten: Die Seite der Tafel merken, damit „Zurück“ dorthin zurückführt.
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
  // Beim Verlassen über einen Link oder den Browser die aktuelle Seite festhalten, sonst stellte „Zurück“ den Stand eines früheren Besuchs her.
  window.addEventListener('pagehide', () => merke(angetippt), { signal });
  // Aus dem bfcache läuft das Skript nicht neu: den „Zurück“-Vermerk trotzdem verbrauchen,
  // sonst öffnete auch der nächste Aufruf über die Tafel die alte Seite.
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

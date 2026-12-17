/**
 * Manuelles Aktualisieren der installierten App, versteckt hinter langem Drücken auf die Version.
 * Das Laden selbst übernimmt der Offline-Worker (`sprechhilfe-worker.ts`); Eigenes bleibt unberührt.
 */
const DRUCKDAUER = 600;
/** So weit darf der Finger beim Halten wandern, ohne dass es als Wischen gilt. */
const SPIELRAUM = 10;

type Stand = 'neu' | 'aktuell';

class Offline extends Error {}

function innerhalb<T>(ms: number, versprechen: Promise<T>): Promise<T> {
  return new Promise((fertig, fehler) => {
    const uhr = setTimeout(() => fehler(new Error('Zeit abgelaufen')), ms);
    versprechen.then(fertig, fehler).finally(() => clearTimeout(uhr));
  });
}

const aktiviert = (worker: ServiceWorker) =>
  new Promise<void>((fertig, fehler) => {
    const pruefe = () => {
      if (worker.state === 'activated') fertig();
      if (worker.state === 'redundant') fehler(new Error('Installation gescheitert'));
    };
    worker.addEventListener('statechange', pruefe);
    pruefe();
  });

const frage = (worker: ServiceWorker, erzwingen: boolean) =>
  new Promise<string>((fertig) => {
    const kanal = new MessageChannel();
    kanal.port1.onmessage = (e: MessageEvent<{ stand: string }>) => {
      kanal.port1.close();
      fertig(e.data.stand);
    };
    worker.postMessage({ typ: 'auffrischen', erzwingen }, [kanal.port2]);
  });

export async function holeNeuesteVersion(geladen: string, basis: string): Promise<Stand> {
  let neuester: string;
  try {
    const antwort = await fetch('/build.json', { cache: 'no-store', signal: AbortSignal.timeout(10_000) });
    if (!antwort.ok) throw new Error(String(antwort.status));
    neuester = ((await antwort.json()) as { build: string }).build;
  } catch {
    throw new Offline();
  }
  const stand: Stand = neuester === geladen ? 'aktuell' : 'neu';

  const registrierung = await navigator.serviceWorker?.getRegistration(basis);
  if (!registrierung) return stand;
  const vorher = registrierung.active;
  await innerhalb(30_000, registrierung.update());
  // Der Worker aktiviert sich selbst (skipWaiting), auch wenn er gerade noch wartet.
  const kommend = registrierung.installing ?? registrierung.waiting;
  if (kommend) await innerhalb(90_000, aktiviert(kommend));
  const aktiv = registrierung.active;
  if (!aktiv) throw new Error('Kein Worker');
  const gewechselt = aktiv !== vorher;
  const antwort = await innerhalb(90_000, frage(aktiv, gewechselt));
  if (antwort === 'fehler') throw new Error('Auffrischen gescheitert');
  return gewechselt || antwort === 'neu' ? 'neu' : stand;
}

export function versteckteAktualisierung(dialog: HTMLDialogElement, signal: AbortSignal, neuLaden: () => void = () => location.reload()): void {
  const version = document.querySelector<HTMLElement>('[data-sh-version]');
  const laden = dialog.querySelector<HTMLButtonElement>('[data-sh-update-laden]');
  const meldung = dialog.querySelector<HTMLElement>('[data-sh-update-meldung]');
  if (!version || !laden || !meldung) return;
  const { build = '', basis = '/', laeuft = '', aktuell = '', offline = '', fehler = '' } = dialog.dataset;
  let arbeitet = false;
  // Jedes Öffnen zählt neu: Nach „Abbrechen“ lädt auch ein noch laufender Vorgang nicht neu.
  let durchgang = 0;

  const oeffne = () => {
    meldung.textContent = arbeitet ? laeuft : '';
    dialog.showModal();
  };
  let uhr: ReturnType<typeof setTimeout> | undefined;
  let start = { x: 0, y: 0 };
  const abbrechen = () => clearTimeout(uhr);
  version.addEventListener(
    'pointerdown',
    (e) => {
      abbrechen();
      if (!e.isPrimary || e.button !== 0) return;
      start = { x: e.clientX, y: e.clientY };
      uhr = setTimeout(oeffne, DRUCKDAUER);
    },
    { signal },
  );
  version.addEventListener('pointermove', (e) => Math.hypot(e.clientX - start.x, e.clientY - start.y) > SPIELRAUM && abbrechen(), { signal });
  for (const art of ['pointerup', 'pointercancel', 'pointerleave']) version.addEventListener(art, abbrechen, { signal });
  window.addEventListener('scroll', abbrechen, { capture: true, passive: true, signal });
  version.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  // Tastatur und Screenreader (detail 0) kennen kein langes Drücken; ein kurzer Tipp mit dem Finger bleibt ohne Wirkung.
  version.addEventListener('click', (e) => e.detail === 0 && !dialog.open && oeffne(), { signal });
  signal.addEventListener('abort', abbrechen);
  dialog.querySelector('[data-sh-update-zu]')?.addEventListener('click', () => dialog.close(), { signal });
  dialog.addEventListener('close', () => durchgang++, { signal });

  laden.addEventListener(
    'click',
    async () => {
      if (arbeitet) return;
      arbeitet = true;
      laden.disabled = true;
      meldung.textContent = laeuft;
      const meiner = durchgang;
      let ergebnis: string;
      try {
        ergebnis = await holeNeuesteVersion(build, basis);
      } catch (e) {
        ergebnis = e instanceof Offline || !navigator.onLine ? 'offline' : 'fehler';
      }
      if (signal.aborted) return;
      if (ergebnis === 'neu' && meiner === durchgang && dialog.open) return neuLaden();
      arbeitet = false;
      laden.disabled = false;
      meldung.textContent = ergebnis === 'offline' ? offline : ergebnis === 'fehler' ? fehler : ergebnis === 'aktuell' ? aktuell : '';
    },
    { signal },
  );
}

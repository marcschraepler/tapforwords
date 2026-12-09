import { trackUmami } from '../umami-track';
import { installWeg } from '../sprechhilfe-installieren';
import { seitenTexte } from './sprechhilfe-texte';

interface InstallAngebot extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * Chrome bietet die Installation einmal an, oft bevor dieses Modul lädt. Das Skript im Kopf des Rahmens fängt es
 * vorher ab, damit beim ersten Aufruf keine Leiste aufspringt (Marc, 05.12.2026); angeboten wird nur über den Knopf.
 */
let angebot: InstallAngebot | null = (window as Window & { shInstallAngebot?: InstallAngebot }).shInstallAngebot ?? null;
let installiert = false;
const beobachter = new Set<() => void>();
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  angebot = e as InstallAngebot;
  beobachter.forEach((f) => f());
});
window.addEventListener('appinstalled', () => {
  trackUmami('sprechhilfe-installiert');
  angebot = null;
  installiert = true;
  beobachter.forEach((f) => f());
});

async function installiere(): Promise<boolean> {
  const jetzt = angebot;
  if (!jetzt) return false;
  angebot = null;
  beobachter.forEach((f) => f());
  try {
    await jetzt.prompt();
    const wahl = await jetzt.userChoice.catch(() => undefined);
    trackUmami('sprechhilfe-install-knopf', { ergebnis: wahl?.outcome ?? 'unbekannt' });
    return true;
  } catch {
    return false;
  }
}

export function installHilfe(root: HTMLElement, signal: AbortSignal, alsApp: () => boolean): void {
  const direkt = root.querySelector<HTMLElement>('[data-sh-install-direkt]');
  if (direkt) {
    const verberge = () => {
      if (installiert) direkt.hidden = true;
    };
    beobachter.add(verberge);
    signal.addEventListener('abort', () => beobachter.delete(verberge));
    verberge();
    direkt.addEventListener(
      'click',
      async (e) => {
        if (!angebot) return;
        e.preventDefault();
        const ok = await installiere();
        if (!ok) {
          const ziel = direkt.getAttribute('href');
          if (ziel) location.href = ziel;
        }
      },
      { signal },
    );
  }
  const kaesten = [...root.querySelectorAll<HTMLElement>('[data-sh-install]')];
  if (kaesten.length === 0) return;
  // Einstellungen: am Computer stehen beide Wege als Text da, in der App nur der Satz, dass sie schon liegt.
  const ersatz = root.querySelector<HTMLElement>('[data-sh-install-ersatz]');
  const fertig = root.querySelector<HTMLElement>('[data-sh-install-fertig]');
  const { t } = seitenTexte();

  const zeige = () => {
    const weg = installiert
      ? null
      : installWeg(navigator.userAgent, {
          alsApp: alsApp(),
          angebot: angebot !== null,
          touchMac: navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1,
        });
    const liegtSchon = installiert || alsApp();
    if (ersatz) ersatz.hidden = weg !== null || liegtSchon;
    if (fertig) fertig.hidden = !liegtSchon;
    for (const kasten of kaesten) {
      kasten.hidden = weg === null;
      kasten.querySelectorAll<HTMLElement>('[data-sh-install-weg]').forEach((el) => (el.hidden = el.dataset.shInstallWeg !== weg));
    }
  };
  beobachter.add(zeige);
  signal.addEventListener('abort', () => beobachter.delete(zeige));
  zeige();
  for (const kasten of kaesten) {
    kasten.addEventListener(
      'click',
      async (e) => {
        const ziel = e.target as HTMLElement;
        if (ziel.closest('[data-sh-install-knopf]') && angebot) {
          await installiere();
          zeige();
          return;
        }
        if (ziel.closest('[data-sh-install-kopieren]')) {
          const meldung = kasten.querySelector<HTMLElement>('[data-sh-install-meldung]');
          const adresse = kasten.querySelector<HTMLElement>('[data-sh-install-adresse]')?.dataset.shInstallAdresse ?? location.href;
          try {
            await navigator.clipboard.writeText(adresse);
            if (meldung) {
              meldung.textContent = t.adresseKopiert;
              meldung.hidden = false;
            }
          } catch {
            kasten.querySelector<HTMLElement>('[data-sh-install-adresse]')?.focus();
          }
          return;
        }
      },
      { signal },
    );
  }
}


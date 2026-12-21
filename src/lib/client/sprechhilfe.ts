import { onPage } from './lifecycle';
import { NATIV } from '../nativ';
import { alsApp } from './als-app';
import { bereichsGruppe, trackUmami, zaehleKachel } from '../umami-track';
import { merkeSprachwahl } from './sprechhilfe-sprache';
import { DESKTOP } from '../sprechhilfe-desktop';
import { stimmenWahl, tempoWahl } from './sprechhilfe-meine';
import { startseite } from './sprechhilfe-startseite';
import { schreibseite } from './sprechhilfe-schreiben';
import { zeichenflaeche } from './sprechhilfe-zeichnen';
import { haptik } from './haptik';
import { kopiereText } from './sprechhilfe-teilen';
import { passeWortgroesseAn } from './sprechhilfe-wortgroesse';
import { halteWachSolangeOffen } from './sprechhilfe-wakelock';
import { SPRECHEN_EREIGNIS, TONFEHLER_EREIGNIS, TONSTART_EREIGNIS, aktivesGeschlecht, hatStimme, initStimme, kannFreiSprechen, kannSprechen, sprich, sprichtGerade, stimmenStand, stoppe, tonLaeuft, zeigeWiedergabe } from './sprechhilfe-sprechen';
import { sageAn } from './sprechhilfe-ansage';
import { bleibtGespeichert, entferne, lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';
import { ladeStandardAenderungen } from './sprechhilfe-bestand';
import { einstellungsWerte, pfeilWahl } from './sprechhilfe-wahl';
import { darstellungWahl, leseDarstellung } from './sprechhilfe-darstellung';
import { zuruecksetzen } from './sprechhilfe-zuruecksetzen';
import { tafelDrucken } from './sprechhilfe-tafel-drucken';
import { kachelRaster } from './sprechhilfe-kacheln';
import { rueckkehr } from './sprechhilfe-rueckkehr';
import { sperreNachOeffnen } from './sprechhilfe-sperre';
import { installHilfe } from './sprechhilfe-installieren';
import { stimmenGeraet } from '../sprechhilfe-installieren';
import { seitenTexte } from './sprechhilfe-texte';
import { karteInSprache, karteAnzeigen, karteAusgeben, karteBearbeiten, karteDrucken, uebernimmAlteKarte } from './sprechhilfe-karte';
import type { Sprache } from '../sprechhilfe-basen';

/**
 * Tap for Words: tapping shows a sentence large and speaks it with a voice
 * of the device. Nothing leaves the device: own sentences live in localStorage,
 * a shared link carries them after `#`, which the browser never sends to the
 * server. Umami only receives what `umami-track.ts` explicitly allows, never a sentence.
 */

/** Where a shown sentence came from (area of the page), never the sentence itself. */
const quelleVon = (el: HTMLElement): string => (el.hasAttribute('data-sh-karte') ? 'karte' : (el.closest<HTMLElement>('[data-sh-bereich]')?.dataset.shBereich ?? 'sonst'));

function registriereOffline(): void {
  if (NATIV || !import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const basis = seitenTexte().basis;
  navigator.serviceWorker.register(`${basis}sw.js`, { scope: basis }).catch(() => {
    /* without a worker everything works, just not without a network */
  });
}

/** Path of the page last opened in this session; reloading the same page does not count as a change. */
function merkeVorherigeSeite(): string | null {
  try {
    const jetzt = sessionStorage.getItem('sh-seite-jetzt');
    if (jetzt && jetzt !== location.pathname) sessionStorage.setItem('sh-seite-vorher', jetzt);
    sessionStorage.setItem('sh-seite-jetzt', location.pathname);
    return sessionStorage.getItem('sh-seite-vorher');
  } catch {
    return null;
  }
}

onPage<HTMLElement>('[data-sprechhilfe]', (root, signal) => {
  const dialog = root.querySelector<HTMLDialogElement>('[data-sh-gross]');
  const grossText = root.querySelector<HTMLElement>('[data-sh-gross-text]');
  const grossBild = root.querySelector<HTMLImageElement>('[data-sh-gross-bild]');
  const grossKarte = root.querySelector<HTMLElement>('[data-sh-gross-karte]');
  const grossBearbeiten = root.querySelector<HTMLElement>('[data-sh-gross-bearbeiten]');
  const karteBearbeitenLink = root.querySelector<HTMLElement>('[data-sh-gross-karte-bearbeiten]');
  const stimmeStatus = root.querySelector<HTMLElement>('[data-sh-stimme-status]');
  const zeigenKnopf = root.querySelector<HTMLButtonElement>('[data-sh-zeigen]');
  const zeigenText = root.querySelector<HTMLElement>('[data-sh-zeigen-text]');
  const nochmal = root.querySelector<HTMLButtonElement>('[data-sh-nochmal]');
  const keineStimme = root.querySelector<HTMLElement>('[data-sh-keine-stimme]');
  const geraet = stimmenGeraet(navigator.userAgent, navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (geraet) root.querySelectorAll<HTMLElement>('[data-sh-stimmen-geraet]').forEach((el) => (el.hidden = el.dataset.shStimmenGeraet !== geraet));
  const { t } = seitenTexte();
  let stimmeFehltGemeldet = false;
  let ausloeser: HTMLElement | null = null;
  let satzSprache: Sprache | undefined;
  const kartenWahl = root.querySelector<HTMLSelectElement>('[data-sh-kartensprache]');
  const keineStimmeText = keineStimme?.textContent ?? '';

  const zeigeTon = () => {
    const spricht = stimmenStand() === 'bereit' && kannFreiSprechen();
    if (zeigenKnopf) zeigenKnopf.dataset.spricht = String(spricht);
    if (zeigenText) zeigenText.textContent = spricht ? t.zeigenUndSprechen : t.grossZeigen;
  };

  const zeigeStimmen = stimmenWahl(root, signal);
  // iOS Safari only shows :active if a touch listener exists.
  root.addEventListener('touchstart', () => {}, { passive: true, signal });

  // Question of the recommendation mail: where do people drop off? Once per page view, without a sentence.
  const meldeStimmeFehlt = (grund: 'keine-stimme' | 'nicht-unterstuetzt' | 'ansage-fehlgeschlagen') => {
    if (stimmeFehltGemeldet) return;
    stimmeFehltGemeldet = true;
    trackUmami('sprechhilfe-stimme-fehlt', { grund });
  };
  const pruefeStimmeFehlt = () => {
    if (stimmenStand() === 'keine') meldeStimmeFehlt(kannSprechen() ? 'keine-stimme' : 'nicht-unterstuetzt');
  };

  const geschlechtWert = root.querySelector<HTMLElement>('[data-sh-geschlecht-wert]');
  /** Tapped before the voice search ended: spoken as soon as a voice is there. */
  let wartend: { satz: string; sprache: Sprache | undefined } | null = null;
  const kannWiederholen = () => stimmenStand() === 'bereit' && Boolean(grossText?.textContent);
  /** Make visible and, only when it appears, announce. */
  const zeigeKeineStimme = (sichtbar: boolean) => {
    if (!keineStimme) return;
    if (sichtbar && keineStimme.hidden) sageAn(keineStimme.textContent ?? '');
    keineStimme.hidden = !sichtbar;
  };
  const stimmeGeaendert = () => {
    pruefeStimmeFehlt();
    zeigeStimmen();
    if (geschlechtWert) {
      const art = aktivesGeschlecht();
      geschlechtWert.textContent = art ? (geschlechtWert.dataset[art] ?? '') : '';
    }
    const stand = stimmenStand();
    const bereit = stand === 'bereit';
    const keine = stand === 'keine';
    if (stimmeStatus) {
      stimmeStatus.dataset.stand = bereit ? 'bereit' : keine ? 'keine' : 'prueft';
      stimmeStatus.textContent = bereit ? '' : keine ? t.stimmeKeine : t.stimmePrueft;
    }
    if (nochmal) nochmal.hidden = !kannWiederholen();
    if (keine && keineStimme) keineStimme.textContent = keineStimmeText;
    zeigeKeineStimme(keine);
    zeigeTon();
    if (wartend && stand !== 'laedt') {
      const { satz, sprache } = wartend;
      wartend = null;
      if (dialog?.open) meldeStill(sprich(satz, sprache));
    }
  };
  if (root.querySelector('[data-sh-einstellungen]')) schreibe(STORAGE_KEYS.SPRECHHILFE_EINSTELLUNGEN, 'gesehen');
  initStimme(signal, stimmeGeaendert);
  stimmeGeaendert();

  // In full screen „Nochmal sagen“ turns into „Stopp“ during the announcement (and back).
  const zeigeStopp = () => {
    if (!nochmal) return;
    zeigeWiedergabe(nochmal);
    nochmal.setAttribute('aria-disabled', String(sprichtGerade() && !tonLaeuft()));
  };
  document.addEventListener(SPRECHEN_EREIGNIS, zeigeStopp, { signal });
  document.addEventListener(TONSTART_EREIGNIS, () => dialog?.open && trackUmami('sprechhilfe-audio-start'), { signal });
  document.addEventListener(
    TONFEHLER_EREIGNIS,
    () => {
      haptik('warnung');
      if (keineStimme && dialog?.open) {
        keineStimme.textContent = t.tonFehler;
        keineStimme.hidden = false;
        sageAn(t.tonFehler);
      }
      const probe = root.querySelector<HTMLElement>('[data-sh-test-stumm]');
      if (probe) probe.textContent = t.tonFehler;
      meldeStimmeFehlt('ansage-fehlgeschlagen');
    },
    { signal },
  );
  // An announcement ends with the page; otherwise Safari lets it keep running past the page change.
  document.addEventListener('astro:before-swap', stoppe, { signal });
  window.addEventListener('pagehide', stoppe, { signal });

  // Back leads to the previous view like the browser does, so its state is kept; otherwise the link applies.
  // The ClientRouter leaves document.referrer at the first request: remember the previous page ourselves.
  const vorherigeSeite = merkeVorherigeSeite();
  const zurueck = root.querySelector<HTMLAnchorElement>('[data-sh-zurueck]');
  zurueck?.addEventListener(
    'click',
    (e) => {
      const vorher = vorherigeSeite ?? document.referrer;
      if (history.length < 2 || !vorher) return;
      const von = new URL(vorher, location.origin);
      const hilfe = zurueck.dataset.shZurueck ?? '';
      const auch: string[] = zurueck.dataset.shZurueckAuch ? JSON.parse(zurueck.dataset.shZurueckAuch) : [];
      const passt =
        location.pathname === hilfe
          ? von.pathname.startsWith(zurueck.pathname) && !von.pathname.startsWith(hilfe)
          : von.pathname === zurueck.pathname || auch.some((p) => von.pathname === p || (p === zurueck.pathname && von.pathname.startsWith(p)));
      if (von.origin !== location.origin || !passt) return;
      e.preventDefault();
      history.back();
    },
    { signal },
  );

  const fotoAlt = grossBild?.alt ?? '';

  const geoeffnet = dialog ? sperreNachOeffnen(dialog, signal) : () => undefined;
  halteWachSolangeOffen(dialog, signal);

  const richteDialogAus = () => {
    if (!dialog) return;
    if (window.matchMedia?.(DESKTOP).matches !== true || alsApp()) {
      dialog.style.top = '';
      dialog.style.left = '';
      dialog.style.width = '';
      dialog.style.height = '';
      return;
    }
    const r = root.getBoundingClientRect();
    const rand = parseFloat(getComputedStyle(root).borderLeftWidth) || 0;
    dialog.style.top = `${r.top + rand}px`;
    dialog.style.left = `${r.left + rand}px`;
    dialog.style.width = `${Math.max(0, r.width - 2 * rand)}px`;
    dialog.style.height = `${Math.max(0, r.height - 2 * rand)}px`;
  };
  window.addEventListener('resize', () => dialog?.open && richteDialogAus(), { signal });
  window.addEventListener('scroll', () => dialog?.open && richteDialogAus(), { passive: true, signal });

  /** Even with a ready voice, a sentence without a recording stays silent if the device itself does not speak. */
  const meldeStill = (spricht: boolean) => {
    if (spricht) {
      if (nochmal) nochmal.hidden = false;
      return;
    }
    if (nochmal) nochmal.hidden = true;
    if (stimmenStand() !== 'bereit') return;
    if (keineStimme) keineStimme.textContent = t.stimmeFehltSatz;
    zeigeKeineStimme(true);
  };
  const sage = (satz: string, sprache?: Sprache) => {
    const spricht = sprich(satz, sprache);
    wartend = !spricht && stimmenStand() === 'laedt' ? { satz, sprache } : null;
    meldeStill(spricht);
  };

  const zeigeGross = (satz: string, von: HTMLElement, bildUrl?: string, motiv = false) => {
    if (!dialog || !grossText) return;
    wartend = null;
    haptik('leicht');
    von.classList.remove('sh-tipp-impuls');
    void von.offsetWidth;
    von.classList.add('sh-tipp-impuls');
    ausloeser = von;
    if (grossBearbeiten) {
      // „Ja“, „Nein“ and „Weiß nicht“ stay fixed; the card has its own link to the form.
      const kennung = von.closest<HTMLElement>('[data-sh-kacheln] > li')?.dataset.shId;
      grossBearbeiten.hidden = !kennung;
      grossBearbeiten.dataset.shKennung = kennung ?? '';
    }
    const alsKarte = Boolean(grossKarte) && von.hasAttribute('data-sh-karte');
    if (karteBearbeitenLink) karteBearbeitenLink.hidden = !alsKarte;
    const sprachFeld = root.querySelector<HTMLElement>('[data-sh-kartensprache-feld]');
    if (sprachFeld) sprachFeld.hidden = !alsKarte;
    if (alsKarte && grossKarte) {
      if (kartenWahl) kartenWahl.value = seitenTexte().sprache;
      satz = karteInSprache(grossKarte, seitenTexte().sprache);
    }
    grossText.textContent = satz;
    if (grossKarte) grossKarte.hidden = !alsKarte;
    grossText.hidden = alsKarte;
    if (grossBild) {
      grossBild.hidden = !bildUrl;
      if (bildUrl) grossBild.src = bildUrl;
      else grossBild.removeAttribute('src');
      grossBild.alt = motiv ? '' : fotoAlt;
      grossBild.closest('.sh-gross-innen')?.classList.toggle('sh-mit-bild', Boolean(bildUrl) && !motiv);
      grossBild.closest('.sh-gross-innen')?.classList.toggle('sh-motiv', motiv);
    }
    satzSprache = undefined;
    grossText.removeAttribute('lang');
    zeigeStimmeFuer(satzSprache);
    grossText.classList.toggle('sh-gross-lang', satz.length > 70);
    if (!dialog.open) {
      richteDialogAus();
      dialog.showModal();
      geoeffnet();
    }
    if (!alsKarte) passeWortgroesseAn(grossText);
    if (satz && !alsKarte) sage(satz, satzSprache);
    else if (nochmal) nochmal.hidden = !kannWiederholen();
    trackUmami('sprechhilfe-gross', { quelle: bereichsGruppe(quelleVon(von)), app: alsApp() });
    zaehleKachel(von.dataset.shZaehl ?? von.closest<HTMLElement>('[data-sh-start] li')?.dataset.shId);
  };


  const zeigeStimmeFuer = (sprache: Sprache | undefined) => {
    if (!keineStimme) return;
    const fehlt = sprache !== undefined && sprache !== seitenTexte().sprache && !hatStimme(sprache);
    keineStimme.textContent = fehlt ? t.stimmeFehltSatz : keineStimmeText;
    zeigeKeineStimme(fehlt || stimmenStand() === 'keine');
  };

  kartenWahl?.addEventListener(
    'change',
    () => {
      if (!grossKarte || !grossText) return;
      stoppe();
      satzSprache = kartenWahl.value as Sprache;
      grossText.textContent = karteInSprache(grossKarte, satzSprache);
      grossText.lang = satzSprache;
      wartend = null;
      if (nochmal) nochmal.hidden = !kannWiederholen();
      zeigeStimmeFuer(satzSprache);
    },
    { signal },
  );

  root.addEventListener(
    'click',
    (e) => {
      const ziel = e.target as HTMLElement;
      const satzKnopf = ziel.closest<HTMLElement>('[data-satz], [data-sh-karte]');
      if (satzKnopf && !satzKnopf.closest('[data-sh-gross]')) {
        // A tile without an image keeps its former symbol hidden in the document.
        const symbol = satzKnopf.hasAttribute('data-sh-karte') ? null : satzKnopf.querySelector<SVGSVGElement>('.sh-bild');
        const motiv = symbol?.style.display === 'none' ? null : symbol?.querySelector('image')?.getAttribute('href');
        zeigeGross(satzKnopf.dataset.satz ?? '', satzKnopf, motiv ?? undefined, Boolean(motiv));
        return;
      }
      if (ziel.closest('[data-sh-schliessen]')) dialog?.close();
      if (ziel.closest('[data-sh-nochmal]') && grossText?.textContent) {
        if (tonLaeuft()) {
          haptik('mittel');
          stoppe();
          trackUmami('sprechhilfe-stopp', { quelle: 'gross' });
        } else if (sprichtGerade()) {
          // Requested, no sound yet: a second tap would double the announcement.
        } else {
          haptik('leicht');
          if (keineStimme && stimmenStand() !== 'keine') keineStimme.hidden = true;
          sage(grossText.textContent, satzSprache);
          trackUmami('sprechhilfe-audio-wiederholt');
        }
      }
      const druck = ziel.closest('[data-sh-drucken]');
      if (druck && druck.getAttribute('aria-disabled') !== 'true') {
        trackUmami('sprechhilfe-drucken');
        window.print();
      }
    },
    { signal },
  );

  dialog?.addEventListener(
    'close',
    () => {
      stoppe();
      wartend = null;
      if (grossBild) {
        grossBild.hidden = true;
        grossBild.removeAttribute('src');
      }
      ausloeser?.focus();
    },
    { signal },
  );

  const buehne = root.closest<HTMLElement>('.sh-buehne') ?? root;
  root.querySelectorAll<HTMLElement>('a[data-sh-sprache]:not([aria-current])').forEach((a) =>
    a.addEventListener(
      'click',
      () => {
        const ziel = a.dataset.shSprache ?? '';
        merkeSprachwahl(ziel);
        trackUmami('sprechhilfe-sprache', { ziel: ziel as Sprache });
      },
      { signal },
    ),
  );

  const kopierKnopf = buehne.querySelector<HTMLButtonElement>('[data-sh-kopieren]');
  const kopierText = kopierKnopf?.querySelector<HTMLElement>('[data-sh-kopieren-text]');
  const kopierStatus = buehne.querySelector<HTMLElement>('[data-sh-kopieren-status]');
  let kopierTimer: ReturnType<typeof setTimeout> | undefined;
  kopierKnopf?.addEventListener(
    'click',
    async () => {
      const ziel = kopierKnopf.dataset.shKopieren;
      if (!ziel) return;
      const ok = await kopiereText(ziel);
      if (!ok) return;
      const bestaetigt = kopierKnopf.dataset.shKopiert ?? '';
      const standard = kopierKnopf.dataset.shKopierenLabel ?? '';
      kopierKnopf.dataset.kopiert = 'true';
      if (kopierText) kopierText.textContent = bestaetigt;
      if (kopierStatus) kopierStatus.textContent = bestaetigt;
      trackUmami('sprechhilfe-link-kopieren');
      clearTimeout(kopierTimer);
      kopierTimer = setTimeout(() => {
        kopierKnopf.dataset.kopiert = 'false';
        if (kopierText) kopierText.textContent = standard;
        if (kopierStatus) kopierStatus.textContent = '';
      }, 3000);
    },
    { signal },
  );

  uebernimmAlteKarte();
  /* Stored up to 1.1.1 without any way to see it. */
  entferne(STORAGE_KEYS.SPRECHHILFE_VERLAUF);
  karteAnzeigen(root, signal);
  karteBearbeiten(root, signal);
  karteAusgeben(root, signal);
  karteDrucken(root, signal);
  tafelDrucken(root, signal);
  schreibseite(root, signal, zeigeGross);
  zeichenflaeche(root, signal);
  const wieder = rueckkehr(root, signal);
  kachelRaster(root, signal, wieder.blatt);
  tempoWahl(root, signal);
  pfeilWahl(root, signal);
  darstellungWahl(root, signal);
  const werte = () => einstellungsWerte(root, leseDarstellung);
  werte();
  document.addEventListener('sh-darstellung', werte, { signal });
  window.addEventListener('pageshow', (e) => e.persisted && (werte(), stimmeGeaendert()), { signal });
  startseite(root, signal, zeigeGross);
  const hinweis = document.querySelector<HTMLElement>('[data-sh-ausprobieren]');
  const zeigeHinweis = () => {
    if (!hinweis) return;
    const durst = root.querySelector<HTMLElement>('[data-sh-kacheln] > li[data-sh-id="durst"]');
    const da = durst && !durst.hasAttribute('data-sh-ausgeblendet') && !durst.hasAttribute('data-sh-aus') && !ladeStandardAenderungen().durst;
    hinweis.textContent = (da ? hinweis.dataset.durst : hinweis.dataset.allgemein) ?? '';
    hinweis.toggleAttribute('data-leer', root.dataset.shModus === 'anordnen');
  };
  for (const art of ['sh-seite-gezeigt', 'sh-modus']) root.addEventListener(art, zeigeHinweis, { signal });
  zeigeHinweis();
  wieder.fokus();
  if (root.querySelector('[data-sh-sicherung], [data-sh-bild-speichern]')) {
    void import('./sprechhilfe-sicherung').then(
      ({ sicherung, bildSpeichern }) => {
        if (signal.aborted) return;
        sicherung(root, signal);
        bildSpeichern(root, signal);
      },
      () => {
        const meldung = root.querySelector<HTMLElement>('[data-sh-sicherung-meldung]');
        root.querySelectorAll('[data-sh-sicherung-speichern], [data-sh-sicherung-laden]').forEach((k) =>
          k.addEventListener(
            'click',
            () => {
              if (!meldung) return;
              meldung.textContent = t.sicherungNichtBereit;
              meldung.classList.add('sh-fehler');
              meldung.hidden = false;
            },
            { signal },
          ),
        );
      },
    );
  }
  zuruecksetzen(root, signal);
  installHilfe(root, signal, alsApp);
  // „Zurück“ brings the page back in its old state; after „Zurücksetzen“ or a loaded backup it would otherwise be saved again.
  window.addEventListener('pageshow', (e) => e.persisted && root.dispatchEvent(new CustomEvent('sh-meine-neu')), { signal });
  if (alsApp()) {
    root.querySelectorAll<HTMLElement>('[data-sh-nur-browser]').forEach((el) => (el.hidden = true));
    // Open legal texts / website pages from the standalone window in the system browser instead of dropping out of the app shell.
    const appBasis = seitenTexte().basis;
    root.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((a) => {
      if (a.origin === location.origin && !a.pathname.startsWith(appBasis)) {
        a.target = '_blank';
        a.rel = 'noopener';
      }
    });
  }
  // Launch from the home screen or via a shortcut (start_url and shortcuts in the manifest carry ?von=).
  const von = new URLSearchParams(location.search).get('von');
  if (alsApp() && (von === 'startbildschirm' || von === 'kurzbefehl')) trackUmami('sprechhilfe-app-start', { weg: von });
  if (alsApp() || (lies(STORAGE_KEYS.SPRECHHILFE_SAETZE) ?? '[]') !== '[]') bleibtGespeichert();
  registriereOffline();
});

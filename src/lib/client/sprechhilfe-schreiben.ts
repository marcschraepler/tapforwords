import { sageAn } from './sprechhilfe-ansage';
import { NATIV } from '../nativ';
import { EIGENE_MAX_ANZAHL } from '../sprechhilfe-grenzen';
import { satzKennung } from '../sprechhilfe-ordnung';
import { bereinigeSatz, ladeEigene } from '../sprechhilfe-saetze';
import { anhaengen, bereiteZumZeigen, loescheLetztes } from '../sprechhilfe-schreiben';
import { erstelleWortUebergabe, istWortRuecklink, leseWortRuecklink } from '../sprechhilfe-wortfinden';
import { trackUmami } from '../umami-track';
import { alsApp } from './als-app';
import { haptik } from './haptik';
import { kannTextTeilen, kopiereText, teileText } from './sprechhilfe-teilen';
import { speichereNeuenSatz } from './sprechhilfe-eigene-speichern';
import { erzeugeWortInternSuche, type WortInternSuche } from './sprechhilfe-wort-intern';
import { holeEntwurf, merkeEntwurf } from './sprechhilfe-entwurf';
import { SPRECHEN_EREIGNIS, TONFEHLER_EREIGNIS, sprich, sprichtGerade, stoppe } from './sprechhilfe-sprechen';
import { beobachteBestand, lies, STORAGE_KEYS } from './sprechhilfe-speicher';
import { fuelle, seitenTexte } from './sprechhilfe-texte';
import { halteWortgroesse, passeWortgroesseAn } from './sprechhilfe-wortgroesse';

type TastenModus = 'system' | 'abc' | '123';

/** Suchen seit dem Laden der App, nur für die grobe Stufe in der Statistik; nie gespeichert. */
let wortSuchen = 0;
const meldeWortSuche = (ziel: 'anbieter' | 'intern') => {
  wortSuchen++;
  trackUmami('sprechhilfe-wort-suche', { anzahl: wortSuchen === 1 ? '1' : wortSuchen === 2 ? '2' : '3plus', ziel, app: alsApp() });
};

/**
 * „Schreiben“: eine Nachricht tippen, groß zeigen oder vorlesen lassen und als Kachel der Tafel speichern.
 * Dazu die Ansichten für „Wort finden“ und das gefundene Wort.
 */
export function schreibseite(
  root: HTMLElement,
  signal: AbortSignal,
  zeigeGross: (satz: string, von: HTMLElement, bildUrl?: string, motiv?: boolean) => void,
): void {
  const bereich = root.querySelector<HTMLElement>('[data-sh-schreiben]');
  const feld = bereich?.querySelector<HTMLTextAreaElement>('[data-sh-feld]');
  if (!bereich || !feld) return;

  const rueck = bereich.querySelector<HTMLElement>('[data-sh-schreib-rueck]');
  const schreibTafel = bereich.querySelector<HTMLElement>('[data-sh-tafel="schreiben"]');
  const zurueck = root.querySelector<HTMLElement>('[data-sh-schreib-zurueck]');
  const zurueckLink = root.querySelector<HTMLElement>('a[data-sh-zurueck]');
  const titel = root.querySelector<HTMLElement>('.sh-titel');
  const hauptTitel = titel?.textContent?.trim() ?? '';
  const zurueckText = zurueck?.querySelector('span');
  const zurueckStandard = zurueckText?.textContent ?? '';

  const speichernKnopf = bereich.querySelector<HTMLButtonElement>('[data-sh-schreib-speichern]');
  const speichernStatus = bereich.querySelector<HTMLElement>('[data-sh-schreib-status]');
  const zeigenKnopf = bereich.querySelector<HTMLElement>('[data-sh-zeigen]');
  const leerenKnopf = bereich.querySelector<HTMLElement>('[data-sh-leeren]');
  const teilenKnopf = bereich.querySelector<HTMLElement>('[data-sh-schreib-teilen]');
  const aktionen = bereich.querySelector<HTMLElement>('.sh-schreib-aktionen');
  const leer = bereich.querySelector<HTMLElement>('[data-sh-leer]');
  const tastenSchalter = bereich.querySelector<HTMLElement>('[data-sh-tasten-umschalten]');
  const tastenText = bereich.querySelector<HTMLElement>('[data-sh-tasten-text]');
  const tastenFeld = bereich.querySelector<HTMLElement>('[data-sh-tastenfeld]');
  const tastenAbc = bereich.querySelector<HTMLElement>('[data-sh-tasten-abc]');
  const tasten123 = bereich.querySelector<HTMLElement>('[data-sh-tasten-123]');
  const tastenArtKnoepfe = [...bereich.querySelectorAll<HTMLElement>('[data-sh-tasten-art]')];

  // „Wort finden“: eigenes Feld, nur im Speicher der Ansicht; fehlt es, ist die Funktion abgeschaltet.
  const wortTafel = bereich.querySelector<HTMLElement>('[data-sh-tafel="wort-finden"]');
  const wortFeld = wortTafel?.querySelector<HTMLTextAreaElement>('[data-sh-wort-feld]') ?? null;
  const wortKnopf = wortTafel?.querySelector<HTMLElement>('[data-sh-wort-los]');
  const wortStatus = wortTafel?.querySelector<HTMLElement>('[data-sh-wort-status]');
  const wortLeeren = wortTafel?.querySelector<HTMLElement>('[data-sh-wort-leeren]');
  const wortRueck = wortTafel?.querySelector<HTMLElement>('[data-sh-wort-rueck]');
  const wortTastenPlatz = wortTafel?.querySelector<HTMLElement>('[data-sh-wort-tasten]');
  const wortAktiv = !!(wortTafel && wortFeld);
  // Wortsuche direkt in der App: nur wenn der Build sie eingeschaltet hat (`data-sh-wort-intern`).
  let internSuche: WortInternSuche | null = null;

  // Ergebnis eines Rücklinks: das Wort lebt nur in dieser Variable, nie in Speicher, URL oder History-State.
  const ergebnisTafel = bereich.querySelector<HTMLElement>('[data-sh-tafel="wort-gefunden"]');
  const ergWort = ergebnisTafel?.querySelector<HTMLElement>('[data-sh-wort-ergebnis]');
  const vorlesenKnopf = ergebnisTafel?.querySelector<HTMLElement>('[data-sh-wort-vorlesen]');
  const vorlesenText = ergebnisTafel?.querySelector<HTMLElement>('[data-sh-wort-vorlesen-text]');
  const sichernKnopf = ergebnisTafel?.querySelector<HTMLElement>('[data-sh-wort-sichern]');
  const sichernText = ergebnisTafel?.querySelector<HTMLElement>('[data-sh-wort-sichern-text]');
  const ergStatus = ergebnisTafel?.querySelector<HTMLElement>('[data-sh-wort-ergebnis-status]');
  let gefunden: string | null = null;

  type Bereich = '' | 'schreiben' | 'wort-finden' | 'wort-gefunden';
  let offen: Bereich = '';
  let geleert: string | null = null;
  /** Der gespeicherte Text, bis er sich ändert; solange gilt „Speichern“ als erledigt. */
  let gespeichertText: string | null = null;
  let wortGeleert: string | null = null;
  const imWort = () => offen === 'wort-finden' && wortFeld !== null;
  const aktivesFeld = (): HTMLTextAreaElement => (imWort() ? wortFeld! : feld);
  const merke = (f: HTMLTextAreaElement) => {
    if (f === feld) merkeEntwurf(feld.value);
  };
  const setzeWortStatus = (text: string) => {
    if (wortStatus) wortStatus.textContent = text;
  };
  let tastenModus: TastenModus = 'system';

  const zeigeUndSage = (balken: HTMLElement | null | undefined, sichtbar: boolean) => {
    if (!balken) return;
    if (sichtbar && balken.hidden) sageAn(balken.querySelector('span')?.textContent ?? '');
    balken.hidden = !sichtbar;
  };
  const zeigeRueck = (sichtbar: boolean) => zeigeUndSage(rueck, sichtbar);
  /** Eine einzige Stelle für alle Meldungen unter den Knöpfen: es steht immer höchstens eine da. */
  const zeigeMeldung = (art: 'leer' | 'rueck' | 'status' | null, text = '') => {
    // Ein zweiter, versehentlicher Tipp darf den Weg zum gelöschten Text nicht verdecken.
    if (geleert !== null) art = 'rueck';
    if (speichernStatus) speichernStatus.textContent = art === 'status' ? text : '';
    if (leer) {
      if (art === 'leer' && leer.hidden) sageAn(leer.textContent ?? '');
      leer.hidden = art !== 'leer';
    }
    zeigeRueck(art === 'rueck');
  };
  const meldeLeer = () => {
    haptik('warnung');
    if (geleert !== null) sageAn(rueck?.querySelector('span')?.textContent ?? '');
    zeigeMeldung('leer');
    if (tastenModus === 'system') feld.focus();
  };
  /** Nach jeder Änderung am Text verschwindet die Meldung; „Hinzugefügt“ bleibt, solange der gespeicherte Satz derselbe ist. */
  const textGeaendert = () => {
    geleert = null;
    if (gespeichertText === null || gespeichertText !== bereinigeSatz(feld.value)) zeigeMeldung(null);
    else {
      if (leer) leer.hidden = true;
      zeigeRueck(false);
    }
  };

  const zeigeWortRueck = (sichtbar: boolean) => zeigeUndSage(wortRueck, sichtbar);
  /** Mit den großen Tasten bliebe das Textfeld ohne Nutzen: auf den nächsten sichtbaren Knopf. */
  const fokusNach = (...ziele: (HTMLElement | null | undefined)[]) => ziele.find((z) => z && !z.closest('[hidden]'))?.focus();

  const aktualisiereWortLeer = () => {
    if (!wortFeld) return;
    wortKnopf?.setAttribute('aria-disabled', String(wortFeld.value.trim().length === 0));
    if (wortLeeren) wortLeeren.hidden = wortFeld.value.length === 0;
    internSuche?.pruefeAenderung(wortFeld.value);
  };

  const verwerfeWort = () => {
    if (!wortFeld) return;
    wortFeld.value = '';
    wortGeleert = null;
    internSuche?.zuruecksetzen();
    zeigeWortRueck(false);
    setzeWortStatus('');
    aktualisiereWortLeer();
  };

  const aktualisiereLeer = () => {
    if (imWort()) {
      aktualisiereWortLeer();
      return;
    }
    const leerText = feld.value.trim().length === 0;
    const keinZeichen = feld.value.length === 0;
    zeigenKnopf?.setAttribute('aria-disabled', String(leerText));
    teilenKnopf?.setAttribute('aria-disabled', String(leerText));
    leerenKnopf?.setAttribute('aria-disabled', String(keinZeichen));
    speichernKnopf?.setAttribute('aria-disabled', String(leerText || (gespeichertText !== null && bereinigeSatz(feld.value) === gespeichertText)));
  };

  const setzeTastenModus = (modus: TastenModus) => {
    tastenModus = modus;
    const gross = modus !== 'system';
    bereich.dataset.tasten = modus;
    if (tastenFeld) tastenFeld.hidden = !gross;
    if (tastenAbc) tastenAbc.hidden = modus !== 'abc';
    if (tasten123) tasten123.hidden = modus !== '123';
    if (tastenSchalter) tastenSchalter.setAttribute('aria-expanded', String(gross));
    if (tastenText && tastenSchalter) {
      tastenText.textContent = (gross ? tastenSchalter.dataset.shTastenAn : tastenSchalter.dataset.shTastenAus) ?? '';
    }
    feld.inputMode = gross ? 'none' : '';
    if (wortFeld) wortFeld.inputMode = gross ? 'none' : '';
    for (const k of tastenArtKnoepfe) {
      k.setAttribute('aria-pressed', String(k.dataset.shTastenArt === modus));
    }
  };
  setzeTastenModus('system');

  const ladeEntwurf = () => {
    feld.value = holeEntwurf() ?? feld.value;
    aktualisiereLeer();
  };
  ladeEntwurf();
  const teilbar = kannTextTeilen();
  if (aktionen) aktionen.dataset.kopieren = String(!teilbar);
  const teilenText = bereich.querySelector<HTMLElement>('[data-sh-teilen-text]');
  if (!teilbar && teilenText) teilenText.textContent = seitenTexte().t.textKopieren;
  window.addEventListener(
    'pageshow',
    () => {
      ladeEntwurf();
    },
    { signal },
  );
  window.addEventListener('pagehide', () => merkeEntwurf(feld.value), { signal });
  const normalisiereHash = (rawHash: string): { modus: Bereich; autoAbc?: boolean } => {
    if (rawHash === 'schreiben' || rawHash === '') return { modus: 'schreiben' };
    if (rawHash === 'wort-finden' && wortAktiv) return { modus: 'wort-finden' };
    // Ohne Ergebnis im Speicher (etwa nach dem Neuladen) bleibt nur die Wortsuche.
    if (rawHash === 'wort-gefunden' && wortAktiv) return { modus: gefunden !== null ? 'wort-gefunden' : 'wort-finden' };
    if (rawHash === 'abc') return { modus: 'schreiben', autoAbc: true };
    return { modus: 'schreiben' };
  };

  const setzeSichern = (zustand: 'offen' | 'gespeichert' | 'schon') => {
    if (!ergebnisTafel || !sichernKnopf) return;
    const gesichert = zustand !== 'offen';
    sichernKnopf.dataset.gespeichert = String(gesichert);
    sichernKnopf.setAttribute('aria-disabled', String(gesichert));
    if (sichernText) {
      const d = ergebnisTafel.dataset;
      sichernText.textContent = (zustand === 'offen' ? d.shTextSpeichern : zustand === 'gespeichert' ? d.shTextGespeichert : d.shTextSchon) ?? '';
    }
  };
  const setzeErgebnisStatus = (text: string) => {
    if (ergStatus) ergStatus.textContent = text;
  };
  const zeigeVorlesen = () => {
    if (!ergebnisTafel || !vorlesenKnopf || !vorlesenText) return;
    const spricht = gefunden !== null && sprichtGerade(gefunden);
    vorlesenKnopf.dataset.spricht = String(spricht);
    vorlesenText.textContent = (spricht ? ergebnisTafel.dataset.shTextStopp : ergebnisTafel.dataset.shTextVorlesen) ?? '';
  };
  const istGespeichert = () => gefunden !== null && ladeEigene(lies(STORAGE_KEYS.SPRECHHILFE_SAETZE)).includes(bereinigeSatz(gefunden));
  const zeigeErgebnis = () => {
    if (ergWort) ergWort.textContent = gefunden ?? '';
    setzeSichern(istGespeichert() ? 'schon' : 'offen');
    setzeErgebnisStatus('');
    zeigeVorlesen();
  };

  /** Ein eingehendes `#wort=…` ist nur Transport: sofort aus der Adresse nehmen, prüfen, im Speicher der Ansicht halten. */
  const nimmRuecklink = (): 'gueltig' | 'ungueltig' | null => {
    if (!istWortRuecklink(location.hash)) return null;
    const wort = wortAktiv ? leseWortRuecklink(location.hash) : null;
    const ziel = !wortAktiv ? '' : wort ? '#wort-gefunden' : '#wort-finden';
    history.replaceState(history.state, '', location.pathname + location.search + ziel);
    if (!wortAktiv) return null;
    if (wort === null) return 'ungueltig';
    gefunden = wort;
    return 'gueltig';
  };

  const zeigeBereich = () => {
    const rucklink = nimmRuecklink();
    if (rucklink) trackUmami('sprechhilfe-wort-zurueck', { ergebnis: rucklink, app: alsApp() });
    if (location.hash === '#wort-gefunden' && gefunden === null) {
      history.replaceState(history.state, '', location.pathname + location.search + (wortAktiv ? '#wort-finden' : ''));
    }
    const hash = location.hash.slice(1);
    const { modus, autoAbc } = normalisiereHash(hash);
    // Ein neu eingehendes Wort ersetzt ein schon gezeigtes, auch wenn der Bereich derselbe bleibt.
    if (modus === offen && !autoAbc && !rucklink) return;
    const vorher = offen;
    offen = modus;
    if (autoAbc && tastenModus === 'system') setzeTastenModus('abc');
    const imSchreiben = modus === 'schreiben';
    const imWortModus = modus === 'wort-finden';
    const imErgebnis = modus === 'wort-gefunden';
    const unten = imWortModus || imErgebnis;
    // Mit der eigenen Wortsuche bleiben Beschreibung und Vorschläge, solange man zwischen Suche und Wortkarte wechselt.
    const bleibtImWort = internSuche !== null && (imWortModus || imErgebnis);
    if ((vorher === 'wort-finden' || (internSuche !== null && vorher === 'wort-gefunden')) && !bleibtImWort && !imWortModus) verwerfeWort();
    if (vorher === 'wort-gefunden' || imErgebnis) stoppe();
    if (!imErgebnis) {
      gefunden = null;
      if (ergWort) ergWort.textContent = '';
    } else {
      zeigeErgebnis();
    }
    if (schreibTafel) schreibTafel.hidden = !imSchreiben;
    if (wortTafel) wortTafel.hidden = !imWortModus;
    if (ergebnisTafel) ergebnisTafel.hidden = !imErgebnis;
    if (imErgebnis && ergWort) passeWortgroesseAn(ergWort);
    // Die eine Tastatur wandert in die geöffnete Ansicht, statt dupliziert zu werden.
    if (wortTastenPlatz && schreibTafel && tastenSchalter && tastenFeld) {
      if (imWortModus) wortTastenPlatz.append(tastenSchalter, tastenFeld);
      else schreibTafel.append(tastenSchalter, tastenFeld);
    }
    bereich.dataset.modus = modus;
    bereich.toggleAttribute('data-unter', unten);
    if (zurueck) zurueck.hidden = !unten;
    if (zurueckLink) zurueckLink.hidden = unten;
    if (zurueckText) zurueckText.textContent = imErgebnis && !internSuche ? hauptTitel : zurueckStandard;
    if (titel) {
      const unterTitel = (imErgebnis ? ergebnisTafel : imWortModus ? wortTafel : schreibTafel)?.getAttribute('aria-label') ?? '';
      const neuerTitel = unten ? unterTitel : hauptTitel;
      titel.textContent = neuerTitel;
      titel.classList.toggle('sh-titel-lang', unten && neuerTitel.length > 22);
    }
    window.scrollTo?.(0, 0);
    if (imErgebnis) ergWort?.focus({ preventScroll: true });
    else if ((unten || imSchreiben) && tastenModus === 'system' && rucklink !== 'ungueltig') aktivesFeld().focus({ preventScroll: true });
    if (rucklink === 'ungueltig') setzeWortStatus(wortTafel?.dataset.shWortUngueltig ?? '');
  };

  const oeffne = (hash: string) => {
    history.pushState({ shBereich: true }, '', `#${hash}`);
    zeigeBereich();
  };

  if (!NATIV && wortAktiv && wortTafel?.hasAttribute('data-sh-wort-intern')) {
    internSuche = erzeugeWortInternSuche({
      tafel: wortTafel,
      setzeStatus: setzeWortStatus,
      waehle: (wort) => {
        gefunden = wort;
        oeffne('wort-gefunden');
      },
      signal,
    });
  }

  beobachteBestand(signal, () => {
    if (offen === 'wort-gefunden' && istGespeichert() !== (sichernKnopf?.dataset.gespeichert === 'true')) setzeSichern(istGespeichert() ? 'schon' : 'offen');
  });
  if (ergWort) halteWortgroesse(ergWort, signal);

  const startHash = location.hash;
  zeigeBereich();
  if (startHash === '#wort-finden' && wortAktiv) trackUmami('sprechhilfe-wort-offen', { weg: 'link', app: alsApp() });
  window.addEventListener('popstate', zeigeBereich, { signal });
  window.addEventListener('hashchange', zeigeBereich, { signal });
  window.addEventListener('pageshow', (e) => e.persisted && zeigeBereich(), { signal });
  document.addEventListener(SPRECHEN_EREIGNIS, zeigeVorlesen, { signal });
  document.addEventListener(
    TONFEHLER_EREIGNIS,
    () => offen === 'wort-gefunden' && setzeErgebnisStatus(ergebnisTafel?.dataset.shTextTon ?? ''),
    { signal },
  );
  window.addEventListener('pagehide', stoppe, { signal });

  wortFeld?.addEventListener(
    'input',
    () => {
      wortGeleert = null;
      zeigeWortRueck(false);
      setzeWortStatus('');
      aktualisiereWortLeer();
    },
    { signal },
  );
  window.addEventListener('online', () => setzeWortStatus(''), { signal });

  feld.addEventListener(
    'input',
    () => {
      textGeaendert();
      aktualisiereLeer();
      merkeEntwurf(feld.value);
    },
    { signal },
  );

  const starteWortSuche = (extern = false) => {
    if (!wortTafel || !wortFeld) return;
    const uebergabe = erstelleWortUebergabe(wortTafel.dataset.shWortPrompt ?? '', wortFeld.value, undefined, wortTafel.dataset.shWortBasis ?? '');
    if (!uebergabe) {
      haptik('warnung');
      trackUmami('sprechhilfe-wort-fehler', { grund: 'leer' });
      setzeWortStatus(wortTafel.dataset.shWortLeer ?? '');
      wortFeld.focus();
      return;
    }
    if (navigator.onLine === false) {
      trackUmami('sprechhilfe-wort-fehler', { grund: 'offline' });
      setzeWortStatus(wortTafel.dataset.shWortOffline ?? '');
      return;
    }
    setzeWortStatus('');
    if (internSuche && !extern) {
      meldeWortSuche('intern');
      void internSuche.suche();
      return;
    }
    try {
      // window.open mit noopener liefert auch bei Erfolg null; der Rückgabewert sagt nichts über Erfolg.
      window.open(uebergabe.url, '_blank', 'noopener,noreferrer');
      meldeWortSuche('anbieter');
    } catch {
      trackUmami('sprechhilfe-wort-fehler', { grund: 'fenster' });
      setzeWortStatus(wortTafel.dataset.shWortFehler ?? '');
    }
  };

  // Erst die ausdrückliche Aktion legt das Wort an, über dieselbe Operation wie „Speichern“ beim Schreiben.
  const sichereWort = () => {
    if (gefunden === null || !ergebnisTafel || sichernKnopf?.dataset.gespeichert === 'true') return;
    const satz = bereinigeSatz(gefunden);
    const ergebnis = speichereNeuenSatz(satz, ladeEigene(lies(STORAGE_KEYS.SPRECHHILFE_SAETZE)));
    const d = ergebnisTafel.dataset;
    if (ergebnis === 'gespeichert') {
      haptik('leicht');
      setzeErgebnisStatus('');
      setzeSichern('gespeichert');
      trackUmami('sprechhilfe-wort-genutzt', { art: 'gespeichert', app: alsApp() });
      merkeNeueKachel(satzKennung(satz));
    } else if (ergebnis === 'schon-da') {
      setzeErgebnisStatus('');
      setzeSichern('schon');
    } else {
      haptik('warnung');
      trackUmami('sprechhilfe-wort-fehler', { grund: ergebnis === 'voll' ? 'voll' : 'gesperrt' });
      setzeErgebnisStatus(ergebnis === 'voll' ? fuelle(d.shTextVoll ?? '', { max: EIGENE_MAX_ANZAHL }) : (d.shTextGesperrt ?? ''));
    }
  };

  /** Die Tafel öffnet beim nächsten Besuch die Seite dieser Kachel und hebt sie hervor. */
  const merkeNeueKachel = (kennung: string) => {
    try {
      sessionStorage.setItem(STORAGE_KEYS.SPRECHHILFE_NEUER_SATZ, kennung);
    } catch {
      /* ohne Sitzungsspeicher bleibt die Tafel auf Seite 1 */
    }
  };

  const speichereText = () => {
    const satz = bereinigeSatz(feld.value);
    if (!satz || !speichernKnopf) return;
    const { t } = seitenTexte();
    const ergebnis = speichereNeuenSatz(satz, ladeEigene(lies(STORAGE_KEYS.SPRECHHILFE_SAETZE)));
    const meldung = (text: string) => zeigeMeldung('status', text);
    if (ergebnis === 'gespeichert') {
      haptik('erfolg');
      trackUmami('sprechhilfe-satz-neu');
      merkeNeueKachel(satzKennung(satz));
      gespeichertText = satz;
      meldung(speichernKnopf.dataset.shTextGespeichert ?? '');
      aktualisiereLeer();
    } else {
      haptik('warnung');
      meldung(ergebnis === 'schon-da' ? t.schonDa : ergebnis === 'voll' ? fuelle(t.voll, { max: EIGENE_MAX_ANZAHL }) : t.speichernGesperrt);
    }
  };

  const verlasseErgebnis = () => {
    history.replaceState(history.state, '', `${location.pathname}${location.search}#wort-finden`);
    zeigeBereich();
  };

  root.addEventListener(
    'click',
    (e) => {
      const ziel = e.target as HTMLElement;
      if (ergebnisTafel && ziel.closest('[data-sh-wort-vorlesen]')) {
        if (gefunden === null) return;
        if (sprichtGerade(gefunden)) {
          stoppe();
          return;
        }
        if (!sprich(gefunden)) setzeErgebnisStatus(ergebnisTafel.dataset.shTextTon ?? '');
        else {
          setzeErgebnisStatus('');
          trackUmami('sprechhilfe-wort-genutzt', { art: 'vorgelesen', app: alsApp() });
        }
        return;
      }
      if (ergebnisTafel && ziel.closest('[data-sh-wort-sichern]')) {
        sichereWort();
        return;
      }
      if (ergebnisTafel && ziel.closest('[data-sh-wort-anderes]')) {
        if (internSuche) verwerfeWort();
        verlasseErgebnis();
        return;
      }
      const modus = ziel.closest<HTMLElement>('[data-sh-modus]');
      if (modus?.dataset.shModus === 'wort-finden' && wortAktiv) {
        trackUmami('sprechhilfe-wort-offen', { weg: 'schreiben', app: alsApp() });
        oeffne('wort-finden');
        return;
      }
      if (wortTafel && ziel.closest('[data-sh-wort-extern]')) {
        starteWortSuche(true);
        return;
      }
      if (wortTafel && ziel.closest('[data-sh-wort-los]')) {
        starteWortSuche();
        return;
      }
      if (wortFeld && ziel.closest('[data-sh-wort-leeren]')) {
        haptik('mittel');
        if (wortFeld.value.trim().length > 0) {
          wortGeleert = wortFeld.value;
          zeigeWortRueck(true);
        }
        wortFeld.value = '';
        setzeWortStatus('');
        aktualisiereWortLeer();
        if (tastenModus === 'system') wortFeld.focus();
        else fokusNach(wortRueck?.querySelector<HTMLElement>('[data-sh-wort-rueck-knopf]'), wortKnopf);
        return;
      }
      if (wortFeld && ziel.closest('[data-sh-wort-rueck-knopf]') && wortGeleert !== null) {
        wortFeld.value = wortGeleert;
        wortGeleert = null;
        zeigeWortRueck(false);
        aktualisiereWortLeer();
        if (tastenModus === 'system') wortFeld.focus();
        else fokusNach(wortLeeren, wortKnopf);
        return;
      }
      if (ziel.closest('[data-sh-schreib-zurueck]')) {
        // Ein Rücklink öffnet oft einen frischen Tab: nie blind zurück, sondern zu „Schreiben“. Nur die eigene Wortsuche hat noch ihre Vorschläge.
        if (offen === 'wort-gefunden' && internSuche) {
          verlasseErgebnis();
          return;
        }
        if (offen !== 'wort-gefunden' && history.state?.shBereich) {
          history.back();
          return;
        }
        history.replaceState(null, '', location.pathname + location.search);
        zeigeBereich();
        return;
      }
      if (ziel.closest('[data-sh-tasten-umschalten]')) {
        haptik('leicht');
        setzeTastenModus(tastenModus === 'system' ? 'abc' : 'system');
        if (tastenModus === 'system') aktivesFeld().focus();
        return;
      }
      const artKnopf = ziel.closest<HTMLElement>('[data-sh-tasten-art]');
      if (artKnopf?.dataset.shTastenArt) {
        haptik('leicht');
        setzeTastenModus(artKnopf.dataset.shTastenArt as TastenModus);
        return;
      }
      const taste = ziel.closest<HTMLElement>('[data-sh-taste]');
      if (taste) {
        haptik('leicht');
        const ziel2 = aktivesFeld();
        const neu = anhaengen(ziel2.value, taste.dataset.shTaste ?? '');
        if (neu === ziel2.value) return;
        ziel2.value = neu;
        if (ziel2 === feld) textGeaendert();
        else {
          wortGeleert = null;
          zeigeWortRueck(false);
          setzeWortStatus('');
        }
        aktualisiereLeer();
        merke(ziel2);
        ziel2.scrollTop = ziel2.scrollHeight;
        return;
      }
      if (ziel.closest('[data-sh-zeichen-zurueck]')) {
        haptik('leicht');
        const ziel2 = aktivesFeld();
        if (ziel2.value === '') return;
        ziel2.value = loescheLetztes(ziel2.value);
        if (ziel2 === feld) textGeaendert();
        else {
          wortGeleert = null;
          zeigeWortRueck(false);
          setzeWortStatus('');
        }
        aktualisiereLeer();
        merke(ziel2);
        return;
      }
      if (ziel.closest('[data-sh-schreib-teilen]')) {
        const text = bereinigeSatz(feld.value);
        if (!text) return meldeLeer();
        zeigeMeldung(null);
        const { t } = seitenTexte();
        void (teilbar
          ? teileText(text).then((e) => e === 'fehler' && zeigeMeldung('status', t.teilenFehler))
          : kopiereText(text).then((ok) => {
              zeigeMeldung('status', ok ? t.textKopiert : t.teilenFehler);
              teilenKnopf?.focus();
            }));
        return;
      }
      if (ziel.closest('[data-sh-schreib-speichern]')) {
        if (bereinigeSatz(feld.value).length === 0) return meldeLeer();
        if (speichernKnopf?.getAttribute('aria-disabled') !== 'true') speichereText();
        return;
      }
      if (ziel.closest('[data-sh-leeren]')) {
        if (feld.value.trim().length === 0) {
          const hatteZeichen = feld.value.length > 0;
          feld.value = '';
          if (hatteZeichen) merkeEntwurf('');
          aktualisiereLeer();
          return meldeLeer();
        }
        haptik('mittel');
        geleert = feld.value;
        feld.value = '';
        zeigeMeldung('rueck');
        aktualisiereLeer();
        merkeEntwurf('');
        if (tastenModus === 'system') feld.focus();
        else fokusNach(rueck?.querySelector<HTMLElement>('[data-sh-schreib-rueck-knopf]'), zeigenKnopf);
        return;
      }
      if (ziel.closest('[data-sh-schreib-rueck-knopf]') && geleert !== null) {
        feld.value = geleert;
        geleert = null;
        aktualisiereLeer();
        merkeEntwurf(feld.value);
        zeigeMeldung(null);
        if (tastenModus === 'system') feld.focus();
        else fokusNach(leerenKnopf, zeigenKnopf);
        return;
      }
      const zeigen = ziel.closest<HTMLElement>('[data-sh-zeigen]');
      if (zeigen) {
        const text = bereiteZumZeigen(feld.value);
        if (!text) return meldeLeer();
        geleert = null;
        zeigeMeldung(null);
        feld.value = text;
        aktualisiereLeer();
        zeigeGross(text, zeigen);
      }
    },
    { signal },
  );

}

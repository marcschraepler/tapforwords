import { STORAGE_KEYS } from '../constants';
import { TEMPO, eigeneKennung, entscheideStimme, geschlecht, lokaleStimmen, setzeGeraeteSprachen, tempoName, waehleStimme, type Entscheidung, type Geschlecht } from '../sprechhilfe-stimme';
import { audioAdresse, entsperreAudio, haltOffline, hatMitgelieferteStimme, spieleAudio, stoppeAudio, verzeichnis } from './sprechhilfe-audio';
import { aktualisiereLaufzeit, erzeuge, istGeladen } from './sprechhilfe-laden';
import { seitenTexte } from './sprechhilfe-texte';
import type { Sprache } from '../sprechhilfe-basen';

if (typeof navigator !== 'undefined') setzeGeraeteSprachen(navigator.languages?.length ? navigator.languages : [navigator.language ?? '']);

/**
 * Sprachausgabe der Sprechhilfe: mit einer Stimme des Geräts oder, für das gewünschte Geschlecht,
 * mit den mitgelieferten Audiodateien. Nichts spricht über das Netz. Gibt es keinen Weg, bleibt der
 * Satz stumm und die Großanzeige sagt es.
 *
 * Die gewählte Stimme steht nur im localStorage und wird bei jeder Ansage dort gelesen, nie in einer
 * Modulvariable gehalten: Die Sprechhilfe lädt Seiten ohne ClientRouter, und „Zurück“ holt den
 * Startbildschirm samt eingefrorenem Skriptstand aus dem bfcache, also vor der neuen Wahl.
 */

export type StimmenStand = 'laedt' | 'bereit' | 'keine';

let stand: StimmenStand = 'laedt';
let auftrag = 0;
let gesprochen: string | null = null;
let rechnet = false;
/** Es ist wirklich etwas zu hören; solange nur angefordert wurde, bleibt „Stopp“ weg. */
let tonDa = false;
let abgebrochenUm = 0;
/** Gerätestimmen, die in dieser Sitzung ohne Ton abbrachen (z. B. in In-App-Browsern / WebViews). */
const stummeStimmen = new Set<string>();

/** Meldet Beginn und Ende einer Ansage, damit Knöpfe zwischen „Nochmal sagen“ und „Stopp“ wechseln können. */
export const SPRECHEN_EREIGNIS = 'sprechhilfe-sprechen';
const melde = () => document.dispatchEvent(new CustomEvent(SPRECHEN_EREIGNIS));
/** Eine Ansage kam nicht zustande; die Oberfläche sagt es, statt stumm zu bleiben. */
export const TONFEHLER_EREIGNIS = 'sprechhilfe-tonfehler';
/** Es ist wirklich etwas zu hören (nicht nur angefordert). */
export const TONSTART_EREIGNIS = 'sprechhilfe-tonstart';
const meldeTonstart = () => {
  document.dispatchEvent(new CustomEvent(TONSTART_EREIGNIS));
  // Ein verspäteter Start nach `stoppe()` darf nicht wieder „Stopp“ zeigen.
  if (gesprochen !== null) {
    tonDa = true;
    melde();
  }
};

/** Ohne `text`: spricht irgendetwas; mit `text`: genau dieser Satz. */
export const sprichtGerade = (text?: string): boolean => gesprochen !== null && (text === undefined || text === gesprochen);
export const rechnetGerade = (): boolean => rechnet;
export const tonLaeuft = (): boolean => tonDa;

/** Stellt einen Vorlese-Knopf auf den laufenden Stand: Zeichen, Welle und „Stoppen“ (CSS in SprechhilfeRahmen). */
export function zeigeWiedergabe(knopf: HTMLElement): void {
  knopf.dataset.stopp = String(tonDa);
  knopf.dataset.rechnet = String(rechnet);
}

export function kannSprechen(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

const stimmenSchluessel = (sprache: Sprache = seitenTexte().sprache) =>
  ({
    de: STORAGE_KEYS.SPRECHHILFE_STIMME,
    fr: STORAGE_KEYS.SPRECHHILFE_STIMME_FR,
    it: STORAGE_KEYS.SPRECHHILFE_STIMME_IT,
    en: STORAGE_KEYS.SPRECHHILFE_STIMME_EN,
    sv: STORAGE_KEYS.SPRECHHILFE_STIMME_SV,
    es: STORAGE_KEYS.SPRECHHILFE_STIMME_ES,
    pt: STORAGE_KEYS.SPRECHHILFE_STIMME_PT,
    nl: STORAGE_KEYS.SPRECHHILFE_STIMME_NL,
    pl: STORAGE_KEYS.SPRECHHILFE_STIMME_PL,
  })[sprache];

function lies(schluessel: string): string | null {
  try {
    return localStorage.getItem(schluessel);
  } catch {
    return null;
  }
}

const gewuenschtesGeschlecht = (): Geschlecht | null => {
  const roh = lies(STORAGE_KEYS.SPRECHHILFE_GESCHLECHT);
  return roh === 'w' || roh === 'm' ? roh : null;
};

/** Welche Stimme ganz auf dem Gerät liegt; sprich() muss das ohne Warten wissen. */
const aufGeraet = new Set<Geschlecht>();

export async function pruefeGeladen(): Promise<void> {
  const v = verzeichnis();
  if (!v) return;
  for (const art of ['w', 'm'] as const) {
    if (v.laden[art] !== undefined && (await istGeladen(v.sprache, art))) aufGeraet.add(art);
    else aufGeraet.delete(art);
  }
  if (aufGeraet.size > 0 && navigator.onLine !== false) void aktualisiereLaufzeit().catch(() => {});
}

export const liegtAufGeraet = (art: Geschlecht): boolean => aufGeraet.has(art);

function bereiteVor(): void {
  const e = entscheidung();
  const v = verzeichnis();
  if (v && e?.typ === 'sprechhilfe' && aufGeraet.has(e.art)) void erzeuge(v.sprache, e.art, '');
}

/** Stimmen werden oft erst nach dem Laden gemeldet (`voiceschanged`). */
export function initStimme(signal: AbortSignal, beiAenderung: (stand: StimmenStand) => void): void {
  stummeStimmen.clear();
  abgebrochenUm = 0;
  const synth = kannSprechen() ? window.speechSynthesis : null;
  const gemeldet = () => (synth?.getVoices().length ?? 0) > 0;
  const pruefe = () => {
    stand = kannAusgeben() ? 'bereit' : !synth || gemeldet() ? 'keine' : 'laedt';
    beiAenderung(stand);
  };
  pruefe();
  void pruefeGeladen().then(() => {
    if (aufGeraet.size > 0 && !signal.aborted) beiAenderung(stand);
    (window.requestIdleCallback ?? setTimeout)(bereiteVor);
  });
  window.addEventListener('pageshow', (e) => e.persisted && void pruefeGeladen(), { signal });
  // Alle Sätze auf einmal holen: einzeln abgerufen, verriete jede Anfrage dem Server den angetippten Satz.
  const holeStimme = () => {
    const e = entscheidung();
    if (e?.typ === 'sprechhilfe') void haltOffline(e.art);
  };
  if (!synth || gemeldet()) holeStimme();
  else synth.addEventListener('voiceschanged', holeStimme, { once: true, signal });
  window.addEventListener('pageshow', (e) => e.persisted && pruefe(), { signal });
  if (!synth) return;
  synth.addEventListener('voiceschanged', pruefe, { signal });
  if (gemeldet()) return;
  // iOS meldet `voiceschanged` nicht immer: nachsehen, und erst nach 3 s „keine Stimme“ sagen.
  let versuche = 0;
  const nachsehen = setInterval(() => {
    if (gemeldet()) {
      clearInterval(nachsehen);
      pruefe();
    } else if (++versuche >= 12) {
      clearInterval(nachsehen);
      abgewartet = true;
      stand = kannAusgeben() ? 'bereit' : 'keine';
      holeStimme();
      beiAenderung(stand);
    }
  }, 250);
  signal.addEventListener('abort', () => clearInterval(nachsehen));
}

export const stimmenStand = (): StimmenStand => stand;

const geraeteStimmen = (): SpeechSynthesisVoice[] => (kannSprechen() ? window.speechSynthesis.getVoices() : []);

export const verfuegbareStimmen = (): SpeechSynthesisVoice[] => lokaleStimmen(geraeteStimmen(), seitenTexte().sprache);

/** Erst nach Ablauf der Wartezeit in `initStimme` gilt eine leere Stimmenliste als endgültig. */
let abgewartet = false;

/** Ohne Gerätestimme (etwa im Facebook-Browser auf Android) sprechen die Aufnahmen, auch ohne vorherige Wahl. */
function aufnahmenStattStille(sprache: Sprache): Entscheidung<SpeechSynthesisVoice> | null {
  if (kannSprechen() && !abgewartet && geraeteStimmen().length === 0) return null;
  const art = (['w', 'm'] as const).find((a) => hatMitgelieferteStimme(a, sprache));
  return art ? { typ: 'sprechhilfe', art } : null;
}

function entscheidung(sprache: Sprache = seitenTexte().sprache): Entscheidung<SpeechSynthesisVoice> | null {
  const e = entscheideStimme(geraeteStimmen(), sprache, lies(stimmenSchluessel(sprache)), gewuenschtesGeschlecht());
  // Sprachen ohne Aufnahmen (es, pt, nl, pl): Die mitgelieferte Stimme gibt es dort nicht, also spricht und gilt die Gerätestimme.
  if (e?.typ === 'sprechhilfe' && !hatMitgelieferteStimme(e.art, sprache)) {
    const geraet = waehleStimme(geraeteStimmen(), sprache, lies(stimmenSchluessel(sprache)));
    return geraet ? { typ: 'geraet', stimme: geraet } : aufnahmenStattStille(sprache);
  }
  return e ?? aufnahmenStattStille(sprache);
}

/** Die Gerätestimme, die einspringt, wo die mitgelieferte Stimme keinen fertigen Satz hat. */
const ersatzStimme = (sprache: Sprache = seitenTexte().sprache): SpeechSynthesisVoice | null =>
  waehleStimme(geraeteStimmen(), sprache, lies(stimmenSchluessel(sprache)), gewuenschtesGeschlecht());

function kannAusgeben(sprache?: Sprache): boolean {
  if (ersatzStimme(sprache)) return true;
  const e = entscheidung(sprache);
  return e?.typ === 'sprechhilfe' && hatMitgelieferteStimme(e.art, sprache);
}

export const hatStimme = (sprache?: Sprache): boolean => kannAusgeben(sprache);

/** Selbst geschriebene Sätze haben keine Aufnahme: Sie brauchen eine Gerätestimme oder eine geladene Stimme. */
export function kannFreiSprechen(): boolean {
  if (ersatzStimme()) return true;
  const e = entscheidung();
  return e?.typ === 'sprechhilfe' && aufGeraet.has(e.art);
}

export const aktiveStimme = (): string | null => {
  const e = entscheidung();
  return !e ? null : e.typ === 'geraet' ? e.stimme.voiceURI : eigeneKennung(e.art);
};

export const aktivesGeschlecht = (): Geschlecht | null => {
  const e = entscheidung();
  return !e ? null : e.typ === 'geraet' ? geschlecht(e.stimme) : e.art;
};

function merke(schluessel: string, wert: string | null): void {
  try {
    if (wert === null) localStorage.removeItem(schluessel);
    else localStorage.setItem(schluessel, wert);
  } catch {
    /* ohne Speichern gilt die Wahl bis zum Verlassen der Seite */
  }
}

/** Eine namentlich gewählte Stimme bestimmt auch das Geschlecht für die anderen Sprachen. */
export function setzeStimme(voiceURI: string): void {
  const art = (['w', 'm'] as const).find((a) => voiceURI === eigeneKennung(a));
  const gewaehlt = art ? null : waehleStimme(verfuegbareStimmen(), seitenTexte().sprache, voiceURI);
  merke(stimmenSchluessel(), voiceURI);
  merke(STORAGE_KEYS.SPRECHHILFE_GESCHLECHT, art ?? (gewaehlt ? geschlecht(gewaehlt) : null));
  if (art) void haltOffline(art);
}

export function setzeGeschlecht(art: Geschlecht): void {
  merke(STORAGE_KEYS.SPRECHHILFE_GESCHLECHT, art);
  const bisher = lies(stimmenSchluessel());
  if (bisher !== eigeneKennung(art)) {
    const passend = waehleStimme(verfuegbareStimmen(), seitenTexte().sprache, bisher, art);
    if (passend && geschlecht(passend) === art) merke(stimmenSchluessel(), passend.voiceURI);
    else if (bisher?.startsWith('sprechhilfe:')) merke(stimmenSchluessel(), null);
  }
  if (entscheidung()?.typ === 'sprechhilfe') void haltOffline(art);
}

const tempo = (): number => TEMPO[tempoName(lies(STORAGE_KEYS.SPRECHHILFE_TEMPO))];

/** Hörprobe mit genau dieser Stimme, ohne die Wahl zu ändern. */
export function probeMit(voiceURI: string, text: string): boolean {
  const art = (['w', 'm'] as const).find((a) => voiceURI === eigeneKennung(a));
  if (art) {
    const quelle = audioAdresse(text, art);
    return quelle ? spiele(text, quelle, null) : false;
  }
  const wahl = verfuegbareStimmen().find((s) => s.voiceURI === voiceURI);
  return wahl ? ansage(text, wahl) : false;
}

/** `true`, wenn tatsächlich gesprochen wird. `sprache` nur, wenn der Satz nicht aus der Seitensprache stammen kann. */
export function sprich(text: string, sprache?: Sprache): boolean {
  const e = entscheidung(sprache);
  if (!e) {
    // Während initStimme noch auf verzögerte Gerätestimmen wartet, sofort die Aufnahme spielen statt stumm zu bleiben.
    const wunsch = gewuenschtesGeschlecht();
    const reihenfolge: readonly Geschlecht[] = wunsch === 'm' ? ['m', 'w'] : ['w', 'm'];
    for (const art of reihenfolge) {
      const quelle = audioAdresse(text, art, sprache);
      if (quelle) return spiele(text, quelle, null);
    }
    return false;
  }
  if (e.typ === 'geraet') {
    const ersatzAudio = audioAdresse(text, gewuenschtesGeschlecht() ?? geschlecht(e.stimme) ?? 'w', sprache);
    if (ersatzAudio && stummeStimmen.has(e.stimme.voiceURI)) return spiele(text, ersatzAudio, null);
    return ansage(text, e.stimme, ersatzAudio);
  }
  const quelle = audioAdresse(text, e.art, sprache);
  const ersatz = ersatzStimme(sprache);
  if (quelle) return spiele(text, quelle, ersatz);
  const seite = verzeichnis()?.sprache;
  if (seite && (!sprache || sprache === seite) && aufGeraet.has(e.art)) return rechne(text, seite, e.art, ersatz);
  return ersatz ? ansage(text, ersatz) : false;
}

/** Meldet den Beginn und liefert den Abschluss genau dieser Ansage. */
function beginne(text: string): { mein: number; beendet: () => void; gescheitert: () => void } {
  const mein = ++auftrag;
  gesprochen = text;
  rechnet = false;
  tonDa = false;
  melde();
  const beendet = () => {
    if (mein !== auftrag) return;
    gesprochen = null;
    tonDa = false;
    melde();
  };
  return {
    mein,
    beendet,
    gescheitert: () => {
      if (mein !== auftrag) return;
      beendet();
      document.dispatchEvent(new CustomEvent(TONFEHLER_EREIGNIS));
    },
  };
}

function spiele(text: string, quelle: string, ersatz: SpeechSynthesisVoice | null): boolean {
  if (kannSprechen()) window.speechSynthesis.cancel();
  const { mein, beendet, gescheitert } = beginne(text);
  spieleAudio(
    quelle,
    tempo(),
    beendet,
    () => {
      if (mein !== auftrag) return;
      if (ersatz) ansage(text, ersatz);
      else gescheitert();
    },
    meldeTonstart,
    // Mit Gerätestimme als Ersatz lohnt das lange Warten nicht: dieselbe Geduld wie der Offline-Worker.
    ersatz ? 6 : undefined,
  );
  return true;
}

let tonAdresse: string | null = null;

function rechne(text: string, sprache: Sprache, art: Geschlecht, ersatz: SpeechSynthesisVoice | null): boolean {
  if (kannSprechen()) window.speechSynthesis.cancel();
  stoppeAudio();
  entsperreAudio();
  const { mein, beendet, gescheitert } = beginne(text);
  rechnet = true;
  melde();
  const fertigRechnen = () => {
    if (mein === auftrag) rechnet = false;
  };
  const notweg = () => {
    fertigRechnen();
    if (mein !== auftrag) return;
    if (ersatz) ansage(text, ersatz);
    else gescheitert();
  };
  void erzeuge(sprache, art, text).then((ton) => {
    fertigRechnen();
    if (mein !== auftrag) return;
    if (!ton) {
      void pruefeGeladen();
      notweg();
      return;
    }
    if (tonAdresse) URL.revokeObjectURL(tonAdresse);
    tonAdresse = URL.createObjectURL(ton);
    melde();
    spieleAudio(tonAdresse, tempo(), beendet, notweg, meldeTonstart);
  });
  return true;
}

function ansage(text: string, wahl: SpeechSynthesisVoice, ersatzAudio: string | null = null): boolean {
  stoppeAudio();
  const synth = window.speechSynthesis;
  const aeusserung = new SpeechSynthesisUtterance(text);
  aeusserung.lang = wahl.lang;
  aeusserung.voice = wahl;
  aeusserung.rate = tempo();
  // Chrome verwirft eine Äußerung, die im selben Moment wie cancel() gestartet wird, oder hängt in „pausiert“.
  const belegt = synth.speaking || synth.pending || synth.paused;
  if (belegt) {
    synth.cancel();
    abgebrochenUm = Date.now();
  }
  if (synth.paused) synth.resume();
  const { mein, beendet, gescheitert } = beginne(text);
  let begonnen = false;
  let gestartetUm = 0;
  const markiereBegonnen = () => {
    if (!begonnen) meldeTonstart();
    begonnen = true;
  };
  const notweg = () => {
    if (mein !== auftrag) return;
    if (ersatzAudio) {
      stummeStimmen.add(wahl.voiceURI);
      spiele(text, ersatzAudio, null);
    } else {
      gescheitert();
    }
  };
  aeusserung.onstart = markiereBegonnen;
  aeusserung.onend = () => {
    if (mein !== auftrag) return;
    // In WebViews / In-App-Browsern endet speechSynthesis teils sofort ohne onstart und ohne Ton.
    if (!begonnen && ersatzAudio && Date.now() - gestartetUm < 250) {
      notweg();
      return;
    }
    beendet();
  };
  aeusserung.onerror = (e) => {
    if (mein !== auftrag) return;
    if (e?.error === 'interrupted' || e?.error === 'canceled') {
      if (!begonnen && ersatzAudio) notweg();
      else beendet();
      return;
    }
    notweg();
  };
  const sprechen = () => {
    if (mein !== auftrag) return;
    gestartetUm = Date.now();
    synth.speak(aeusserung);
    bewache(synth, aeusserung, mein, () => begonnen, markiereBegonnen, beendet, notweg);
  };
  if (belegt || Date.now() - abgebrochenUm < 80) setTimeout(sprechen, 80);
  else sprechen();
  return true;
}

const TAKT = 500;
/** Takte ohne Ton, bevor „Stoppen“ frei wird: 5 s nach dem Sprechen, 10 s, solange nie etwas begann. */
const GEDULD = 10;
const GEDULD_VOR_BEGINN = 20;

/**
 * Manche Browser melden weder Ende noch Fehler (Chrome räumt die Äußerung weg, iOS bleibt stumm).
 * Ohne diesen Blick bliebe „Stoppen“ stehen. `aeusserung` bleibt hier festgehalten.
 * Still zählt nur, was weder spricht noch in der Warteschlange steht: Eine Gerätestimme, die erst ihre
 * Daten lädt, meldet `pending`. Im Hintergrund hält das System die Ansage an; das zählt nicht.
 */
function bewache(
  synth: SpeechSynthesis,
  aeusserung: SpeechSynthesisUtterance,
  mein: number,
  istBegonnen: () => boolean,
  markiereBegonnen: () => void,
  beendet: () => void,
  gescheitert: () => void,
): void {
  let still = 0;
  const takt = setInterval(() => {
    if (mein !== auftrag || gesprochen === null) return clearInterval(takt);
    if (document.hidden) return;
    if (synth.speaking) markiereBegonnen();
    if (synth.speaking || synth.pending) {
      still = 0;
      return;
    }
    if (++still < (istBegonnen() ? GEDULD : GEDULD_VOR_BEGINN)) return;
    clearInterval(takt);
    if (istBegonnen()) beendet();
    else gescheitert();
  }, TAKT);
  void aeusserung;
}

export function stoppe(): void {
  auftrag++;
  stoppeAudio();
  if (kannSprechen()) {
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending || synth.paused) abgebrochenUm = Date.now();
    synth.cancel();
  }
  if (gesprochen !== null || rechnet) {
    gesprochen = null;
    rechnet = false;
    tonDa = false;
    melde();
  }
}

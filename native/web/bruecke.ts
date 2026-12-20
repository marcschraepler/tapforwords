/**
 * Läuft nur im nativen Build, als klassisches Skript vor allen Modulen der App. Es gleicht aus, was
 * WKWebView und Android-WebView anders machen als der Browser, damit der Code der PWA unverändert bleibt.
 */
import { Capacitor, registerPlugin, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { alleFotos, speichereFoto } from '../../src/lib/client/sprechhilfe-fotos';
import { erzeugeKopie, gehoertZurKopie, OFFEN, ZAEHLER, type Ablage } from './kopie';
import { rueckZiel } from './ruecklink';
import { androidSchriftPx, folgeSchriftgroesse, iosSchriftPx } from './schriftgroesse';
import { WEBSITE, istWebseite } from './seiten';
import { sprachausgabe, type SprachPlugin } from './sprache';
import { text } from './texte';

const setze = (ziel: object, name: string, wert: unknown) => Object.defineProperty(ziel, name, { configurable: true, get: () => wert });

const Drucken = registerPlugin<{ drucken(): Promise<void> }>('Drucken');
const Speichern = registerPlugin<{ speichern(d: { name: string; typ: string; quelle: string }): Promise<void> }>('Speichern');

const Darstellung = registerPlugin<{ setze(d: { wahl: string }): Promise<void> }>('Darstellung');
const Sprachausgabe = registerPlugin<SprachPlugin>('Sprachausgabe');

const AUSGABE = 'ausgabe';

/** Exporte enthalten Persönliches und bleiben nicht im Zwischenspeicher liegen. */
const raeumeAuf = () => Filesystem.rmdir({ path: AUSGABE, directory: Directory.Cache, recursive: true }).catch(() => {});

/** Gibt eine Datei nach außen: auf iOS über das Teilen-Menü, auf Android über den Speicherdialog. */
async function gibAus(name: string, inhalt: Blob): Promise<void> {
  const daten = await new Promise<string>((fertig, fehler) => {
    const leser = new FileReader();
    leser.onload = () => fertig(String(leser.result).split(',')[1] ?? '');
    leser.onerror = () => fehler(leser.error);
    leser.readAsDataURL(inhalt);
  });
  const dateiname = name.replace(/[^\p{L}\p{N} ._-]/gu, '') || 'tap-for-words';
  await raeumeAuf();
  const { uri } = await Filesystem.writeFile({ path: `${AUSGABE}/${dateiname}`, data: daten, directory: Directory.Cache, recursive: true });
  const android = Capacitor.getPlatform() === 'android';
  try {
    if (android) await Speichern.speichern({ name: dateiname, typ: inhalt.type, quelle: uri });
    else await Share.share({ files: [uri] });
  } catch (fehler) {
    throw /cancel/i.test(String(fehler)) ? new DOMException('cancelled', 'AbortError') : fehler;
  } finally {
    // Auf iOS liest die empfangende App die Datei womöglich noch; dort räumt erst der nächste Export oder Start auf.
    if (android) await raeumeAuf();
  }
}

function meldeDateiFehler(fehler?: unknown): void {
  if ((fehler as DOMException | undefined)?.name !== 'AbortError') alert(text('dateiFehler'));
}

const ORDNER = 'tfw-daten';
const inOrdner = (name: string) => ({ path: `${ORDNER}/${name}`, directory: Directory.Library });
const ablage: Ablage = {
  liste: async () => {
    await Filesystem.mkdir({ path: ORDNER, directory: Directory.Library, recursive: true }).catch(() => {});
    return (await Filesystem.readdir({ path: ORDNER, directory: Directory.Library })).files.map((f) => f.name);
  },
  lies: async (name) => String((await Filesystem.readFile({ ...inOrdner(name), encoding: Encoding.UTF8 })).data),
  liesBase64: async (name) => String((await Filesystem.readFile(inOrdner(name))).data),
  schreibe: async (name, data, art) => void (await Filesystem.writeFile({ ...inOrdner(name), data, ...(art === 'text' && { encoding: Encoding.UTF8 }) })),
  loesche: async (name) => void (await Filesystem.deleteFile(inOrdner(name))),
  leere: () => Filesystem.rmdir({ path: ORDNER, directory: Directory.Library, recursive: true }),
};

function sichereDaten(): void {
  let holtFotos = false;
  const kopie = erzeugeKopie({
    ablage,
    speicher: localStorage,
    fotos: {
      alle: alleFotos,
      speichere: async (foto) => {
        holtFotos = true;
        try {
          await speichereFoto(foto);
        } finally {
          holtFotos = false;
        }
      },
    },
  });
  const warne = (fehler: unknown) => console.warn('Kopie', fehler);
  let spaeter: ReturnType<typeof setTimeout> | undefined;
  const sichere = () => {
    clearTimeout(spaeter);
    if (localStorage.getItem(OFFEN)) void kopie.sichere().catch(warne);
  };
  const geaendert = (stufe: 1 | 2) => {
    kopie.merke(stufe);
    clearTimeout(spaeter);
    spaeter = setTimeout(sichere, 300);
  };

  const { setItem, removeItem, clear } = Storage.prototype;
  Storage.prototype.setItem = function (k, v) {
    setItem.call(this, k, v);
    if (this === localStorage && gehoertZurKopie(k)) geaendert(1);
  };
  Storage.prototype.removeItem = function (k) {
    removeItem.call(this, k);
    if (this === localStorage && gehoertZurKopie(k)) geaendert(1);
  };
  Storage.prototype.clear = function () {
    clear.call(this);
    if (this === localStorage) geaendert(1);
  };
  window.addEventListener('sh-fotos-neu', () => !holtFotos && geaendert(2));
  window.addEventListener('sh-alles-geloescht', () => void kopie.allesGeloescht().catch(warne));
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && sichere());

  const zeige = () => (document.documentElement.style.visibility = '');
  if (localStorage.getItem(ZAEHLER) === null) {
    document.documentElement.style.visibility = 'hidden';
    // Antwortet die Ablage nicht, bleibt die App trotzdem benutzbar.
    setTimeout(zeige, 5000);
  }
  const fotosPruefen = !sessionStorage.getItem('tfw-fotos-geprueft');
  sessionStorage.setItem('tfw-fotos-geprueft', '1');
  void kopie.start(fotosPruefen).then(
    (ergebnis) => {
      if (ergebnis === 'daten') {
        const sprache = localStorage.getItem('sh_lang') ?? '';
        location.replace(/^(de|fr|it|sv|es|pt|nl|pl)$/.test(sprache) ? `/${sprache}/` : '/');
      } else if (ergebnis === 'fotos') location.reload();
      else zeige();
    },
    (fehler) => {
      zeige();
      warne(fehler);
    },
  );
}

/** Statusleiste, Dialoge und Tastatur folgen der Darstellung der Seite. */
function folgeDarstellung(): void {
  let zuletzt = '';
  document.addEventListener('sh-darstellung', (e) => {
    const { wahl, dunkel } = (e as CustomEvent<{ wahl: string; dunkel: boolean }>).detail;
    if (zuletzt === `${wahl} ${dunkel}`) return;
    zuletzt = `${wahl} ${dunkel}`;
    void Darstellung.setze({ wahl })
      .then(() => SystemBars.setStyle({ style: dunkel ? SystemBarsStyle.Dark : SystemBarsStyle.Light }))
      .catch((fehler) => console.warn('Darstellung', fehler));
  });
}

function start(): void {
  sichereDaten();
  folgeDarstellung();
  folgeSchriftgroesse(Capacitor.getPlatform() === 'ios' ? iosSchriftPx : androidSchriftPx);
  // Capacitor liefert auch die Adresse eines Kaltstarts über dieses Ereignis.
  void App.addListener('appUrlOpen', ({ url }) => {
    const ziel = rueckZiel(url);
    if (ziel) location.assign(ziel);
  });
  // Die App ist installiert: keine Installationshinweise; und ohne Statistik, damit die Store-Angabe „keine Daten“ stimmt.
  setze(navigator, 'standalone', true);
  setze(navigator, 'globalPrivacyControl', true);
  // Alle Dateien liegen im Paket; ein zweiter Speicher für Aufnahmen würde sie nur verdoppeln.
  setze(window, 'caches', undefined);

  // Unter capacitor:// speichert WKWebView keine Cookies; die Sprachwahl muss den Neustart überstehen.
  setzeCookieErsatz();

  window.print = () => void Drucken.drucken().catch(() => alert(text('druckFehler')));
  document.addEventListener('sh-ausgabe-fehler', () => meldeDateiFehler());
  if (!sessionStorage.getItem('tfw-aufgeraeumt')) {
    sessionStorage.setItem('tfw-aufgeraeumt', '1');
    void raeumeAuf();
  }

  if (Capacitor.getPlatform() === 'android') {
    sprachausgabe(Sprachausgabe);
    // Die Android-WebView kennt kein Teilen; Sicherung und Sperrbild nutzen damit denselben Weg wie auf dem iPhone.
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: (d?: ShareData) => Boolean(d?.files?.length || d?.text) });
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (d: ShareData) => {
        if (d.files?.length) return gibAus(d.files[0].name, d.files[0]);
        try {
          await Share.share({ text: d.text });
        } catch (fehler) {
          // Das Plugin meldet den Abbruch nur als Text; die Seite unterscheidet ihn wie im Browser am Namen.
          throw /cancel/i.test(String((fehler as Error)?.message ?? fehler)) ? new DOMException('cancelled', 'AbortError') : fehler;
        }
      },
    });
    void App.addListener('backButton', ({ canGoBack }) => {
      const dialog = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].pop();
      if (dialog) {
        if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) dialog.close();
      } else if (canGoBack) history.back();
      else void App.minimizeApp();
    });
  }

  window.addEventListener(
    'click',
    (e) => {
      const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]');
      if (!link) return;
      // Das Sperrbild teilt die Seite selbst (`bildSpeichern`); sonst öffneten sich zwei Menüs.
      if (link.hasAttribute('data-sh-bild-speichern')) return;
      if (link.hasAttribute('download')) {
        e.preventDefault();
        const { href, download } = link;
        void fetch(href)
          .then((a) => a.blob())
          .then((b) => gibAus(download || 'tap-for-words', b))
          .catch(meldeDateiFehler);
        return;
      }
      if (link.origin !== location.origin) return;
      if (istWebseite(link.pathname)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        window.open(WEBSITE + link.pathname + link.search + link.hash, '_blank');
      } else {
        // Ein neues Fenster gibt es in der App nicht; die PWA setzt target für Seiten außerhalb ihrer Sprache.
        link.removeAttribute('target');
      }
    },
    { capture: true },
  );
}

function setzeCookieErsatz(): void {
  const SCHLUESSEL = 'sh_lang';
  Object.defineProperty(document, 'cookie', {
    configurable: true,
    get: () => {
      const wahl = localStorage.getItem(SCHLUESSEL);
      return wahl ? `${SCHLUESSEL}=${wahl}` : '';
    },
    set: (wert: string) => {
      const treffer = /^sh_lang=([a-z]{2})\b/.exec(wert);
      if (treffer) localStorage.setItem(SCHLUESSEL, treffer[1]);
    },
  });
}

if (Capacitor.isNativePlatform()) start();

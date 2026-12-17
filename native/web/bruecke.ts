/**
 * Läuft nur im nativen Build, als klassisches Skript vor allen Modulen der App. Es gleicht aus, was
 * WKWebView und Android-WebView anders machen als der Browser, damit der Code der PWA unverändert bleibt.
 */
import { Capacitor, registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { WEBSITE, istWebseite } from './seiten';
import { sprachausgabe } from './sprache';

const setze = (ziel: object, name: string, wert: unknown) => Object.defineProperty(ziel, name, { configurable: true, get: () => wert });

const Drucken = registerPlugin<{ drucken(): Promise<void> }>('Drucken');
const Speichern = registerPlugin<{ speichern(d: { name: string; typ: string; quelle: string }): Promise<void> }>('Speichern');

/** Gibt eine Datei nach außen: auf iOS über das Teilen-Menü, auf Android über den Speicherdialog. */
async function gibAus(name: string, inhalt: Blob): Promise<void> {
  const daten = await new Promise<string>((fertig, fehler) => {
    const leser = new FileReader();
    leser.onload = () => fertig(String(leser.result).split(',')[1] ?? '');
    leser.onerror = () => fehler(leser.error);
    leser.readAsDataURL(inhalt);
  });
  const { uri } = await Filesystem.writeFile({ path: name, data: daten, directory: Directory.Cache });
  try {
    if (Capacitor.getPlatform() === 'android') await Speichern.speichern({ name, typ: inhalt.type, quelle: uri });
    else await Share.share({ files: [uri] });
  } catch (fehler) {
    throw /cancel/i.test(String(fehler)) ? new DOMException('cancelled', 'AbortError') : fehler;
  }
}

function start(): void {
  // Die App ist installiert: keine Installationshinweise; und ohne Statistik, damit die Store-Angabe „keine Daten“ stimmt.
  setze(navigator, 'standalone', true);
  setze(navigator, 'globalPrivacyControl', true);
  // Alle Dateien liegen im Paket; ein zweiter Speicher für Aufnahmen würde sie nur verdoppeln.
  setze(window, 'caches', undefined);

  // Unter capacitor:// speichert WKWebView keine Cookies; die Sprachwahl muss den Neustart überstehen.
  setzeCookieErsatz();

  window.print = () => void Drucken.drucken();

  if (Capacitor.getPlatform() === 'android') {
    sprachausgabe(TextToSpeech);
    // Die Android-WebView kennt kein Teilen; Sicherung und Sperrbild nutzen damit denselben Weg wie auf dem iPhone.
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: (d?: ShareData) => Boolean(d?.files?.length) });
    Object.defineProperty(navigator, 'share', { configurable: true, value: (d: ShareData) => gibAus(d.files![0].name, d.files![0]) });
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
      if (link.hasAttribute('download')) {
        e.preventDefault();
        const { href, download } = link;
        void fetch(href)
          .then((a) => a.blob())
          .then((b) => gibAus(download || 'tap-for-words', b))
          .catch(() => {});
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

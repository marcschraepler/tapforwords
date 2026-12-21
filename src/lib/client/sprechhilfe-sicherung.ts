import { trackUmami } from '../umami-track';
import { ladeKarte } from '../sprechhilfe-karte';
import { eigeneBilder, speichereKarte } from './sprechhilfe-karte';
import { EIGENE_MAX_ANZAHL } from '../sprechhilfe-grenzen';
import { FOTO_MAX_ANZAHL } from '../sprechhilfe-fotos';
import { fotoKennung, fuehreStartZusammen, ladeOrdnung, satzKennung } from '../sprechhilfe-ordnung';
import { baueTafel, brauchtTafel, vereinheitliche } from '../sprechhilfe-tafel';
import { ladeStandardAenderungen } from './sprechhilfe-bestand';
import { fuegeHinzuMitBericht, ladeEigene, ladeSatzbilder } from '../sprechhilfe-saetze';
import { leseDarstellung, setzeDarstellung } from './sprechhilfe-darstellung';
import { leseGroesse } from './sprechhilfe-kachelgroesse';
import { baueSicherung, dateiName, leseSicherung, type SicherungFoto, type StandardAenderung } from '../sprechhilfe-sicherung';
import { alleFotos, speichereFoto } from './sprechhilfe-fotos';
import { bleibtGespeichert, lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';
import { fuelle, mengen, seitenTexte } from './sprechhilfe-texte';

/** Auf dem iPhone landet ein Download in „Dateien“, nicht in Fotos; das Teilen-Menü bietet beides an. */
const iphone = (): boolean =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (!/Android/i.test(navigator.userAgent) && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Native App (Android): dort teilt native/web/bruecke.ts. */
const inApp = (): boolean => 'Capacitor' in globalThis;

/** `false`, wenn die Person das Teilen-Menü abgebrochen hat: dann nichts als gesichert melden. */
async function teileOderLade(datei: File): Promise<boolean> {
  if ((iphone() || inApp()) && navigator.canShare?.({ files: [datei] })) {
    try {
      await navigator.share({ files: [datei] });
      return true;
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return false;
      // In der App führt der Download-Link auf denselben Weg und würde einen Erfolg vortäuschen.
      if (inApp()) throw e;
    }
  }
  const url = URL.createObjectURL(datei);
  const a = Object.assign(document.createElement('a'), { href: url, download: datei.name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}

const alsDataUrl = (bild: Blob): Promise<string> =>
  new Promise((ok, fehler) => {
    const leser = new FileReader();
    leser.onload = () => ok(String(leser.result));
    leser.onerror = () => fehler(leser.error);
    leser.readAsDataURL(bild);
  });

/** Ohne fetch(): data:-URLs sind in connect-src nicht erlaubt. */
function alsBlob(dataUrl: string): Blob {
  const [kopf, daten] = dataUrl.split(',');
  const roh = atob(daten);
  const bytes = new Uint8Array(roh.length);
  for (let i = 0; i < roh.length; i++) bytes[i] = roh.charCodeAt(i);
  return new Blob([bytes], { type: kopf.slice(5, kopf.indexOf(';')) });
}

/** Sätze, Fotos und Ordnung als Datei sichern und auf einem anderen Gerät wieder laden. */
export function sicherung(root: HTMLElement, signal: AbortSignal): void {
  const box = root.querySelector<HTMLElement>('[data-sh-sicherung]');
  if (!box) return;
  const { t, sprache } = seitenTexte();
  const meldung = box.querySelector<HTMLElement>('[data-sh-sicherung-meldung]');
  const wahl = box.querySelector<HTMLInputElement>('[data-sh-sicherung-datei]');
  const hinweis = box.querySelector<HTMLElement>('[data-sh-sicherung-hinweis]');
  const melde = (text: string, fehler = false) => {
    if (hinweis) hinweis.hidden = true;
    if (!meldung) return;
    meldung.textContent = text;
    meldung.classList.toggle('sh-fehler', fehler);
    meldung.classList.toggle('sh-meldung', !fehler);
    meldung.hidden = !text;
  };

  box.querySelector('[data-sh-sicherung-speichern]')?.addEventListener(
    'click',
    async () => {
      const saetze = ladeEigene(lies(STORAGE_KEYS.SPRECHHILFE_SAETZE));
      const fotos: SicherungFoto[] = [];
      let fotosFehlen = false;
      // Ohne IndexedDB kann es keine Fotos geben; jeder andere Fehler heißt: Es fehlen welche.
      const vorhandene = await alleFotos().catch(() => {
        fotosFehlen = typeof indexedDB !== 'undefined';
        return [];
      });
      for (const f of vorhandene) {
        try {
          fotos.push({ id: f.id, text: f.text, erstellt: f.erstellt, bild: await alsDataUrl(f.bild), ...(f.wort && { wort: f.wort }) });
        } catch {
          fotosFehlen = true;
        }
      }
      const ordnung = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
      const geordnet = Object.keys(ordnung).length > 0;
      const karteRoh = lies(STORAGE_KEYS.SPRECHHILFE_KARTE);
      const karte = karteRoh ? ladeKarte(karteRoh) : undefined;
      let kacheln: Record<string, StandardAenderung> = {};
      try {
        const roh = JSON.parse(lies(STORAGE_KEYS.SPRECHHILFE_KACHELN) ?? '{}') as unknown;
        if (roh && typeof roh === 'object' && !Array.isArray(roh)) kacheln = roh as Record<string, StandardAenderung>;
      } catch {
        kacheln = {};
      }
      const groesse = leseGroesse();
      const darstellung = leseDarstellung();
      if (saetze.length === 0 && fotos.length === 0 && !geordnet && !karte && Object.keys(kacheln).length === 0 && groesse === 'standard' && darstellung === 'hell') return melde(fotosFehlen ? t.sicherungOhneFotos : t.sicherungLeer, fotosFehlen);
      const datei = new File([JSON.stringify(baueSicherung(saetze, fotos, ordnung, new Date(), karte, ladeSatzbilder(lies(STORAGE_KEYS.SPRECHHILFE_SATZBILDER)), kacheln, groesse, darstellung))], dateiName(t.sicherungDatei), { type: 'application/json' });
      try {
        if (!(await teileOderLade(datei))) return;
      } catch {
        trackUmami('sprechhilfe-sicherung-fehler', { grund: 'unknown' });
        return melde(t.sicherungUnvollstaendig, true);
      }
      const gespeichert = fuelle(t.sicherungGespeichert, mengen(t, saetze.length, fotos.length, sprache));
      melde([fotosFehlen ? t.sicherungOhneFotos : '', gespeichert, geordnet ? t.sicherungOrdnungDabei : '', karte ? t.sicherungKarteDabei : ''].filter(Boolean).join(' '), fotosFehlen);
    },
    { signal },
  );

  box.querySelector('[data-sh-sicherung-laden]')?.addEventListener(
    'click',
    () => {
      // Was das Laden bewirkt, steht da, bevor etwas übernommen wird.
      if (hinweis) {
        hinweis.textContent = hinweis.dataset.text ?? '';
        hinweis.hidden = false;
        if (meldung) meldung.hidden = true;
      }
      wahl?.click();
    },
    { signal },
  );

  wahl?.addEventListener(
    'change',
    async () => {
      const datei = wahl.files?.[0];
      wahl.value = '';
      if (!datei) return;
      const inhalt = leseSicherung(await datei.text().catch(() => ''));
      if (!inhalt) {
        trackUmami('sprechhilfe-wiederherstellung-fehler', { grund: 'format' });
        return melde(t.sicherungFalsch, true);
      }

      let vollstaendig = true;
      const merke = (schluessel: string, wert: unknown): boolean => {
        const ok = schreibe(schluessel, JSON.stringify(wert));
        if (!ok) vollstaendig = false;
        return ok;
      };

      const saetzeVorher = ladeEigene(lies(STORAGE_KEYS.SPRECHHILFE_SAETZE));
      const b = fuegeHinzuMitBericht(saetzeVorher, inhalt.saetze);
      const saetzeNeu = b.uebernommen > 0 && merke(STORAGE_KEYS.SPRECHHILFE_SAETZE, b.liste.slice(0, EIGENE_MAX_ANZAHL)) ? b.uebernommen : 0;

      if (inhalt.satzbilder)
        merke(STORAGE_KEYS.SPRECHHILFE_SATZBILDER, { ...ladeSatzbilder(lies(STORAGE_KEYS.SPRECHHILFE_SATZBILDER)), ...inhalt.satzbilder });

      let fotosNeu = 0;
      let fotosBeschaedigt = false;
      let ohnePlatz = b.keinPlatz;
      try {
        const bestand = await alleFotos();
        const vorhanden = new Set(bestand.map((f) => f.id));
        let platz = FOTO_MAX_ANZAHL - bestand.length;
        for (const f of inhalt.fotos) {
          if (vorhanden.has(f.id)) continue;
          if (platz <= 0) {
            ohnePlatz++;
            continue;
          }
          let bild: Blob;
          try {
            bild = alsBlob(f.bild);
          } catch {
            // Beschädigtes Foto in der Datei überspringen, statt es als „kein Platz“ zu melden.
            fotosBeschaedigt = true;
            continue;
          }
          await speichereFoto({ id: f.id, text: f.text, erstellt: f.erstellt, bild, ...(f.wort && { wort: f.wort }) });
          fotosNeu++;
          platz--;
        }
      } catch (e) {
        trackUmami('sprechhilfe-wiederherstellung-fehler', { grund: (e as { name?: string } | null)?.name === 'QuotaExceededError' ? 'quota' : 'unknown' });
        vollstaendig = false;
      }

      let geordnet = Object.keys(inhalt.ordnung).length > 0;
      if (geordnet) {
        const lokal = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
        // `start` und `phrases` der Datei fließen nur über die Tafel ein; lokal bleiben sie, wie sie sind.
        const dateiTafel = inhalt.ordnung.tafel;
        const andere = Object.fromEntries(Object.entries(inhalt.ordnung).filter(([k]) => !['start', 'phrases', 'tafel'].includes(k)));
        const eigene = [...inhalt.saetze.map(satzKennung), ...inhalt.fotos.map((f) => fotoKennung(f.id))];
        const roheDatei =
          dateiTafel ??
          (inhalt.ordnung.start || inhalt.ordnung.phrases
            ? baueTafel({ ordnung: inhalt.ordnung, eigene, geaendert: Object.keys(inhalt.kacheln ?? {}), listenansicht: false })
            : undefined);
        const roheLokale =
          lokal.tafel ??
          (brauchtTafel(lokal, []) ? baueTafel({ ordnung: lokal, eigene: [], geaendert: Object.keys(ladeStandardAenderungen()), listenansicht: lies(STORAGE_KEYS.SPRECHHILFE_ANSICHT) === 'liste' }) : undefined);
        // Trifft eine alte Anordnung auf eine neue, wird die alte zuerst zur einen Folge; zwei alte überträgt erst die Tafel.
        const gemischt = roheDatei && roheLokale && roheDatei.fest !== roheLokale.fest;
        const ausDatei = gemischt ? vereinheitliche(roheDatei, eigene, true) : roheDatei;
        const lokalTafel = gemischt ? vereinheitliche(roheLokale, saetzeVorher.map(satzKennung)) : roheLokale;
        const neu = { ...lokal, ...andere };
        if (ausDatei) neu.tafel = lokalTafel ? fuehreStartZusammen(lokalTafel, ausDatei) : ausDatei;
        else if (lokalTafel) neu.tafel = lokalTafel;
        geordnet = merke(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, neu);
      }

      const karteNeu = inhalt.karte ? speichereKarte(inhalt.karte) : false;
      if (inhalt.karte && !karteNeu) vollstaendig = false;

      if (inhalt.kacheln) {
        let vorhanden: Record<string, StandardAenderung> = {};
        try {
          const roh = JSON.parse(lies(STORAGE_KEYS.SPRECHHILFE_KACHELN) ?? '{}') as unknown;
          if (roh && typeof roh === 'object' && !Array.isArray(roh)) vorhanden = roh as Record<string, StandardAenderung>;
        } catch {
          vorhanden = {};
        }
        merke(STORAGE_KEYS.SPRECHHILFE_KACHELN, { ...vorhanden, ...inhalt.kacheln });
      }

      if (inhalt.groesse && !schreibe(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE, inhalt.groesse)) vollstaendig = false;
      if (inhalt.darstellung && !setzeDarstellung(inhalt.darstellung)) vollstaendig = false;

      const bericht = [fuelle(t.sicherungGeladen, mengen(t, saetzeNeu, fotosNeu, sprache))];
      if (ohnePlatz > 0) bericht.push(fuelle(t.sicherungOhnePlatz, { n: ohnePlatz }));
      if (geordnet) bericht.push(t.sicherungOrdnungGeladen);
      if (karteNeu) bericht.push(t.sicherungKarteGeladen);
      if (fotosBeschaedigt) bericht.push(t.sicherungOhneFotos);
      if (!vollstaendig) bericht.unshift(t.sicherungUnvollstaendig);
      melde(bericht.join(' '), !vollstaendig || fotosBeschaedigt);
      root.dispatchEvent(new CustomEvent('sh-meine-neu'));
      bleibtGespeichert();
    },
    { signal },
  );
}

/** Ausweisseite: auf dem iPhone über das Teilen-Menü, damit „Bild sichern“ in Fotos landet. */
export function bildSpeichern(root: HTMLElement, signal: AbortSignal): void {
  root.querySelector<HTMLAnchorElement>('[data-sh-bild-speichern]')?.addEventListener(
    'click',
    async (e) => {
      if (!(iphone() || inApp()) || !navigator.canShare) return;
      const link = e.currentTarget as HTMLAnchorElement;
      e.preventDefault();
      try {
        const blob = eigeneBilder.get(link) ?? (await (await fetch(link.href)).blob());
        await teileOderLade(new File([blob], link.download || 'ausweis.png', { type: 'image/png' }));
      } catch {
        if (inApp()) document.dispatchEvent(new CustomEvent('sh-ausgabe-fehler'));
        else location.href = link.href;
      }
    },
    { signal },
  );
}

import { SPERRE_NACH_OEFFNEN_MS } from './sprechhilfe-sperre';
import { sageAn } from './sprechhilfe-ansage';
import { bildeSeiten, entferneAus, ersetzeIn, fuegeEin, friereEin, istEigeneKennung, tausche } from '../sprechhilfe-tafel';
import { jeSeite, pruefeGroesse, type Kachelgroesse } from '../sprechhilfe-kachelgroesse';
import { leseGroesse, speichereGroesse } from './sprechhilfe-kachelgroesse';
import { anordnen } from './sprechhilfe-anordnen';
import { trackUmami } from '../umami-track';
import { kachelbild } from '../sprechhilfe-bilder';
import { FOTO_MAX_ANZAHL, bereinigeFotoText } from '../sprechhilfe-fotos';
import { EIGENE_MAX_ANZAHL } from '../sprechhilfe-grenzen';
import { fotoKennung, ladeOrdnung, mischeOrdnung, satzKennung, TAFEL, type OrdnungEintrag } from '../sprechhilfe-ordnung';
import { bereinigeSatz, bereinigeWort, bildVon, ersetzeSatz, ladeEigene, ladeSatzbilder, setzeWiederEin, type Satzbild } from '../sprechhilfe-saetze';
import { verkleinere } from './bild-verkleinern';
import { haptik } from './haptik';
import { erstelleBildSvg, erstelleSkalaSpan, ladeStandardAenderungen, ladeTafelOderStandard, type StandardAenderung } from './sprechhilfe-bestand';
import { ordneKacheln, setzeEigeneKacheln } from './sprechhilfe-eigene-kacheln';
import { alleFotos, loescheFoto, neuesFoto, speichereFoto, type Foto } from './sprechhilfe-fotos';
import { beobachteBestand, bleibtGespeichert, lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';
import { macheBlattSchliessbar, richteBlattAus as richteBlattAmRahmenAus } from './sprechhilfe-blatt';
import { sprich, sprichtGerade, stoppe, tonLaeuft } from './sprechhilfe-sprechen';
import { fuelle, seitenTexte } from './sprechhilfe-texte';

const zeige = (el: HTMLElement | null | undefined, text: string) => {
  if (!el) return;
  el.textContent = text;
  el.hidden = !text;
};

/** Frühere Adresse des Bearbeitungsmodus; sie führt auf die normale Tafel. */
const BEARBEITEN = '#bearbeiten';
const HINZUFUEGEN = '#aussagen-hinzufuegen';
const AUSGEBLENDETE = '#ausgeblendete-kacheln';
/** So viele Symbole zeigt die Symbolwahl zuerst; „Mehr Bilder“ legt je Tipp weitere dazu. */
const BILDER_ZUERST = 12;
const BILDER_MEHR = 12;
type KachelArt = 'aussage' | 'thema' | 'werkzeug';
type Offen =
  | { art: 'neu' }
  | { art: 'fest'; kennung: string; hatSatz: boolean }
  | { art: 'satz'; kennung: string; satz: string }
  | { art: 'foto'; kennung: string; foto: Foto };
type Zurueck =
  | { art: 'satz'; satz: string; index: number; bild?: Satzbild; tafel: OrdnungEintrag }
  | { art: 'foto'; foto: Foto; tafel: OrdnungEintrag }
  | { art: 'aus'; kennung: string };

function bildElement(href: string): SVGSVGElement {
  return erstelleBildSvg(href);
}

/** Ein eigener Satz ohne Kurzwort kann 200 Zeichen lang sein; Fragen und Meldungen brauchen nur den Anfang. */
const kurz = (wort: string) => (wort.length > 24 ? `${wort.slice(0, 23).trimEnd()}…` : wort);

const spanne = (klasse: string, text: string) => Object.assign(document.createElement('span'), { className: klasse, textContent: text });

/** Mit Bild oder Wort sieht ein eigener Satz aus wie eine feste Kachel; gezeigt und gesprochen wird der ganze Satz. */
function satzKachel(satz: string, extra?: Satzbild): HTMLButtonElement {
  const knopf = document.createElement('button');
  knopf.type = 'button';
  knopf.dataset.satz = satz;
  const anzeige = (extra?.w ?? satz).trim();
  const groesse = anzeige.length <= 16 ? ' sh-kachel-kurz' : anzeige.length > 40 ? ' sh-kachel-lang' : '';
  if (!extra) {
    knopf.className = `sh-kachel sh-kachel-satz${groesse}`;
    knopf.append(spanne('sh-satztext', satz));
    return knopf;
  }
  if (!extra.b) {
    knopf.className = `sh-kachel sh-kachel-satz${groesse}`;
    knopf.append(spanne(extra.w ? 'sh-wort' : 'sh-wort sh-wort-lang', extra.w ?? satz), spanne('sh-voll', satz));
    return knopf;
  }
  knopf.className = 'sh-kachel';
  knopf.append(bildElement(kachelbild(extra.b)));
  knopf.append(spanne(extra.w ? 'sh-wort' : 'sh-wort sh-wort-lang', extra.w ?? satz), spanne('sh-voll', satz));
  return knopf;
}

/** Die Tafel: Kacheln hinzufügen, aus der Großanzeige heraus ändern, ausblenden und löschen. */
export function startseite(root: HTMLElement, signal: AbortSignal, zeigeGross: (satz: string, von: HTMLElement, bild?: string) => void): void {
  const box = root.querySelector<HTMLElement>('[data-sh-meine]');
  const raster = root.querySelector<HTMLElement>('[data-sh-start] [data-sh-kacheln]');
  const blatt = root.querySelector<HTMLDialogElement>('dialog[data-sh-blatt]');
  const versteckt = root.querySelector<HTMLDialogElement>('dialog[data-sh-ausgeblendete-blatt]');
  if (!box || !raster || !blatt || !versteckt) return;
  const { t } = seitenTexte();
  const m = JSON.parse(box.dataset.shMeineTexte ?? '{}') as Record<string, string>;
  const el = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector<T>(s)!;
  const formular = el<HTMLFormElement>('[data-sh-neu]');
  const satzFeld = el<HTMLTextAreaElement>('#sh-neuer-satz');
  const wortFeld = el<HTMLInputElement>('#sh-wort');
  const wahl = el<HTMLInputElement>('[data-sh-foto-wahl]');
  const kamera = el<HTMLInputElement>('[data-sh-foto-kamera]');
  const fehler = el('[data-sh-fehler]');
  const bildFehler = el('[data-sh-bild-fehler]');
  const fotoLaedt = el('[data-sh-foto-laedt]');
  const anhoerenKnopf = el('[data-sh-anhoeren]');
  const speichernKnopf = el('[data-sh-speichern]');
  const leiste = el('[data-sh-rueckgaengig]');
  const status = root.querySelector<HTMLElement>('[data-sh-hinzugefuegt]');
  const frage = el('[data-sh-loeschen-frage]');
  const speicherfehler = root.querySelector<HTMLElement>('[data-sh-speicherfehler]');
  const neuKnopf = root.querySelector<HTMLElement>('[data-sh-kachel-neu]');
  const gross = root.querySelector<HTMLDialogElement>('[data-sh-gross]');

  const bildNameVonHref = (href: string) => href.match(/\/([^/]+)\.\w+(?:\?|$)/)?.[1] ?? '';
  const standard = new Map<
    string,
    { wort: string; satz?: string; bild: string; stufe?: number; art: KachelArt; href?: string; untertitel?: string; bereich?: string; standardAus: boolean }
  >();
  for (const li of [...raster.children] as HTMLElement[]) {
    const kennung = li.dataset.shId;
    if (!kennung || li.dataset.shEigen) continue;
    const knopf = li.querySelector<HTMLElement>('.sh-kachel');
    standard.set(kennung, {
      wort: li.querySelector('.sh-wort')?.textContent?.trim() ?? '',
      satz: knopf?.dataset.satz,
      bild: bildNameVonHref(li.querySelector('.sh-bild image')?.getAttribute('href') ?? ''),
      stufe: li.dataset.shStufe !== undefined ? Number(li.dataset.shStufe) : undefined,
      art: (li.dataset.shArt as KachelArt | undefined) ?? 'aussage',
      href: knopf?.getAttribute('href') ?? undefined,
      untertitel: li.dataset.shUntertitel,
      bereich: li.dataset.shBereich,
      standardAus: li.hasAttribute('data-sh-standard-aus'),
    });
  }
  let kachelAenderungen = ladeStandardAenderungen();

  const wendeStandardAn = () => {
    for (const [kennung, orig] of standard) {
      const li = [...raster.children].find((el) => (el as HTMLElement).dataset.shId === kennung) as HTMLElement | undefined;
      if (!li) continue;
      const ov = kachelAenderungen[kennung];
      const wortEl = li.querySelector('.sh-wort');
      if (wortEl) wortEl.textContent = ov?.w || orig.wort;
      if (orig.satz !== undefined) {
        const satz = ov?.s || orig.satz;
        const knopf = li.querySelector<HTMLElement>('.sh-kachel');
        if (knopf) knopf.dataset.satz = satz;
        const voll = li.querySelector('.sh-voll');
        if (voll) voll.textContent = satz;
      }
      const bild = ov?.b !== undefined ? ov.b : orig.bild;
      const svg = li.querySelector<SVGSVGElement>('.sh-bild');
      if (svg) {
        svg.style.display = bild ? '' : 'none';
        if (bild) svg.querySelector('image')?.setAttribute('href', kachelbild(bild));
      }
    }
  };
  wendeStandardAn();

  let saetze = ladeEigene(lies(STORAGE_KEYS.SPRECHHILFE_SAETZE));
  let bilder = ladeSatzbilder(lies(STORAGE_KEYS.SPRECHHILFE_SATZBILDER));
  let fotos: Foto[] = [];
  let urls: string[] = [];
  let offen: Offen = { art: 'neu' };
  let neuesBild: Blob | null = null;
  let vorschauUrl = '';
  let zurueck: Zurueck | null = null;
  let fotosGehen = true;
  let zuletztGespeichert = '';
  let tafelStand: OrdnungEintrag | undefined;
  /** Verweigert der Browser das Speichern, gilt der Stand dieser Sitzung; sonst immer der gespeicherte. */
  const verweigert = new Set<string>();

  const merke = (schluessel: string, wert: unknown) => {
    const ok = schreibe(schluessel, JSON.stringify(wert));
    if (ok) verweigert.delete(schluessel);
    else verweigert.add(schluessel);
    bestand.uebernimm();
    if (speicherfehler) speicherfehler.hidden = verweigert.size === 0;
    return ok;
  };
  const speichereSaetze = (neu: string[]) => {
    saetze = neu;
    bilder = Object.fromEntries(Object.entries(bilder).filter(([satz]) => neu.includes(satz)));
    const ok = merke(STORAGE_KEYS.SPRECHHILFE_SAETZE, saetze);
    merke(STORAGE_KEYS.SPRECHHILFE_SATZBILDER, bilder);
    if (ok && neu.length > 0) bleibtGespeichert();
  };

  const eigeneKennungen = () => [...saetze.map(satzKennung), ...fotos.map((f) => fotoKennung(f.id))];
  const kennungenImRaster = () => ([...raster.children] as HTMLElement[]).map((li) => li.dataset.shId!);
  /** `ohne`: eine eben angelegte Kennung, die beim ersten Aufbau der Tafel noch nicht mitzählt, damit sie ans Ende kommt. */
  const tafel = (ohne?: string): OrdnungEintrag =>
    (verweigert.has(STORAGE_KEYS.SPRECHHILFE_ORDNUNG) && tafelStand) || ladeTafelOderStandard(eigeneKennungen().filter((k) => k !== ohne));
  /** Schreibt die Tafel und gleicht die Ausblendung der Kacheln sofort ab, auch wenn der Browser das Speichern verweigert. */
  const speichereTafel = (neu: OrdnungEintrag) => {
    tafelStand = neu;
    const alles = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
    if (merke(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, { ...alles, [TAFEL]: neu })) raster.dataset.shGemerkt = JSON.stringify(neu);
    for (const li of [...raster.children] as HTMLElement[]) {
      const k = li.dataset.shId!;
      if (li.dataset.shEigen) continue;
      const weitere = li.hasAttribute('data-sh-standard-aus');
      li.toggleAttribute('data-sh-ausgeblendet', neu.aus.includes(k) || (weitere && !neu.ein?.includes(k)));
    }
    zeichneAusgeblendete();
  };
  const mitReihenfolge = (e: OrdnungEintrag): OrdnungEintrag => ({ ...e, r: mischeOrdnung(kennungenImRaster(), e.r) });
  const haengeAn = (kennung: string) => {
    const e = tafel(kennung);
    speichereTafel(fuegeEin(e, kennung, kacheln().filter((k) => !k.aus && k.kennung !== kennung).map((k) => k.kennung)));
  };
  const ersetzeKennung = (alt: string, neu: string) => {
    speichereTafel(ersetzeIn(tafel(), alt, neu));
  };
  const entferneKennung = (kennung: string) => {
    speichereTafel(entferneAus(tafel(), (k) => k === kennung));
  };
  const stelleAus = (kennung: string, aus: boolean) => {
    const e = mitReihenfolge(tafel());
    const ohne = e.aus.filter((k) => k !== kennung);
    const ein = aus || !raster.querySelector(`li[data-sh-id="${CSS.escape(kennung)}"][data-sh-standard-aus]`) ? e.ein : [...new Set([...(e.ein ?? []), kennung])];
    speichereTafel({ ...e, aus: aus ? [...ohne, kennung] : ohne, ...(ein && { ein }) });
  };

  const kacheln = () =>
    ([...raster.children] as HTMLElement[]).map((li) => {
      const kennung = li.dataset.shId!;
      const knopf = li.querySelector<HTMLElement>('.sh-kachel');
      return {
        li,
        kennung,
        wort: li.querySelector('.sh-wort, .sh-satztext, .sh-fototext')?.textContent?.trim() || t.foto,
        satz: fotos.find((foto) => fotoKennung(foto.id) === kennung)?.text ?? knopf?.dataset.satz ?? '',
        aus: li.hasAttribute('data-sh-ausgeblendet'),
        eigen: li.dataset.shEigen !== undefined,
      };
    });
  const nenneKachel = (kennung: string) => {
    const k = kacheln().find((x) => x.kennung === kennung);
    return k ? k.satz || k.wort : '';
  };

  const alles = () => ordneKacheln(root);

  const zeigeLeiste = (text: string, was: Zurueck | null) => {
    zurueck = was;
    el('[data-sh-rueck-text]').textContent = text;
    el('[data-sh-rueck-knopf]').hidden = !was;
    leiste.hidden = false;
    sageAn(text);
  };
  function schliesseLeiste() {
    zurueck = null;
    leiste.hidden = true;
  }

  const fokusKachel = (kennung: string) => {
    // In der Kachelverwaltung ist die Tafel verborgen: Dort zählt die Kachel der Übersicht, die erst nach dem Neuzeichnen da ist.
    if (root.dataset.shModus === 'anordnen')
      return requestAnimationFrame(() => {
        const el = root.querySelector<HTMLElement>(`.sh-anordnen-kachel[data-kennung="${CSS.escape(kennung)}"]`);
        el?.focus({ preventScroll: true });
        el?.scrollIntoView?.({ block: 'center' });
      });
    raster.querySelector<HTMLElement>(`li[data-sh-id="${CSS.escape(kennung)}"] .sh-kachel`)?.focus({ preventScroll: false });
  };
  /** „Neue Kachel“ liegt in der Kachelverwaltung; außerhalb übernimmt der Regler auf Seite 1 den Fokus. */
  const ersatzFokus = () => (neuKnopf && !neuKnopf.hidden ? neuKnopf : root.querySelector<HTMLElement>('[data-sh-anordnen-start]'));

  const zeichneSaetze = () => {
    setzeEigeneKacheln(root, 'satz', saetze.map((satz) => ({ kennung: satzKennung(satz), kachel: satzKachel(satz, bildVon(bilder, satz)) })));
    el('[data-sh-eigene]').replaceChildren(...saetze.map((satz) => Object.assign(document.createElement('li'), { textContent: satz })));
  };

  const zeichneFotos = () => {
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls = fotos.map((f) => URL.createObjectURL(f.bild));
    setzeEigeneKacheln(
      root,
      'foto',
      fotos.map((f, i) => {
        const knopf = Object.assign(document.createElement('button'), { type: 'button', className: 'sh-kachel sh-kachel-foto' });
        knopf.dataset.shFoto = String(i);
        const name = f.wort || f.text;
        knopf.setAttribute('aria-label', name ? fuelle(t.fotoZeigenLabel, { text: name }) : t.fotoZeigen);
        knopf.append(Object.assign(document.createElement('img'), { src: urls[i], alt: '' }));
        if (f.wort || f.text) knopf.append(spanne('sh-fototext', f.wort || f.text));
        return { kennung: fotoKennung(f.id), kachel: knopf };
      }),
    );
  };

  let fotosBereit: Promise<void> = Promise.resolve();
  const ladeFotos = async () => {
    try {
      fotos = await alleFotos();
      zeichneFotos();
      ordnen.zeichne(true);
      zeigeNeuVomSchreiben();
    } catch {
      fotosGehen = false;
    }
  };

  /* Status und Hervorhebung nach dem Hinzufügen: enden beim nächsten Tipp oder Seitenwechsel, nicht nach einer Zeit. */
  const beendeNeu = () => {
    raster.querySelectorAll('.sh-neu-da').forEach((li) => li.classList.remove('sh-neu-da'));
    zeige(status, '');
  };
  const hebeHervor = (kennung: string) => {
    beendeNeu();
    root.dispatchEvent(new CustomEvent('sh-zeige-kachel', { detail: kennung }));
    raster.querySelector(`li[data-sh-id="${CSS.escape(kennung)}"]`)?.classList.add('sh-neu-da');
    fokusKachel(kennung);
  };
  const speichereTausche = (paare: [string, string][]): boolean => {
    bestand.pruefe();
    const da = kacheln().filter((k) => !k.aus);
    const gueltig = paare.filter((p) => p.every((k) => da.some((x) => x.kennung === k)));
    if (!gueltig.length) return true;
    const vorher = mitReihenfolge(tafel());
    const schonVerweigert = verweigert.has(STORAGE_KEYS.SPRECHHILFE_ORDNUNG);
    speichereTafel(gueltig.reduce((o, [a, b]) => tausche(o, a, b), friereEin(vorher, da.map((k) => k.kennung), istEigeneKennung)));
    if (verweigert.has(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)) {
      tafelStand = vorher;
      if (!schonVerweigert) verweigert.delete(STORAGE_KEYS.SPRECHHILFE_ORDNUNG);
      return false;
    }
    alles();
    return true;
  };
  /** Größe und Reihenfolge gelten nur zusammen: Bliebe eine Hälfte stehen, tauschte ein zweites „Fertig“ die Kacheln zurück. */
  const speichereAnpassung = (paare: [string, string][], groesse?: Kachelgroesse): boolean => {
    const vorher = leseGroesse();
    if ((groesse && !speichereGroesse(groesse)) || !speichereTausche(paare)) {
      if (groesse) speichereGroesse(vorher);
      if (speicherfehler) speicherfehler.hidden = false;
      return false;
    }
    if (groesse) {
      if (groesse === 'standard') delete raster.dataset.shGroesse;
      else raster.dataset.shGroesse = groesse;
      root.dispatchEvent(new Event('sh-groesse'));
    }
    return true;
  };
  // Nach „Abbrechen“ ist nichts mehr ungespeichert, die Meldung wäre falsch.
  root.addEventListener('sh-modus', () => speicherfehler && (speicherfehler.hidden = verweigert.size === 0), { signal });
  const zeigeNeu = (kennung: string) => {
    hebeHervor(kennung);
    if (verweigert.size === 0) zeige(status, m.hinzugefuegt);
  };
  /** „Schreiben“ legt die Kennung ab; beim nächsten Wechsel zur Tafel öffnet sie die Seite der neuen Kachel. */
  const zeigeNeuVomSchreiben = () => {
    let kennung: string | null = null;
    try {
      kennung = sessionStorage.getItem(STORAGE_KEYS.SPRECHHILFE_NEUER_SATZ);
    } catch {
      /* ohne Sitzungsspeicher bleibt es bei Seite 1 */
    }
    if (!kennung || !raster.querySelector(`li[data-sh-id="${CSS.escape(kennung)}"]`)) return;
    try {
      sessionStorage.removeItem(STORAGE_KEYS.SPRECHHILFE_NEUER_SATZ);
    } catch {
      /* siehe oben */
    }
    zeigeNeu(kennung);
  };
  for (const art of ['pointerdown', 'keydown'] as const)
    root.addEventListener(art, (e) => !(e.target as HTMLElement).closest('[data-sh-blatt]') && beendeNeu(), { capture: true, signal });

  /* Ausgeblendete Kacheln: nur mitgelieferte, die man selbst ausgeblendet hat. */
  const ausgeblendete = () => {
    const aus = new Set(tafel().aus);
    return kacheln().filter((k) => !k.eigen && k.aus && aus.has(k.kennung));
  };
  const liste = el<HTMLUListElement>('[data-sh-ausgeblendete-liste]');
  function zeichneAusgeblendete() {
    const a = ausgeblendete();
    liste.replaceChildren(
      ...a.map((k) => {
        const li = document.createElement('li');
        const knopf = Object.assign(document.createElement('button'), { type: 'button', className: 'sh-knopf', textContent: t.einblenden });
        knopf.dataset.shEinblenden = k.kennung;
        knopf.setAttribute('aria-label', `${t.einblenden}: ${k.satz || k.wort}`);
        const bild = k.li.querySelector<SVGSVGElement>('svg.sh-bild');
        const kopie = bild && bild.style.display !== 'none' ? (bild.cloneNode(true) as SVGSVGElement) : null;
        li.append(...(kopie ? [kopie] : []), spanne('sh-ausgeblendet-wort', k.wort || k.satz), knopf);
        return li;
      }),
    );
  }

  const bildLeiste = el('[data-sh-bildwahl-leiste]');
  const symbolOriginal = [...bildLeiste.querySelectorAll<HTMLButtonElement>('[data-sh-symbol]')];
  const symbolKnoepfe = [...symbolOriginal];
  const mehrBilder = el<HTMLButtonElement>('[data-sh-mehr-bilder]');
  let bilderGezeigt = BILDER_ZUERST;
  let symbol = '';
  /** Entfernt im Blatt: gilt auch für das gespeicherte Foto oder Bild der geöffneten Kachel. */
  let bildEntfernt = false;
  const gewaehlt = () => symbol;
  const setzeSymbol = (name: string) => {
    symbol = name;
    symbolKnoepfe.forEach((k) => k.setAttribute('aria-pressed', String(k.dataset.shSymbol === name)));
  };
  const zeigeBilder = () => {
    symbolKnoepfe.forEach((k, i) => (k.hidden = i >= bilderGezeigt && k.dataset.shSymbol !== symbol));
    mehrBilder.hidden = bilderGezeigt >= symbolKnoepfe.length;
  };
  /** Einmal beim Öffnen der Symbolwahl: Während man wählt, bleibt jedes Symbol an seinem Platz. */
  const sortiereBilder = () => {
    const woerter = `${wortFeld.value} ${satzFeld.value}`
      .toLowerCase()
      .split(/[\s.,!?;:„“"()]+/)
      .filter((w) => w.length >= 2);
    const trefferWert = (knopf: HTMLElement) => {
      if (symbol && knopf.dataset.shSymbol === symbol) return 3;
      const alt = (knopf.dataset.wort ?? '').replace(/\u00ad/g, '').toLowerCase();
      if (!woerter.length || !alt) return 0;
      if (woerter.some((w) => alt === w)) return 2;
      if (woerter.some((w) => alt.includes(w) || w.includes(alt))) return 1;
      return 0;
    };
    const geordnet = [...symbolOriginal].sort((a, b) => trefferWert(b) - trefferWert(a));
    bildLeiste.replaceChildren(...geordnet);
    symbolKnoepfe.splice(0, symbolKnoepfe.length, ...geordnet);
    zeigeBilder();
  };
  mehrBilder.addEventListener(
    'click',
    () => {
      const bisher = bilderGezeigt;
      bilderGezeigt += BILDER_MEHR;
      zeigeBilder();
      // Der Knopf verschwindet mit dem letzten Symbol; der Fokus geht auf das erste neue.
      symbolKnoepfe[bisher]?.focus();
    },
    { signal },
  );

  let standardBildFallback = '';

  const aktuellesBildVonForm = () => symbol || (offen.art === 'fest' && !bildEntfernt ? standardBildFallback : '');
  const gespeichertesFoto = () => (offen.art === 'foto' && !bildEntfernt ? offen.foto.bild : null);
  const fotoDa = () => Boolean(neuesBild || verkleinert || gespeichertesFoto());

  /** Anhören braucht Text, Speichern Text oder ein Foto. Gesperrt bleiben beide an ihrem Platz, statt eine Fehlermeldung zu erzeugen. */
  const nichtsZuSpeichern = () => {
    const satz = bereinigeSatz(satzFeld.value);
    return offen.art === 'fest' ? offen.hatSatz && !satz : !satz && !fotoDa();
  };
  const pruefeKnoepfe = () => {
    anhoerenKnopf.setAttribute('aria-disabled', String(!(bereinigeSatz(satzFeld.value) || bereinigeWort(wortFeld.value))));
    speichernKnopf.setAttribute('aria-disabled', String(nichtsZuSpeichern()));
  };

  const aktualisiereBild = () => {
    const bild = aktuellesBildVonForm();
    const foto = neuesBild ?? gespeichertesFoto();
    if (vorschauUrl) URL.revokeObjectURL(vorschauUrl);
    vorschauUrl = foto ? URL.createObjectURL(foto) : '';
    const stufe = offen.art === 'fest' && !bild ? standard.get(offen.kennung)?.stufe : undefined;
    const bildBox = el('[data-sh-aktuelles-bild]');
    bildBox.replaceChildren(...(foto ? [Object.assign(document.createElement('img'), { src: vorschauUrl, alt: '' })]
      : bild ? [bildElement(kachelbild(bild))] : stufe !== undefined ? [erstelleSkalaSpan(stufe)] : []));
    const da = bildBox.childElementCount > 0;
    const muster = [...raster.querySelectorAll<HTMLElement>('.sh-kachel')].find((k) => k.clientWidth > 0 && k.clientHeight > 0);
    if (muster) {
      const s = getComputedStyle(muster);
      const breite = muster.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
      const hoehe = muster.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom);
      if (breite > 0 && hoehe > 0) bildBox.style.setProperty('--sh-kachel-format', String(breite / hoehe));
    }
    el('[data-sh-bild-vorschau]').hidden = !da;
    el('[data-sh-bild-hinzu]').hidden = da;
    el('[data-sh-bild-entfernen]').hidden = !(foto || bild);
    pruefeKnoepfe();
  };
  const bildKnopf = () => el(el('[data-sh-bild-vorschau]').hidden ? '[data-sh-bild-hinzu]' : '[data-sh-bild-aendern]');

  const folgeSichtfeld = () => {
    const v = window.visualViewport;
    if (!v) return;
    blatt.style.setProperty('--sh-hoehe', `${v.height}px`);
    blatt.style.setProperty('--sh-oben', `${v.offsetTop}px`);
  };
  window.visualViewport?.addEventListener('resize', folgeSichtfeld, { signal });
  window.visualViewport?.addEventListener('scroll', folgeSichtfeld, { signal });

  const ordnen = anordnen(root, signal, {
    raster,
    bereit: () => fotosBereit,
    groesse: () => pruefeGroesse(raster.dataset.shGroesse),
    seiten: (groesse) => {
      const da = new Map(kacheln().filter((k) => !k.aus).map((k) => [k.kennung, { kennung: k.kennung, wort: kurz(k.wort), li: k.li }]));
      return bildeSeiten([...da.keys()], istEigeneKennung, jeSeite(groesse), tafel()).map((s) => s.map((k) => da.get(k)!));
    },
    speichere: speichereAnpassung,
    getauscht: t.getauscht,
    ausgeblendet: () => ausgeblendete().length,
    hebeHervor: (k) => hebeHervor(k),
    schliesseLeiste,
  });
  const alleDialoge = [blatt];
  const richteBlattAus = (zielDialog: HTMLDialogElement = blatt) => richteBlattAmRahmenAus(zielDialog, root);
  const oeffneDialog = (d: HTMLDialogElement) => {
    richteBlattAus(d);
    if (d.showModal) d.showModal();
    else d.setAttribute('open', '');
  };
  const schliesseDialog = (d: HTMLDialogElement) => {
    stoppe();
    if (d.close) d.close();
    else d.removeAttribute('open');
  };
  window.addEventListener('resize', () => alleDialoge.forEach((d) => d.open && richteBlattAus(d)), { signal });
  window.addEventListener('scroll', () => alleDialoge.forEach((d) => d.open && richteBlattAus(d)), { passive: true, signal });

  const vorschlagKurztext = () => {
    const text = satzFeld.value.trim().replace(/[.!?…]+$/u, '');
    const gekuerzt = document.documentElement.lang === 'de' ? text.replace(/^(?:Ich (?:möchte|brauche|hätte gern)\s+(?:(?:einen?|eine|etwas)\s+)?|Bitte\s+)/iu, '') : text;
    return bereinigeWort(gekuerzt || text);
  };
  const entwurf = () => JSON.stringify([satzFeld.value, wortFeld.value, aktuellesBildVonForm(), offen.art === 'foto' && bildEntfernt]);
  let originalEntwurf = '';
  let sheetAusloeser: HTMLElement | null = null;
  /** Läuft noch eine Verkleinerung, wartet „Speichern“ darauf; ein Ergebnis für ein früheres Blatt verfällt. */
  let verkleinert: Promise<boolean> | null = null;
  let wahlNr = 0;
  const verwirfWahl = () => {
    wahlNr++;
    verkleinert = null;
    fotoLaedt.hidden = true;
  };
  type Ansicht = 'blatt' | 'themen' | 'saetze' | 'bild' | 'symbole';
  let ansicht: Ansicht = 'blatt';
  let themaKnopf: HTMLElement | null = null;
  let vorErsetzen: { satz: string; wort: string; bild: string; ohneWortfeld: boolean } | null = null;
  const ersetzt = el('[data-sh-ersetzt]');
  const zeigeAnsicht = (neu: Ansicht, fokus?: HTMLElement | null) => {
    ansicht = neu;
    blatt.dataset.ansicht = neu;
    formular.hidden = neu !== 'blatt';
    el('[data-sh-themen]').hidden = neu !== 'themen';
    el('[data-sh-saetze]').hidden = neu !== 'saetze';
    el('[data-sh-bildquellen]').hidden = neu !== 'bild';
    el('[data-sh-bildwahl]').hidden = neu !== 'symbole';
    const zuText = el('[data-sh-zu-text]');
    const neuBlatt = blatt.hasAttribute('data-neu');
    zuText.textContent = (neu !== 'blatt' ? zuText.dataset.zurueck : neuBlatt ? zuText.dataset.abbrechen : zuText.dataset.schliessen) ?? '';
    const titel: Record<Ansicht, () => string> = {
      blatt: () => (neuBlatt ? m.neu : m.editor),
      themen: () => m.satzvorschlaege,
      saetze: () => themaKnopf?.textContent?.trim() ?? '',
      bild: () => (el('[data-sh-bild-vorschau]').hidden ? m.bildHinzufuegen : m.bildAendern),
      symbole: () => m.symbolAuswaehlen,
    };
    el('[data-sh-blatt-titel]').textContent = titel[neu]();
    blatt.scrollTop = 0;
    fokus?.focus();
  };
  const oeffneThema = (knopf: HTMLElement) => {
    themaKnopf = knopf;
    el('[data-sh-saetze]').replaceChildren(
      ...(knopf.dataset.aussagen ?? '').split(' ').flatMap((id) => {
        const v = standard.get(id);
        if (!v?.satz) return [];
        const zeile = Object.assign(document.createElement('button'), { type: 'button', className: 'sh-knopf sh-bild-aendern' });
        zeile.dataset.shVorschlag = id;
        zeile.append(
          Object.assign(document.createElement('img'), { className: 'sh-vorschlag-bild', src: kachelbild(v.bild), alt: '' }),
          Object.assign(document.createElement('span'), { textContent: v.satz }),
        );
        const li = document.createElement('li');
        li.append(zeile);
        return [li];
      }),
    );
    zeigeAnsicht('saetze', el('[data-sh-saetze] button'));
  };
  /** Feste Kacheln haben nur Symbole; dann führt „Bild hinzufügen“ ohne Zwischenschritt dorthin. */
  const nurSymbole = () => offen.art === 'fest' || !fotosGehen;
  const oeffneSymbole = () => {
    bilderGezeigt = BILDER_ZUERST;
    sortiereBilder();
    zeigeAnsicht('symbole', symbolKnoepfe.find((k) => k.dataset.shSymbol === symbol) ?? symbolKnoepfe[0]);
  };
  const oeffneBildwahl = () => {
    if (nurSymbole()) return oeffneSymbole();
    // Am Rechner ohne Touch öffnete „Foto aufnehmen“ nur denselben Dateidialog wie „Foto auswählen“.
    el('[data-sh-kamera-zeile]').hidden = window.matchMedia?.('(pointer: coarse)').matches !== true;
    zeigeAnsicht('bild', el('[data-sh-bildquellen] li:not([hidden]) button'));
  };
  const setzeFelder = (satz: string, wort: string, bild: string) => {
    satzFeld.value = satz;
    wortFeld.value = wort;
    // Ein eigenes Foto hat Vorrang vor dem Bild des Vorschlags.
    if (!neuesBild && !verkleinert) {
      setzeSymbol(bild);
      if (bild) bildEntfernt = false;
    }
    aktualisiereBild();
  };
  const uebernimmVorschlag = (id: string) => {
    const v = standard.get(id);
    if (!v?.satz) return;
    const ueberschreibt = satzFeld.value.trim() !== '' && bereinigeSatz(satzFeld.value) !== v.satz;
    vorErsetzen = ueberschreibt ? { satz: satzFeld.value, wort: wortFeld.value, bild: gewaehlt(), ohneWortfeld: Boolean(el('[data-sh-kachelfelder]').hidden) } : null;
    setzeFelder(v.satz, v.wort.replace(/\u00ad/g, ''), v.bild);
    el('[data-sh-kachelfelder]').hidden = false;
    ersetzt.hidden = !ueberschreibt;
    el('[data-sh-ersetzt-text]').textContent = ueberschreibt ? t.textErsetzt : '';
    // Nicht ins Textfeld: Die Tastatur verdeckte sonst den übernommenen Satz und sein Bild.
    zeigeAnsicht('blatt', anhoerenKnopf);
  };
  const oeffneBlatt = (was: Offen, vorgabe = '') => {
    verwirfWahl();
    sheetAusloeser = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    offen = was;
    neuesBild = null;
    bildEntfernt = false;
    standardBildFallback = '';
    bilderGezeigt = BILDER_ZUERST;
    wahl.value = '';
    kamera.value = '';
    zeige(fehler, '');
    zeige(bildFehler, '');
    schliesseLeiste();
    frage.hidden = true;
    el('[data-sh-blatt-titel]').textContent = was.art === 'neu' ? m.neu : m.editor;
    blatt.toggleAttribute('data-neu', was.art === 'neu');
    const zuText = el('[data-sh-zu-text]');
    zuText.textContent = (was.art === 'neu' ? zuText.dataset.abbrechen : zuText.dataset.schliessen) ?? '';
    el('[data-sh-verwerfen-frage]').hidden = true;
    folgeSichtfeld();
    formular.hidden = false;
    const satzLabel = formular.querySelector<HTMLElement>('label[for="sh-neuer-satz"]');
    el('[data-sh-kachelfelder]').hidden = was.art === 'neu';
    el('[data-sh-ausblenden]').hidden = was.art !== 'fest';
    el('[data-sh-vorschlaege]').hidden = was.art !== 'neu';
    ersetzt.hidden = true;
    vorErsetzen = null;
    el('[data-sh-position]').hidden = was.art === 'neu' || kacheln().filter((k) => !k.aus).length < 2;
    anschluss = null;
    if (was.art === 'fest') {
      const orig = standard.get(was.kennung)!;
      const ov = kachelAenderungen[was.kennung];
      satzFeld.hidden = !was.hatSatz;
      if (satzLabel) satzLabel.hidden = !was.hatSatz;
      satzFeld.value = was.hatSatz ? (ov?.s ?? orig.satz ?? '') : '';
      wortFeld.value = ov?.w ?? orig.wort;
      const aktuellesBild = ov?.b !== undefined ? ov.b : orig.bild;
      standardBildFallback = aktuellesBild;
      setzeSymbol(aktuellesBild);
      anhoerenKnopf.hidden = !was.hatSatz;
      el('[data-sh-neu-senden-text]').textContent = t.speichern;
      el('[data-sh-kachel-loeschen]').hidden = true;
    } else {
      satzFeld.hidden = false;
      if (satzLabel) satzLabel.hidden = false;
      const extra = was.art === 'satz' ? bildVon(bilder, was.satz) : undefined;
      satzFeld.value = was.art === 'satz' ? was.satz : was.art === 'foto' ? was.foto.text : vorgabe;
      wortFeld.value = was.art === 'foto' ? (was.foto.wort ?? '') : (extra?.w ?? '');
      setzeSymbol(extra?.b ?? '');
      anhoerenKnopf.hidden = false;
      el('[data-sh-neu-senden-text]').textContent = t.speichern;
      el('[data-sh-kachel-loeschen]').hidden = was.art === 'neu';
    }
    aktualisiereBild();
    originalEntwurf = entwurf();
    zeigeAnsicht('blatt');
    oeffneDialog(blatt);
    // Nicht ins Textfeld (die Tastatur verdeckte „Bild hinzufügen“) und nicht auf „Abbrechen“ (WebKit zeigt dort einen Ring).
    el('[data-sh-blatt-titel]').focus();
  };
  const schliesseBlatt = () => {
    verwirfWahl();
    schliesseDialog(blatt);
    frage.hidden = true;
  };

  /** Was nach dem Schließen folgt, wenn jemand das Blatt über „Position ändern“ verlässt. */
  let anschluss: (() => void) | null = null;
  const fuehreFort = () => {
    const dann = anschluss;
    anschluss = null;
    // Das Ereignis `close` kommt später und nähme dem Anordnen-Modus den Fokus.
    if (dann) sheetAusloeser = null;
    schliesseBlatt();
    dann?.();
  };
  /** Ein getippter neuer Satz geht nicht durch einen Fehltipp verloren. */
  const verlasseBlatt = (dann: (() => void) | null = null) => {
    if (ansicht === 'saetze') return zeigeAnsicht('themen', themaKnopf);
    if (ansicht === 'themen') return zeigeAnsicht('blatt', el('[data-sh-vorschlaege]'));
    if (ansicht === 'symbole' && !nurSymbole()) return zeigeAnsicht('bild', el('[data-sh-symbol-wahl]'));
    if (ansicht === 'symbole' || ansicht === 'bild') return zeigeAnsicht('blatt', bildKnopf());
    anschluss = dann;
    if (!neuesBild && !verkleinert && entwurf() === originalEntwurf) return fuehreFort();
    el('[data-sh-verwerfen-frage]').hidden = false;
    el('[data-sh-weiter]').focus();
  };
  macheBlattSchliessbar(blatt, () => verlasseBlatt(), signal);
  blatt.addEventListener(
    'cancel',
    (e) => {
      // Auch eine abgebrochene Dateiauswahl meldet `cancel`, das bis hierher aufsteigt.
      if (e.target !== blatt) return;
      e.preventDefault();
      verlasseBlatt();
    },
    { signal },
  );
  macheBlattSchliessbar(versteckt, () => schliesseDialog(versteckt), signal);
  alleDialoge.push(versteckt);
  let eingeblendet = '';
  versteckt.addEventListener(
    'close',
    () => {
      if (eingeblendet) hebeHervor(eingeblendet);
      else ersatzFokus()?.focus();
      eingeblendet = '';
    },
    { signal },
  );
  blatt.addEventListener('close', () => sheetAusloeser?.isConnected && sheetAusloeser.focus(), { signal });

  const speichereStandard = (satz: string, wort: string, bild: string): string => {
    if (offen.art !== 'fest') return '';
    if (offen.hatSatz && !satz) return t.leerFeld;
    const orig = standard.get(offen.kennung)!;
    const neuWort = wort || (offen.hatSatz ? satz : orig.wort);
    const eintragNeu: StandardAenderung = {
      ...(neuWort !== orig.wort && { w: neuWort }),
      ...(offen.hatSatz && satz !== orig.satz && { s: satz }),
      ...(bild !== orig.bild && { b: bild }),
    };
    const naechste = { ...kachelAenderungen };
    if (Object.keys(eintragNeu).length > 0) naechste[offen.kennung] = eintragNeu;
    else delete naechste[offen.kennung];
    kachelAenderungen = naechste;
    merke(STORAGE_KEYS.SPRECHHILFE_KACHELN, kachelAenderungen);
    wendeStandardAn();
    zuletztGespeichert = offen.kennung;
    return '';
  };

  const speichereSatz = (satz: string, wort: string, bild: string): string => {
    if (!satz) return t.leerFeld;
    const index = offen.art === 'satz' ? saetze.indexOf(offen.satz) : -1;
    if (index < 0) {
      if (saetze.includes(satz)) return t.schonDa;
      if (saetze.length >= EIGENE_MAX_ANZAHL) return fuelle(t.voll, { max: EIGENE_MAX_ANZAHL });
    }
    const neu = index < 0 ? [...saetze, satz] : ersetzeSatz(saetze, index, satz);
    if (!neu) return t.schonDa;
    if (offen.art === 'satz') {
      delete bilder[offen.satz];
      speichereSaetze(neu);
      if (wort || bild) bilder = { ...bilder, [satz]: { ...(wort && { w: wort }), ...(bild && { b: bild }) } };
      merke(STORAGE_KEYS.SPRECHHILFE_SATZBILDER, bilder);
      zeichneSaetze();
      ersetzeKennung(offen.kennung, satzKennung(satz));
    } else {
      if (wort || bild) bilder = { ...bilder, [satz]: { ...(wort && { w: wort }), ...(bild && { b: bild }) } };
      speichereSaetze(neu);
      if (offen.art === 'foto') ersetzeKennung(offen.kennung, satzKennung(satz));
      else {
        haengeAn(satzKennung(satz));
        trackUmami('sprechhilfe-satz-neu');
      }
      zeichneSaetze();
    }
    zuletztGespeichert = satzKennung(satz);
    return '';
  };

  /** Foto entfernt oder durch ein Symbol ersetzt: Aus der Fotokachel wird an ihrem Platz eine Satzkachel. */
  const fotoWirdSatz = async (satz: string, wort: string, bild: string): Promise<string> => {
    if (offen.art !== 'foto') return '';
    if (!satz) return t.leerFeld;
    if (saetze.includes(satz)) return t.schonDa;
    if (saetze.length >= EIGENE_MAX_ANZAHL) return fuelle(t.voll, { max: EIGENE_MAX_ANZAHL });
    const { foto } = offen;
    try {
      await loescheFoto(foto.id);
    } catch {
      return t.fotoNichtGeloescht;
    }
    fotos = fotos.filter((f) => f.id !== foto.id);
    zeichneFotos();
    return speichereSatz(satz, wort, bild);
  };

  const speichereAlsFoto = async (text: string, wort: string): Promise<string> => {
    const alt = offen.art === 'foto' ? offen.foto : null;
    const bild = neuesBild ?? alt?.bild;
    if (!bild) return '';
    if (!alt && fotos.length >= FOTO_MAX_ANZAHL) return fuelle(t.fotosVoll, { max: FOTO_MAX_ANZAHL });
    const foto: Foto = { id: alt?.id ?? crypto.randomUUID(), bild, text: bereinigeFotoText(text), erstellt: alt?.erstellt ?? Date.now(), ...(wort && { wort }) };
    try {
      if (alt) await speichereFoto(foto);
      else await neuesFoto(foto);
      fotos = await alleFotos();
    } catch {
      return t.fotoNichtGespeichert;
    }
    bleibtGespeichert();
    if (offen.art === 'neu') haengeAn(fotoKennung(foto.id));
    zeichneFotos();
    if (offen.art === 'satz') {
      const satz = offen.satz;
      speichereSaetze(saetze.filter((s) => s !== satz));
      zeichneSaetze();
      ersetzeKennung(offen.kennung, fotoKennung(foto.id));
    }
    zuletztGespeichert = fotoKennung(foto.id);
    return '';
  };

  const loesche = async () => {
    bestand.pruefe();
    const vorher = mitReihenfolge(tafel());
    if (offen.art === 'satz') {
      const { satz, kennung } = offen;
      const was: Zurueck = { art: 'satz', satz, index: saetze.indexOf(satz), bild: bildVon(bilder, satz), tafel: vorher };
      const platz = platzVon(kennung);
      entferneKennung(kennung);
      speichereSaetze(saetze.filter((s) => s !== satz));
      schliesseBlatt();
      zeichneSaetze();
      sheetAusloeser = null;
      zeigeLeiste(fuelle(t.geloescht, { satz }), was);
      fokusAmPlatz(platz);
    } else if (offen.art === 'foto') {
      const { foto, kennung } = offen;
      // Firefox und Safari können ein Bild aus der Datenbank nicht neu speichern, wenn sein Eintrag gelöscht ist.
      // Lässt es sich nicht lesen, bleibt das Löschen trotzdem möglich.
      const bild = await foto.bild
        .arrayBuffer()
        .then((daten) => new Blob([daten], { type: foto.bild.type }))
        .catch(() => foto.bild);
      const was: Zurueck = { art: 'foto', foto: { ...foto, bild }, tafel: vorher };
      try {
        await loescheFoto(foto.id);
      } catch {
        zeige(fehler, t.fotoNichtGeloescht);
        return;
      }
      const platz = platzVon(kennung);
      entferneKennung(kennung);
      fotos = fotos.filter((f) => f.id !== foto.id);
      schliesseBlatt();
      zeichneFotos();
      const name = foto.wort || foto.text;
      sheetAusloeser = null;
      zeigeLeiste(name ? fuelle(t.geloescht, { satz: name }) : t.fotoGeloescht, was);
      fokusAmPlatz(platz);
    }
  };

  const blendeAus = () => {
    if (offen.art !== 'fest') return;
    const { kennung } = offen;
    const name = nenneKachel(kennung);
    bestand.pruefe();
    const platz = platzVon(kennung);
    stelleAus(kennung, true);
    sheetAusloeser = null;
    schliesseBlatt();
    zeigeLeiste(fuelle(t.ausgeblendetMeldung, { satz: name }), { art: 'aus', kennung });
    fokusAmPlatz(platz);
  };

  const nimmZurueck = async () => {
    const was = zurueck;
    schliesseLeiste();
    if (!was) return;
    bestand.pruefe();
    if (was.art === 'aus') {
      stelleAus(was.kennung, false);
      fokusKachel(was.kennung);
    } else if (was.art === 'satz') {
      if (was.bild) bilder = { ...bilder, [was.satz]: was.bild };
      speichereSaetze(setzeWiederEin(saetze, was.satz, was.index));
      zeichneSaetze();
      speichereTafel(was.tafel);
      alles();
      fokusKachel(satzKennung(was.satz));
    } else {
      try {
        await speichereFoto(was.foto);
        fotos = await alleFotos();
        zeichneFotos();
        speichereTafel(was.tafel);
        alles();
        fokusKachel(fotoKennung(was.foto.id));
      } catch {
        zeigeLeiste(t.fotoNichtZurueck, null);
      }
    }
  };

  /** Nach dem Ausblenden oder Löschen: die Kachel am selben Platz, sonst die letzte der Seite, sonst „Hinzufügen“. */
  const seitenKacheln = () => [...raster.querySelectorAll<HTMLElement>(':scope > li')].filter((li) => !li.hasAttribute('data-sh-ausgeblendet') && !li.hasAttribute('data-sh-aus'));
  const platzVon = (kennung: string) => seitenKacheln().findIndex((li) => li.dataset.shId === kennung);
  const fokusAmPlatz = (platz: number) =>
    queueMicrotask(() => {
      const rest = seitenKacheln();
      const ziel = rest.length > 0 ? rest[Math.min(Math.max(platz, 0), rest.length - 1)].querySelector<HTMLElement>('.sh-kachel') : ersatzFokus();
      (ziel ?? ersatzFokus())?.focus();
    });
  /** „Bearbeiten“ in der Großanzeige: schließt sie und öffnet das Blatt der gezeigten Kachel. */
  const bearbeite = (kennung: string) => {
    const li = raster.querySelector<HTMLElement>(`:scope > li[data-sh-id="${CSS.escape(kennung)}"]`);
    if (!li) return;
    const satz = li.dataset.shEigen === 'satz' ? saetze.find((s) => satzKennung(s) === kennung) : undefined;
    const foto = li.dataset.shEigen === 'foto' ? fotos.find((f) => fotoKennung(f.id) === kennung) : undefined;
    if (gross) schliesseDialog(gross);
    fokusKachel(kennung);
    if (satz) oeffneBlatt({ art: 'satz', kennung, satz });
    else if (foto) oeffneBlatt({ art: 'foto', kennung, foto });
    else if (standard.has(kennung)) oeffneBlatt({ art: 'fest', kennung, hatSatz: standard.get(kennung)!.satz !== undefined });
  };

  // Auf Seite 1 liegt der Regler, wo ab Seite 2 „Zurück“ steht: Ein schneller zweiter Tipp nach dem Zurückblättern
  // öffnete sonst die Kachelverwaltung. Tastatur und Schaltersteuerung (`detail` 0) bleiben frei.
  let geblaettertUm = -Infinity;
  root.addEventListener('click', (e) => (e.target as HTMLElement).closest('[data-sh-seite], .sh-anfang') && (geblaettertUm = performance.now()), { capture: true, signal });
  root.addEventListener(
    'click',
    (e) => {
      const ziel = e.target as HTMLElement;
      const treffer = (s: string) => ziel.closest<HTMLElement>(s);
      const bearbeiten = treffer('[data-sh-gross-bearbeiten]');
      if (bearbeiten) return bearbeite(bearbeiten.dataset.shKennung ?? '');
      if (treffer('[data-sh-kachel-neu]')) return oeffneBlatt({ art: 'neu' });
      if (treffer('[data-sh-anordnen-start]')) return e.detail !== 0 && performance.now() - geblaettertUm < SPERRE_NACH_OEFFNEN_MS ? undefined : ordnen.starte();
      if (treffer('[data-sh-anordnen-ausgeblendete]')) return oeffneDialog(versteckt);
      const ein = treffer('[data-sh-einblenden]');
      if (ein) {
        const knoepfe = () => [...liste.querySelectorAll<HTMLElement>('[data-sh-einblenden]')];
        const index = knoepfe().indexOf(ein);
        eingeblendet = ein.dataset.shEinblenden!;
        stelleAus(eingeblendet, false);
        ordnen.zeichne();
        const rest = knoepfe();
        if (rest.length === 0) {
          schliesseDialog(versteckt);
          // Im Anordnen-Modus verschwindet mit dem letzten Eintrag auch der Knopf, der das Blatt geöffnet hat.
          if (root.dataset.shModus === 'anordnen') root.querySelector<HTMLElement>('.sh-titel')?.focus({ preventScroll: true });
        }
        else rest[Math.min(index, rest.length - 1)].focus();
        return;
      }
      if (treffer('[data-sh-ausgeblendete-zu]')) return schliesseDialog(versteckt);
      if (treffer('[data-sh-bild-hinzu], [data-sh-bild-aendern]')) return oeffneBildwahl();
      if (treffer('[data-sh-symbol-wahl]')) return oeffneSymbole();
      if (treffer('[data-sh-foto-kamera-knopf]')) return kamera.click();
      const symbolKnopf = treffer('[data-sh-symbol]');
      if (symbolKnopf && box.contains(symbolKnopf)) {
        verwirfWahl();
        neuesBild = null;
        bildEntfernt = false;
        zeige(bildFehler, '');
        setzeSymbol(symbolKnopf.dataset.shSymbol ?? '');
        // Ein Symbol allein ist kein Satz: Sein Wort steht sichtbar im Feld und lässt sich ändern.
        if (offen.art !== 'fest' && !satzFeld.value.trim()) satzFeld.value = (symbolKnopf.dataset.wort ?? '').replace(/\u00ad/g, '');
        ersetzt.hidden = true;
        vorErsetzen = null;
        aktualisiereBild();
        return zeigeAnsicht('blatt', el('[data-sh-bild-aendern]'));
      }
      if (treffer('[data-sh-bild-entfernen]')) {
        verwirfWahl();
        neuesBild = null;
        bildEntfernt = true;
        setzeSymbol('');
        zeige(bildFehler, '');
        aktualisiereBild();
        return bildKnopf().focus();
      }
      if (treffer('[data-sh-blatt] [data-sh-anhoeren]')) {
        if (anhoerenKnopf.getAttribute('aria-disabled') === 'true') return;
        // Ein zweiter Tipp hält an, statt den Satz doppelt zu sprechen.
        if (tonLaeuft()) stoppe();
        else if (!sprichtGerade()) sprich(bereinigeSatz(satzFeld.value) || bereinigeWort(wortFeld.value));
        return;
      }
      if (treffer('[data-sh-blatt-zu]')) return verlasseBlatt();
      if (treffer('[data-sh-vorschlaege]')) return zeigeAnsicht('themen', el('[data-sh-themen] button'));
      const thema = treffer('[data-sh-thema]');
      if (thema) return oeffneThema(thema);
      const vorschlag = treffer('[data-sh-vorschlag]');
      if (vorschlag?.dataset.shVorschlag) return uebernimmVorschlag(vorschlag.dataset.shVorschlag);
      if (treffer('[data-sh-ersetzt-zurueck]') && vorErsetzen) {
        setzeFelder(vorErsetzen.satz, vorErsetzen.wort, vorErsetzen.bild);
        el('[data-sh-kachelfelder]').hidden = vorErsetzen.ohneWortfeld;
        vorErsetzen = null;
        ersetzt.hidden = true;
        return anhoerenKnopf.focus();
      }
      if (treffer('[data-sh-position]') && offen.art !== 'neu') {
        const { kennung } = offen;
        return verlasseBlatt(() => ordnen.starte(kennung));
      }
      if (treffer('[data-sh-verwerfen]')) return fuehreFort();
      if (treffer('[data-sh-weiter]')) {
        anschluss = null;
        el('[data-sh-verwerfen-frage]').hidden = true;
        return el('[data-sh-blatt-zu]').focus();
      }
      if (treffer('[data-sh-foto-neu]')) return wahl.click();
      if (treffer('[data-sh-ausblenden]')) return blendeAus();
      if (treffer('[data-sh-kachel-loeschen]')) {
        frage.hidden = false;
        el('[data-sh-loeschen-nein]').focus();
        return;
      }
      if (treffer('[data-sh-loeschen-nein]')) {
        frage.hidden = true;
        return el('[data-sh-kachel-loeschen]').focus();
      }
      if (treffer('[data-sh-loeschen-ja]')) return void loesche();
      if (treffer('[data-sh-rueck-knopf]')) return void nimmZurueck();
      if (treffer('[data-sh-rueck-zu]')) return schliesseLeiste();
    },
    { signal },
  );

  formular.addEventListener(
    'input',
    () => {
      zeige(fehler, '');
      ersetzt.hidden = true;
      vorErsetzen = null;
      pruefeKnoepfe();
    },
    { signal },
  );

  const nimmFoto = (feld: HTMLInputElement) => {
    const datei = feld.files?.[0];
    if (!datei) return;
    verwirfWahl();
    const nr = wahlNr;
    zeige(bildFehler, '');
    zeige(fehler, '');
    fotoLaedt.hidden = false;
    // Zurück zum Blatt, noch während das Foto verkleinert wird: Man sieht, dass etwas geschieht.
    zeigeAnsicht('blatt', bildKnopf());
    verkleinert = (async () => {
      try {
        const bild = await verkleinere(datei);
        if (nr !== wahlNr) return false;
        neuesBild = bild;
        bildEntfernt = false;
        setzeSymbol('');
        aktualisiereBild();
        el('[data-sh-bild-aendern]').focus();
        return true;
      } catch {
        if (nr === wahlNr) zeige(bildFehler, t.fotoKaputt);
        return false;
      } finally {
        if (nr === wahlNr) {
          verkleinert = null;
          fotoLaedt.hidden = true;
          feld.value = '';
          pruefeKnoepfe();
        }
      }
    })();
    pruefeKnoepfe();
  };
  wahl.addEventListener('change', () => nimmFoto(wahl), { signal });
  kamera.addEventListener('change', () => nimmFoto(kamera), { signal });

  let speichert = false;
  formular.addEventListener(
    'submit',
    async (e) => {
      e.preventDefault();
      // Ein Foto zu speichern dauert; ein zweiter Tipp legte es doppelt an.
      if (speichert) return;
      speichert = true;
      try {
        // Scheitert das Foto, steht die Meldung schon da; ohne Foto zu speichern wäre nicht, was der Mensch wollte.
        if (verkleinert && !(await verkleinert)) return;
        // Auch Enter im Wortfeld sendet; ohne Inhalt gibt es nichts zu speichern und keine Meldung.
        if (nichtsZuSpeichern()) return;
        bestand.pruefe();
        const art = offen.art;
        const satz = bereinigeSatz(satzFeld.value);
        const mitBild = Boolean(neuesBild || aktuellesBildVonForm() || gespeichertesFoto());
        const wort = bereinigeWort(wortFeld.value) || (art !== 'fest' && mitBild ? vorschlagKurztext() : '');
        const meldung =
          offen.art === 'fest'
            ? speichereStandard(satz, wort, aktuellesBildVonForm())
            : neuesBild || (gespeichertesFoto() && !symbol)
              ? await speichereAlsFoto(satz, wort)
              : offen.art === 'foto'
                ? await fotoWirdSatz(satz, wort, aktuellesBildVonForm())
                : speichereSatz(satz, wort, aktuellesBildVonForm());
        zeige(fehler, meldung);
        if (meldung) {
          haptik('warnung');
          return;
        }
        haptik('erfolg');
        sheetAusloeser = null;
        schliesseBlatt();
        alles();
        if (art === 'neu') zeigeNeu(zuletztGespeichert);
        else fokusKachel(zuletztGespeichert);
      } catch {
        zeige(fehler, t.speichernGesperrt);
        haptik('warnung');
      } finally {
        speichert = false;
      }
    },
    { signal },
  );

  root.querySelector('[data-sh-start]')?.addEventListener(
    'click',
    (e) => {
      const knopf = (e.target as HTMLElement).closest<HTMLElement>('[data-sh-foto]');
      if (!knopf) return;
      const i = Number(knopf.dataset.shFoto);
      zeigeGross(fotos[i].text || fotos[i].wort || '', knopf, urls[i]);
    },
    { signal },
  );

  const ladeNeu = () => {
    saetze = ladeEigene(lies(STORAGE_KEYS.SPRECHHILFE_SAETZE));
    bilder = ladeSatzbilder(lies(STORAGE_KEYS.SPRECHHILFE_SATZBILDER));
    zeichneSaetze();
    fotosBereit = ladeFotos();
  };
  root.addEventListener('sh-meine-neu', ladeNeu, { signal });
  const bestand = beobachteBestand(signal, () => {
    if (verweigert.size > 0) return;
    kachelAenderungen = ladeStandardAenderungen();
    wendeStandardAn();
    ladeNeu();
    raster.dataset.shGemerkt = JSON.stringify(ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG))[TAFEL] ?? null);
  });

  signal.addEventListener('abort', () => {
    urls.forEach((u) => URL.revokeObjectURL(u));
    if (vorschauUrl) URL.revokeObjectURL(vorschauUrl);
  });

  zeichneSaetze();
  ordnen.zeichne();
  fotosBereit = ladeFotos();
  zeichneAusgeblendete();
  const pfad = location.pathname;
  const folgeAdresse = () => {
    // Beim Zurück-Wechsel auf eine andere Seite ändert sich location.pathname bereits vor dem Seitenwechsel.
    const { hash } = location;
    if (location.pathname !== pfad || ![BEARBEITEN, HINZUFUEGEN, AUSGEBLENDETE].includes(hash)) return;
    history.replaceState(history.state, '', `${location.pathname}${location.search}`);
    if (hash === HINZUFUEGEN) oeffneBlatt({ art: 'neu' });
    else if (hash === AUSGEBLENDETE && ausgeblendete().length > 0) oeffneDialog(versteckt);
  };
  folgeAdresse();
  zeigeNeuVomSchreiben();
  window.addEventListener('hashchange', folgeAdresse, { signal });
}

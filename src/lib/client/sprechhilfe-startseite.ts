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
import { sprich, stoppe } from './sprechhilfe-sprechen';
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
/** So viele Bilder zeigt das Blatt zuerst; „Mehr Bilder“ legt je Tipp weitere dazu. */
const BILDER_ZUERST = 8;
const BILDER_MEHR = 9;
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
  const fehler = el('[data-sh-fehler]');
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

  const fokusKachel = (kennung: string) =>
    raster.querySelector<HTMLElement>(`li[data-sh-id="${CSS.escape(kennung)}"] .sh-kachel`)?.focus({ preventScroll: false });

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

  const gewaehlt = () => formular.querySelector<HTMLInputElement>('input[name="sh-bild"]:checked')?.value ?? '';

  const bildLeiste = el('[data-sh-bildwahl-leiste]');
  const bildLabels = [...bildLeiste.querySelectorAll<HTMLLabelElement>('label')];
  const mehrBilder = el<HTMLButtonElement>('[data-sh-mehr-bilder]');
  let bilderGezeigt = BILDER_ZUERST;
  const zeigeBilder = () => {
    const [, ...rest] = bildLabels;
    rest.forEach((label, i) => (label.hidden = i >= bilderGezeigt && !label.querySelector('input')?.checked));
    mehrBilder.hidden = bilderGezeigt >= rest.length;
  };
  const sortiereBilder = (mitGewaehltem = false) => {
    const woerter = `${wortFeld.value} ${satzFeld.value}`
      .toLowerCase()
      .split(/[\s.,!?;:„“"()]+/)
      .filter((w) => w.length >= 2);
    const aktiv = mitGewaehltem ? gewaehlt() : '';
    const [ohne, ...rest] = bildLabels;
    const trefferWert = (label: HTMLLabelElement) => {
      const wert = label.querySelector('input')?.value ?? '';
      if (aktiv && wert === aktiv) return 3;
      if (!woerter.length) return 0;
      const alt = (label.querySelector('img')?.alt ?? '').toLowerCase();
      if (!alt) return 0;
      if (woerter.some((w) => alt === w)) return 2;
      if (woerter.some((w) => alt.includes(w) || w.includes(alt))) return 1;
      return 0;
    };
    const geordnet = [...rest].sort((a, b) => trefferWert(b) - trefferWert(a));
    bildLeiste.replaceChildren(ohne, ...geordnet);
    bildLabels.splice(0, bildLabels.length, ohne, ...geordnet);
    zeigeBilder();
  };
  mehrBilder.addEventListener(
    'click',
    () => {
      bilderGezeigt += BILDER_MEHR;
      zeigeBilder();
    },
    { signal },
  );

  let standardBildFallback = '';

  const aktuellesBildVonForm = () => {
    const g = gewaehlt();
    if (g) return g;
    if (offen.art === 'fest' && !formular.querySelector<HTMLInputElement>('input[name="sh-bild"]:checked')) return standardBildFallback;
    return '';
  };

  const aktualisiereBild = () => {
    const bild = aktuellesBildVonForm();
    const foto = neuesBild ?? (offen.art === 'foto' ? offen.foto.bild : null);
    if (vorschauUrl) URL.revokeObjectURL(vorschauUrl);
    vorschauUrl = foto ? URL.createObjectURL(foto) : '';
    const stufe = offen.art === 'fest' && !bild ? standard.get(offen.kennung)?.stufe : undefined;
    const bildBox = el('[data-sh-aktuelles-bild]');
    bildBox.replaceChildren(...(foto ? [Object.assign(document.createElement('img'), { src: vorschauUrl, alt: '' })]
      : bild ? [bildElement(kachelbild(bild))] : stufe !== undefined ? [erstelleSkalaSpan(stufe)] : []));
    bildBox.hidden = !bildBox.childElementCount;
    bildBox.classList.toggle('sh-mit-foto', Boolean(foto));
    el('[data-sh-bild-aktion]').textContent = bildBox.hidden ? m.bildHinzufuegen : m.bildAendern;
  };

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
  const entwurf = () => JSON.stringify([satzFeld.value, wortFeld.value, aktuellesBildVonForm()]);
  let originalEntwurf = '';
  let sheetAusloeser: HTMLElement | null = null;
  /** Läuft noch eine Verkleinerung, wartet „Speichern“ darauf; ein Ergebnis für ein früheres Blatt verfällt. */
  let verkleinert: Promise<boolean> | null = null;
  let wahlNr = 0;
  const verwirfWahl = () => {
    wahlNr++;
    verkleinert = null;
  };
  type Ansicht = 'blatt' | 'themen' | 'saetze';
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
    const zuText = el('[data-sh-zu-text]');
    const neuBlatt = blatt.hasAttribute('data-neu');
    zuText.textContent = (neu !== 'blatt' ? zuText.dataset.zurueck : neuBlatt ? zuText.dataset.abbrechen : zuText.dataset.schliessen) ?? '';
    el('[data-sh-blatt-titel]').textContent = neu === 'blatt' ? (neuBlatt ? m.neu : m.editor) : neu === 'themen' ? m.satzvorschlaege : (themaKnopf?.textContent?.trim() ?? '');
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
  const setzeFelder = (satz: string, wort: string, bild: string) => {
    satzFeld.value = satz;
    wortFeld.value = wort;
    // Ein eigenes Foto hat Vorrang vor dem Bild des Vorschlags.
    if (!neuesBild && !verkleinert) formular.querySelectorAll<HTMLInputElement>('input[name="sh-bild"]').forEach((r) => (r.checked = r.value === bild));
    aktualisiereBild();
    sortiereBilder(true);
  };
  const uebernimmVorschlag = (id: string) => {
    const v = standard.get(id);
    if (!v?.satz) return;
    const ueberschreibt = satzFeld.value.trim() !== '' && bereinigeSatz(satzFeld.value) !== v.satz;
    vorErsetzen = ueberschreibt ? { satz: satzFeld.value, wort: wortFeld.value, bild: gewaehlt(), ohneWortfeld: Boolean(el('[data-sh-kachelfelder]').hidden) } : null;
    setzeFelder(v.satz, v.wort.replace(/\u00ad/g, ''), v.bild);
    el('[data-sh-kachelfelder]').hidden = false;
    zeigeAnsicht('blatt');
    ersetzt.hidden = !ueberschreibt;
    el('[data-sh-ersetzt-text]').textContent = ueberschreibt ? t.textErsetzt : '';
    satzFeld.focus();
  };
  const oeffneBlatt = (was: Offen, vorgabe = '') => {
    verwirfWahl();
    sheetAusloeser = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    offen = was;
    neuesBild = null;
    standardBildFallback = '';
    bilderGezeigt = BILDER_ZUERST;
    wahl.value = '';
    zeige(fehler, '');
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
    const bildPicker = box.querySelector<HTMLElement>('[data-sh-bild-picker]');
    const bildAendern = box.querySelector<HTMLElement>('[data-sh-bild-aendern]');
    const anhoeren = box.querySelector<HTMLElement>('[data-sh-anhoeren]');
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
      formular.querySelectorAll<HTMLInputElement>('input[name="sh-bild"]').forEach((r) => (r.checked = r.value === aktuellesBild));
      el('[data-sh-bildwahl]').hidden = false;
      el('[data-sh-foto-neu]').hidden = true;
      if (bildPicker) bildPicker.hidden = true;
      bildAendern?.setAttribute('aria-expanded', 'false');
      if (bildAendern) bildAendern.hidden = false;
      if (anhoeren) anhoeren.hidden = !was.hatSatz;
      el('[data-sh-neu-senden-text]').textContent = t.speichern;
      el('[data-sh-kachel-loeschen]').hidden = true;
    } else {
      satzFeld.hidden = false;
      if (satzLabel) satzLabel.hidden = false;
      const extra = was.art === 'satz' ? bildVon(bilder, was.satz) : undefined;
      satzFeld.value = was.art === 'satz' ? was.satz : was.art === 'foto' ? was.foto.text : vorgabe;
      wortFeld.value = was.art === 'foto' ? (was.foto.wort ?? '') : (extra?.w ?? '');
      formular.querySelectorAll<HTMLInputElement>('input[name="sh-bild"]').forEach((r) => (r.checked = r.value === (extra?.b ?? '')));
      el('[data-sh-bildwahl]').hidden = was.art === 'foto';
      el('[data-sh-foto-neu]').hidden = !fotosGehen;
      if (bildPicker) bildPicker.hidden = true;
      bildAendern?.setAttribute('aria-expanded', 'false');
      if (bildAendern) bildAendern.hidden = false;
      if (anhoeren) anhoeren.hidden = false;
      el('[data-sh-foto-neu-text]').textContent = was.art === 'foto' ? t.fotoAnderes : t.fotoEigenes;
      el('[data-sh-neu-senden-text]').textContent = t.speichern;
      el('[data-sh-kachel-loeschen]').hidden = was.art === 'neu';
    }
    aktualisiereBild();
    originalEntwurf = entwurf();
    sortiereBilder(true);
    zeigeAnsicht('blatt');
    oeffneDialog(blatt);
    if (was.art === 'neu') satzFeld.focus();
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
      else neuKnopf?.focus();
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
      haengeAn(satzKennung(satz));
      zeichneSaetze();
      trackUmami('sprechhilfe-satz-neu');
    }
    zuletztGespeichert = satzKennung(satz);
    return '';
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
      const ziel = rest.length > 0 ? rest[Math.min(Math.max(platz, 0), rest.length - 1)].querySelector<HTMLElement>('.sh-kachel') : neuKnopf;
      (ziel ?? neuKnopf)?.focus();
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

  root.addEventListener(
    'click',
    (e) => {
      const ziel = e.target as HTMLElement;
      const treffer = (s: string) => ziel.closest<HTMLElement>(s);
      const bearbeiten = treffer('[data-sh-gross-bearbeiten]');
      if (bearbeiten) return bearbeite(bearbeiten.dataset.shKennung ?? '');
      if (treffer('[data-sh-kachel-neu]')) return oeffneBlatt({ art: 'neu' });
      if (treffer('[data-sh-anordnen-start]')) return ordnen.starte();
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
      if (treffer('[data-sh-bild-aendern]')) {
        const picker = box.querySelector<HTMLElement>('[data-sh-bild-picker]');
        if (picker) {
          picker.hidden = !picker.hidden;
          treffer('[data-sh-bild-aendern]')?.setAttribute('aria-expanded', String(!picker.hidden));
        }
        return;
      }
      if (treffer('[data-sh-anhoeren]')) {
        const text = bereinigeSatz(satzFeld.value) || bereinigeWort(wortFeld.value);
        if (text) sprich(text);
        else {
          zeige(fehler, t.leerFeld);
          satzFeld.focus();
        }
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
        return satzFeld.focus();
      }
      if (treffer('[data-sh-position]') && offen.art !== 'neu') {
        const { kennung } = offen;
        return verlasseBlatt(() => ordnen.starte(kennung));
      }
      if (treffer('[data-sh-verwerfen]')) return fuehreFort();
      if (treffer('[data-sh-weiter]')) {
        anschluss = null;
        el('[data-sh-verwerfen-frage]').hidden = true;
        return satzFeld.focus();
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
    (e) => {
      zeige(fehler, '');
      ersetzt.hidden = true;
      vorErsetzen = null;
      const feldName = (e.target as HTMLInputElement).name;
      if (feldName === 'sh-bild') {
        verwirfWahl();
        neuesBild = null;
        const picker = box.querySelector<HTMLElement>('[data-sh-bild-picker]');
        const aendern = box.querySelector<HTMLElement>('[data-sh-bild-aendern]');
        if (picker) picker.hidden = true;
        aendern?.setAttribute('aria-expanded', 'false');
        aktualisiereBild();
        aendern?.focus();
        return;
      } else sortiereBilder(false);
      aktualisiereBild();
    },
    { signal },
  );

  wahl.addEventListener(
    'change',
    () => {
      const datei = wahl.files?.[0];
      if (!datei) return;
      verwirfWahl();
      const nr = wahlNr;
      verkleinert = (async () => {
        try {
          const bild = await verkleinere(datei);
          if (nr !== wahlNr) return false;
          neuesBild = bild;
          formular.querySelectorAll<HTMLInputElement>('input[name="sh-bild"]').forEach((r) => (r.checked = false));
          zeige(fehler, '');
          aktualisiereBild();
          // Wie nach der Wahl eines Symbols: Die Auswahl schließt sich, das Foto steht sichtbar da.
          const aendern = el('[data-sh-bild-aendern]');
          el('[data-sh-bild-picker]').hidden = true;
          aendern.setAttribute('aria-expanded', 'false');
          aendern.focus();
          return true;
        } catch {
          if (nr === wahlNr) zeige(fehler, t.fotoKaputt);
          return false;
        } finally {
          if (nr === wahlNr) verkleinert = null;
        }
      })();
    },
    { signal },
  );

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
        bestand.pruefe();
        const art = offen.art;
        const satz = bereinigeSatz(satzFeld.value);
        const mitBild = Boolean(neuesBild || aktuellesBildVonForm() || offen.art === 'foto');
        const wort = bereinigeWort(wortFeld.value) || (art !== 'fest' && mitBild ? vorschlagKurztext() : '');
        const meldung =
          offen.art === 'fest'
            ? speichereStandard(satz, wort, aktuellesBildVonForm())
            : neuesBild || offen.art === 'foto'
              ? await speichereAlsFoto(satz, wort)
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

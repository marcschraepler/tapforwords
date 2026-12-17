import { sageAn } from './sprechhilfe-ansage';
import { trackUmami } from '../umami-track';
import { kachelbild } from '../sprechhilfe-bilder';
import { SPERR_IDS, ausAlterKarte, bereinigeKarte, istStandard, karteInhalt, ladeKarte, notfallText, sperrInhalt, sperrPosten, sperrVorschlag, type Karte, type KarteInhalt, type SperrId } from '../sprechhilfe-karte';
import { entferne, lies, schreibe, bleibtGespeichert, STORAGE_KEYS } from './sprechhilfe-speicher';
import { macheBlattSchliessbar, richteBlattAus } from './sprechhilfe-blatt';
import { sperrbildMass, zeichneSperrbild, type SperrbildAngaben } from './sprechhilfe-sperrbild';
import type { Sprache } from '../sprechhilfe-basen';
import type { SprechhilfeTexte } from '../sprechhilfe-texte/de';
import { seitenTexte } from './sprechhilfe-texte';

export const eigeneKarte = (): Karte => ladeKarte(lies(STORAGE_KEYS.SPRECHHILFE_KARTE));

/** Die Standardkarte wird nicht gespeichert: So heißt „Schlüssel vorhanden“ immer „angepasst“. */
export function speichereKarte(karte: Karte): boolean {
  if (!istStandard(karte)) return schreibe(STORAGE_KEYS.SPRECHHILFE_KARTE, JSON.stringify(karte));
  entferne(STORAGE_KEYS.SPRECHHILFE_KARTE);
  return true;
}

/** Eingaben der früheren Seite /kommunikationskarte/ ziehen einmal um; eine schon angepasste Karte bleibt. */
export function uebernimmAlteKarte(): void {
  const alt = ausAlterKarte(lies(STORAGE_KEYS.KOMMUNIKATIONSKARTE));
  if (!alt) return;
  if (lies(STORAGE_KEYS.SPRECHHILFE_KARTE) !== null || speichereKarte(alt)) entferne(STORAGE_KEYS.KOMMUNIKATIONSKARTE);
}

export function fuelleKarte(box: ParentNode, k: KarteInhalt): void {
  const setze = (name: string, wert: string) =>
    box.querySelectorAll<HTMLElement>(`[data-sk="${name}"]`).forEach((el) => {
      el.textContent = wert;
      el.hidden = !wert;
    });
  setze('ausweis-titel', k.ausweisTitel);
  setze('titel', k.titel);
  setze('kurz', k.kurz);
  setze('schwer-titel', k.schwer.length ? k.schwerTitel : '');
  setze('schwer', k.schwer.join(' · '));
  box.querySelectorAll<HTMLElement>('[data-sk-schwer-wrap]').forEach((el) => (el.hidden = !k.schwer.length));
  box.querySelectorAll<HTMLElement>('[data-sk="schwer-pills"]').forEach((el) =>
    el.replaceChildren(...k.schwer.map((text) => Object.assign(document.createElement('span'), { className: 'sk-schwer-pill', textContent: text }))),
  );
  setze('bitte', k.bitten.length ? k.bitte : '');
  setze('dank', k.dank);
  setze('name-label', k.name ? k.nameLabel : '');
  setze('name', k.name);
  box.querySelectorAll<HTMLElement>('[data-sk-name-wrap]').forEach((el) => (el.hidden = !k.name));
  const hatKontakt = Boolean(k.kontaktName || k.kontaktTelefon);
  setze('kontakt-label', hatKontakt ? k.kontaktLabel : '');
  setze('kontakt-name', k.kontaktName);
  setze('kontakt-telefon', k.kontaktTelefon);
  setze('anrufen', k.anrufen);
  box.querySelectorAll<HTMLElement>('[data-sk-kontakt-wrap]').forEach((el) => (el.hidden = !hatKontakt));
  box.querySelectorAll<HTMLElement>('[data-sk="anrufen-wrap"]').forEach((el) => (el.hidden = !k.anrufen));
  box.querySelectorAll<HTMLElement>('[data-sk-fuss-wrap]').forEach((el) => (el.hidden = !k.name && !hatKontakt));
  const link = box.querySelector<HTMLAnchorElement>('[data-sk-anruf-link]');
  if (link) {
    link.hidden = !k.tel;
    link.href = `tel:${k.tel}`;
    link.querySelector('[data-sk-anruf-text]')!.textContent = k.kontaktTelefon;
    const ohneLink = box.querySelector<HTMLElement>('[data-sk-anruf]');
    if (ohneLink) ohneLink.hidden = Boolean(k.tel) || !k.kontaktTelefon;
  }
  box.querySelectorAll<HTMLElement>('[data-sk="bitten"]').forEach((liste) => {
    liste.replaceChildren(
      ...k.bitten.map((b) => {
        const li = document.createElement('li');
        if (liste.hasAttribute('data-sk-bilder')) {
          const NS = 'http://www.w3.org/2000/svg';
          const svg = document.createElementNS(NS, 'svg');
          svg.setAttribute('class', 'sh-bild');
          svg.setAttribute('viewBox', '0 0 320 320');
          svg.setAttribute('aria-hidden', 'true');
          const bild = document.createElementNS(NS, 'image');
          bild.setAttribute('href', kachelbild(b.bild));
          bild.setAttribute('width', '320');
          bild.setAttribute('height', '320');
          svg.append(bild);
          const text = document.createElement('span');
          text.textContent = b.text;
          li.append(svg, text);
        } else li.textContent = b.text;
        return li;
      }),
    );
  });
}

/** Vollbildkarte in der gewählten Kartensprache; liefert den Vorlesetext. Die App-Sprache bleibt. */
export function karteInSprache(box: HTMLElement, sprache: Sprache): string {
  const { sprache: seite, karte: eigeneTexte } = seitenTexte();
  const alle = JSON.parse(document.getElementById('sh-karten')?.textContent ?? '{}') as Partial<Record<Sprache, SprechhilfeTexte['karte']>>;
  const texte = sprache === seite ? eigeneTexte : alle[sprache];
  if (!texte) return '';
  const karte = eigeneKarte();
  const inhalt = karteInhalt(texte, karte);
  fuelleKarte(box, inhalt);
  const artikel = box.querySelector('article');
  artikel?.setAttribute('lang', sprache);
  artikel?.setAttribute('aria-label', inhalt.ausweisTitel);
  const hinweis = box.querySelector<HTMLElement>('[data-sh-freitext-hinweis]');
  const freitext = (karte.kopf === 'eigen' && karte.eigen !== '') || karte.eigeneBitte !== '';
  if (hinweis) hinweis.hidden = sprache === seite || !freitext;
  return inhalt.gesprochen;
}

/** Seite „Meine Aphasiekarte“: zeigt direkt die aktuelle persönliche Karte. */
export function karteAnzeigen(root: HTMLElement, signal: AbortSignal): void {
  const ansicht = root.querySelector<HTMLElement>('[data-sh-karte-ansicht]');
  const texte = seitenTexte().karte;
  if (!ansicht || !texte) return;
  const zeige = () => fuelleKarte(ansicht, karteInhalt(texte, eigeneKarte()));
  window.addEventListener('pageshow', (e) => e.persisted && zeige(), { signal });
  zeige();
}

/** Seite „Meine Karte bearbeiten“: jede Änderung wird sofort lokal gespeichert. */
export function karteBearbeiten(root: HTMLElement, signal: AbortSignal): void {
  const form = root.querySelector<HTMLFormElement>('[data-sh-karte-form]');
  const texte = seitenTexte().karte;
  if (!form || !texte) return;
  const status = form.querySelector<HTMLElement>('[data-sh-karte-status]')!;
  const fehler = form.querySelector<HTMLElement>('[data-sh-karte-fehler]')!;
  const eigenFeld = form.querySelector<HTMLElement>('[data-sh-karte-eigen]')!;
  const mehrListe = form.querySelector<HTMLElement>('[data-sh-mehr-bitten]');
  const mehrKnopf = form.querySelector<HTMLButtonElement>('[data-sh-mehr-bitten-knopf]');
  const mehrText = form.querySelector<HTMLElement>('[data-sh-mehr-bitten-text]');
  const feld = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  const kaesten = (name: string) => Array.from(form.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`));
  const TEXTFELDER = ['eigen', 'eigeneBitte', 'name', 'kontaktName', 'kontaktTelefon'] as const;
  let gemeldet = false;

  const stelleMehr = (offen: boolean) => {
    if (!mehrListe || !mehrKnopf || !mehrText) return;
    mehrListe.hidden = !offen;
    mehrKnopf.setAttribute('aria-expanded', String(offen));
    mehrText.textContent = (offen ? mehrKnopf.dataset.weniger : mehrKnopf.dataset.mehr) ?? '';
  };

  mehrKnopf?.addEventListener(
    'click',
    () => stelleMehr(mehrKnopf.getAttribute('aria-expanded') !== 'true'),
    { signal },
  );

  const zeige = (karte: Karte) => {
    eigenFeld.hidden = karte.kopf !== 'eigen';
  };

  const lade = () => {
    const k = eigeneKarte();
    kaesten('kopf').forEach((x) => (x.checked = x.value === k.kopf));
    kaesten('schwer').forEach((x) => (x.checked = (k.schwer as string[]).includes(x.value)));
    kaesten('bitten').forEach((x) => (x.checked = (k.bitten as string[]).includes(x.value)));
    TEXTFELDER.forEach((n) => (feld(n).value = k[n]));
    feld('dank').checked = k.dank;
    feld('aufSperrbild').checked = k.aufSperrbild;
    if (mehrListe && [...mehrListe.querySelectorAll<HTMLInputElement>('input[name="bitten"]')].some((x) => x.checked)) {
      stelleMehr(true);
    }
    zeige(k);
  };

  const lies_ = (): Karte | null =>
    bereinigeKarte({
      kopf: kaesten('kopf').find((x) => x.checked)?.value,
      schwer: kaesten('schwer').filter((x) => x.checked).map((x) => x.value),
      bitten: kaesten('bitten').filter((x) => x.checked).map((x) => x.value),
      ...Object.fromEntries(TEXTFELDER.map((n) => [n, feld(n).value])),
      dank: feld('dank').checked,
      aufSperrbild: feld('aufSperrbild').checked,
      sperrWahl: eigeneKarte().sperrWahl,
    });

  const uebernimm = () => {
    const karte = lies_();
    if (!karte) return;
    const ok = speichereKarte(karte);
    fehler.hidden = ok;
    status.hidden = !ok;
    zeige(karte);
    if (!gemeldet && !istStandard(karte)) {
      gemeldet = true;
      trackUmami('sprechhilfe-karte-angepasst');
    }
    bleibtGespeichert();
  };

  form.addEventListener('input', uebernimm, { signal });
  form.addEventListener('submit', (e) => e.preventDefault(), { signal });
  window.addEventListener('pageshow', (e) => e.persisted && lade(), { signal });
  lade();
}

/** Die Bilder zu den Speichern-Links: `fetch` auf blob:-Adressen verbietet die Content-Security-Policy. */
export const eigeneBilder = new WeakMap<HTMLAnchorElement, Blob>();

/** Ausweisseite: Sperrbild aus der eigenen Karte; ohne Anpassung bleibt das feste Bild. */
export function karteAusgeben(root: HTMLElement, signal: AbortSignal): void {
  const box = root.querySelector<HTMLElement>('[data-sh-karte-ausgabe]');
  const texte = seitenTexte().karte;
  if (!box || !texte) return;
  const bild = box.querySelector<HTMLImageElement>('[data-sh-sperrbild]')!;
  const link = box.querySelector<HTMLAnchorElement>('[data-sh-bild-speichern]')!;
  const fehler = box.querySelector<HTMLElement>('[data-sh-bild-fehler]')!;
  const wahlFeld = box.querySelector<HTMLFieldSetElement>('[data-sh-sperr-wahl]')!;
  const wahlListe = box.querySelector<HTMLElement>('[data-sh-sperr-liste]')!;
  const voll = box.querySelector<HTMLElement>('[data-sh-sperr-voll]')!;
  const fest = { src: bild.getAttribute('src')!, href: link.getAttribute('href')! };
  const laedt = box.querySelector<HTMLElement>('[data-sh-bild-laedt]')!;
  const anpassen = box.querySelector<HTMLElement>('[data-sh-anpassen-zeile]')!;
  const zeigeFehler = (gescheitert: boolean) => {
    laedt.hidden = true;
    fehler.hidden = !gescheitert;
    link.hidden = gescheitert;
    bild.closest('figure')!.hidden = gescheitert;
  };
  bild.addEventListener('load', () => (laedt.hidden = true), { signal });
  bild.addEventListener('error', () => zeigeFehler(true), { signal });
  let adresse = '';
  let lauf = 0;

  const angaben = (karte: Karte, wahl: readonly string[] | null): SperrbildAngaben => {
    const inhalt = karteInhalt(texte, karte);
    return { inhalt: wahl ? sperrInhalt(inhalt, karte, wahl) : inhalt, mitPerson: karte.aufSperrbild, mehr: box.dataset.mehr ?? '', kurzadresse: box.dataset.kurzadresse ?? '' };
  };

  const zeigeWahl = (karte: Karte, wahl: readonly string[] | null) => {
    anpassen.hidden = !wahl;
    wahlFeld.hidden = !wahl;
    if (!wahl) return;
    const inhalt = karteInhalt(texte, karte);
    const posten: { id: SperrId | 'person'; text: string }[] = sperrPosten(karte, inhalt);
    if (inhalt.name || inhalt.anrufen) posten.push({ id: 'person', text: box.dataset.person ?? '' });
    wahlListe.replaceChildren(
      ...posten.map((p) => {
        const label = document.createElement('label');
        label.className = 'aw-wahl';
        const feld = Object.assign(document.createElement('input'), { type: 'checkbox', name: 'sperr', value: p.id });
        feld.checked = p.id === 'person' ? karte.aufSperrbild : wahl.includes(p.id);
        label.append(feld, Object.assign(document.createElement('span'), { textContent: p.text }));
        return label;
      }),
    );
  };

  const zeige = async () => {
    const mein = ++lauf;
    const karte = eigeneKarte();
    const angepasst = !istStandard(karte);
    // Solange das eigene Bild entsteht, darf weder das Standardbild erscheinen noch gespeichert werden.
    if (angepasst && !adresse) {
      laedt.hidden = false;
      sageAn(laedt.textContent ?? '');
      bild.removeAttribute('src');
      link.removeAttribute('href');
    }
    let blob: Blob | null = null;
    let wahl: string[] | null = null;
    if (angepasst) {
      const passt = await sperrbildMass().catch(() => null);
      if (passt && !passt(angaben(karte, null))) {
        wahl = [...(karte.sperrWahl ?? sperrVorschlag(karte))];
        while (wahl.length && !passt(angaben(karte, wahl))) wahl.pop();
      }
      blob = passt ? await zeichneSperrbild(angaben(karte, wahl)).catch(() => null) : null;
    }
    if (signal.aborted || mein !== lauf) return;
    zeigeWahl(karte, wahl);
    if (adresse) URL.revokeObjectURL(adresse);
    adresse = blob ? URL.createObjectURL(blob) : '';
    if (blob) eigeneBilder.set(link, blob);
    else eigeneBilder.delete(link);
    // Schlägt das eigene Bild fehl, darf nicht unbemerkt das Standardbild gespeichert werden.
    zeigeFehler(angepasst && !blob);
    if (angepasst && !blob) return;
    bild.src = adresse || fest.src;
    link.href = adresse || fest.href;
  };

  wahlListe.addEventListener(
    'change',
    async (e) => {
      const feld = e.target as HTMLInputElement;
      const karte = eigeneKarte();
      const angekreuzt = [...wahlListe.querySelectorAll<HTMLInputElement>('input:checked')].map((x) => x.value);
      const neu: Karte = { ...karte, aufSperrbild: angekreuzt.includes('person') || (!wahlListe.querySelector('input[value="person"]') && karte.aufSperrbild), sperrWahl: SPERR_IDS.filter((id) => angekreuzt.includes(id)) };
      const passt = await sperrbildMass().catch(() => null);
      if (passt && !passt(angaben(neu, neu.sperrWahl!))) {
        feld.checked = false;
        voll.hidden = false;
        sageAn(voll.textContent ?? '');
        return;
      }
      voll.hidden = true;
      speichereKarte(neu);
      wahlListe.dispatchEvent(new Event('sh-wahl'));
      const id = feld.value;
      await zeige();
      wahlListe.querySelector<HTMLInputElement>(`input[value="${id}"]`)?.focus();
    },
    { signal },
  );

  window.addEventListener('pageshow', (e) => e.persisted && void zeige(), { signal });
  signal.addEventListener('abort', () => adresse && URL.revokeObjectURL(adresse));
  blaetter(box, signal);
  const kopieren = notfallKopieren(box, texte, signal);
  wahlListe.addEventListener('sh-wahl', kopieren, { signal });
  void zeige();
}

function blaetter(box: HTMLElement, signal: AbortSignal): void {
  const rahmen = box.closest<HTMLElement>('[data-sprechhilfe]') ?? box;
  box.querySelectorAll<HTMLButtonElement>('[data-sh-oeffne]').forEach((knopf) => {
    const dialog = box.querySelector<HTMLDialogElement>(`dialog[data-sh-name="${knopf.dataset.shOeffne}"]`);
    if (!dialog) return;
    const schliesse = () => dialog.close();
    knopf.addEventListener(
      'click',
      () => {
        richteBlattAus(dialog, rahmen);
        dialog.showModal();
      },
      { signal },
    );
    dialog.querySelector('[data-sh-blatt-zu]')?.addEventListener('click', schliesse, { signal });
    dialog.addEventListener('close', () => knopf.focus(), { signal });
    macheBlattSchliessbar(dialog, schliesse, signal);
    signal.addEventListener('abort', schliesse);
  });
}

function notfallKopieren(box: HTMLElement, texte: SprechhilfeTexte['karte'], signal: AbortSignal): () => void {
  const feld = box.querySelector<HTMLElement>('[data-sh-notfall-text]');
  const knopf = box.querySelector<HTMLButtonElement>('[data-sh-notfall-kopieren]');
  const status = box.querySelector<HTMLElement>('[data-sh-notfall-status]');
  const kurz = box.querySelector<HTMLElement>('[data-sh-notfall-kurz]');
  if (!feld || !knopf || !status) return () => undefined;
  const zeige = () => {
    const karte = eigeneKarte();
    feld.textContent = notfallText(texte, karte);
    status.textContent = '';
    if (kurz) kurz.hidden = karte.bitten.length + (karte.eigeneBitte ? 1 : 0) <= 3;
  };
  window.addEventListener('pageshow', (e) => e.persisted && zeige(), { signal });
  zeige();
  knopf.addEventListener(
    'click',
    async () => {
      status.textContent = '';
      try {
        await navigator.clipboard.writeText(feld.textContent ?? '');
        status.textContent = knopf.dataset.kopiert ?? '';
      } catch {
        // Ohne Zwischenablage bleibt der Text markiert, zum Kopieren über das Menü des Geräts.
        window.getSelection()?.selectAllChildren(feld);
        status.textContent = knopf.dataset.fehler ?? '';
      }
    },
    { signal },
  );
  return zeige;
}

/** 54 mm bei 96 CSS-Pixeln je Zoll. */
const HOEHE_PORTEMONNAIE = (54 / 25.4) * 96;

/** Misst jede Seite in ihrer echten Druckbreite; nichts wird verkleinert, um zu passen. */
export function passtNichtInsPortemonnaie(box: HTMLElement): boolean {
  const vorher = box.dataset.gross;
  box.dataset.gross = 'false';
  const zuVoll = [...box.querySelectorAll<HTMLElement>('.skd-karte:not([hidden])')].some((karte) => {
    karte.style.cssText = 'width:86mm;max-width:none';
    const hoehe = karte.offsetHeight;
    karte.style.cssText = '';
    return hoehe > HOEHE_PORTEMONNAIE + 1;
  });
  box.dataset.gross = vorher;
  return zuVoll;
}

/** Druckseite für das Portemonnaie: befüllt Vorder- und Rückseite (bzw. große Fassung) aus derselben Karte. */
export function karteDrucken(root: HTMLElement, signal: AbortSignal): void {
  const box = root.querySelector<HTMLElement>('[data-sh-karte-druck]');
  const texte = seitenTexte().karte;
  if (!box || !texte) return;
  const rueckseite = box.querySelector<HTMLElement>('[data-sh-druck-rueckseite]');
  const formate = [...box.querySelectorAll<HTMLInputElement>('input[name="format"]')];
  const hinweis = box.querySelector<HTMLElement>('[data-sh-druck-zu-voll]');
  const info = box.querySelector<HTMLElement>('[data-sh-druck-info]');
  const stelleFormat = (gross: boolean) => {
    box.dataset.gross = String(gross);
    if (info) info.hidden = gross;
    formate.forEach((f) => (f.checked = (f.value === 'gross') === gross));
  };
  const zeige = () => {
    const karte = eigeneKarte();
    const inhalt = karteInhalt(texte, karte);
    fuelleKarte(box, inhalt);
    const brauchtRueckseite = inhalt.schwer.length > 0 || Boolean(inhalt.name || inhalt.anrufen || inhalt.dank);
    if (rueckseite) rueckseite.hidden = !brauchtRueckseite;
    box.dataset.zweiseitig = String(brauchtRueckseite);
    void (document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (signal.aborted) return;
      const zuVoll = passtNichtInsPortemonnaie(box);
      if (hinweis) {
        if (zuVoll && hinweis.hidden) sageAn(hinweis.textContent ?? '');
        hinweis.hidden = !zuVoll;
      }
      formate.forEach((f) => (f.disabled = zuVoll && f.value === 'klein'));
      if (zuVoll) stelleFormat(true);
    });
  };

  formate.forEach((f) => f.addEventListener('change', () => stelleFormat(f.value === 'gross'), { signal }));

  window.addEventListener('pageshow', (e) => e.persisted && zeige(), { signal });
  zeige();
}

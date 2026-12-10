import { trackUmami } from '../umami-track';
import { kachelbild } from '../sprechhilfe-bilder';
import { ausAlterKarte, bereinigeKarte, istStandard, karteInhalt, ladeKarte, type Karte, type KarteInhalt } from '../sprechhilfe-karte';
import { entferne, lies, schreibe, bleibtGespeichert, STORAGE_KEYS } from './sprechhilfe-speicher';
import { zeichneSperrbild } from './sprechhilfe-sperrbild';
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
      trackUmami('sprechhilfe-karte-angepasst', { bitten: karte.bitten.length, schwer: karte.schwer.length });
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
  const sperrHinweis = box.querySelector<HTMLElement>('[data-sh-sperr-hinweis]');
  const fest = { src: bild.getAttribute('src')!, href: link.getAttribute('href')! };
  let adresse = '';

  const zeige = async () => {
    const karte = eigeneKarte();
    const inhalt = karteInhalt(texte, karte);
    if (sperrHinweis) {
      sperrHinweis.hidden = inhalt.bitten.length <= 4 && inhalt.schwer.length === 0;
    }
    const angepasst = !istStandard(karte);
    const blob = angepasst ? await zeichneSperrbild({ inhalt, mitPerson: karte.aufSperrbild, mehr: box.dataset.mehr ?? '', kurzadresse: box.dataset.kurzadresse ?? '' }).catch(() => null) : null;
    if (signal.aborted) return;
    if (adresse) URL.revokeObjectURL(adresse);
    adresse = blob ? URL.createObjectURL(blob) : '';
    if (blob) eigeneBilder.set(link, blob);
    else eigeneBilder.delete(link);
    bild.src = adresse || fest.src;
    link.href = adresse || fest.href;
  };

  window.addEventListener('pageshow', (e) => e.persisted && void zeige(), { signal });
  signal.addEventListener('abort', () => adresse && URL.revokeObjectURL(adresse));
  void zeige();
}

/** Druckseite für das Portemonnaie: befüllt Vorder- und Rückseite (bzw. große Fassung) aus derselben Karte. */
export function karteDrucken(root: HTMLElement, signal: AbortSignal): void {
  const box = root.querySelector<HTMLElement>('[data-sh-karte-druck]');
  const texte = seitenTexte().karte;
  if (!box || !texte) return;
  const rueckseite = box.querySelector<HTMLElement>('[data-sh-druck-rueckseite]');
  const schalter = box.querySelector<HTMLButtonElement>('[data-sh-druck-format]');
  const formatText = box.querySelector<HTMLElement>('[data-sh-druck-format-text]');

  const zeige = () => {
    const karte = eigeneKarte();
    const inhalt = karteInhalt(texte, karte);
    fuelleKarte(box, inhalt);
    const brauchtRueckseite = inhalt.schwer.length > 0 || Boolean(inhalt.name || inhalt.anrufen || inhalt.dank);
    if (rueckseite) rueckseite.hidden = !brauchtRueckseite;
    box.dataset.zweiseitig = String(brauchtRueckseite);
  };

  schalter?.addEventListener(
    'click',
    () => {
      const gross = box.dataset.gross !== 'true';
      box.dataset.gross = String(gross);
      schalter.setAttribute('aria-pressed', String(gross));
      if (formatText) formatText.textContent = (gross ? schalter.dataset.klein : schalter.dataset.gross) ?? '';
    },
    { signal },
  );

  window.addEventListener('pageshow', (e) => e.persisted && zeige(), { signal });
  zeige();
}

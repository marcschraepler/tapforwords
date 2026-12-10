import { trackUmami } from '../umami-track';
import { kachelbild } from '../sprechhilfe-bilder';
import { BITTEN_MAX, ausAlterKarte, bereinigeKarte, istStandard, karteInhalt, ladeKarte, type Karte, type KarteInhalt } from '../sprechhilfe-karte';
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
  setze('name', k.name);
  setze('anrufen', k.anrufen);
  box.querySelectorAll<HTMLElement>('[data-sk="anrufen-wrap"]').forEach((el) => (el.hidden = !k.anrufen));
  box.querySelectorAll<HTMLElement>('[data-sk-fuss-wrap]').forEach((el) => (el.hidden = !k.name && !k.anrufen && !k.dank));
  const link = box.querySelector<HTMLAnchorElement>('[data-sk-anruf-link]');
  if (link) {
    link.hidden = !k.tel;
    link.href = `tel:${k.tel}`;
    link.querySelector('[data-sk-anruf-text]')!.textContent = k.anrufen;
    box.querySelector<HTMLElement>('[data-sk-anruf]')!.hidden = Boolean(k.tel) || !k.anrufen;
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

/** Platz, der unter der angehefteten Vorschau zum Bearbeiten bleiben muss (Feld samt Beschriftung). */
const BEARBEITEN_MIN = 160;

/** Heftet die Vorschau unter die Kopfzeile und liefert eine Funktion, die ein Element darunter sichtbar hält. */
function vorschauAnheften(root: HTMLElement, signal: AbortSignal): (ziel: HTMLElement, darunter?: number) => void {
  const bereich = root.querySelector<HTMLElement>('[data-sh-vorschau-bereich]')!;
  const knopf = bereich.querySelector<HTMLButtonElement>('[data-sh-vorschau-knopf]')!;
  const titel = bereich.querySelector<HTMLElement>('h2')!;
  const karte = bereich.querySelector<HTMLElement>('[data-sh-karte-vorschau]')!;
  const testen = bereich.querySelector<HTMLElement>('[data-sh-karte]');
  const rahmen = bereich.closest<HTMLElement>('.sh');
  const leiste = rahmen?.querySelector<HTMLElement>('.sh-leiste');
  /** Im Desktop-Handyrahmen scrollt der Rahmen, auf dem Handy das Fenster. */
  const rollt = () => (rahmen && getComputedStyle(rahmen).overflowY === 'auto' ? rahmen : null);
  const kopf = () => (leiste && getComputedStyle(leiste).position === 'sticky' ? leiste.offsetHeight : 0);
  const hoehe = () => rollt()?.clientHeight ?? window.visualViewport?.height ?? window.innerHeight;

  const messe = () => {
    bereich.style.setProperty('--sk-oben', `${kopf()}px`);
    bereich.toggleAttribute('data-fest', kopf() + bereich.offsetHeight + BEARBEITEN_MIN <= hoehe());
  };

  const halteSichtbar = (ziel: HTMLElement, darunter = 0) => {
    messe();
    const behaelter = rollt();
    const sicht = window.visualViewport;
    const start = behaelter ? behaelter.getBoundingClientRect().top + behaelter.clientTop : (sicht?.offsetTop ?? 0);
    const oben = start + (bereich.hasAttribute('data-fest') ? kopf() + bereich.offsetHeight : kopf());
    const unten = start + hoehe();
    const r = ziel.getBoundingClientRect();
    const weg = r.top < oben ? r.top - oben : Math.max(0, Math.min(r.bottom + darunter - unten, r.top - oben));
    if (weg) (behaelter ?? window).scrollBy(0, weg);
  };

  knopf.addEventListener(
    'click',
    () => {
      const offen = knopf.getAttribute('aria-expanded') !== 'true';
      knopf.setAttribute('aria-expanded', String(offen));
      knopf.setAttribute('aria-label', (offen ? knopf.dataset.verbergen : knopf.dataset.zeigen) ?? '');
      knopf.textContent = (offen ? knopf.dataset.kurz : knopf.dataset.zeigen) ?? '';
      titel.hidden = !offen;
      karte.hidden = !offen;
      if (testen) testen.hidden = !offen;
      messe();
    },
    { signal },
  );
  const neu = () => {
    messe();
    const aktiv = document.activeElement;
    if (aktiv instanceof HTMLInputElement && bereich.parentElement?.contains(aktiv)) halteSichtbar(aktiv.closest('label') ?? aktiv);
  };
  window.addEventListener('resize', neu, { signal });
  window.visualViewport?.addEventListener('resize', neu, { signal });
  if (typeof ResizeObserver !== 'undefined') {
    const waechter = new ResizeObserver(messe);
    waechter.observe(bereich);
    if (leiste) waechter.observe(leiste);
    signal.addEventListener('abort', () => waechter.disconnect());
  }
  messe();
  return halteSichtbar;
}

/** Seite „Meine Karte“: jede Änderung wird sofort gespeichert und in der Vorschau gezeigt. */
export function karteBearbeiten(root: HTMLElement, signal: AbortSignal): void {
  const form = root.querySelector<HTMLFormElement>('[data-sh-karte-form]');
  const texte = seitenTexte().karte;
  if (!form || !texte) return;
  const vorschau = root.querySelector<HTMLElement>('[data-sh-karte-vorschau]')!;
  const status = form.querySelector<HTMLElement>('[data-sh-karte-status]')!;
  const voll = form.querySelector<HTMLElement>('[data-sh-karte-voll]')!;
  const belegung = form.querySelector<HTMLElement>('[data-sh-karte-belegung]')!;
  const ueberStand = form.querySelector<HTMLElement>('[data-sh-karte-ueber-stand]');
  const kontaktStand = form.querySelector<HTMLElement>('[data-sh-karte-kontakt-stand]');
  const bittenGruppe = form.querySelector<HTMLElement>('[data-sh-bitten-gruppe]');
  const abschnitte = Array.from(form.querySelectorAll<HTMLDetailsElement>('details'));
  const fehler = form.querySelector<HTMLElement>('[data-sh-karte-fehler]')!;
  const eigenFeld = form.querySelector<HTMLElement>('[data-sh-karte-eigen]')!;
  const testenKnopf = root.querySelector<HTMLButtonElement>('[data-sh-karte-vorschau] ~ [data-sh-karte]');
  const feld = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  const kaesten = (name: string) => Array.from(form.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`));
  const TEXTFELDER = ['eigen', 'eigeneBitte', 'name', 'kontaktName', 'kontaktTelefon'] as const;
  let gemeldet = false;

  const halteSichtbar = vorschauAnheften(root, signal);
  const gewaehlt = () => kaesten('bitten').filter((x) => x.checked).length + (feld('eigeneBitte').value.trim() ? 1 : 0);

  const zeige = (karte: Karte) => {
    const inhalt = karteInhalt(texte, karte);
    fuelleKarte(vorschau, inhalt);
    if (testenKnopf) testenKnopf.dataset.satz = inhalt.gesprochen;
    const n = karte.bitten.length + (karte.eigeneBitte ? 1 : 0);
    belegung.textContent = (belegung.dataset.vorlage ?? '').replace('{n}', String(n)).replace('{max}', String(BITTEN_MAX));
    if (bittenGruppe) bittenGruppe.dataset.voll = String(n >= BITTEN_MAX);
    if (ueberStand) {
      const teile = [inhalt.titel, karte.schwer.length ? `${karte.schwer.length}×` : ''].filter(Boolean);
      ueberStand.textContent = teile.join(' · ');
    }
    if (kontaktStand) {
      const teile = [karte.name, karte.kontaktName || karte.kontaktTelefon].filter(Boolean);
      kontaktStand.textContent = teile.length ? teile.join(' · ') : (kontaktStand.dataset.optional ?? '');
    }
    voll.hidden = n < BITTEN_MAX;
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

  const uebernimm = (e: Event) => {
    const ziel = e.target as HTMLInputElement;
    // iOS kennt kein Scroll-Anchoring: Ohne Ausgleich springt das Feld, wenn sich die Vorschau darüber ändert.
    const oben = ziel.getBoundingClientRect().top;
    // Danach noch einmal prüfen: Eine längere Vorschau darf das Feld nicht verdecken.
    const halte = () => {
      window.scrollBy(0, ziel.getBoundingClientRect().top - oben);
      halteSichtbar(ziel.closest('label') ?? ziel);
    };
    const zuViele = gewaehlt() > BITTEN_MAX && (ziel.name === 'bitten' || ziel.name === 'eigeneBitte');
    if (zuViele) {
      if (ziel.name === 'bitten') ziel.checked = false;
      ziel.closest('label')!.after(voll);
      voll.hidden = false;
      // Neu gesetzt, damit der Screenreader den Hinweis beim abgelehnten Tippen wiederholt.
      voll.textContent = '';
      requestAnimationFrame(() => (voll.textContent = voll.dataset.text ?? ''));
      halte();
      // Eine vierte eigene Bitte ersetzt nichts still: Sie wird gespeichert, sobald eine abgewählt ist.
      return;
    }
    const karte = lies_();
    if (!karte) return;
    const ok = speichereKarte(karte);
    fehler.hidden = ok;
    status.hidden = !ok;
    zeige(karte);
    halte();
    if (!gemeldet && !istStandard(karte)) {
      gemeldet = true;
      trackUmami('sprechhilfe-karte-angepasst', { bitten: karte.bitten.length, schwer: karte.schwer.length });
    }
    bleibtGespeichert();
  };

  form.addEventListener(
    'focusin',
    (e) => {
      const ziel = e.target as HTMLElement;
      // Erst nach dem eigenen Scrollen des Browsers, das der Fokus auslöst.
      requestAnimationFrame(() => halteSichtbar(ziel.closest<HTMLElement>('label, summary') ?? ziel));
    },
    { signal },
  );
  form.addEventListener('input', uebernimm, { signal });
  vorschau.querySelectorAll<HTMLElement>('[data-sk-springe]').forEach((zone) =>
    zone.addEventListener(
      'click',
      () => {
        const index = Number(zone.dataset.skSpringe);
        const ziel = abschnitte[index];
        if (!ziel) return;
        abschnitte.forEach((a) => (a.open = a === ziel));
        const kopf = ziel.querySelector('summary');
        if (kopf) {
          halteSichtbar(kopf, 130);
          kopf.focus({ preventScroll: true });
        }
      },
      { signal },
    ),
  );
  abschnitte.forEach((abschnitt) =>
    abschnitt.addEventListener(
      'toggle',
      () => {
        if (!abschnitt.open) return;
        // details[name] schließt die anderen erst ab iOS 17.2.
        abschnitte.forEach((a) => a !== abschnitt && (a.open = false));
        // Nur so weit, dass Titel und erste Wahlen unter der Vorschau stehen.
        halteSichtbar(abschnitt.querySelector('summary')!, 130);
      },
      { signal },
    ),
  );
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
  const fest = { src: bild.getAttribute('src')!, href: link.getAttribute('href')! };
  let adresse = '';

  const zeige = async () => {
    const karte = eigeneKarte();
    const inhalt = karteInhalt(texte, karte);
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

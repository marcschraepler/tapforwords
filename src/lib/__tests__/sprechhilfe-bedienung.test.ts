// @vitest-environment jsdom
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { speichereNeuenSatz } from '../client/sprechhilfe-eigene-speichern';
import { startseite } from '../client/sprechhilfe-startseite';
import { schreibseite } from '../client/sprechhilfe-schreiben';
import { kachelRaster } from '../client/sprechhilfe-kacheln';
import { rueckkehr } from '../client/sprechhilfe-rueckkehr';
import { STORAGE_KEYS } from '../constants';
import { STANDARD_START_IDS } from '../sprechhilfe-bibliothek';
import { satzKennung } from '../sprechhilfe-ordnung';
import { geschlecht, waehleStimme } from '../sprechhilfe-stimme';
import { sprechhilfe, SPRACHEN } from '../sprechhilfe';

// Das Turnstile-Skript lädt in jsdom nie; die Prüfung selbst testet kontakt-botschutz.test.ts.
vi.mock('../client/turnstile', () => ({ botSchutz: () => async () => {} }));

/**
 * Eigene Sätze auf Start (Marc, 08.12.2026) im DOM (nicht nur Datenstrukturen): hinzufügen, ändern,
 * löschen und zurücknehmen, Speicherfehler, Import-Meldung, Teilen mit Auswahl.
 * Das Markup stammt aus dem Build, damit die echten Seiten geprüft werden.
 */
const seite = resolve(process.cwd(), 'dist/de/index.html');

describe('Sprechhilfe: Hooks von Skript und Seite', () => {
  it('findet jeden data-sh-Haken der Skripte in Seiten oder Rahmen', () => {
    const lesen = (ordner: string) =>
      readdirSync(resolve(process.cwd(), ordner))
        .filter((d) => /^sprechhilfe.*\.ts$/.test(d) || d.endsWith('.astro'))
        .map((d) => readFileSync(resolve(process.cwd(), ordner, d), 'utf8'))
        .join('\n');
    const client = lesen('src/lib/client');
    const seiten = lesen('src/components/sprechhilfe') + lesen('src/components/sprechhilfe/inhalt') + readFileSync(resolve(process.cwd(), 'src/components/SprechhilfeRahmen.astro'), 'utf8');
    const haken = new Set([...client.matchAll(/\[(data-sh-[\w-]+)\]/g)].map((m) => m[1]));
    expect(haken.size).toBeGreaterThan(20);
    // dynamisch im Skript erzeugt
    const dynamisch = new Set(['data-sh-ansage', 'data-sh-foto', 'data-sh-einblenden', 'data-sh-wort-vorschlag', 'data-sh-vorschlag','data-sh-entfernen', 'data-sh-hinzufuegen', 'data-sh-griff', 'data-sh-zeile', 'data-sh-schalter', 'data-sh-seitennr', 'data-sh-ordnung-schritt', 'data-sh-ordnen-box', 'data-sh-ordnen-reset', 'data-sh-schritt', 'data-sh-auge', 'data-sh-ordnen-knoepfe', 'data-sh-ordnen-status']);
    for (const h of haken) if (!dynamisch.has(h)) expect(seiten, h).toContain(h);
  });
});

describe.skipIf(!existsSync(seite))('Sprechhilfe: Tafel im DOM', () => {
  let root: HTMLElement;
  let abbruch: AbortController;
  let gross: Mock<(satz: string, von: HTMLElement, bild?: string) => void>;
  const f = sprechhilfe('de');
  const liste = () => [...document.querySelectorAll('[data-sh-eigene] li')].map((b) => b.textContent);
  const gespeichert = () => JSON.parse(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_SAETZE) ?? '[]');
  const ordnung = () => JSON.parse(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG) ?? '{}');
  const klick = (selektor: string) => root.querySelector<HTMLElement>(selektor)!.click();
  const sende = (satz: string, wort = '', bild = '') => {
    root.querySelector<HTMLInputElement>('#sh-neuer-satz')!.value = satz;
    root.querySelector<HTMLInputElement>('#sh-wort')!.value = wort;
    const entfernen = root.querySelector<HTMLElement>('[data-sh-bild-entfernen]')!;
    if (bild) klick(`[data-sh-symbol="${bild}"]`);
    else if (!entfernen.hidden && !entfernen.closest('[hidden]')) entfernen.click();
    root.querySelector<HTMLFormElement>('[data-sh-neu]')!.requestSubmit();
  };
  const tippe = (satz: string, wort?: string, bild?: string) => {
    klick('[data-sh-kachel-neu]');
    sende(satz, wort, bild);
  };
  const kachel = (kennung: string) => root.querySelector<HTMLElement>(`[data-sh-kacheln] > li[data-sh-id="${kennung}"]`)!;
  /** „Bearbeiten“ in der Großanzeige; die Kennung trägt dort sonst zeigeGross ein, das hier ersetzt ist. */
  const bearbeite = (kennung: string) => {
    const knopf = root.querySelector<HTMLElement>('[data-sh-gross-bearbeiten]')!;
    knopf.dataset.shKennung = kennung;
    knopf.click();
  };
  const alle = () => [...root.querySelectorAll<HTMLElement>('[data-sh-start] [data-sh-kacheln] > li')];
  const sichtbar = () => alle().filter((li) => !li.hasAttribute('data-sh-ausgeblendet')).map((li) => li.dataset.shId);

  const starte = (saetze: string[] = [], hash = '') => {
    history.replaceState(null, '', hash || '/');
    if (saetze.length) localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify(saetze));
    const dok = new DOMParser().parseFromString(readFileSync(seite, 'utf8'), 'text/html');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    abbruch = new AbortController();
    gross = vi.fn();
    startseite(root, abbruch.signal, gross);
  };

  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
  afterEach(() => {
    abbruch.abort();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    history.replaceState(null, '', '/');
  });

  describe('zwei offene Tabs', () => {
    const fremd = () => speichereNeuenSatz('Handtuch', gespeichert());

    it('überschreibt beim Hinzufügen kein Wort aus einem anderen Tab', () => {
      starte(['Brille']);
      fremd();
      tippe('Apfel');
      expect(gespeichert()).toEqual(['Brille', 'Handtuch', 'Apfel']);
      expect(liste()).toEqual(['Brille', 'Handtuch', 'Apfel']);
    });

    it('überschreibt beim Löschen kein Wort aus einem anderen Tab', async () => {
      starte(['Brille']);
      fremd();
      tippe('Apfel');
      await vi.waitFor(() => expect(gespeichert()).toEqual(['Brille', 'Handtuch', 'Apfel']));
      speichereNeuenSatz('Seife', gespeichert());
      bearbeite(satzKennung('Brille'));
      klick('[data-sh-kachel-loeschen]');
      klick('[data-sh-loeschen-ja]');
      await vi.waitFor(() => expect(gespeichert()).toEqual(['Handtuch', 'Apfel', 'Seife']));
    });

    it('zeigt fremde Wörter sofort und beim Wiederkehren in den Tab', () => {
      starte();
      fremd();
      window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEYS.SPRECHHILFE_SAETZE }));
      expect(liste()).toEqual(['Handtuch']);
      speichereNeuenSatz('Seife', gespeichert());
      document.dispatchEvent(new Event('visibilitychange'));
      expect(liste()).toEqual(['Handtuch', 'Seife']);
    });

    it('behält Kacheln der Sitzung, wenn der Browser das Speichern verweigert', () => {
      starte();
      const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('voll', 'QuotaExceededError'); });
      tippe('Apfel');
      setItem.mockRestore();
      fremd();
      document.dispatchEvent(new Event('visibilitychange'));
      expect(liste()).toEqual(['Apfel']);
      expect(kachel(satzKennung('Apfel'))).not.toBeNull();
    });
  });

  it('zeigt mitgelieferte Kacheln in der Reihenfolge des Plans, eigene Sätze nach der zweiten Seite, ohne Sätze zu ändern', () => {
    starte(['Ich heiße Anna.', 'Ich trinke nur Tee.']);
    const ids = sichtbar();
    expect(ids.slice(0, 12)).toEqual(STANDARD_START_IDS.slice(0, 12));
    expect(ids.slice(12, 14)).toEqual([satzKennung('Ich heiße Anna.'), satzKennung('Ich trinke nur Tee.')]);
    expect(ids.slice(14)).toEqual(STANDARD_START_IDS.slice(12));
    expect(alle()[0].querySelector<HTMLElement>('.sh-kachel')!.dataset.satz).toBe(f.bibliothek.nachId.get('hilfe')!.text);
    expect(gespeichert()).toEqual(['Ich heiße Anna.', 'Ich trinke nur Tee.']);
    expect(STORAGE_KEYS.SPRECHHILFE_SAETZE).toBe('navigator-sprechhilfe-saetze');
  });

  it('führt die frühere Adresse #bearbeiten auf die normale Tafel', () => {
    starte([], '#bearbeiten');
    expect(location.hash).toBe('');
    expect(root.querySelector('dialog[open]')).toBeNull();
    kachel('durst').querySelector<HTMLElement>('.sh-kachel')!.click();
    expect(root.querySelector('dialog[data-sh-blatt]')!.hasAttribute('open')).toBe(false);
  });

  it('öffnet #aussagen-hinzufuegen das Hinzufügen-Blatt und nimmt die Adresse zurück', () => {
    starte([], '#aussagen-hinzufuegen');
    expect(root.querySelector('dialog[data-sh-blatt]')!.hasAttribute('open')).toBe(true);
    expect(location.hash).toBe('');
  });

  it('öffnet aus der Großanzeige das Blatt mit dem Satz der Kachel', () => {
    starte();
    bearbeite('durst');
    expect(root.querySelector('dialog[data-sh-blatt]')!.hasAttribute('open')).toBe(true);
    expect(root.querySelector<HTMLInputElement>('#sh-neuer-satz')!.value).toBe(f.bibliothek.nachId.get('durst')!.text);
    expect(root.querySelector<HTMLElement>('[data-sh-ausblenden]')!.hidden).toBe(false);
  });

  it('fügt hinzu, hebt die neue Kachel hervor, meldet es und lehnt Doppel ab', () => {
    starte();
    tippe('Ich trinke nur Tee.');
    expect(liste()).toEqual(['Ich trinke nur Tee.']);
    expect(gespeichert()).toEqual(['Ich trinke nur Tee.']);
    const id = satzKennung('Ich trinke nur Tee.');
    expect(kachel(id).classList.contains('sh-neu-da')).toBe(true);
    expect(document.activeElement).toBe(kachel(id).querySelector('.sh-kachel'));
    const status = root.querySelector<HTMLElement>('[data-sh-hinzugefuegt]')!;
    expect(status.textContent).toBe(f.meineseite.hinzugefuegt);
    expect(status.getAttribute('role')).toBe('status');
    expect(root.querySelector('dialog[data-sh-blatt]')!.hasAttribute('open')).toBe(false);
    expect(ordnung().tafel.r.at(-1)).toBe(id);
    root.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    expect(status.textContent).toBe('');
    expect(kachel(id).classList.contains('sh-neu-da')).toBe(false);
    tippe('Ich trinke nur Tee.');
    expect(root.querySelector<HTMLElement>('[data-sh-fehler]')!.hidden).toBe(false);
    expect(liste()).toHaveLength(1);
  });

  it('zeigt „Anhören“ immer, sperrt es ohne Text ohne Meldung und Fokuswechsel und gibt es mit Text frei', () => {
    starte();
    klick('[data-sh-kachel-neu]');
    const anhoeren = root.querySelector<HTMLElement>('[data-sh-anhoeren]')!;
    const feld = root.querySelector<HTMLTextAreaElement>('#sh-neuer-satz')!;
    expect(anhoeren.hidden).toBe(false);
    expect(anhoeren.getAttribute('aria-disabled')).toBe('true');
    // Kein Autofokus: Die Tastatur verdeckte sonst die Bildwahl.
    expect(document.activeElement).toBe(root.querySelector('[data-sh-blatt-titel]'));
    const vorher = document.activeElement;
    anhoeren.click();
    expect(root.querySelector<HTMLElement>('[data-sh-fehler]')!.hidden).toBe(true);
    expect(document.activeElement).toBe(vorher);
    feld.value = 'Hallo';
    feld.dispatchEvent(new Event('input', { bubbles: true }));
    expect(anhoeren.getAttribute('aria-disabled')).toBe('false');
    feld.value = '  ';
    feld.dispatchEvent(new Event('input', { bubbles: true }));
    expect(anhoeren.getAttribute('aria-disabled')).toBe('true');
  });

  it('sperrt „Speichern“ ohne Text und Foto und legt dann nichts an, auch nicht per Enter', () => {
    starte();
    klick('[data-sh-kachel-neu]');
    const speichern = root.querySelector<HTMLElement>('[data-sh-speichern]')!;
    expect(speichern.getAttribute('aria-disabled')).toBe('true');
    root.querySelector<HTMLFormElement>('[data-sh-neu]')!.requestSubmit();
    expect(root.querySelector<HTMLElement>('[data-sh-fehler]')!.hidden).toBe(true);
    expect(root.querySelector('dialog[data-sh-blatt]')!.hasAttribute('open')).toBe(true);
    expect(gespeichert()).toEqual([]);
  });

  it('füllt bei leerem Feld das Wort des Symbols ein, lässt einen getippten Text stehen und zeigt das Bild sofort', () => {
    starte();
    klick('[data-sh-kachel-neu]');
    klick('[data-sh-bild-hinzu]');
    klick('[data-sh-symbol="durst"]');
    const feld = root.querySelector<HTMLTextAreaElement>('#sh-neuer-satz')!;
    const wort = root.querySelector<HTMLElement>('[data-sh-symbol="durst"]')!.dataset.wort!.replace(/\u00ad/g, '');
    expect(feld.value).toBe(wort);
    expect(root.querySelector<HTMLElement>('[data-sh-bild-vorschau]')!.hidden).toBe(false);
    expect(root.querySelector<HTMLElement>('[data-sh-bild-hinzu]')!.hidden).toBe(true);
    expect(root.querySelector<HTMLElement>('[data-sh-speichern]')!.getAttribute('aria-disabled')).toBe('false');
    feld.value = 'Ich brauche Wasser.';
    klick('[data-sh-bild-aendern]');
    klick('[data-sh-symbol-wahl]');
    klick('[data-sh-symbol="durst"]');
    expect(feld.value).toBe('Ich brauche Wasser.');
    klick('[data-sh-bild-entfernen]');
    expect(root.querySelector<HTMLElement>('[data-sh-bild-vorschau]')!.hidden).toBe(true);
    expect(document.activeElement).toBe(root.querySelector('[data-sh-bild-hinzu]'));
    root.querySelector<HTMLFormElement>('[data-sh-neu]')!.requestSubmit();
    expect(kachel(satzKennung('Ich brauche Wasser.')).querySelector('.sh-bild')).toBeNull();
  });

  it('entfernt das Bild einer mitgelieferten Kachel', () => {
    starte();
    bearbeite('durst');
    klick('[data-sh-bild-entfernen]');
    root.querySelector<HTMLFormElement>('[data-sh-neu]')!.requestSubmit();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_KACHELN) ?? '{}').durst).toEqual({ b: '' });
  });

  it('vergibt beim Hinzufügen mit Bild das Wort selbst und zeigt Bildwahl ohne Wortfeld', () => {
    starte();
    klick('[data-sh-kachel-neu]');
    expect(root.querySelector<HTMLElement>('[data-sh-kachelfelder]')!.hidden).toBe(true);
    sende('Ich habe Durst.', '', 'durst');
    const li = kachel(satzKennung('Ich habe Durst.'));
    expect(li.querySelector('image')!.getAttribute('href')).toContain('durst');
    expect(li.querySelector('.sh-wort')!.textContent).toBeTruthy();
  });

  it('löscht erst nach Rückfrage im Blatt und nimmt das Löschen an derselben Stelle zurück, mit Wort und Bild', () => {
    starte(['Eins.']);
    tippe('Zwei.', 'Zwo', 'durst');
    tippe('Drei.');
    const reihe = sichtbar();
    bearbeite(satzKennung('Zwei.'));
    klick('[data-sh-kachel-loeschen]');
    expect(root.querySelector<HTMLElement>('[data-sh-loeschen-frage]')!.hidden).toBe(false);
    expect(gespeichert()).toEqual(['Eins.', 'Zwei.', 'Drei.']);
    klick('[data-sh-loeschen-nein]');
    expect(root.querySelector<HTMLElement>('[data-sh-loeschen-frage]')!.hidden).toBe(true);
    klick('[data-sh-kachel-loeschen]');
    klick('[data-sh-loeschen-ja]');
    expect(liste()).toEqual(['Eins.', 'Drei.']);
    expect(root.querySelector('[data-sh-rueck-text]')!.textContent).toContain('Zwei.');
    klick('[data-sh-rueck-knopf]');
    expect(gespeichert()).toEqual(['Eins.', 'Zwei.', 'Drei.']);
    expect(sichtbar()).toEqual(reihe);
    const zwei = kachel(satzKennung('Zwei.'));
    expect(zwei.querySelector('.sh-wort')!.textContent).toBe('Zwo');
    expect(zwei.querySelector('image')!.getAttribute('href')).toContain('durst');
  });

  it('blendet eine mitgelieferte Kachel aus und nimmt es zurück', () => {
    starte();
    bearbeite('schmerzen');
    expect(root.querySelector<HTMLElement>('[data-sh-kachel-loeschen]')!.hidden).toBe(true);
    klick('[data-sh-ausblenden]');
    expect(kachel('schmerzen').hasAttribute('data-sh-ausgeblendet')).toBe(true);
    expect(ordnung().tafel.aus).toContain('schmerzen');
    expect(root.querySelector('[data-sh-rueck-text]')!.textContent).toContain('Ausgeblendet');
    klick('[data-sh-rueck-knopf]');
    expect(kachel('schmerzen').hasAttribute('data-sh-ausgeblendet')).toBe(false);
  });

  it('holt ausgeblendete Kacheln über #ausgeblendete-kacheln zurück', () => {
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ tafel: { r: [...STANDARD_START_IDS], aus: ['schmerzen'] } }));
    starte([], '#ausgeblendete-kacheln');
    expect(location.hash).toBe('');
    expect(root.querySelector('dialog[data-sh-ausgeblendete-blatt]')!.hasAttribute('open')).toBe(true);
    const einblenden = root.querySelector<HTMLElement>('[data-sh-ausgeblendete-liste] [data-sh-einblenden]')!;
    expect(einblenden.dataset.shEinblenden).toBe('schmerzen');
    einblenden.click();
    expect(kachel('schmerzen').hasAttribute('data-sh-ausgeblendet')).toBe(false);
    expect(ordnung().tafel.aus).not.toContain('schmerzen');
  });

  it('öffnet ohne ausgeblendete Kacheln kein leeres Blatt', () => {
    starte([], '#ausgeblendete-kacheln');
    expect(root.querySelector('dialog[open]')).toBeNull();
  });

  it('behält beim Speichern einer geänderten Kachel ihre Stelle', () => {
    starte(['Eins.', 'Zwei.', 'Drei.']);
    const vorher = sichtbar();
    bearbeite(satzKennung('Zwei.'));
    root.querySelector<HTMLInputElement>('#sh-neuer-satz')!.value = 'Zwei geändert.';
    root.querySelector<HTMLFormElement>('[data-sh-neu]')!.requestSubmit();
    expect(sichtbar()).toEqual(vorher.map((k) => (k === satzKennung('Zwei.') ? satzKennung('Zwei geändert.') : k)));
    expect(gespeichert()).toEqual(['Eins.', 'Zwei geändert.', 'Drei.']);
  });

  it('öffnet das Blatt auch, wenn das Kachelraster schon blättert', () => {
    starte();
    kachelRaster(root, abbruch.signal);
    klick('[data-sh-kachel-neu]');
    expect(root.querySelector('dialog[data-sh-blatt]')!.hasAttribute('open')).toBe(true);
  });

  it('fragt vor dem Verwerfen und behält beim Weiterschreiben den Text', () => {
    starte();
    const satz = root.querySelector<HTMLInputElement>('#sh-neuer-satz')!;
    klick('[data-sh-kachel-neu]');
    satz.value = 'Ich möchte eine Pause.';
    klick('[data-sh-blatt-zu]');
    expect(root.querySelector<HTMLElement>('[data-sh-verwerfen-frage]')!.hidden).toBe(false);
    klick('[data-sh-weiter]');
    expect(satz.value).toBe('Ich möchte eine Pause.');
    root.querySelector<HTMLFormElement>('[data-sh-neu]')!.requestSubmit();
    expect(liste()).toEqual(['Ich möchte eine Pause.']);
  });

  it('lässt „start“ und „phrases“ im Speicher unverändert und liest nur „tafel“', () => {
    const alt = { start: { r: ['durst', 'hilfe'], aus: ['toilette'] }, phrases: { r: ['langsamer'], aus: [] } };
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify(alt));
    starte();
    tippe('Neu.');
    const o = ordnung();
    expect(o.start).toEqual(alt.start);
    expect(o.phrases).toEqual(alt.phrases);
    expect(o.tafel).toBeDefined();
  });

  it('vereinfacht die Einstellungsübersicht und entfernt „Kacheln oder Liste“ aus „Startseite anpassen“', () => {
    const hilfeDok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${f.pfade.hilfe}index.html`), 'utf8'), 'text/html');
    const wege = [...hilfeDok.querySelectorAll<HTMLAnchorElement>('[data-sh-einstellungen] a.sh-weg-link')].map((a) => a.getAttribute('href'));
    expect(wege).toEqual([`${f.pfade.tafel}#kacheln-anordnen`, f.pfade.ton, f.pfade.sprache, f.pfade.darstellung, f.pfade.sicherung, f.pfade.anleitung, f.pfade.info]);
  });

  it('platziert die Aphasiekarte oberhalb der neutralen Antwortgruppe und zeigt Ja/Nein/Weiß nicht nur auf der Tafel', () => {
    const startHtml = readFileSync(resolve(process.cwd(), `dist${f.pfade.tafel}index.html`), 'utf8');
    const startDok = new DOMParser().parseFromString(startHtml, 'text/html');
    const ausweis = startDok.querySelector('.sh-ausweis-bereich')!;
    const jn = startDok.querySelector('.sh-jn')!;
    const inhalt = startDok.querySelector('.sh-inhalt')!;
    expect(Boolean(ausweis.compareDocumentPosition(jn) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    expect(Boolean(jn.compareDocumentPosition(inhalt) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);

    const rahmenCss = readFileSync(resolve(process.cwd(), 'src/components/SprechhilfeRahmen.astro'), 'utf8');
    expect(rahmenCss).not.toContain('.sh-ja { background:');
    expect(rahmenCss).not.toContain('.sh-nein { background:');

    for (const pfad of [f.pfade.hilfe, f.pfade.schreiben, f.pfade.forschung, f.pfade.ton, f.pfade.karte]) {
      const dok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${pfad}index.html`), 'utf8'), 'text/html');
      expect(dok.querySelector('.sh-jn'), pfad).toBeNull();
    }
  });

  it('meldet, wenn der Browser das Speichern verweigert, und arbeitet weiter', () => {
    starte();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('voll', 'QuotaExceededError');
    });
    tippe('Ich heiße Anna.');
    expect(root.querySelector<HTMLElement>('[data-sh-speicherfehler]')!.hidden).toBe(false);
    expect(liste()).toEqual(['Ich heiße Anna.']);
  });
});

describe.skipIf(!existsSync(resolve(process.cwd(), 'dist/de/write/index.html')))('Sprechhilfe: Schreiben im DOM', () => {
  const abcSeite = resolve(process.cwd(), 'dist/de/write/index.html');
  let root: HTMLElement;
  let abbruch: AbortController;
  let gezeigte: string[] = [];

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    gezeigte = [];
    const html = readFileSync(abcSeite, 'utf8');
    const dok = new DOMParser().parseFromString(html, 'text/html');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    abbruch = new AbortController();
    schreibseite(root, abbruch.signal, (satz) => gezeigte.push(satz));
  });

  afterEach(() => {
    abbruch.abort();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    history.replaceState(null, '', location.pathname);
  });

  it('zeigt direkt das Schreiben ohne Liste, Einstiegskacheln und Aphasiekarte', () => {
    const f = sprechhilfe('de');
    expect(root.querySelector<HTMLElement>('[data-sh-tafel="schreiben"]')!.hidden).toBe(false);
    for (const weg of ['[data-sh-einstieg]', '[data-sh-bib-ansicht]', '[data-sh-bib-liste]', '[data-sh-karte]', '.sh-schreiben-einstieg', '.sh-saetze-bearbeiten', '.sh-reiter']) {
      expect(root.querySelector(weg), weg).toBeNull();
    }
    expect(root.querySelector('.sh-titel:not(.sh-verwaltet-titel)')!.textContent).toBe(f.schreibseite.nachrichtSchreiben);
    expect(root.querySelector('a.sh-zurueck')!.getAttribute('href')).toBe(f.pfade.tafel);
    expect(root.querySelector('[data-sh-schreib-speichern]')!.getAttribute('aria-disabled')).toBe('true');
  });

  it('speichert den Text als Kachel der Tafel, meldet es und sperrt „Speichern“ bis zur nächsten Änderung', () => {
    const f = sprechhilfe('de');
    const feld = root.querySelector<HTMLTextAreaElement>('[data-sh-feld]')!;
    const speichern = root.querySelector<HTMLButtonElement>('[data-sh-schreib-speichern]')!;
    const status = root.querySelector<HTMLElement>('[data-sh-schreib-status]')!;
    feld.value = 'Ich brauche Wasser.';
    feld.dispatchEvent(new Event('input'));
    expect(speichern.getAttribute('aria-disabled')).toBe('false');
    speichern.click();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_SAETZE)!)).toEqual(['Ich brauche Wasser.']);
    const o = JSON.parse(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)!);
    expect(o.tafel.r.at(-1)).toBe(satzKennung('Ich brauche Wasser.'));
    expect(status.textContent).toBe(f.meineseite.hinzugefuegt);
    expect(status.getAttribute('role')).toBe('status');
    expect(speichern.getAttribute('aria-disabled')).toBe('true');
    expect(feld.value).toBe('Ich brauche Wasser.');
    expect(sessionStorage.getItem(STORAGE_KEYS.SPRECHHILFE_NEUER_SATZ)).toBe(satzKennung('Ich brauche Wasser.'));
    feld.value = 'Ich brauche Wasser';
    feld.dispatchEvent(new Event('input'));
    expect(speichern.getAttribute('aria-disabled')).toBe('false');
    expect(status.textContent).toBe('');
    feld.value = '';
    feld.dispatchEvent(new Event('input'));
    expect(speichern.getAttribute('aria-disabled')).toBe('true');
  });

  it('lehnt einen schon gespeicherten Satz ab, ohne etwas zu schreiben', () => {
    const f = sprechhilfe('de');
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify(['Hallo.']));
    const feld = root.querySelector<HTMLTextAreaElement>('[data-sh-feld]')!;
    feld.value = 'Hallo.';
    feld.dispatchEvent(new Event('input'));
    root.querySelector<HTMLElement>('[data-sh-schreib-speichern]')!.click();
    expect(root.querySelector('[data-sh-schreib-status]')!.textContent).toBe(f.client.schonDa);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_SAETZE)!)).toEqual(['Hallo.']);
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)).toBeNull();
  });

  it('meldet bei verweigertem Speichern keinen Erfolg und behält den Text', () => {
    const f = sprechhilfe('de');
    const feld = root.querySelector<HTMLTextAreaElement>('[data-sh-feld]')!;
    feld.value = 'Hallo.';
    feld.dispatchEvent(new Event('input'));
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('voll', 'QuotaExceededError'); });
    root.querySelector<HTMLElement>('[data-sh-schreib-speichern]')!.click();
    expect(root.querySelector('[data-sh-schreib-status]')!.textContent).toBe(f.client.speichernGesperrt);
    expect(feld.value).toBe('Hallo.');
    expect(root.querySelector('[data-sh-schreib-speichern]')!.getAttribute('aria-disabled')).toBe('false');
  });

  it('schaltet große ABC- und 123-Tasten innerhalb von Schreiben um und behält den Text', () => {
    const feld = root.querySelector<HTMLTextAreaElement>('[data-sh-feld]')!;
    expect(root.querySelector<HTMLElement>('[data-sh-tastenfeld]')!.hidden).toBe(true);
    expect(root.querySelector('[data-sh-leeren]')!.getAttribute('aria-disabled')).toBe('true');

    feld.value = 'Hallo ';
    feld.dispatchEvent(new Event('input'));
    expect(root.querySelector('[data-sh-leeren]')!.getAttribute('aria-disabled')).toBe('false');

    root.querySelector<HTMLElement>('[data-sh-tasten-umschalten]')!.click();
    expect(root.querySelector<HTMLElement>('[data-sh-tastenfeld]')!.hidden).toBe(false);
    root.querySelector<HTMLElement>('[data-sh-taste="t"]')!.click();
    root.querySelector<HTMLElement>('[data-sh-taste="e"]')!.click();
    root.querySelector<HTMLElement>('[data-sh-taste="e"]')!.click();
    expect(feld.value).toBe('Hallo tee');

    root.querySelector<HTMLElement>('[data-sh-tasten-art="123"]')!.click();
    expect(root.querySelector<HTMLElement>('[data-sh-tasten-123]')!.hidden).toBe(false);
    root.querySelector<HTMLElement>('[data-sh-taste="5"]')!.click();
    expect(feld.value).toBe('Hallo tee5');

    root.querySelector<HTMLElement>('[data-sh-zeichen-zurueck]')!.click();
    expect(feld.value).toBe('Hallo tee');

    root.querySelector<HTMLElement>('[data-sh-zeigen]')!.click();
    expect(gezeigte).toEqual(['Hallo tee']);
  });

  it('behält die begonnene Nachricht über einen Seitenwechsel', () => {
    const feld = root.querySelector<HTMLTextAreaElement>('[data-sh-feld]')!;
    feld.value = 'Ich möchte morgen';
    window.dispatchEvent(new Event('pagehide'));
    feld.value = '';
    window.dispatchEvent(new Event('pageshow'));
    expect(feld.value).toBe('Ich möchte morgen');
    sessionStorage.clear();
  });

  it('macht ein versehentliches Leeren mit einem Klick rückgängig', () => {
    const feld = root.querySelector<HTMLTextAreaElement>('[data-sh-feld]')!;
    feld.value = 'Ich brauche meine Brille.';
    feld.dispatchEvent(new Event('input'));
    root.querySelector<HTMLElement>('[data-sh-leeren]')!.click();
    expect(feld.value).toBe('');
    expect(root.querySelector<HTMLElement>('[data-sh-schreib-rueck]')!.hidden).toBe(false);
    root.querySelector<HTMLElement>('[data-sh-schreib-rueck-knopf]')!.click();
    expect(feld.value).toBe('Ich brauche meine Brille.');
    expect(root.querySelector<HTMLElement>('[data-sh-schreib-rueck]')!.hidden).toBe(true);
  });

  describe('gelöschten Text wiederherstellen', () => {
    const TEXT = '  Liebe Zoë,\n\n„Çedille“ & <b>ß</b> – 3 €?\n👋🏽 ';
    const el = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
    const feld = () => el<HTMLTextAreaElement>('[data-sh-feld]');
    const rueck = () => el('[data-sh-schreib-rueck]');
    const loesche = (text = TEXT) => {
      feld().value = text;
      feld().dispatchEvent(new Event('input'));
      el('[data-sh-leeren]').click();
    };

    it('stellt Zeilen, Leerzeichen und Sonderzeichen unverändert wieder her, auch als Entwurf', () => {
      loesche();
      expect(feld().value).toBe('');
      el('[data-sh-schreib-rueck-knopf]').click();
      expect(feld().value).toBe(TEXT);
      expect(sessionStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ENTWURF)).toBe(TEXT);
      expect(rueck().hidden).toBe(true);
      expect(el('[data-sh-zeigen]').getAttribute('aria-disabled')).toBe('false');
    });

    it.each(['[data-sh-leeren]', '[data-sh-zeigen]', '[data-sh-schreib-teilen]', '[data-sh-schreib-speichern]', '[data-sh-zeichen-zurueck]', '[data-sh-taste=" "]'])(
      'behält „Rückgängig“ bei einem weiteren Tipp auf %s',
      (knopf) => {
        loesche();
        el(knopf).click();
        expect(rueck().hidden).toBe(false);
        expect(el('[data-sh-leer]').hidden).toBe(true);
        el('[data-sh-schreib-rueck-knopf]').click();
        expect(feld().value).toBe(TEXT);
      },
    );

    it('überschreibt neu geschriebenen Text nie', () => {
      loesche();
      feld().value = 'Neu';
      feld().dispatchEvent(new Event('input'));
      expect(rueck().hidden).toBe(true);
      el('[data-sh-schreib-rueck-knopf]').click();
      expect(feld().value).toBe('Neu');

      loesche();
      el('[data-sh-taste="a"]').click();
      expect(rueck().hidden).toBe(true);
      el('[data-sh-schreib-rueck-knopf]').click();
      expect(feld().value).toBe('A');
    });

    it('stellt nach zweimaligem Löschen den zuletzt gelöschten Text wieder her', () => {
      loesche('Eins');
      loesche('Zwei');
      el('[data-sh-schreib-rueck-knopf]').click();
      expect(feld().value).toBe('Zwei');
    });

    it('speichert den gelöschten Text nirgends', () => {
      loesche('Geheimer Satz');
      window.dispatchEvent(new Event('pagehide'));
      for (const ort of [localStorage, sessionStorage]) expect(JSON.stringify({ ...ort })).not.toContain('Geheimer');
      expect(location.href + JSON.stringify(history.state)).not.toContain('Geheimer');
    });

    it('nennt Meldung und Knopf in allen neun Sprachen', () => {
      const texte = SPRACHEN.map((s) => sprechhilfe(s).schreibseite);
      expect(texte.map((t) => t.geleert)).toEqual(expect.arrayContaining(['Text gelöscht', 'Text cleared']));
      expect(new Set(texte.map((t) => t.geleert)).size).toBe(9);
      for (const t of texte) expect(t.rueckgaengig).toBeTruthy();
    });
  });

  describe('feste Knöpfe und eine Meldung', () => {
    const f = sprechhilfe('de');
    const meldungen = () =>
      ['[data-sh-leer]', '[data-sh-schreib-rueck]'].filter((sel) => !root.querySelector<HTMLElement>(sel)!.hidden).length +
      (root.querySelector('[data-sh-schreib-status]')!.textContent ? 1 : 0);
    const schreibe = (text: string) => {
      const feld = root.querySelector<HTMLTextAreaElement>('[data-sh-feld]')!;
      feld.value = text;
      feld.dispatchEvent(new Event('input'));
    };

    it.each(['[data-sh-zeigen]', '[data-sh-schreib-teilen]', '[data-sh-schreib-speichern]', '[data-sh-leeren]'])('zeigt bei leerem Feld über %s „Bitte zuerst etwas schreiben.“ und sonst nichts', (knopf) => {
      const el = root.querySelector<HTMLElement>(knopf)!;
      expect(el.hidden).toBe(false);
      expect(el.getAttribute('aria-disabled')).toBe('true');
      el.click();
      expect(root.querySelector<HTMLElement>('[data-sh-leer]')!.hidden).toBe(false);
      expect(root.querySelector('[data-sh-leer]')!.textContent).toBe(f.schreibseite.erstSchreiben);
      expect(meldungen()).toBe(1);
    });

    it('kopiert ohne Systemteilen den bereinigten Text und meldet es', async () => {
      const kopiert: string[] = [];
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t: string) => void kopiert.push(t) } });
      expect(root.querySelector('.sh-schreib-aktionen')!.getAttribute('data-kopieren')).toBe('true');
      expect(root.querySelector('[data-sh-teilen-text]')!.textContent).toBe(f.client.textKopieren);
      schreibe('  Ich   brauche Hilfe. ');
      root.querySelector<HTMLElement>('[data-sh-schreib-teilen]')!.click();
      await vi.waitFor(() => expect(root.querySelector('[data-sh-schreib-status]')!.textContent).toBe(f.client.textKopiert));
      expect(kopiert).toEqual(['Ich brauche Hilfe.']);
      expect(meldungen()).toBe(1);
    });

    it('meldet einen Fehler beim Kopieren und behält den Text', async () => {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { throw new Error('nein'); } } });
      (document as unknown as { execCommand: () => boolean }).execCommand = () => false;
      schreibe('Hallo.');
      root.querySelector<HTMLElement>('[data-sh-schreib-teilen]')!.click();
      await vi.waitFor(() => expect(root.querySelector('[data-sh-schreib-status]')!.textContent).toBe(f.client.teilenFehler));
      expect(root.querySelector<HTMLTextAreaElement>('[data-sh-feld]')!.value).toBe('Hallo.');
    });

    it('leert ein Feld mit nur Leerzeichen und meldet, dass nichts da ist', () => {
      schreibe('   ');
      root.querySelector<HTMLElement>('[data-sh-leeren]')!.click();
      expect(root.querySelector<HTMLTextAreaElement>('[data-sh-feld]')!.value).toBe('');
      expect(root.querySelector<HTMLElement>('[data-sh-leer]')!.hidden).toBe(false);
      expect(root.querySelector<HTMLElement>('[data-sh-schreib-rueck]')!.hidden).toBe(true);
    });

    it('zeigt immer nur eine Meldung: nach Löschen verschwindet der Hinweis, nach Tippen die Rückgängig-Zeile', () => {
      schreibe('Ich brauche Hilfe.');
      root.querySelector<HTMLElement>('[data-sh-schreib-speichern]')!.click();
      expect(meldungen()).toBe(1);
      root.querySelector<HTMLElement>('[data-sh-leeren]')!.click();
      expect(root.querySelector('[data-sh-schreib-status]')!.textContent).toBe('');
      expect(meldungen()).toBe(1);
      root.querySelector<HTMLElement>('[data-sh-tasten-umschalten]')!.click();
      root.querySelector<HTMLElement>('[data-sh-taste="a"]')!.click();
      expect(meldungen()).toBe(0);
    });
  });
});

const frSeite = (name: string) => resolve(process.cwd(), `dist/fr/${name ? `${name}/` : ''}index.html`);

describe.skipIf(!existsSync(frSeite('write')))('Sprechhilfe französisch: Bedienung im DOM', () => {
  let abbruch: AbortController;
  const lade = (name: string) => {
    const dok = new DOMParser().parseFromString(readFileSync(frSeite(name), 'utf8'), 'text/html');
    document.body.innerHTML = dok.querySelector('#sh-texte')!.outerHTML;
    const root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    abbruch = new AbortController();
    return root;
  };

  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
  afterEach(() => {
    abbruch.abort();
    document.body.innerHTML = '';
    Reflect.deleteProperty(navigator, 'share');
  });

  it('schreibt Akzentbuchstaben von der ABC-Tafel', () => {
    const root = lade('write');
    schreibseite(root, abbruch.signal, () => {});
    root.querySelector<HTMLElement>('[data-sh-tasten-umschalten]')!.click();
    root.querySelector<HTMLElement>('[data-sh-taste="é"]')!.click();
    expect(root.querySelector<HTMLTextAreaElement>('[data-sh-feld]')!.value.toLowerCase()).toBe('é');
  });

  it('meldet auf Französisch beim Hinzufügen eines eigenen Satzes', () => {
    const root = lade('');
    startseite(root, abbruch.signal, () => {});
    root.querySelector<HTMLElement>('[data-sh-kachel-neu]')!.click();
    root.querySelector<HTMLInputElement>('#sh-neuer-satz')!.value = 'Bonjour.';
    root.querySelector<HTMLFormElement>('[data-sh-neu]')!.requestSubmit();
    expect(root.querySelector('[data-sh-blatt-titel]')!.textContent).not.toBe('Eigener Satz');
    expect(root.querySelector('[data-sh-eigene]')!.textContent).toContain('Bonjour.');
    expect(root.querySelector<HTMLElement>('[data-sh-rueckgaengig]')!.hidden).toBe(true);
    expect(root.querySelector('[data-sh-hinzugefuegt]')!.textContent).toBe(sprechhilfe('fr').meineseite.hinzugefuegt);
  });
});

describe.skipIf(!existsSync(seite))('Sprechhilfe: Sprachwahl in den Einstellungen', () => {
  const lade = (pfad: string) => new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${pfad}index.html`), 'utf8'), 'text/html');

  it.each(SPRACHEN)('bietet die Sprachwahl ausschließlich unter Einstellungen → Sprache (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    expect(lade(f.pfade.tafel).querySelector('.sh-leiste [popovertarget="sh-sprachwahl"]')).toBeNull();
    expect(lade(f.pfade.tafel).querySelector('.sh-leiste .sh-zahnrad')).toBeNull();
    const dok = lade(f.pfade.sprache);
    expect(dok.querySelector(`.sh-sprachen-liste a[data-sh-sprache="${sprache}"]`)!.getAttribute('aria-current')).toBe('page');
    for (const andere of SPRACHEN.filter((x) => x !== sprache)) {
      const ziel = dok.querySelector(`.sh-sprachen-liste a[data-sh-sprache="${andere}"]`)!.getAttribute('href')!;
      expect(ziel, sprache).toBe(sprechhilfe(andere).pfade.hilfe);
      expect(existsSync(resolve(process.cwd(), `dist${ziel}index.html`)), ziel).toBe(true);
    }
  });
});

describe.skipIf(!existsSync(resolve(process.cwd(), 'dist/index.html')))('Sprechhilfe: Kachelraster', () => {
  it.each(SPRACHEN)('passt jedes Raster auf einen Bildschirm: kurze und eindeutige Wörter, voller Satz dabei (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const dok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${f.pfade.tafel}index.html`), 'utf8'), 'text/html');
    const kacheln = [...dok.querySelectorAll('.sh-kacheln li .sh-kachel')];
    expect(kacheln).toHaveLength(107);
    const woerter = kacheln.map((k) => (k.querySelector('.sh-wort') ?? k).textContent!.trim());
    for (const wort of woerter) expect(wort.length, wort).toBeLessThanOrEqual(16);
    for (const k of kacheln.filter((k) => k.hasAttribute('data-satz'))) expect(k.textContent, f.pfade.tafel).toContain(k.getAttribute('data-satz'));
  });
});

/** Männliche oder weibliche Stimme (Marc, 07.12.2026). */
describe('Sprechhilfe: Geschlecht der Stimme', () => {
  const s = (name: string, voiceURI = name, lang = 'de-DE') => ({ name, voiceURI, lang, localService: true });

  it('nimmt das Geschlecht aus den Herstellerangaben', () => {
    for (const n of ['Anna', 'Anna (Erweitert)', 'Microsoft Hedda - German (Germany)', 'Google UK English Female']) expect(geschlecht(s(n)), n).toBe('w');
    for (const n of ['Microsoft Stefan - German (Germany)', 'Google UK English Male']) expect(geschlecht(s(n)), n).toBe('m');
    expect(geschlecht(s('Anna', 'com.apple.voice.compact.de-DE.Anna'))).toBe('w');
    expect(geschlecht(s('Daniel (Premium)', 'x', 'en-GB'))).toBe('m');
    expect(geschlecht(s('Amélie', 'x', 'fr-CA'))).toBe('w');
    expect(geschlecht(s('Petra'))).toBe('w');
    expect(geschlecht(s('Markus (Enhanced)'))).toBe('m');
    expect(geschlecht(s('Aurélie (Enhanced)', 'x', 'fr-FR'))).toBe('w');
    expect(geschlecht(s('Nicolas', 'x', 'fr-CA'))).toBe('m');
    expect(geschlecht(s('Ava (Premium)', 'x', 'en-US'))).toBe('w');
    expect(geschlecht(s('Oliver', 'x', 'en-GB'))).toBe('m');
  });

  it('schließt aus einem unbekannten Vornamen nichts', () => {
    for (const n of ['Gisela', 'Konrad', 'Microsoft Unbekannt - German (Germany)']) expect(geschlecht(s(n)), n).toBeNull();
  });

  it('rät nicht, wenn Android nur die Sprache nennt', () => {
    expect(geschlecht(s('Deutsch Deutschland'))).toBeNull();
    expect(geschlecht(s('German (Germany)'))).toBeNull();
  });

  it('wählt nach Geschlecht und fällt auf die vorhandene Stimme zurück', () => {
    const stefan = 'Microsoft Stefan';
    const alle = [s('Anna'), s(stefan)];
    expect(waehleStimme(alle, 'de', null, 'm')?.name).toBe(stefan);
    expect(waehleStimme(alle, 'de', 'Anna', 'm')?.name).toBe(stefan);
    expect(waehleStimme(alle, 'de', stefan, 'm')?.name).toBe(stefan);
    expect(waehleStimme([s('Anna')], 'de', null, 'm')?.name).toBe('Anna');
  });
});

describe.skipIf(!existsSync(seite))('Sprechhilfe: Stimmkacheln im Build', () => {
  const lade = (pfad: string) => new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${pfad}index.html`), 'utf8'), 'text/html');

  // Das gewünschte Geschlecht ist immer wählbar, dank der mitgelieferten Stimmen (Marc, 07.12.2026).
  it.each(SPRACHEN)('%s: die Geschlechtskacheln stehen immer da', (sprache) => {
    const f = sprechhilfe(sprache);
    const dok = lade(f.pfade.ton);
    expect([...dok.querySelectorAll('[data-sh-geschlecht]')].map((k) => k.textContent?.trim())).toEqual([f.hilfeseite.maennlich, f.hilfeseite.weiblich]);
    expect(dok.querySelector('[data-sh-geschlecht-wahl]')?.hasAttribute('hidden')).toBe(false);
    expect(dok.getElementById('sh-audio')?.textContent).toContain(`"sprache":"${sprache}"`);
    // Ein Tipp auf die Stimme spricht die Probe; ein eigener Knopf dafür entfällt (Marc, 16.12.2026).
    expect(dok.querySelector('[data-sh-stimme-testen], [data-sh-laden]')).toBeNull();
    expect(dok.querySelector('[data-sh-stimmen] [data-sh-test-stumm]')).not.toBeNull();
    expect(lade(f.pfade.stimme).querySelector('[data-sh-eigene-gruppe]')!.firstElementChild!.matches('[data-sh-laden]')).toBe(true);
    expect(dok.querySelector('[data-sh-langsamer][role="switch"]')).not.toBeNull();
    expect(lade(f.pfade.stimme).querySelector('[data-sh-tempo]')).toBeNull();
  });

  /** Blätterknöpfe haben ihren festen Platz am unteren Rand (Marc, 07.12.2026). */
  it.each(SPRACHEN)('%s: die Starttafel hat Zurück- und Weiter-Knopf, kurz und ausgeschrieben', (sprache) => {
    const f = sprechhilfe(sprache);
    const dok = lade(f.pfade.tafel);
    const knoepfe = [...dok.querySelectorAll('[data-sh-blaettern] button[data-sh-seite]')];
    expect(knoepfe.map((k) => k.querySelector('.sh-kurz')?.textContent)).toEqual([f.rahmen.davor, f.rahmen.mehr]);
    expect(knoepfe.map((k) => k.querySelector('.sh-lang')?.textContent?.replace('·', '').trim())).toEqual([f.rahmen.davorLang, f.rahmen.mehrLang]);
    expect(dok.querySelector('.sh-kacheln .sh-kachel-karte')).toBeNull();
    expect(dok.querySelector('.sh-ausweis-banner .sh-ausweis-banner-titel')?.textContent).toBe(f.tafelseite.karteTitel);
    expect(dok.querySelector('.sh-ausweis-banner .sh-ausweis-banner-unter')).toBeNull();
  });
});

describe('Sprechhilfe: Blättern', () => {
  it('lässt ausgeblendete Kacheln auch gegen stärkere Seitenregeln ausgeblendet', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/components/SprechhilfeRahmen.astro'), 'utf8');
    expect(css).toContain('.sh-kacheln li[data-sh-aus] { display: none !important; }');
  });
});

describe.skipIf(!existsSync(seite))('Sprechhilfe: Stimme wählen und Ton im DOM', () => {
  const f = sprechhilfe('de');
  const stimmen = ['Anna', 'Microsoft Stefan'].map((name) => ({ name, voiceURI: name, lang: 'de-DE', localService: true }));
  let abbruch: AbortController;
  const gesprochen: string[] = [];

  const lade = (pfad: string) => {
    const dok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${pfad}index.html`), 'utf8'), 'text/html');
    document.body.replaceChildren(...[...dok.body.children].map((k) => document.importNode(k, true)));
    return document.querySelector<HTMLElement>('[data-sprechhilfe]')!;
  };
  const stelle = (liste: typeof stimmen) => {
    vi.stubGlobal('speechSynthesis', { getVoices: () => liste, addEventListener: () => undefined, speak: (a: { voice: { name: string } }) => gesprochen.push(a.voice.name), cancel: () => undefined, resume: () => undefined });
    vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} });
    vi.stubGlobal('CSS', { escape: (x: string) => x });
  };

  beforeEach(() => {
    localStorage.clear();
    gesprochen.length = 0;
    abbruch = new AbortController();
  });
  afterEach(async () => {
    (await import('../client/sprechhilfe-sprechen')).stoppe();
    abbruch.abort();
    vi.unstubAllGlobals();
    vi.useRealTimers();
    document.body.replaceChildren();
  });

  it('sagt erst nach drei Sekunden ohne Stimmen, dass keine da ist', async () => {
    const { initStimme, stimmenStand } = await import('../client/sprechhilfe-sprechen');
    vi.useFakeTimers();
    stelle([]);
    lade(f.pfade.ton);
    document.getElementById('sh-audio')?.remove();
    initStimme(abbruch.signal, () => undefined);
    vi.advanceTimersByTime(2900);
    expect(stimmenStand()).toBe('laedt');
    vi.advanceTimersByTime(200);
    expect(stimmenStand()).toBe('keine');
  });

  it('wechselt mit einem Tipp die Stimme, spricht die Probe und nennt die Gerätestimme', async () => {
    const { initStimme } = await import('../client/sprechhilfe-sprechen');
    const { stimmenWahl } = await import('../client/sprechhilfe-meine');
    stelle(stimmen);
    const root = lade(f.pfade.ton);
    initStimme(abbruch.signal, () => undefined);
    stimmenWahl(root, abbruch.signal)();
    const zeile = (art: string) => root.querySelector<HTMLElement>(`[data-sh-geschlecht="${art}"]`)!;
    const name = () => root.querySelector('[data-sh-aktive-stimme]')!.textContent;
    expect(zeile('w').getAttribute('aria-checked')).toBe('true');
    expect(name()).toBe('Anna');
    zeile('m').click();
    expect(gesprochen).toEqual(['Microsoft Stefan']);
    expect(zeile('m').getAttribute('aria-checked')).toBe('true');
    expect(zeile('w').getAttribute('aria-checked')).toBe('false');
    expect(name()).toBe('Microsoft Stefan');
  });

  it('spielt beim Anhören die Stimme, ohne die Wahl zu ändern', async () => {
    const { initStimme, aktiveStimme } = await import('../client/sprechhilfe-sprechen');
    const { stimmenWahl } = await import('../client/sprechhilfe-meine');
    stelle(stimmen);
    const root = lade(f.pfade.stimme);
    initStimme(abbruch.signal, () => undefined);
    stimmenWahl(root, abbruch.signal)();
    root.querySelector<HTMLElement>('[data-sh-anhoeren="Microsoft Stefan"]')!.click();
    expect(gesprochen).toEqual(['Microsoft Stefan']);
    expect(aktiveStimme()).toBe('Anna');
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_STIMME)).toBeNull();
  });
});

describe.skipIf(!existsSync(seite))('Sprechhilfe: Rückmeldung im DOM', () => {
  const f = sprechhilfe('de');
  let abbruch: AbortController;
  const starte = async () => {
    const { rueckmeldung } = await import('../client/sprechhilfe-rueckmeldung');
    const dok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${f.pfade.rueckmeldung}index.html`), 'utf8'), 'text/html');
    document.body.replaceChildren(...[...dok.body.children].map((k) => document.importNode(k, true)));
    const form = document.querySelector<HTMLFormElement>('[data-sh-melden]')!;
    abbruch = new AbortController();
    rueckmeldung(form, abbruch.signal);
    return form;
  };
  const waehle = (form: HTMLFormElement, wert: string) => form.querySelector<HTMLInputElement>(`input[value="${wert}"]`)!.click();
  const sende = async (form: HTMLFormElement) => {
    form.requestSubmit();
    await new Promise((fertig) => setTimeout(fertig));
  };
  afterEach(() => {
    abbruch.abort();
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  it('fragt nach dem Problem nur bei „Etwas klappt nicht“', async () => {
    const form = await starte();
    const feld = form.querySelector<HTMLElement>('[data-sh-melden-problem]')!;
    expect(feld.hidden).toBe(true);
    waehle(form, 'problem');
    waehle(form, 'kein-ton');
    expect(feld.hidden).toBe(false);
    waehle(form, 'gefaellt');
    expect(feld.hidden).toBe(true);
    expect(new FormData(form).get('problem')).toBeNull();
  });

  it('sendet ohne Text und unterscheidet Serverfehler von fehlender Verbindung', async () => {
    const form = await starte();
    const fehler = () => form.querySelector('[data-sh-melden-fehler]')!.textContent;
    waehle(form, 'gefaellt');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 429 }));
    await sende(form);
    expect(fehler()).toBe(f.hilfeseite.melden.fehlerServer);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    await sende(form);
    expect(fehler()).toBe(f.hilfeseite.melden.fehler);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
    await sende(form);
    expect(form.hidden).toBe(true);
    expect(document.querySelector<HTMLElement>('[data-sh-melden-danke]')!.hidden).toBe(false);
  });
});

// Marc, 08.12.2026: Nach einem Ort führt „Zurück“ zur selben Kachelseite, ein neuer Aufruf beginnt vorn.
describe.skipIf(!existsSync(seite))('Sprechhilfe: Rückkehr zur Kachelseite', () => {
  let abbruch: AbortController;
  const starte = () => {
    const dok = new DOMParser().parseFromString(readFileSync(seite, 'utf8'), 'text/html');
    document.body.innerHTML = '';
    const root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    abbruch?.abort();
    abbruch = new AbortController();
    const wieder = rueckkehr(root, abbruch.signal);
    kachelRaster(root, abbruch.signal, wieder.blatt);
    wieder.fokus();
    return root;
  };
  const stand = (root: HTMLElement) => root.querySelector('[data-sh-stand]')!.textContent;
  const merker = () => JSON.parse(sessionStorage.getItem(STORAGE_KEYS.SPRECHHILFE_RUECKKEHR) ?? '{}')[location.pathname];

  beforeEach(() => sessionStorage.clear());
  afterEach(() => {
    abbruch.abort();
    document.body.innerHTML = '';
  });

  it('merkt die aktuelle Seite beim Verlassen und stellt sie nach „Zurück“ wieder her', () => {
    let root = starte();
    root.querySelector<HTMLElement>('[data-sh-seite="1"]')!.click();
    expect(stand(root)).toBe('2 von 3');
    window.dispatchEvent(new Event('pagehide'));
    expect(merker().blatt).toBe(1);

    expect(stand(starte())).toBe('1 von 3');

    const alles = JSON.parse(sessionStorage.getItem(STORAGE_KEYS.SPRECHHILFE_RUECKKEHR)!);
    alles[location.pathname].zurueck = true;
    sessionStorage.setItem(STORAGE_KEYS.SPRECHHILFE_RUECKKEHR, JSON.stringify(alles));
    root = starte();
    expect(stand(root)).toBe('2 von 3');
    expect(merker().zurueck).toBeUndefined();
  });

  it('stellt die Kachelseite nach dem Wechsel zu „Schreiben“ über „Zurück“ wieder her, nicht bei neuem Aufruf', () => {
    const root = starte();
    const aktion = document.createElement('a');
    aktion.className = 'sh-aktion';
    aktion.href = '/anderer-bereich/';
    aktion.addEventListener('click', (e) => e.preventDefault());
    root.append(aktion);
    root.querySelector<HTMLElement>('[data-sh-seite="1"]')!.click();
    aktion.click();
    const alles = JSON.parse(sessionStorage.getItem(STORAGE_KEYS.SPRECHHILFE_RUECKKEHR)!);
    expect(alles[location.pathname].blatt).toBe(1);
    expect(alles['/anderer-bereich/']).toBeUndefined();
    const zurueck = document.createElement('a');
    zurueck.setAttribute('data-sh-zurueck', '');
    zurueck.href = location.pathname;
    zurueck.addEventListener('click', (e) => e.preventDefault());
    root.append(zurueck);
    zurueck.click();
    expect(stand(starte())).toBe('2 von 3');
    expect(merker().zurueck).toBeUndefined();
    expect(stand(starte())).toBe('1 von 3');
  });

  it('hält beim Verlassen die aktuelle Seite fest, nicht die eines früheren Besuchs', () => {
    let root = starte();
    root.querySelector<HTMLElement>('[data-sh-seite="1"]')!.click();
    window.dispatchEvent(new Event('pagehide'));
    expect(merker().blatt).toBe(1);
    root = starte();
    expect(stand(root)).toBe('1 von 3');
    window.dispatchEvent(new Event('pagehide'));
    expect(merker()).toEqual({ blatt: 0, ziel: '' });
  });
});

describe('Sprechhilfe: Wischen lässt den Fokus, wo er ist', () => {
  it('blättert, ohne den Fokus zu versetzen', () => {
    const abbruch = new AbortController();
    const kacheln = Array.from({ length: 13 }, (_, i) => `<li data-sh-id="k${i}"><button class="sh-kachel">${i}</button></li>`).join('');
    document.body.innerHTML = `<div id="w"><button id="anderswo">x</button><div><ul data-sh-kacheln>${kacheln}</ul>
      <div data-sh-blaettern><button data-sh-seite="-1">‹</button><button data-sh-seite="1">›</button></div></div></div>`;
    const wurzel = document.getElementById('w')!;
    kachelRaster(wurzel, abbruch.signal);
    const raster = wurzel.querySelector<HTMLElement>('[data-sh-kacheln]')!;
    const anderswo = document.getElementById('anderswo')!;
    anderswo.focus();
    raster.dispatchEvent(new MouseEvent('pointerdown', { clientX: 300, clientY: 0 }));
    raster.dispatchEvent(new MouseEvent('pointerup', { clientX: 100, clientY: 0 }));
    expect(raster.dataset.shSeitennr).toBe('1');
    expect(document.activeElement).toBe(anderswo);
    abbruch.abort();
    document.body.innerHTML = '';
  });
});

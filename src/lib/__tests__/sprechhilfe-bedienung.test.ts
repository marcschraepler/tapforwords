// @vitest-environment jsdom
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { speichereNeuenSatz } from '../client/sprechhilfe-eigene-speichern';
import { startseite } from '../client/sprechhilfe-startseite';
import { schreibseite } from '../client/sprechhilfe-schreiben';
import { kachelRaster } from '../client/sprechhilfe-kacheln';
import { rueckkehr } from '../client/sprechhilfe-rueckkehr';
import { STORAGE_KEYS } from '../constants';
import { satzKennung, STANDARD_PHRASES_IDS } from '../sprechhilfe-ordnung';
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
    const dynamisch = new Set(['data-sh-foto', 'data-sh-wort-vorschlag','data-sh-entfernen', 'data-sh-hinzufuegen', 'data-sh-griff', 'data-sh-zeile', 'data-sh-schalter', 'data-sh-seitennr', 'data-sh-ordnung-schritt', 'data-sh-ordnen-box', 'data-sh-ordnen-reset', 'data-sh-schritt', 'data-sh-auge', 'data-sh-ordnen-knoepfe', 'data-sh-ordnen-status', 'data-sh-verlauf', 'data-sh-verlauf-liste', 'data-sh-verlauf-kopf', 'data-sh-verlauf-leeren', 'data-sh-verlauf-rueck', 'data-sh-verlauf-rueck-knopf', 'data-sh-verlauf-leer']);
    for (const h of haken) if (!dynamisch.has(h)) expect(seiten, h).toContain(h);
  });
});

describe.skipIf(!existsSync(seite))('Sprechhilfe: eigene Sätze im DOM', () => {
  let root: HTMLElement;
  let abbruch: AbortController;
  const liste = () => [...document.querySelectorAll('[data-sh-eigene] li')].map((b) => b.textContent);
  const gespeichert = () => JSON.parse(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_SAETZE) ?? '[]');
  const klick = (selektor: string) => root.querySelector<HTMLElement>(selektor)!.click();
  const sende = (satz: string, wort = '', bild = '') => {
    root.querySelector<HTMLInputElement>('#sh-neuer-satz')!.value = satz;
    root.querySelector<HTMLInputElement>('#sh-wort')!.value = wort;
    root.querySelectorAll<HTMLInputElement>('input[name="sh-bild"]').forEach((r) => (r.checked = r.value === bild));
    root.querySelector<HTMLFormElement>('[data-sh-neu]')!.requestSubmit();
  };
  const tippe = (satz: string, wort?: string, bild?: string) => {
    klick('[data-sh-kachel-neu]');
    sende(satz, wort, bild);
  };
  const zeile = (kennung: string) => `li[data-id="${kennung}"]`;
  const aufStart = () => [...root.querySelectorAll<HTMLElement>('[data-sh-start] [data-sh-kacheln] > li')];

  const starte = (saetze: string[] = [], hash = '#bearbeiten') => {
    history.replaceState(null, '', hash || '/');
    if (saetze.length) localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify(saetze));
    const html = readFileSync(seite, 'utf8');
    const dok = new DOMParser().parseFromString(html, 'text/html');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    abbruch = new AbortController();
    startseite(root, abbruch.signal, () => {});
  };

  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
  afterEach(() => {
    abbruch.abort();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    history.replaceState(null, '', '/');
  });

  // Marc, 08.12.2026: Eigene Sätze stehen als Kacheln hinter den festen, damit „Hilfe“ seinen Platz behält.
  describe('zwei offene Tabs', () => {
    const fremd = () => speichereNeuenSatz('Handtuch', gespeichert(), () => []);
    const schnell = (satz: string) => {
      root.querySelector<HTMLInputElement>('[data-sh-schnell-eingabe]')!.value = satz;
      root.querySelector<HTMLFormElement>('[data-sh-schnell]')!.requestSubmit();
    };

    it('überschreibt beim Schnellhinzufügen kein Wort aus einem anderen Tab', () => {
      starte(['Brille']);
      fremd();
      schnell('Apfel');
      expect(gespeichert()).toEqual(['Brille', 'Handtuch', 'Apfel']);
      expect(liste()).toEqual(['Brille', 'Handtuch', 'Apfel']);
    });

    it('überschreibt beim Anlegen und Löschen im Formular kein Wort aus einem anderen Tab', async () => {
      starte(['Brille']);
      fremd();
      tippe('Apfel');
      await vi.waitFor(() => expect(gespeichert()).toEqual(['Brille', 'Handtuch', 'Apfel']));
      speichereNeuenSatz('Seife', gespeichert(), () => []);
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      klick(`${zeile(satzKennung('Brille'))} [data-sh-zeile]`);
      klick('[data-sh-kachel-loeschen]');
      await vi.waitFor(() => expect(gespeichert()).toEqual(['Handtuch', 'Apfel', 'Seife']));
    });

    it('zeigt fremde Wörter sofort und beim Wiederkehren in den Tab', () => {
      starte();
      fremd();
      window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEYS.SPRECHHILFE_SAETZE }));
      expect(liste()).toEqual(['Handtuch']);
      speichereNeuenSatz('Seife', gespeichert(), () => []);
      document.dispatchEvent(new Event('visibilitychange'));
      expect(liste()).toEqual(['Handtuch', 'Seife']);
    });

    it('behält Sätze der Sitzung, wenn der Browser das Speichern verweigert', () => {
      starte();
      const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('voll', 'QuotaExceededError'); });
      schnell('Apfel');
      setItem.mockRestore();
      fremd();
      document.dispatchEvent(new Event('visibilitychange'));
      expect(liste()).toEqual(['Apfel']);
    });
  });

  it('zeigt vorhandene eigene Sätze als Kacheln hinter den sichtbaren festen, ohne den Speicher zu ändern', () => {
    starte(['Ich heiße Anna.', 'Ich trinke nur Tee.']);
    const sichtbare = aufStart().filter((li) => !li.hasAttribute('data-sh-ausgeblendet')).map((li) => li.firstElementChild as HTMLElement);
    expect(sichtbare).toHaveLength(14);
    expect(sichtbare[0].dataset.satz).toBe(sprechhilfe('de').tafel[3].text);
    expect(sichtbare.slice(-2).map((k) => k.dataset.satz)).toEqual(['Ich heiße Anna.', 'Ich trinke nur Tee.']);
    expect(gespeichert()).toEqual(['Ich heiße Anna.', 'Ich trinke nur Tee.']);
    expect(STORAGE_KEYS.SPRECHHILFE_SAETZE).toBe('navigator-sprechhilfe-saetze');
  });

  it('öffnet über #bearbeiten (Worte) das Anlegen und verlinkt mit „Zurück“ direkt zu Worte', () => {
    starte([], '');
    const box = root.querySelector<HTMLElement>('[data-sh-meine]')!;
    const start = root.querySelector<HTMLElement>('[data-sh-start]')!;
    const zurueck = root.querySelector<HTMLAnchorElement>('[data-sh-bearbeiten-knopf]')!;
    expect([box.hidden, start.hidden, zurueck.hidden]).toEqual([true, false, true]);
    history.pushState(null, '', '#bearbeiten');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect([box.hidden, start.hidden, zurueck.hidden]).toEqual([false, true, false]);
    expect(location.hash).toBe('#bearbeiten');
    expect(zurueck.getAttribute('href')).toBe(sprechhilfe('de').pfade.schreiben);
    expect(zurueck.hasAttribute('data-sh-zurueck')).toBe(true);
    tippe('Hallo.');
    expect(start.querySelector('[data-sh-eigen="satz"]')!.textContent).toBe('Hallo.');
    expect(root.querySelector<HTMLElement>('[data-sh-rueckgaengig]')!.hidden).toBe(true);
    expect(root.querySelector('[data-sh-persoenliche-aussagen]')!.textContent).toContain('Hallo.');
  });

  it('fügt hinzu, speichert und lehnt Doppel ab', () => {
    starte();
    tippe('Ich trinke nur Tee.');
    expect(liste()).toEqual(['Ich trinke nur Tee.']);
    expect(gespeichert()).toEqual(['Ich trinke nur Tee.']);
    tippe('Ich trinke nur Tee.');
    expect(root.querySelector<HTMLElement>('[data-sh-fehler]')!.hidden).toBe(false);
    expect(liste()).toHaveLength(1);
  });

  it('löscht im Blatt und nimmt das Löschen an derselben Stelle zurück, mit Wort und Bild', () => {
    starte(['Eins.']);
    tippe('Zwei.', 'Zwo', 'durst');
    tippe('Drei.');
    klick(`${zeile(satzKennung('Zwei.'))} [data-sh-zeile]`);
    const bestaetigen = vi.spyOn(window, 'confirm').mockReturnValue(true);
    klick('[data-sh-kachel-loeschen]');
    bestaetigen.mockRestore();
    expect(liste()).toEqual(['Eins.', 'Drei.']);
    expect(root.querySelector('[data-sh-rueck-text]')!.textContent).toContain('Zwei.');
    klick('[data-sh-rueck-knopf]');
    expect(gespeichert()).toEqual(['Eins.', 'Zwei.', 'Drei.']);
    expect(aufStart().at(-2)!.querySelector('.sh-wort')!.textContent).toBe('Zwo');
    expect(aufStart().at(-2)!.querySelector('image')!.getAttribute('href')).toContain('durst');
  });

  it('nimmt das Entfernen eines mitgelieferten Satzes an derselben Stelle zurück', () => {
    const vorher = ['durst', 'schmerzen', 'hunger'];
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ phrases: { r: vorher, aus: [] } }));
    starte();
    const zeilen = () => [...root.querySelectorAll<HTMLElement>('[data-sh-persoenliche-aussagen] li')].map((li) => li.dataset.id);
    const auswahl = () => JSON.parse(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)!).phrases.r;
    expect(zeilen()).toEqual(vorher);
    klick(`[data-sh-persoenliche-aussagen] ${zeile('schmerzen')} [data-sh-zeile]`);
    klick('[data-sh-kachel-loeschen]');
    expect(zeilen()).toEqual(['durst', 'hunger']);
    expect(root.querySelector<HTMLElement>('[data-sh-rueckgaengig]')!.hidden).toBe(false);
    klick('[data-sh-rueck-knopf]');
    expect(zeilen()).toEqual(vorher);
    expect(auswahl()).toEqual(vorher);
  });

  it('meldet beim geänderten mitgelieferten Satz nur das Entfernen aus „Worte“, die Zeile bleibt', () => {
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ phrases: { r: ['durst', 'schmerzen'], aus: [] } }));
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_KACHELN, JSON.stringify({ durst: { s: 'Ich möchte Wasser.' } }));
    starte();
    klick(`[data-sh-persoenliche-aussagen] ${zeile('durst')} [data-sh-zeile]`);
    klick('[data-sh-kachel-loeschen]');
    expect(root.querySelector(`[data-sh-persoenliche-aussagen] ${zeile('durst')}`)).not.toBeNull();
    expect(root.querySelector('[data-sh-rueck-text]')!.textContent).toBe('Aus „Worte“ entfernt: „Ich möchte Wasser.“');
  });

  it('fragt vor dem Verwerfen, zeigt das Bildfeld direkt und meldet das Hinzufügen ohne Overlay-Leiste', () => {
    starte();
    const satz = root.querySelector<HTMLInputElement>('#sh-neuer-satz')!;
    const bildteil = root.querySelector<HTMLElement>('[data-sh-bildteil]')!;
    klick('[data-sh-kachel-neu]');
    expect(bildteil.hidden).toBe(false);
    satz.value = 'Ich möchte eine Pause.';
    klick('[data-sh-blatt-zu]');
    expect(root.querySelector<HTMLElement>('[data-sh-verwerfen-frage]')!.hidden).toBe(false);
    klick('[data-sh-weiter]');
    expect(satz.value).toBe('Ich möchte eine Pause.');
    root.querySelector<HTMLFormElement>('[data-sh-neu]')!.requestSubmit();
    expect(root.querySelector<HTMLElement>('[data-sh-rueckgaengig]')!.hidden).toBe(true);
    expect(root.querySelector('[data-sh-persoenliche-aussagen]')!.textContent).toContain('Ich möchte eine Pause.');
  });

  it('öffnet das Blatt auch, wenn das Kachelraster schon blättert', () => {
    starte();
    kachelRaster(root, abbruch.signal);
    klick('[data-sh-kachel-neu]');
    expect(root.querySelector('dialog[data-sh-blatt]')!.hasAttribute('open')).toBe(true);
  });

  it('erstellt, bearbeitet und löscht eine persönliche Aussage mit optionaler Startseiten-Zuordnung', () => {
    starte();
    // Standardmäßig ist kein Sortiermodus und keine Vorlagenbibliothek vorhanden
    expect(root.querySelector('[data-sh-edit]')).toBeNull();
    expect(root.querySelector('[data-sh-weitere-seite]')).toBeNull();

    // Neue Aussage ohne Home-Zuordnung erstellen
    klick('[data-sh-kachel-neu]');
    expect(root.querySelector<HTMLInputElement>('input[name="auf-home"]')!.checked).toBe(false);
    expect(root.querySelector<HTMLElement>('[data-sh-kachelfelder]')!.hidden).toBe(true);
    sende('Ich möchte einen Kaffee.');
    const kaffeeId = satzKennung('Ich möchte einen Kaffee.');
    expect(root.querySelector(`[data-sh-persoenliche-aussagen] ${zeile(kaffeeId)}`)?.textContent).toContain('Ich möchte einen Kaffee.');
    expect(aufStart().filter((li) => !li.hasAttribute('data-sh-ausgeblendet')).some((li) => li.dataset.shId === kaffeeId)).toBe(false);

    // Bearbeiten und „Auch auf Start anzeigen“ aktivieren
    klick(`[data-sh-persoenliche-aussagen] ${zeile(kaffeeId)} [data-sh-zeile]`);
    const homeSwitch = root.querySelector<HTMLInputElement>('input[name="auf-home"]')!;
    homeSwitch.click();
    expect(root.querySelector<HTMLElement>('[data-sh-kachelfelder]')!.hidden).toBe(false);
    sende('Ich möchte einen Kaffee.', 'Kaffee');
    expect(aufStart().some((li) => li.dataset.shId === kaffeeId)).toBe(true);

    // Löschen mit Rückgängig
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    klick(`[data-sh-persoenliche-aussagen] ${zeile(kaffeeId)} [data-sh-zeile]`);
    klick('[data-sh-kachel-loeschen]');
    expect(root.querySelector(`[data-sh-persoenliche-aussagen] ${zeile(kaffeeId)}`)).toBeNull();
    klick('[data-sh-rueck-knopf]');
    expect(root.querySelector(`[data-sh-persoenliche-aussagen] ${zeile(kaffeeId)}`)).not.toBeNull();
  });

  it('vereinfacht die Einstellungsübersicht und entfernt „Kacheln oder Liste“ aus „Startseite anpassen“', () => {
    const f = sprechhilfe('de');
    const hilfeDok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${f.pfade.hilfe}index.html`), 'utf8'), 'text/html');
    const wege = [...hilfeDok.querySelectorAll<HTMLAnchorElement>('[data-sh-einstellungen] a.sh-weg-link')].map((a) => a.getAttribute('href'));
    // Marc, 15.12.2026: Eigene Sätze verwaltet allein „Worte“; die Hilfe zu „Wort finden“ liegt unter „Über“.
    expect(wege).toEqual([f.pfade.ton, f.pfade.sprache, f.pfade.karte, f.pfade.sicherung, f.pfade.info, f.pfade.install]);

    const anzeigeDok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${f.pfade.anzeige}index.html`), 'utf8'), 'text/html');
    expect(anzeigeDok.querySelector<HTMLAnchorElement>('[data-sh-zurueck]')?.getAttribute('href')).toBe(`${f.pfade.tafel}#bearbeiten`);

    starte();
    expect(root.querySelector('[data-sh-meine] .sh-meine-anzeige')).toBeNull();
    expect(root.querySelector('[data-sh-meine] [data-sh-kachel-neu]')).not.toBeNull();
    expect(root.querySelector('[data-sh-meine] [data-sh-persoenliche-aussagen]')).not.toBeNull();
    expect(root.querySelector('[data-sh-meine] [href="#aussagen-hinzufuegen"]')).toBeNull();

    // Direkteingabe einzelner Wörter ohne Schublade (Option A: nur in Sätze, nicht auf Start)
    const schnell = root.querySelector<HTMLInputElement>('[data-sh-schnell-eingabe]')!;
    const schnellKnopf = root.querySelector<HTMLButtonElement>('[data-sh-schnell-knopf]')!;
    expect(schnellKnopf.dataset.bereit).toBe('false');
    schnell.value = 'Brille';
    schnell.dispatchEvent(new Event('input'));
    expect(schnellKnopf.dataset.bereit).toBe('true');
    root.querySelector<HTMLFormElement>('[data-sh-schnell]')!.requestSubmit();
    expect(gespeichert()).toContain('Brille');
    expect(schnell.value).toBe('');
    expect(root.querySelector<HTMLElement>('[data-sh-schnell-ok]')!.hidden).toBe(false);
    expect(root.querySelector<HTMLDialogElement>('[data-sh-blatt]')!.open).toBe(false);
    const brilleZeile = root.querySelector('[data-sh-persoenliche-aussagen] li[data-id^="s:"]')!;
    expect(brilleZeile.querySelector('.sh-zeile-start')).toBeNull();

    // Eintrag auf Start erhält das sichtbare „Start“-Abzeichen
    klick('[data-sh-kachel-neu]');
    root.querySelector<HTMLInputElement>('input[name="auf-home"]')!.checked = true;
    sende('Ich brauche meine Brille.', 'Brille');
    const satzZeile = [...root.querySelectorAll('[data-sh-persoenliche-aussagen] li')].find((li) => li.textContent?.includes('Ich brauche meine Brille.'))!;
    expect(satzZeile.querySelector('.sh-zeile-start')?.textContent).toBe(f.reiter[0].label);

    // Aus Worte führt nur „Meine Sätze“ in die Verwaltung, „Zurück“ zu Worte
    const schreibenHtml = readFileSync(resolve(process.cwd(), `dist${f.pfade.schreiben}index.html`), 'utf8');
    const schreibenDok = new DOMParser().parseFromString(schreibenHtml, 'text/html');
    expect(schreibenDok.querySelectorAll(`a[href="${f.pfade.tafel}#bearbeiten"]`)).toHaveLength(1);
    expect(schreibenDok.querySelector('.sh-saetze-bearbeiten')?.textContent).toBe(f.meineseite.bereich);
    expect(schreibenDok.querySelector<HTMLAnchorElement>('.sh-saetze-bearbeiten')?.getAttribute('href')).toBe(`${f.pfade.tafel}#bearbeiten`);
    expect(root.querySelector<HTMLAnchorElement>('[data-sh-bearbeiten-knopf]')?.getAttribute('href')).toBe(f.pfade.schreiben);
  });

  it('platziert die Aphasiekarte oberhalb der neutralen Antwortgruppe und zeigt Ja/Nein/Weiß nicht nur auf Start', () => {
    const f = sprechhilfe('de');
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

    for (const pfad of [f.pfade.hilfe, f.pfade.schreiben, f.pfade.gespraech, f.situationen[2].pfad, f.pfade.thema, f.pfade.staerke, f.pfade.forschung, f.pfade.ton, f.pfade.karte]) {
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
    history.replaceState(null, '', location.pathname);
  });

  it('zeigt direkt die kurze Aussagenliste ohne vorgeschaltetes Say-more-Menü, filtert per Suche/Kategorie/Verlauf und übernimmt Home-Anpassungen', async () => {
    const { STANDARD_START_IDS } = await import('../sprechhilfe-bibliothek');
    const { satzKennung } = await import('../sprechhilfe-ordnung');

    expect(root.querySelector('[data-sh-einstieg]')).toBeNull();
    expect(root.querySelector<HTMLElement>('[data-sh-bib-ansicht]')!.hidden).toBe(false);
    expect(root.querySelector<HTMLElement>('[data-sh-tafel="schreiben"]')!.hidden).toBe(true);

    const zeilen = [...root.querySelectorAll<HTMLElement>('[data-sh-bib-liste] > li[data-sh-bib-item]')];
    expect(zeilen.filter((li) => !li.hidden).map((li) => li.dataset.shId)).toEqual([...STANDARD_PHRASES_IDS]);

    // Jede Zeile zeigt genau das Piktogramm/Kreis links, den vollständigen Satz und ein Lautsprechersymbol (keine Doppelung, keine Pfeile)
    expect(zeilen[0].querySelector('.sh-bib-bild .sh-bild')).not.toBeNull();
    expect(zeilen[0].querySelector('.sh-bib-satz')!.textContent).toBe('Bitte langsamer.');
    expect(zeilen[0].querySelector('.sh-bib-wort')).toBeNull();
    expect(zeilen[0].querySelector('.sh-satz-ton')).not.toBeNull();
    expect(zeilen[0].querySelector('.sh-einstieg-pfeil')).toBeNull();
    expect(root.querySelector('[data-sh-bibliothek-knopf]')).toBeNull();
    expect(root.querySelector('[data-sh-bib-suche]')).toBeNull();
    expect(root.querySelector('[data-sh-bib-kategorie]')).toBeNull();

    // Gemeinsame Personalisierung: sichtbare Home-Reihenfolge, bearbeiteter Satz, ausgeblendeter Standardsatz, eigener Satz
    abbruch.abort();
    document.body.innerHTML = '';
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify(['Mein eigener Satz.']));
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_KACHELN, JSON.stringify({ hilfe: { s: 'Bitte sofort helfen!' } }));
    localStorage.setItem(
      STORAGE_KEYS.SPRECHHILFE_ORDNUNG,
      JSON.stringify({
        start: {
          r: ['durst', 'hilfe', ...STANDARD_START_IDS.slice(3), satzKennung('Mein eigener Satz.')],
          aus: ['schmerzen'],
        },
      }),
    );
    const dok2 = new DOMParser().parseFromString(readFileSync(abcSeite, 'utf8'), 'text/html');
    root = document.importNode(dok2.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    abbruch = new AbortController();
    schreibseite(root, abbruch.signal, (satz) => gezeigte.push(satz));
    const neuZeilen = [...root.querySelectorAll<HTMLElement>('[data-sh-bib-liste] > li[data-sh-bib-item]')].filter((li) => !li.hidden);
    expect(neuZeilen).toHaveLength(8);
    expect(neuZeilen[0].dataset.shId).toBe('langsamer');
    expect(neuZeilen.find((li) => li.dataset.shId === 'hilfe')?.querySelector('.sh-bib-satz')?.textContent).toBe('Bitte sofort helfen!');
    // Eigener Satz ist sichtbar auf Home und steht vor ausgeblendetem Standardsatz „schmerzen“
    const eigenIndex = neuZeilen.findIndex((li) => li.dataset.shId === satzKennung('Mein eigener Satz.'));
    expect(eigenIndex).toBeGreaterThanOrEqual(6);
  });

  it('unterstützt kompatible Legacy-URLs direkt als gefilterte Sätze-Ansicht', () => {
    for (const [pfad] of [
      ['de/doctor/index.html', 'arzt', undefined],
      ['de/topic/index.html', '', 'thema'],
      ['de/how-much/index.html', '', 'skala'],
      ['de/ask/index.html', 'verstaendigung', undefined],
      ['de/conversation/index.html', 'verstaendigung', undefined],
    ] as const) {
      const dok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), 'dist', pfad), 'utf8'), 'text/html');
      const r = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
      document.body.replaceChildren(r);
      const ac = new AbortController();
      schreibseite(r, ac.signal, () => {});
      const sichtbar = [...r.querySelectorAll<HTMLElement>('[data-sh-bib-liste] > li')].filter((li) => !li.hidden);
      expect(sichtbar.length, pfad).toBeGreaterThan(0);
      ac.abort();
    }
  });

  it('schaltet große ABC- und 123-Tasten innerhalb von Schreiben um und behält den Text', () => {
    const feld = root.querySelector<HTMLTextAreaElement>('[data-sh-feld]')!;
    root.querySelector<HTMLElement>('[data-sh-modus="schreiben"]')!.click();
    expect(root.querySelector<HTMLElement>('[data-sh-tastenfeld]')!.hidden).toBe(true);
    expect(root.querySelector<HTMLElement>('[data-sh-leeren]')!.hidden).toBe(true);

    feld.value = 'Hallo ';
    feld.dispatchEvent(new Event('input'));
    expect(root.querySelector<HTMLElement>('[data-sh-leeren]')!.hidden).toBe(false);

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
    root.querySelector<HTMLElement>('[data-sh-modus="schreiben"]')!.click();
    feld.value = 'Ich brauche meine Brille.';
    feld.dispatchEvent(new Event('input'));
    root.querySelector<HTMLElement>('[data-sh-leeren]')!.click();
    expect(feld.value).toBe('');
    expect(root.querySelector<HTMLElement>('[data-sh-schreib-rueck]')!.hidden).toBe(false);
    root.querySelector<HTMLElement>('[data-sh-schreib-rueck-knopf]')!.click();
    expect(feld.value).toBe('Ich brauche meine Brille.');
    expect(root.querySelector<HTMLElement>('[data-sh-schreib-rueck]')!.hidden).toBe(true);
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
    root.querySelector<HTMLElement>('[data-sh-modus="schreiben"]')!.click();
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
    expect(root.querySelector('[data-sh-persoenliche-aussagen]')!.textContent).toContain('Bonjour.');
    expect(root.querySelector<HTMLElement>('[data-sh-rueckgaengig]')!.hidden).toBe(true);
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
    // Marc, 08.12.2026: Stimme, Tempo und Probesatz stehen zusammen auf einer Seite.
    expect(dok.querySelector('[data-sh-stimmen] [data-sh-stimme-testen]')).not.toBeNull();
    expect(dok.querySelector('[data-sh-langsamer][role="switch"]')).not.toBeNull();
    expect(lade(f.pfade.stimme).querySelector('[data-sh-tempo]')).toBeNull();
  });

  /** Blätterknöpfe haben ihren festen Platz am unteren Rand (Marc, 07.12.2026). */
  it.each(SPRACHEN)('%s: die Starttafel hat Zurück- und Weiter-Knopf, kurz und ausgeschrieben', (sprache) => {
    const f = sprechhilfe(sprache);
    const dok = lade(f.pfade.tafel);
    const knoepfe = [...dok.querySelectorAll('[data-sh-blaettern] button')];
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
    expect(stand(root)).toBe('2 von 2');
    window.dispatchEvent(new Event('pagehide'));
    expect(merker().blatt).toBe(1);

    expect(stand(starte())).toBe('1 von 2');

    const alles = JSON.parse(sessionStorage.getItem(STORAGE_KEYS.SPRECHHILFE_RUECKKEHR)!);
    alles[location.pathname].zurueck = true;
    sessionStorage.setItem(STORAGE_KEYS.SPRECHHILFE_RUECKKEHR, JSON.stringify(alles));
    root = starte();
    expect(stand(root)).toBe('2 von 2');
    expect(merker().zurueck).toBeUndefined();
  });

  it('stellt die Kachelseite nach dem Wechsel über die Reiterleiste wieder her, nicht bei neuem Aufruf', () => {
    const root = starte();
    const reiter = document.createElement('a');
    reiter.className = 'sh-reiter-link';
    reiter.href = '/anderer-reiter/';
    reiter.addEventListener('click', (e) => e.preventDefault());
    root.append(reiter);
    root.querySelector<HTMLElement>('[data-sh-seite="1"]')!.click();
    reiter.click();
    const alles = JSON.parse(sessionStorage.getItem(STORAGE_KEYS.SPRECHHILFE_RUECKKEHR)!);
    expect(alles[location.pathname].blatt).toBe(1);
    expect(alles['/anderer-reiter/']).toBeUndefined();
    alles[location.pathname].reiter = true;
    sessionStorage.setItem(STORAGE_KEYS.SPRECHHILFE_RUECKKEHR, JSON.stringify(alles));
    expect(stand(starte())).toBe('2 von 2');
    expect(merker().reiter).toBeUndefined();
    expect(stand(starte())).toBe('1 von 2');
  });

  it('merkt sich beim Tipp auf den eigenen Reiter nichts', () => {
    const root = starte();
    const reiter = document.createElement('a');
    reiter.className = 'sh-reiter-link';
    reiter.href = location.pathname;
    reiter.addEventListener('click', (e) => e.preventDefault());
    root.append(reiter);
    reiter.click();
    expect(sessionStorage.getItem(STORAGE_KEYS.SPRECHHILFE_RUECKKEHR)).toBeNull();
  });

  it('hält beim Verlassen die aktuelle Seite fest, nicht die eines früheren Besuchs', () => {
    let root = starte();
    root.querySelector<HTMLElement>('[data-sh-seite="1"]')!.click();
    window.dispatchEvent(new Event('pagehide'));
    expect(merker().blatt).toBe(1);
    root = starte();
    expect(stand(root)).toBe('1 von 2');
    window.dispatchEvent(new Event('pagehide'));
    expect(merker()).toEqual({ blatt: 0, ziel: '' });
  });
});

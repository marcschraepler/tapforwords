// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startseite } from '../client/sprechhilfe-startseite';
import { STORAGE_KEYS } from '../constants';
import { STANDARD_START_IDS } from '../sprechhilfe-bibliothek';
import { satzKennung } from '../sprechhilfe-ordnung';
import { sprechhilfe } from '../sprechhilfe';
import { ZEICHNEN_TEXTE } from '../sprechhilfe-zeichnen-texte';

vi.mock('../client/turnstile', () => ({ botSchutz: () => async () => {} }));

/** Nacharbeit zur Tafel: Reihenfolge im Blatt, Fokus, Beschriftung und Meldungen (Plan D, E, F). */
const seite = resolve(process.cwd(), 'dist/de/index.html');
const quelle = (pfad: string) => readFileSync(resolve(process.cwd(), pfad), 'utf8');

describe.skipIf(!existsSync(seite))('Tafel: Nacharbeit im DOM', () => {
  let root: HTMLElement;
  let ab: AbortController;
  const f = sprechhilfe('de');
  const t = f.client;
  const q = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const klick = (s: string) => q(s).click();
  const kachel = (k: string) => q(`[data-sh-kacheln] > li[data-sh-id="${k}"]`);
  const bearbeite = (k: string) => {
    q('[data-sh-gross-bearbeiten]').dataset.shKennung = k;
    klick('[data-sh-gross-bearbeiten]');
  };
  const blendeAus = (...kennungen: string[]) =>
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ tafel: { r: [...STANDARD_START_IDS], aus: kennungen } }));
  const vor = (a: Node, b: Node) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  const sende = (satz: string) => {
    q<HTMLTextAreaElement>('#sh-neuer-satz').value = satz;
    q<HTMLFormElement>('[data-sh-neu]').requestSubmit();
  };
  const starte = (hash = '', saetze: string[] = []) => {
    history.replaceState(null, '', hash || '/');
    if (saetze.length) localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify(saetze));
    const dok = new DOMParser().parseFromString(readFileSync(seite, 'utf8'), 'text/html');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    ab = new AbortController();
    startseite(root, ab.signal, () => undefined);
  };
  const warte = () => new Promise<void>((r) => setTimeout(r, 0));

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => {
    ab.abort();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    history.replaceState(null, '', '/');
  });

  describe('verweigerter Speicher', () => {
    it('meldet kein „Hinzugefügt.“ und zeigt die Fehlerzeile über dem Raster', () => {
      starte();
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('voll', 'QuotaExceededError');
      });
      klick('[data-sh-kachel-neu]');
      sende('Ich heiße Anna.');
      expect(q('[data-sh-hinzugefuegt]').textContent).toBe('');
      expect(q('[data-sh-speicherfehler]').hidden).toBe(false);
      expect(vor(q('[data-sh-speicherfehler]'), q('[data-sh-kacheln]'))).toBe(true);
      expect(kachel(satzKennung('Ich heiße Anna.'))).not.toBeNull();
    });
  });

  describe('Live-Region „Hinzugefügt.“', () => {
    // Sichtbar zeigt die hervorgehobene Kachel das Neue; eine sichtbare Zeile über dem Raster machte alle Kacheln niedriger.
    it('bleibt im DOM, wird nur vorgelesen und nimmt dem Raster keinen Platz', () => {
      starte();
      const status = q('[data-sh-hinzugefuegt]');
      expect(status.getAttribute('role')).toBe('status');
      expect(status.textContent).toBe('');
      expect(status.classList.contains('sr-only')).toBe(true);
    });
  });

  describe('Blatt „Ausgeblendete Kacheln“', () => {
    it('zeigt je Zeile Bild, Wort und einen Knopf, und „Schließen“ steht im Kopf', () => {
      blendeAus('durst');
      starte('#ausgeblendete-kacheln');
      const zeile = q('[data-sh-ausgeblendete-liste] li');
      expect(zeile.querySelector('svg.sh-bild, img')).not.toBeNull();
      expect(zeile.querySelector('.sh-ausgeblendet-wort')!.textContent).toBe('Durst');
      expect(zeile.querySelector('button.sh-knopf')!.textContent).toBe(t.einblenden);
      const blatt = q('dialog[data-sh-ausgeblendete-blatt]');
      expect(blatt.querySelector('.sh-blatt-kopf [data-sh-ausgeblendete-zu]')).not.toBeNull();
      expect(blatt.querySelector('.sh-blatt-fuss')).toBeNull();
    });

    it('stylt die per Skript erzeugten Zeilen global', () => {
      expect(quelle('src/components/sprechhilfe/EigeneVerwaltung.astro')).toMatch(/\.sh-ausgeblendete-liste\s*:global\(li\)/);
    });
  });

  describe('Kopf und Fuß des Editorblatts', () => {
    it('hat „Schließen“ als Text im Kopf und nur „Speichern“ im Fuß, in der Reihenfolge des Wireframes', () => {
      starte();
      bearbeite('durst');
      const blatt = q('dialog[data-sh-blatt]');
      const zu = blatt.querySelector<HTMLElement>('.sh-blatt-kopf [data-sh-blatt-zu]')!;
      expect(zu.textContent!.trim()).toBe(f.meineseite.schliessen);
      // Der Ausgang steht überall oben links: „Zurück“ auf Seiten, „Schließen“ in Blättern.
      for (const kopf of root.querySelectorAll('.sh-blatt-kopf')) expect(kopf.firstElementChild!.matches('button.sh-zurueck')).toBe(true);
      const fuss = blatt.querySelector('.sh-blatt-fuss')!;
      expect([...fuss.querySelectorAll('button')].map((b) => b.type)).toEqual(['submit']);
      const folge = ['#sh-neuer-satz', '#sh-wort', '[data-sh-bild-aendern]', '[data-sh-ausblenden]', '[data-sh-anhoeren]', '.sh-blatt-fuss button[type="submit"]'].map((s) => q(s));
      for (let i = 1; i < folge.length; i++) expect(vor(folge[i - 1], folge[i]), `${i}`).toBe(true);
    });

    it('stellt „Kachel löschen“ für Eigenes vor „Speichern“', () => {
      starte('', ['Eins.']);
      bearbeite(satzKennung('Eins.'));
      expect(vor(q('[data-sh-kachel-loeschen]'), q('[data-sh-blatt] [data-sh-anhoeren]'))).toBe(true);
      expect(vor(q('[data-sh-blatt] [data-sh-anhoeren]'), q('.sh-blatt-fuss button[type="submit"]'))).toBe(true);
    });

    it('macht Titel und beide Labels gleich kräftig', () => {
      const css = quelle('src/components/sprechhilfe/EigeneVerwaltung.astro');
      expect(quelle('src/components/SprechhilfeRahmen.astro')).toMatch(/\.sh-blatt-kopf h2\s*\{[^}]*font-weight:\s*700/);
      expect(css).toMatch(/\.sh-blatt form > label, \.sh-kachelfelder > label\s*\{[^}]*font-weight:\s*700/);
    });
  });

  describe('Bildwahl', () => {
    it('zeigt im Blatt keine Symbole; die Wahl führt über eigene Ansichten zurück und setzt den Fokus auf „Bild ändern“', () => {
      starte();
      klick('[data-sh-kachel-neu]');
      expect(q('[data-sh-bildwahl]').hidden).toBe(true);
      expect(q('[data-sh-neu]').contains(q('[data-sh-symbol]'))).toBe(false);
      q<HTMLTextAreaElement>('#sh-neuer-satz').value = 'Mein Text';
      klick('[data-sh-bild-hinzu]');
      expect(q('[data-sh-neu]').hidden).toBe(true);
      expect(q('[data-sh-bildquellen]').hidden).toBe(false);
      expect(q('[data-sh-blatt-titel]').textContent).toBe(f.meineseite.bildHinzufuegen);
      expect(document.activeElement).toBe(q('[data-sh-foto-neu]'));
      klick('[data-sh-symbol-wahl]');
      expect(q('[data-sh-bildwahl]').hidden).toBe(false);
      const sichtbar = [...root.querySelectorAll<HTMLElement>('[data-sh-symbol]')].filter((k) => !k.hidden);
      expect(sichtbar).toHaveLength(12);
      klick('[data-sh-mehr-bilder]');
      expect(document.activeElement).toBe([...root.querySelectorAll<HTMLElement>('[data-sh-symbol]')][12]);
      klick('[data-sh-blatt-zu]');
      expect(q('[data-sh-bildquellen]').hidden).toBe(false);
      klick('[data-sh-symbol-wahl]');
      sichtbar[0].click();
      expect(q('[data-sh-neu]').hidden).toBe(false);
      expect(q<HTMLTextAreaElement>('#sh-neuer-satz').value).toBe('Mein Text');
      expect(q('[data-sh-bild-vorschau]').hidden).toBe(false);
      expect(document.activeElement).toBe(q('[data-sh-bild-aendern]'));
    });

    it('führt bei mitgelieferten Kacheln ohne Zwischenschritt zu den Symbolen', () => {
      starte();
      bearbeite('durst');
      klick('[data-sh-bild-aendern]');
      expect(q('[data-sh-bildwahl]').hidden).toBe(false);
      expect(q('[data-sh-bildquellen]').hidden).toBe(true);
      klick('[data-sh-blatt-zu]');
      expect(q('[data-sh-neu]').hidden).toBe(false);
      expect(document.activeElement).toBe(q('[data-sh-bild-aendern]'));
    });
  });

  describe('Fokus nach Änderungen', () => {
    it('geht nach „Ausblenden“ auf die Kachel am selben Platz', async () => {
      starte();
      bearbeite('durst');
      klick('[data-sh-ausblenden]');
      await warte();
      expect(document.activeElement).toBe(kachel('schmerzen').querySelector('.sh-kachel'));
    });

    it('geht nach „Ausblenden“ der letzten Kachel auf die davor', async () => {
      starte();
      bearbeite('mit-mir-reden');
      klick('[data-sh-ausblenden]');
      await warte();
      expect(document.activeElement).toBe(kachel('mitreden').querySelector('.sh-kachel'));
    });

    it('geht nach „Ausblenden“ der einzigen Kachel auf das Zahnrad', async () => {
      localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ tafel: { r: [...STANDARD_START_IDS], aus: STANDARD_START_IDS.filter((k) => k !== 'hilfe') } }));
      starte();
      // Das Blättern zeigt sonst erst die Verteilung der Kacheln, die hier nicht läuft.
      q('.sh-blaettern').hidden = false;
      bearbeite('hilfe');
      klick('[data-sh-ausblenden]');
      await warte();
      expect(document.activeElement).toBe(q('[data-sh-einstellungen-link]'));
    });

    it('geht nach dem Löschen auf die Kachel am selben Platz', async () => {
      starte('', ['Eins.', 'Zwei.']);
      const k = satzKennung('Eins.');
      bearbeite(k);
      klick('[data-sh-kachel-loeschen]');
      klick('[data-sh-loeschen-ja]');
      await warte();
      expect(document.activeElement).toBe(kachel(satzKennung('Zwei.')).querySelector('.sh-kachel'));
    });

    it('geht nach „Einblenden“ auf die nächste Zeile und bei leerer Liste auf die zurückgeholte Kachel', async () => {
      blendeAus('durst', 'schmerzen');
      starte('#ausgeblendete-kacheln');
      const blatt = q<HTMLDialogElement>('dialog[data-sh-ausgeblendete-blatt]');
      const knoepfe = () => [...root.querySelectorAll<HTMLElement>('[data-sh-einblenden]')];
      expect(knoepfe()).toHaveLength(2);
      knoepfe()[0].click();
      expect(document.activeElement).toBe(knoepfe()[0]);
      const letzte = knoepfe()[0].dataset.shEinblenden!;
      knoepfe()[0].click();
      expect(blatt.hasAttribute('open')).toBe(false);
      blatt.dispatchEvent(new Event('close'));
      expect(document.activeElement).toBe(kachel(letzte).querySelector('.sh-kachel'));
    });
  });

  describe('Kopf und Leiste der Tafel', () => {
    it('zeigt oben Name, Zahnrad und Unterzeile und unten nur Schreiben und Zeichnen', () => {
      starte();
      expect(q('.sh-leiste').querySelectorAll('a, button:not([hidden])')).toHaveLength(1);
      expect(q('.sh-leiste .sh-titel').textContent!.trim()).toBe(f.name);
      expect(q('.sh-leiste + .sh-unterzeile').textContent).toBe(f.tafelseite.untertitel);
      const leiste = [...q('[data-sh-aktionen]').children].map((e) => e.textContent!.trim());
      expect(leiste).toEqual([ZEICHNEN_TEXTE.de.schreiben, ZEICHNEN_TEXTE.de.zeichnen]);
      const zahnrad = q('.sh-leiste [data-sh-einstellungen-link]');
      expect(zahnrad.getAttribute('href')).toBe(f.pfade.hilfe);
      expect(zahnrad.getAttribute('aria-label')).toBe(f.reiter.hilfe);
    });
  });

  describe('Gestaltung (Quelltext der Stile)', () => {
    const rahmen = quelle('src/components/SprechhilfeRahmen.astro');
    it('macht „Speichern“ in Schreiben im deaktivierten Zustand sichtbar', () => {
      expect(quelle('src/components/sprechhilfe/SeiteSchreiben.astro')).toMatch(/sh-schreib-aktionen > button\[aria-disabled='true'\]\s*\{[^}]*opacity/);
    });
    it('bricht „Schreiben“ und „Zeichnen“ in der linken Schiene nicht mitten im Wort', () => {
      expect(rahmen).toMatch(/orientation: landscape[\s\S]*\.sh-aktion\s*\{[^}]*hyphens:\s*none/);
    });
  });
});

// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startseite } from '../client/sprechhilfe-startseite';
import { STORAGE_KEYS } from '../constants';
import { STANDARD_START_IDS } from '../sprechhilfe-bibliothek';
import { satzKennung } from '../sprechhilfe-ordnung';
import { sprechhilfe, SPRACHEN } from '../sprechhilfe';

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
  const antippen = (k: string) => kachel(k).querySelector<HTMLElement>('.sh-kachel')!.click();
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
    it('bleibt im DOM, ist leer ohne Platz und ohne Rahmen', () => {
      starte();
      const status = q('[data-sh-hinzugefuegt]');
      expect(status.getAttribute('role')).toBe('status');
      expect(status.textContent).toBe('');
      expect(quelle('src/components/SprechhilfeRahmen.astro')).toMatch(/\.sh-status:empty\s*\{\s*display:\s*none/);
    });
  });

  describe('Blatt „Ausgeblendete Kacheln“', () => {
    it('zeigt je Zeile Bild, Wort und einen Knopf, und „Schließen“ steht im Kopf', () => {
      starte('#bearbeiten');
      antippen('durst');
      klick('[data-sh-ausblenden]');
      klick('[data-sh-ausgeblendete]');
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
      starte('#bearbeiten');
      antippen('durst');
      const blatt = q('dialog[data-sh-blatt]');
      const zu = blatt.querySelector<HTMLElement>('.sh-blatt-kopf [data-sh-blatt-zu]')!;
      expect(zu.textContent).toBe(f.meineseite.schliessen);
      const fuss = blatt.querySelector('.sh-blatt-fuss')!;
      expect([...fuss.querySelectorAll('button')].map((b) => b.type)).toEqual(['submit']);
      const folge = ['#sh-neuer-satz', '#sh-wort', '[data-sh-bild-aendern]', '[data-sh-anhoeren]', '[data-sh-ausblenden]', '.sh-blatt-fuss button[type="submit"]'].map((s) => q(s));
      for (let i = 1; i < folge.length; i++) expect(vor(folge[i - 1], folge[i]), `${i}`).toBe(true);
    });

    it('stellt „Kachel löschen“ für Eigenes vor „Speichern“', () => {
      starte('#bearbeiten', ['Eins.']);
      antippen(satzKennung('Eins.'));
      expect(vor(q('[data-sh-anhoeren]'), q('[data-sh-kachel-loeschen]'))).toBe(true);
      expect(vor(q('[data-sh-kachel-loeschen]'), q('.sh-blatt-fuss button[type="submit"]'))).toBe(true);
    });

    it('macht Titel und beide Labels gleich kräftig', () => {
      const css = quelle('src/components/sprechhilfe/EigeneVerwaltung.astro');
      expect(css).toMatch(/\.sh-blatt-kopf h2\s*\{[^}]*font-weight:\s*700/);
      expect(css).toMatch(/\.sh-blatt form > label, \.sh-kachelfelder > label\s*\{[^}]*font-weight:\s*700/);
    });
  });

  describe('Bildwahl', () => {
    it('klappt nach der Wahl zu und setzt den Fokus auf „Bild ändern“', () => {
      starte();
      klick('[data-sh-kachel-neu]');
      klick('[data-sh-bild-aendern]');
      expect(q('[data-sh-bild-picker]').hidden).toBe(false);
      const radio = [...root.querySelectorAll<HTMLInputElement>('input[name="sh-bild"]')].find((r) => r.value !== '')!;
      radio.checked = true;
      radio.dispatchEvent(new Event('input', { bubbles: true }));
      expect(q('[data-sh-bild-picker]').hidden).toBe(true);
      expect(q('[data-sh-bild-aendern]').getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement).toBe(q('[data-sh-bild-aendern]'));
    });
  });

  describe('Bearbeitungsmodus', () => {
    it('setzt „Ausgeblendete Kacheln“ unter das Raster direkt über „Fertig“', () => {
      starte('#bearbeiten');
      const knopf = q('[data-sh-ausgeblendete]');
      expect(vor(q('[data-sh-kacheln]'), knopf)).toBe(true);
      expect(vor(q('[data-sh-blaettern]'), knopf)).toBe(true);
      expect(vor(knopf, q('[data-sh-fertig-leiste]'))).toBe(true);
      expect(q('.sh-bearbeiten-kopf').contains(knopf)).toBe(false);
    });

    it('beschriftet Kacheln im Modus mit „bearbeiten“ und stellt den alten Namen im Normalmodus wieder her', () => {
      starte();
      const alt = kachel('hilfe').querySelector('.sh-kachel')!.getAttribute('aria-label');
      klick('[data-sh-bearbeiten-knopf]');
      expect(kachel('hilfe').querySelector('.sh-kachel')!.getAttribute('aria-label')).toBe(t.bearbeitenLabel.replace('{wort}', 'Hilfe'));
      klick('[data-sh-fertig]');
      expect(kachel('hilfe').querySelector('.sh-kachel')!.getAttribute('aria-label')).toBe(alt);
    });

    it('behält den Namen einer Foto-Kachel über den Modus hinweg', async () => {
      starte();
      const li = document.createElement('li');
      li.dataset.shId = 'f:test';
      li.dataset.shEigen = 'foto';
      const knopf = Object.assign(document.createElement('button'), { className: 'sh-kachel sh-kachel-foto' });
      knopf.setAttribute('aria-label', 'Foto: Hund');
      knopf.append(Object.assign(document.createElement('span'), { className: 'sh-fototext', textContent: 'Hund' }));
      li.append(knopf);
      q('[data-sh-kacheln]').append(li);
      klick('[data-sh-bearbeiten-knopf]');
      expect(knopf.getAttribute('aria-label')).toBe(t.bearbeitenLabel.replace('{wort}', 'Hund'));
      klick('[data-sh-fertig]');
      expect(knopf.getAttribute('aria-label')).toBe('Foto: Hund');
    });

    it('hat eine echte, fokussierbare Überschrift „Bearbeiten“ und fokussiert sie beim Betreten', () => {
      starte();
      const titel = q('.sh-verwaltet-titel');
      expect(titel.getAttribute('aria-hidden')).toBeNull();
      expect(titel.tagName).toMatch(/^H[1-6]$/);
      expect(titel.getAttribute('tabindex')).toBe('-1');
      klick('[data-sh-bearbeiten-knopf]');
      expect(document.activeElement).toBe(titel);
    });

    it('betritt den Modus über einen Link, damit der Router der Seite den Eintrag kennt und beim Zurück nicht neu lädt', () => {
      const meta = Object.assign(document.createElement('meta'), { name: 'astro-view-transitions-enabled', content: 'true' });
      document.head.append(meta);
      const links: string[] = [];
      const hoere = (e: Event) => {
        const a = (e.target as Element).closest('a');
        if (a?.href.endsWith('#bearbeiten')) {
          links.push(a.href);
          e.preventDefault();
        }
      };
      document.addEventListener('click', hoere);
      try {
        const eintraege = history.length;
        starte();
        klick('[data-sh-bearbeiten-knopf]');
        expect(links).toHaveLength(1);
        expect(history.length).toBe(eintraege);
        expect(q('[data-sh-fertig-leiste]').hidden).toBe(false);
      } finally {
        document.removeEventListener('click', hoere);
        meta.remove();
      }
    });

    it('lässt die Rückgängig-Leiste nach „Fertig“ stehen', () => {
      starte('#bearbeiten');
      antippen('durst');
      klick('[data-sh-ausblenden]');
      expect(q('[data-sh-rueckgaengig]').hidden).toBe(false);
      klick('[data-sh-fertig]');
      expect(q('[data-sh-rueckgaengig]').hidden).toBe(false);
    });
  });

  describe('Fokus nach Änderungen', () => {
    it('geht nach „Ausblenden“ auf die Kachel am selben Platz', async () => {
      starte('#bearbeiten');
      antippen('durst');
      klick('[data-sh-ausblenden]');
      await warte();
      expect(document.activeElement).toBe(kachel('schmerzen').querySelector('.sh-kachel'));
    });

    it('geht nach „Ausblenden“ der letzten Kachel auf die davor', async () => {
      starte('#bearbeiten');
      antippen('mit-mir-reden');
      klick('[data-sh-ausblenden]');
      await warte();
      expect(document.activeElement).toBe(kachel('mitreden').querySelector('.sh-kachel'));
    });

    it('geht nach „Ausblenden“ der einzigen Kachel auf „Fertig“', async () => {
      localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ tafel: { r: [...STANDARD_START_IDS], aus: STANDARD_START_IDS.filter((k) => k !== 'hilfe') } }));
      starte('#bearbeiten');
      antippen('hilfe');
      klick('[data-sh-ausblenden]');
      await warte();
      expect(document.activeElement).toBe(q('[data-sh-fertig]'));
    });

    it('geht nach dem Löschen auf die Kachel am selben Platz', async () => {
      starte('#bearbeiten', ['Eins.', 'Zwei.']);
      const k = satzKennung('Eins.');
      antippen(k);
      klick('[data-sh-kachel-loeschen]');
      klick('[data-sh-loeschen-ja]');
      await warte();
      expect(document.activeElement).toBe(kachel(satzKennung('Zwei.')).querySelector('.sh-kachel'));
    });

    it('geht nach „Einblenden“ auf die nächste Zeile und bei leerer Liste auf „Fertig“', () => {
      starte('#bearbeiten');
      for (const k of ['durst', 'schmerzen']) {
        antippen(k);
        klick('[data-sh-ausblenden]');
      }
      klick('[data-sh-ausgeblendete]');
      const knoepfe = () => [...root.querySelectorAll<HTMLElement>('[data-sh-einblenden]')];
      expect(knoepfe()).toHaveLength(2);
      knoepfe()[0].click();
      expect(document.activeElement).toBe(knoepfe()[0]);
      knoepfe()[0].click();
      expect(document.activeElement).toBe(q('[data-sh-fertig]'));
    });
  });

  describe('Kopf der Tafel', () => {
    it('bietet die Kurzform der Einstellungen an, die erst bis 374 px greift', () => {
      starte();
      const link = q('.sh-einstellungen');
      expect(link.querySelector('.sh-einst-lang')!.textContent).toBe(f.reiter.hilfe);
      expect(link.querySelector('.sh-einst-kurz')!.textContent).toBe(f.rahmen.einstellungenKurz);
      expect(quelle('src/components/SprechhilfeRahmen.astro')).toMatch(/@media \(max-width: 374px\)\s*\{[\s\S]*?\.sh-einst-kurz\s*\{\s*display:\s*inline/);
    });
  });

  describe('Gestaltung (Quelltext der Stile)', () => {
    const rahmen = quelle('src/components/SprechhilfeRahmen.astro');
    it('macht „Speichern“ in Schreiben im deaktivierten Zustand sichtbar', () => {
      expect(quelle('src/components/sprechhilfe/SeiteSchreiben.astro')).toMatch(/sh-speichern-knopf:disabled\s*\{[^}]*opacity/);
    });
    it('setzt den Stift im Kartenbanner rechtsbündig', () => {
      expect(rahmen).toMatch(/\.sh-bearbeiten-karte\s+span\s*\{[^}]*flex:\s*1/);
    });
    it('bricht „Hinzufügen“ in der linken Schiene nicht mitten im Wort', () => {
      expect(rahmen).toMatch(/orientation: landscape[\s\S]*\.sh-aktion\s*\{[^}]*hyphens:\s*none/);
    });
  });
});

describe('Kurzform der Einstellungen in allen Sprachen', () => {
  it.each(SPRACHEN)('%s hat eine Kurzform', (s) => {
    expect(sprechhilfe(s).rahmen.einstellungenKurz.length).toBeGreaterThan(0);
  });
});

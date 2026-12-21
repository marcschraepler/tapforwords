// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sprechhilfe, SPRACHEN } from '../sprechhilfe';
import { DATEN_TEXTE } from '../sprechhilfe-daten-texte';

/** Einstellungen und „Meine Daten“ (Auftrag 15.12.2026): zwei Gruppen ohne sichtbare Überschrift, Daten und Zurücksetzen getrennt. */
const seite = (pfad: string) => readFileSync(resolve(process.cwd(), `dist${pfad}index.html`), 'utf8');
const hauptteil = (pfad: string) => new DOMParser().parseFromString(seite(pfad), 'text/html').querySelector('.sh-inhalt')!;
const titel = (pfad: string) => new DOMParser().parseFromString(seite(pfad), 'text/html').querySelector('h1')!.textContent!.trim();

describe('Sprechhilfe: Einstellungen und Meine Daten', () => {
  it.each(SPRACHEN)('zeigt zwei Gruppen mit sechs und drei Zeilen und keine sichtbare Überschrift (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const dok = hauptteil(f.pfade.hilfe);
    const gruppen = [...dok.querySelectorAll('.sh-wege')];
    expect(gruppen.map((g) => [...g.querySelectorAll('a')].map((a) => a.getAttribute('href')))).toEqual([
      [f.pfade.ton, f.pfade.sprache, f.pfade.darstellung, f.pfade.karte, f.pfade.sicherung, `${f.pfade.tafel}#kacheln-anordnen`, `${f.pfade.tafel}#ausgeblendete-kacheln`],
      [f.pfade.tafelDrucken, f.pfade.info, f.pfade.install],
    ]);
    // Der Rückweg für ausgeblendete Kacheln erscheint erst, wenn es welche gibt.
    expect(gruppen[0]!.querySelector('li:last-child')!.hasAttribute('hidden')).toBe(true);
    expect(dok.querySelectorAll('h2, h3')).toHaveLength(0);
    // Der Name der Gruppen bleibt für Screenreader erhalten.
    expect(gruppen.every((g) => (g.getAttribute('aria-label') ?? '') !== '')).toBe(true);
    const namen = gruppen[0]!.querySelectorAll('a');
    expect(gruppen[1]!.querySelector('a')!.textContent!.trim()).toBe(f.tafelwerkzeuge.tafelDrucken);
    expect(namen[3]!.textContent!.trim()).toBe(f.karteseite.ueberschrift);
    expect(gruppen[1]!.querySelector('li:last-child')!.hasAttribute('data-sh-nur-browser')).toBe(true);
    expect(namen[4]!.textContent!.trim()).toBe(DATEN_TEXTE[sprache].titel);
    expect(namen[0]!.querySelector('[data-sh-geschlecht-wert]')).not.toBeNull();
    expect(namen[1]!.querySelector('.sh-weg-wert')).not.toBeNull();
  });

  it('nennt die Einträge auf Deutsch und Englisch wie im Auftrag', () => {
    expect(DATEN_TEXTE.de.titel).toBe('Meine Daten');
    expect(DATEN_TEXTE.en.titel).toBe('My data');
    expect(sprechhilfe('de').karteseite.bearbeiten).toBe('Meine Karte bearbeiten');
    expect(DATEN_TEXTE.de.info).toBe('Ihre persönlichen Sätze und Fotos bleiben auf Ihrem Gerät.');
    expect(DATEN_TEXTE.en.info).toBe('Your personal phrases and photos stay on your device.');
  });

  it.each(SPRACHEN)('zeigt unter „Meine Daten“ Satz, zwei Aktionen ohne Pfeil und eine Zeile zum Zurücksetzen (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const d = DATEN_TEXTE[sprache];
    const dok = hauptteil(f.pfade.sicherung);
    expect(dok.querySelector('.sh-daten-info')!.textContent).toBe(d.info);
    const gruppen = [...dok.querySelectorAll('.sh-wege')];
    expect(gruppen).toHaveLength(2);
    const aktionen = [...gruppen[0]!.querySelectorAll('button')];
    expect(aktionen.map((b) => b.textContent!.trim())).toEqual([d.sichern, d.wiederherstellen]);
    expect(aktionen.map((b) => b.hasAttribute('data-sh-sicherung-speichern') || b.hasAttribute('data-sh-sicherung-laden'))).toEqual([true, true]);
    expect(gruppen[0]!.querySelectorAll('.sh-einstieg-pfeil, a')).toHaveLength(0);
    expect([...gruppen[1]!.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([f.pfade.zuruecksetzen]);
    expect(gruppen[1]!.textContent).toContain(f.hilfeseite.zuruecksetzen.titel);
    // Keine zweite Löschfunktion und keine blauen Hauptbuttons auf der Einstiegsseite.
    expect(dok.querySelectorAll('[data-sh-reset], .sh-knopf-blau, .sh-knopf-haupt, details, h2')).toHaveLength(0);
    // Der Hinweis zum Laden steht bereit und erscheint erst beim Tippen.
    const hinweis = dok.querySelector<HTMLElement>('[data-sh-sicherung-hinweis]')!;
    expect(hinweis.hasAttribute('hidden')).toBe(true);
    expect(hinweis.dataset.text).toBe(f.hilfeseite.sicherung.ladenText);
    expect(titel(f.pfade.sicherung)).toBe(d.titel);
  });

  it.each(SPRACHEN)('legt das Löschen auf eine eigene Seite, die zu „Meine Daten“ zurückführt (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const z = f.hilfeseite.zuruecksetzen;
    const dok = hauptteil(f.pfade.zuruecksetzen);
    expect(titel(f.pfade.zuruecksetzen)).toBe(z.titel);
    expect(seite(f.pfade.zuruecksetzen)).toContain(`href="${f.pfade.sicherung}" class="sh-zurueck"`);
    // Das Löschen bleibt hinter derselben Bestätigung (Behalten ist der Hauptknopf) und ist beim Öffnen nicht ausgelöst.
    expect(dok.querySelector('[data-sh-reset-eigenes]')!.textContent).toContain(z.eigenes);
    expect(dok.querySelector('[data-sh-reset-bestaetigen]')!.hasAttribute('hidden')).toBe(true);
    expect(dok.querySelector('[data-sh-reset-behalten]')!.classList.contains('sh-knopf-blau')).toBe(true);
    expect(dok.querySelector('[data-sh-reset-loeschen]')).not.toBeNull();
    expect(dok.querySelector('[data-sh-reset-leer]')!.textContent).toBe(z.nichts);
    expect(dok.querySelector('[data-sh-sicherung]')).toBeNull();
    expect(seite(f.pfade.zuruecksetzen)).not.toContain('class="sh-reiter"');
  });

  it('übersetzt jeden Text vollständig und ohne Platzhalter', () => {
    for (const sprache of SPRACHEN) {
      expect(Object.keys(DATEN_TEXTE[sprache])).toEqual(Object.keys(DATEN_TEXTE.de));
      for (const text of Object.values(DATEN_TEXTE[sprache])) expect(text).not.toMatch(/[{}]/);
    }
    expect(new Set(SPRACHEN.map((s) => DATEN_TEXTE[s].wiederherstellen)).size).toBe(SPRACHEN.length);
  });
});

describe('Sprechhilfe: Weg zur Tonhilfe', () => {
  // Ohne verfügbare Stimme bleibt der Stimmblock ausgeblendet: Der Weg zur Tonhilfe muss außerhalb stehen.
  it.each(SPRACHEN)('steht außerhalb des ausblendbaren Stimmblocks (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    expect(hauptteil(f.pfade.ton).querySelector(`a[href="${f.pfade.tonhilfe}"]`)!.closest('[hidden]')).toBeNull();
  });
});

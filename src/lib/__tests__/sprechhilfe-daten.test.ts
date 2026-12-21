// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sprechhilfe, SPRACHEN } from '../sprechhilfe';
import { DATEN_TEXTE } from '../sprechhilfe-daten-texte';
import { ZEICHNEN_TEXTE } from '../sprechhilfe-zeichnen-texte';

/** Settings and „Meine Daten“: five entries in two groups without a visible heading; data, board printing and reset separate. */
const seite = (pfad: string) => readFileSync(resolve(process.cwd(), `dist${pfad}index.html`), 'utf8');
const hauptteil = (pfad: string) => new DOMParser().parseFromString(seite(pfad), 'text/html').querySelector('.sh-inhalt')!;
const titel = (pfad: string) => new DOMParser().parseFromString(seite(pfad), 'text/html').querySelector('h1')!.textContent!.trim();

describe('Sprechhilfe: settings and Meine Daten', () => {
  it.each(SPRACHEN)('shows seven entries in four groups, „Meine Kacheln“ alone first, and no visible heading (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const dok = hauptteil(f.pfade.hilfe);
    const gruppen = [...dok.querySelectorAll('.sh-wege')];
    expect(gruppen.map((g) => [...g.querySelectorAll('a')].map((a) => a.getAttribute('href')))).toEqual([
      [`${f.pfade.tafel}#kacheln-anordnen`],
      [f.pfade.ton, f.pfade.sprache, f.pfade.darstellung],
      [f.pfade.sicherung],
      [f.pfade.anleitung, f.pfade.info],
    ]);
    expect(dok.querySelectorAll('h2, h3')).toHaveLength(0);
    // The group names remain for screen readers.
    expect(gruppen.every((g) => (g.getAttribute('aria-label') ?? '') !== '')).toBe(true);
    const namen = dok.querySelectorAll('.sh-wege a');
    expect(namen[0]!.textContent!.trim()).toBe(ZEICHNEN_TEXTE[sprache].meineKacheln);
    expect(namen[4]!.textContent!.trim()).toBe(DATEN_TEXTE[sprache].titel);
    expect(namen[1]!.querySelector('[data-sh-geschlecht-wert]')).not.toBeNull();
    expect(namen[2]!.querySelector('.sh-weg-wert')).not.toBeNull();
  });

  it('names the entries in German and English as specified', () => {
    expect(DATEN_TEXTE.de.titel).toBe('Meine Daten');
    expect(DATEN_TEXTE.en.titel).toBe('My data');
    expect(sprechhilfe('de').karteseite.bearbeiten).toBe('Meine Karte bearbeiten');
    expect(DATEN_TEXTE.de.info).toBe('Ihre persönlichen Sätze und Fotos bleiben auf Ihrem Gerät.');
    expect(DATEN_TEXTE.en.info).toBe('Your personal phrases and photos stay on your device.');
  });

  it.each(SPRACHEN)('shows under „Meine Daten“ a sentence, two actions without chevron, board printing and reset (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const d = DATEN_TEXTE[sprache];
    const dok = hauptteil(f.pfade.sicherung);
    expect(dok.querySelector('.sh-daten-info')!.textContent).toBe(d.info);
    const gruppen = [...dok.querySelectorAll('.sh-wege')];
    expect(gruppen).toHaveLength(3);
    const aktionen = [...gruppen[0]!.querySelectorAll('button')];
    expect(aktionen.map((b) => b.textContent!.trim())).toEqual([d.sichern, d.wiederherstellen]);
    expect(aktionen.map((b) => b.hasAttribute('data-sh-sicherung-speichern') || b.hasAttribute('data-sh-sicherung-laden'))).toEqual([true, true]);
    expect(gruppen[0]!.querySelectorAll('.sh-einstieg-pfeil, a')).toHaveLength(0);
    expect([...gruppen[1]!.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([f.pfade.tafelDrucken]);
    expect([...gruppen[2]!.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([f.pfade.zuruecksetzen]);
    expect(gruppen[2]!.textContent).toContain(f.hilfeseite.zuruecksetzen.titel);
    // No second delete function and no blue primary buttons on the entry page.
    expect(dok.querySelectorAll('[data-sh-reset], .sh-knopf-blau, .sh-knopf-haupt, details, h2')).toHaveLength(0);
    // The note about loading is ready and only appears on tapping.
    const hinweis = dok.querySelector<HTMLElement>('[data-sh-sicherung-hinweis]')!;
    expect(hinweis.hasAttribute('hidden')).toBe(true);
    expect(hinweis.dataset.text).toBe(f.hilfeseite.sicherung.ladenText);
    expect(titel(f.pfade.sicherung)).toBe(d.titel);
  });

  it.each(SPRACHEN)('puts deleting on its own page that leads back to „Meine Daten“ (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const z = f.hilfeseite.zuruecksetzen;
    const dok = hauptteil(f.pfade.zuruecksetzen);
    expect(titel(f.pfade.zuruecksetzen)).toBe(z.titel);
    expect(seite(f.pfade.zuruecksetzen)).toContain(`href="${f.pfade.sicherung}" class="sh-zurueck"`);
    // Deleting stays behind the same confirmation (Keep is the main button) and is not triggered on opening.
    expect(dok.querySelector('[data-sh-reset-eigenes]')!.textContent).toContain(z.eigenes);
    expect(dok.querySelector('[data-sh-reset-bestaetigen]')!.hasAttribute('hidden')).toBe(true);
    expect(dok.querySelector('[data-sh-reset-behalten]')!.classList.contains('sh-knopf-blau')).toBe(true);
    expect(dok.querySelector('[data-sh-reset-loeschen]')).not.toBeNull();
    expect(dok.querySelector('[data-sh-reset-leer]')!.textContent).toBe(z.nichts);
    expect(dok.querySelector('[data-sh-sicherung]')).toBeNull();
    expect(seite(f.pfade.zuruecksetzen)).not.toContain('class="sh-reiter"');
  });

  it('translates every text completely and without placeholders', () => {
    for (const sprache of SPRACHEN) {
      expect(Object.keys(DATEN_TEXTE[sprache])).toEqual(Object.keys(DATEN_TEXTE.de));
      for (const text of Object.values(DATEN_TEXTE[sprache])) expect(text).not.toMatch(/[{}]/);
    }
    expect(new Set(SPRACHEN.map((s) => DATEN_TEXTE[s].wiederherstellen)).size).toBe(SPRACHEN.length);
  });
});

describe('Sprechhilfe: Weg zur Tonhilfe', () => {
  // Without an available voice the voice block stays hidden: the way to sound help has to be outside it.
  it.each(SPRACHEN)('sits outside the hideable voice block (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    expect(hauptteil(f.pfade.ton).querySelector(`a[href="${f.pfade.tonhilfe}"]`)!.closest('[hidden]')).toBeNull();
  });
});

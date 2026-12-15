// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sprechhilfe, SPRACHEN } from '../sprechhilfe';
import { HILFE_TEXTE } from '../sprechhilfe-hilfe-texte';
import { WORT_SEITEN } from '../sprechhilfe-wort-seiten';

/** Hilfe in den Einstellungen (Auftrag 15.12.2026): ein Index mit vier Zeilen, jede Zeile eine eigene Seite. */
const seite = (pfad: string) => readFileSync(resolve(process.cwd(), `dist${pfad}index.html`), 'utf8');
const hauptteil = (pfad: string) => new DOMParser().parseFromString(seite(pfad), 'text/html').querySelector('.sh-inhalt')!;
const titel = (pfad: string) => new DOMParser().parseFromString(seite(pfad), 'text/html').querySelector('h1')!.textContent!.trim();

const alleTexte = (wert: unknown): string[] => (typeof wert === 'string' ? [wert] : Object.values(wert as object).flatMap(alleTexte));

describe('Sprechhilfe: Hilfe', () => {
  it.each(SPRACHEN)('zeigt vier Zeilen und sonst nichts (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const n = HILFE_TEXTE[sprache].nav;
    const index = hauptteil(f.pfade.anleitung);
    expect([...index.querySelectorAll('.sh-wege a')].map((a) => a.getAttribute('href'))).toEqual([f.pfade.funktion, f.pfade.wortFinden, f.pfade.tonhilfe, f.pfade.install]);
    expect([...index.querySelectorAll('.sh-wege a')].map((a) => a.textContent!.trim())).toEqual([n.funktion, n.wort, n.ton, n.install]);
    expect(index.querySelectorAll('.sh-wege')).toHaveLength(1);
    expect(index.querySelectorAll('p:not(.einschub), h2, h3, details, button, img, .sh-weg-unter')).toHaveLength(0);
    expect(titel(f.pfade.anleitung)).toBe(f.hilfeseite.hilfe);
    expect(new Set(Object.values(n)).size).toBe(4);
  });

  it.each(SPRACHEN)('stellt „So funktioniert die App“ mit der echten Durst-Kachel und drei Hinweisen dar (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const h = HILFE_TEXTE[sprache];
    const dok = hauptteil(f.pfade.funktion);
    const kachel = dok.querySelector<HTMLButtonElement>('[data-sh-bereich="uebung"] button.sh-kachel')!;
    expect(kachel.dataset.satz).toBe(f.tafel[1].text);
    expect(kachel.hasAttribute('data-sh-ohne-verlauf')).toBe(true);
    expect(dok.querySelector('.sh-tippen')!.textContent).toBe(h.funktion.tippen);
    expect(dok.querySelectorAll('.sh-muster, .sh-reiter-link')).toHaveLength(0);
    const hinweise = [...dok.querySelectorAll('.sh-hinweise li')];
    expect(hinweise.map((li) => li.querySelector('strong')!.textContent)).toEqual([f.rahmen.mehr, f.reiter[1].label, f.tafelseite.karteKachel.replaceAll('­', '')]);
    expect(hinweise.map((li) => li.textContent!.replace(/^[^:]*:\s*/, ''))).toEqual([h.funktion.weiter, h.funktion.worte, h.funktion.karte]);
    expect(dok.querySelectorAll('a, details, h2')).toHaveLength(0);
    expect(titel(f.pfade.funktion)).toBe(h.nav.funktion);
  });

  it.each(SPRACHEN)('erklärt „Mir fehlt ein Wort“ als Text mit einer Navigationszeile statt Schaltflächen (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const h = HILFE_TEXTE[sprache];
    const dok = hauptteil(f.pfade.wortFinden);
    const text = dok.textContent!;
    const reihenfolge = [h.wort.handlung, h.wort.beispiel, h.wort.beispielText, WORT_SEITEN[sprache].beispielWort, WORT_SEITEN[sprache].oeffnen];
    expect(reihenfolge.map((t) => text.indexOf(t)).every((i, k, a) => i >= 0 && (k === 0 || i > a[k - 1]!))).toBe(true);
    expect(text).not.toMatch(/\{(anbieter|betreiber)\}/);
    expect(dok.querySelectorAll('button, .sh-knopf, .sh-knopf-blau, details')).toHaveLength(0);
    expect([...dok.querySelectorAll('.sh-wege a')].map((a) => a.getAttribute('href'))).toEqual([`${f.pfade.schreiben}#wort-finden`]);
    // Hinweise zur Übergabe an den Anbieter bleiben erhalten.
    expect(dok.querySelectorAll('.sh-wf-hinweise li').length).toBeGreaterThanOrEqual(3);
    expect(dok.querySelector('a[href^="https://openai.com/"]')).not.toBeNull();
    expect(titel(f.pfade.wortFinden)).toBe(h.nav.wort);
  });

  it.each(SPRACHEN)('zeigt unter „Ich höre keinen Ton“ zwei Hinweise (iPhone: ein dritter), den Stimmtest und den Weg zur Stimmwahl (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const h = HILFE_TEXTE[sprache];
    const dok = hauptteil(f.pfade.tonhilfe);
    expect([...dok.querySelectorAll('.sh-hinweise p:not([data-sh-stimmen-geraet])')].map((p) => p.textContent)).toEqual(h.ton.hinweise);
    expect(dok.querySelector('.sh-hinweise p[data-sh-stimmen-geraet="iphone"]')!.textContent).toBe(f.hilfeseite.tonCheckIphone);
    const test = dok.querySelector('[data-sh-stimme-testen]')!;
    expect(test.textContent).toContain(h.ton.testen);
    expect(test.classList.contains('sh-knopf-haupt')).toBe(true);
    expect([...dok.querySelectorAll('.sh-wege a')].map((a) => a.getAttribute('href'))).toEqual([f.pfade.stimme]);
    expect(dok.querySelectorAll('a')).toHaveLength(1);
    expect(dok.querySelectorAll('.sh-pruefen, svg.sh-check, details')).toHaveLength(0);
    expect(titel(f.pfade.tonhilfe)).toBe(h.nav.ton);
  });

  it.each(SPRACHEN)('zeigt unter „App hinzufügen“ Einleitung, Aktion und Hinweis (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const h = HILFE_TEXTE[sprache];
    const dok = hauptteil(f.pfade.install);
    expect(dok.querySelector('.sh-start > p')!.textContent).toBe(h.install.einleitung);
    expect(dok.querySelector('[data-sh-install-knopf]')!.textContent).toContain(f.installieren.knopf);
    expect(dok.querySelector('[data-sh-install-ohne]')!.textContent).toBe(h.install.ohne);
    expect(dok.querySelectorAll('details')).toHaveLength(0);
    expect(titel(f.pfade.install)).toBe(h.installTitel);
  });

  it('übersetzt jeden Text vollständig und lässt nur den Anbieter als Platzhalter stehen', () => {
    for (const sprache of SPRACHEN) {
      const texte = alleTexte(HILFE_TEXTE[sprache]);
      for (const text of texte) expect(text.replaceAll('{anbieter}', '')).not.toMatch(/[{}]/);
      expect(Object.keys(HILFE_TEXTE[sprache])).toEqual(Object.keys(HILFE_TEXTE.de));
    }
    expect(Object.values(HILFE_TEXTE.de.nav)).toEqual(['So funktioniert die App', 'Mir fehlt ein Wort', 'Ich höre keinen Ton', 'App zum Startbildschirm hinzufügen']);
  });
});

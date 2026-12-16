// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sprechhilfe, SPRACHEN } from '../sprechhilfe';
import { HILFE_TEXTE } from '../sprechhilfe-hilfe-texte';
import { WORTANBIETER } from '../sprechhilfe-wortanbieter';
import { fuelleAnbieter } from '../sprechhilfe-wortfinden';
import { WORT_SEITEN } from '../sprechhilfe-wort-seiten';

/** Hilfe steht dort, wo sie gebraucht wird: Ton bei „Stimme“, „Wort finden“ unter „Über“, Installation in den Einstellungen. */
const seite = (pfad: string) => readFileSync(resolve(process.cwd(), `dist${pfad}index.html`), 'utf8');
const hauptteil = (pfad: string) => new DOMParser().parseFromString(seite(pfad), 'text/html').querySelector('.sh-inhalt')!;
const titel = (pfad: string) => new DOMParser().parseFromString(seite(pfad), 'text/html').querySelector('h1')!.textContent!.trim();

const alleTexte = (wert: unknown): string[] => (typeof wert === 'string' ? [wert] : Object.values(wert as object).flatMap(alleTexte));

describe('Sprechhilfe: Hilfe', () => {
  it.each(SPRACHEN)('zeigt unter „Hilfe zu Wort finden“ alle Hinweise und den Anbieterlink, ohne Beispiel oder Weg in die Funktion (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const h = f.hilfeseite.wortFinden;
    const dok = hauptteil(f.pfade.wortFinden);
    const hinweise = [
      ...(WORTANBIETER.ruecklinks ? h.ruecklinks : []),
      ...h.absaetze.slice(2).map((a) => fuelleAnbieter(a)),
      ...(WORTANBIETER.temporaererChat ? [fuelleAnbieter(h.temporaer)] : []),
    ];
    expect([...dok.querySelectorAll('.sh-wf-hinweise li')].map((li) => li.textContent)).toEqual(hinweise);
    expect(dok.querySelectorAll('button, h2, details, .sh-wege')).toHaveLength(0);
    expect([...dok.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([WORTANBIETER.datenschutz]);
    expect(titel(f.pfade.wortFinden)).toBe(WORT_SEITEN[sprache].hilfe);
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
    expect(Object.values(HILFE_TEXTE.de.nav)).toEqual(['Ich höre keinen Ton', 'App zum Startbildschirm hinzufügen']);
  });
});

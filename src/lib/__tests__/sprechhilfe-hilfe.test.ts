// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sprechhilfe, SPRACHEN } from '../sprechhilfe';
import { hilfeTexte } from '../sprechhilfe-hilfe-texte';
import { offlineSeiten } from '../sprechhilfe-worker';
import { WORTANBIETER } from '../sprechhilfe-wortanbieter';

/** Einstellungen > Hilfe: neun Themen, je eine eigene Seite. Ton zusätzlich bei „Stimme“. */
const seite = (pfad: string) => readFileSync(resolve(process.cwd(), `dist${pfad}index.html`), 'utf8');
const dokument = (pfad: string) => new DOMParser().parseFromString(seite(pfad), 'text/html');
const hauptteil = (pfad: string) => dokument(pfad).querySelector('.sh-inhalt')!;
const titel = (pfad: string) => dokument(pfad).querySelector('h1')!.textContent!.trim();
const zurueck = (pfad: string) => dokument(pfad).querySelector('a.sh-zurueck')!.getAttribute('href');
const saetze = (pfad: string, auswahl: string) => [...hauptteil(pfad).querySelectorAll(auswahl)].map((e) => e.textContent!.trim());
const alleTexte = (wert: unknown): string[] => (typeof wert === 'string' ? [wert] : Object.values(wert as object).flatMap(alleTexte));
const form = (wert: unknown): unknown => (typeof wert === 'string' ? 'text' : Array.isArray(wert) ? wert.map(form) : Object.fromEntries(Object.entries(wert as object).map(([k, w]) => [k, form(w)])));

describe('Sprechhilfe: Hilfe', () => {
  it.each(SPRACHEN)('führt in den Einstellungen sieben Einträge, „Hilfe“ vor „Über“ (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const gruppen = [...hauptteil(f.pfade.hilfe).querySelectorAll('.sh-wege')].map((u) => [...u.querySelectorAll('a')].map((a) => a.getAttribute('href')));
    expect(gruppen).toEqual([[`${f.pfade.tafel}#kacheln-anordnen`, f.pfade.ton, f.pfade.sprache, f.pfade.darstellung], [f.pfade.sicherung], [f.pfade.anleitung, f.pfade.info]]);
  });

  it.each(SPRACHEN)('listet unter „Hilfe“ alle Themen in drei Gruppen ohne sichtbare Überschrift (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const n = hilfeTexte(sprache).nav;
    const dok = hauptteil(f.pfade.anleitung);
    expect(dok.querySelectorAll('h2, p:not(.einschub), details, input')).toHaveLength(0);
    expect([...dok.querySelectorAll('.sh-wege')].map((u) => [...u.querySelectorAll('a')].map((a) => [a.getAttribute('href'), a.textContent!.trim()]))).toEqual([
      [[f.pfade.hilfeKacheln, n.kacheln], [f.pfade.hilfeEigene, n.eigene], [f.pfade.hilfeAnordnen, n.anordnen], [f.pfade.hilfeSchreiben, n.schreiben], [f.pfade.hilfeZeichnen, n.zeichnen], [f.pfade.wortFinden, n.wort], [f.pfade.hilfeKarte, n.karte]],
      [[f.pfade.tonhilfe, n.ton], [f.pfade.install, n.install]],
      [[f.pfade.angehoerige, n.angehoerige]],
    ]);
    // Nur „App installieren“ verschwindet in der installierten App.
    expect([...dok.querySelectorAll('[data-sh-nur-browser] a')].map((a) => a.getAttribute('href'))).toEqual([f.pfade.install]);
    expect(titel(f.pfade.anleitung)).toBe(n.hilfe);
    expect(zurueck(f.pfade.anleitung)).toBe(f.pfade.hilfe);
  });

  it.each(SPRACHEN)('zeigt jedes Thema auf eigener Seite, ohne Aufklapper, externe Inhalte oder Weg weiter (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const t = hilfeTexte(sprache);
    const themen = [
      [f.pfade.hilfeKacheln, t.nav.kacheln, t.kacheln],
      [f.pfade.hilfeEigene, t.nav.eigene, [...t.eigene.schritte, ...t.eigene.danach]],
      [f.pfade.hilfeAnordnen, t.nav.anordnen, t.anordnen],
      [f.pfade.hilfeSchreiben, t.nav.schreiben, t.schreiben],
      [f.pfade.hilfeZeichnen, t.nav.zeichnen, t.zeichnen],
      [f.pfade.hilfeKarte, t.nav.karte, t.karte],
      [f.pfade.angehoerige, t.nav.angehoerige, t.angehoerige.flatMap((a) => a.absaetze)],
    ] as const;
    for (const [pfad, name, texte] of themen) {
      expect(titel(pfad), pfad).toBe(name);
      expect(saetze(pfad, '.sh-thema p, .sh-thema li'), pfad).toEqual(texte);
      expect(hauptteil(pfad).querySelectorAll('a, button, details, img, iframe, video, input'), pfad).toHaveLength(0);
      expect(zurueck(pfad), pfad).toBe(f.pfade.anleitung);
    }
    expect(saetze(f.pfade.angehoerige, 'h2')).toEqual(t.angehoerige.map((a) => a.titel));
    for (const pfad of [f.pfade.wortFinden, f.pfade.install]) expect(zurueck(pfad), pfad).toBe(f.pfade.anleitung);
  });

  it.each(SPRACHEN)('zeigt unter „Ein Wort finden“ Schritte und Hinweise mit nur dem Anbieterlink (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const w = hilfeTexte(sprache).wort;
    expect(titel(f.pfade.wortFinden)).toBe(hilfeTexte(sprache).nav.wort);
    expect(saetze(f.pfade.wortFinden, 'h2')).toEqual([w.so, w.wichtig]);
    expect(saetze(f.pfade.wortFinden, '.sh-wf-text p')).toEqual([...w.schritte, ...(WORTANBIETER.ruecklinks ? w.ruecklinks : []), ...w.hinweise]);
    expect([...hauptteil(f.pfade.wortFinden).querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([WORTANBIETER.datenschutz]);
    expect(hauptteil(f.pfade.wortFinden).querySelectorAll('button, details')).toHaveLength(0);
  });

  it.each(SPRACHEN)('zeigt unter „Kein Ton?“ die Hinweise, den Stimmtest und den Weg zur Stimmwahl (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const t = hilfeTexte(sprache);
    const dok = hauptteil(f.pfade.tonhilfe);
    expect(saetze(f.pfade.tonhilfe, '.sh-hinweise p:not([data-sh-stimmen-geraet])')).toEqual(t.ton.hinweise);
    expect(dok.querySelector('.sh-hinweise p[data-sh-stimmen-geraet="iphone"]')!.textContent).toBe(f.hilfeseite.tonCheckIphone);
    const test = dok.querySelector('[data-sh-stimme-testen]')!;
    expect(test.textContent).toContain(t.ton.testen);
    expect(test.classList.contains('sh-knopf-haupt')).toBe(true);
    expect([...dok.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([f.pfade.stimme]);
    expect(titel(f.pfade.tonhilfe)).toBe(t.nav.ton);
    // Ein Ziel für beide Wege; von beiden Ausgangspunkten führt „Zurück“ zurück.
    expect(saetze(f.pfade.ton, `a[href="${f.pfade.tonhilfe}"]`)).toEqual([t.nav.ton]);
    expect(zurueck(f.pfade.tonhilfe)).toBe(f.pfade.ton);
    expect(JSON.parse(dokument(f.pfade.tonhilfe).querySelector<HTMLElement>('a.sh-zurueck')!.dataset.shZurueckAuch!)).toContain(f.pfade.anleitung);
  });

  it.each(SPRACHEN)('zeigt unter „App installieren“ Einleitung, Aktion, Schritte und den Stand „installiert“ (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const t = hilfeTexte(sprache).install;
    const dok = hauptteil(f.pfade.install);
    expect(saetze(f.pfade.install, '[data-sh-nur-browser] p')).toEqual(t.einleitung);
    expect(dok.querySelector('[data-sh-install-knopf]')!.textContent).toContain(f.installieren.knopf);
    expect([...dok.querySelectorAll('[data-sh-install-weg="iphone"] li')].map((li) => li.textContent)).toEqual(t.iphone);
    expect([...dok.querySelectorAll('[data-sh-install-weg="android"] li')].map((li) => li.textContent)).toEqual(t.android);
    expect(dok.querySelector('[data-sh-install-fertig]')!.textContent).toBe(t.fertig);
    expect(dok.querySelectorAll('details')).toHaveLength(0);
    expect(titel(f.pfade.install)).toBe(hilfeTexte(sprache).nav.install);
  });

  it.each(SPRACHEN)('hält alle Hilfeseiten offline vor (%s)', (sprache) => {
    const p = sprechhilfe(sprache).pfade;
    expect(offlineSeiten(sprache)).toEqual(expect.arrayContaining([p.anleitung, p.hilfeKacheln, p.hilfeEigene, p.hilfeAnordnen, p.hilfeSchreiben, p.hilfeZeichnen, p.hilfeKarte, p.angehoerige, p.wortFinden, p.tonhilfe, p.install]));
  });

  it('übersetzt jeden Text in derselben Gliederung, ohne offene Platzhalter oder Gedankenstriche', () => {
    for (const sprache of SPRACHEN) {
      const t = hilfeTexte(sprache);
      expect(form(t), sprache).toEqual(form(hilfeTexte('de')));
      for (const text of alleTexte(t)) {
        expect(text.trim(), sprache).not.toBe('');
        expect(text, sprache).not.toMatch(/[{}–—]/);
      }
      if (sprache !== 'en') for (const satz of [...t.kacheln, ...t.anordnen, ...t.schreiben, ...t.zeichnen, ...t.karte]) expect(hilfeTexte('en').kacheln.concat(hilfeTexte('en').anordnen, hilfeTexte('en').schreiben, hilfeTexte('en').zeichnen, hilfeTexte('en').karte)).not.toContain(satz);
    }
    expect(Object.values(hilfeTexte('fr').nav)).toEqual(['Aide', 'Communiquer avec les cases', 'Créer ses propres cases', 'Organiser les cases', 'Écrire un texte', 'Dessiner', 'Trouver un mot', 'Ma carte d’aphasie', 'Pas de son ?', 'Installer l’app', 'Pour les proches']);
    expect(Object.values(hilfeTexte('de').nav)).toEqual(['Hilfe', 'Mit Kacheln sprechen', 'Eigene Kacheln erstellen', 'Kacheln anordnen', 'Text schreiben', 'Zeichnen', 'Ein Wort finden', 'Meine Aphasiekarte', 'Kein Ton?', 'App installieren', 'Für Angehörige']);
  });
});

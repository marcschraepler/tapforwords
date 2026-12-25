// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { appContent, LANGUAGES } from '../app';
import { boardsPrintPath } from '../board-templates';
import { helpTexts } from '../help-texts';
import { manifest, offlinePages } from '../worker';
import { WORD_PROVIDER } from '../word-provider';

/** Settings > Help: nine topics, each with its own page. Sound additionally under “Stimme”. */
const page = (path: string) => readFileSync(resolve(process.cwd(), `dist${path}index.html`), 'utf8');
const doc = (path: string) => new DOMParser().parseFromString(page(path), 'text/html');
const mainPart = (path: string) => doc(path).querySelector('.app-content')!;
const title = (path: string) => doc(path).querySelector('h1')!.textContent!.trim();
const back = (path: string) => doc(path).querySelector('a.app-back')!.getAttribute('href');
const sentences = (path: string, selection: string) => [...mainPart(path).querySelectorAll(selection)].map((e) => e.textContent!.trim());
const allTexts = (value: unknown): string[] => (typeof value === 'string' ? [value] : Object.values(value as object).flatMap(allTexts));
const form = (value: unknown): unknown => (typeof value === 'string' ? 'text' : Array.isArray(value) ? value.map(form) : Object.fromEntries(Object.entries(value as object).map(([k, w]) => [k, form(w)])));

describe('Sprechhilfe: help', () => {
  it.each(LANGUAGES)('lists eight entries in the settings, “Hilfe” before “Über” (%s)', (language) => {
    const f = appContent(language);
    const groups = [...mainPart(f.pfade.hilfe).querySelectorAll('.app-paths')].map((u) => [...u.querySelectorAll('a')].map((a) => a.getAttribute('href')));
    expect(groups).toEqual([[`${f.pfade.tafel}#kacheln-anordnen`, boardsPrintPath(language)], [f.pfade.ton, f.pfade.sprache, f.pfade.darstellung], [f.pfade.sicherung], [f.pfade.anleitung, f.pfade.info]]);
  });

  it.each(LANGUAGES)('lists all topics under “Hilfe” in three groups without a visible heading (%s)', (language) => {
    const f = appContent(language);
    const n = helpTexts(language).nav;
    const dok = mainPart(f.pfade.anleitung);
    expect(dok.querySelectorAll('h2, p:not(.einschub), details, input')).toHaveLength(0);
    expect([...dok.querySelectorAll('.app-paths')].map((u) => [...u.querySelectorAll('a')].map((a) => [a.getAttribute('href'), a.textContent!.trim()]))).toEqual([
      [[f.pfade.hilfeKacheln, n.kacheln], [f.pfade.hilfeEigene, n.eigene], [f.pfade.hilfeAnordnen, n.anordnen], [f.pfade.hilfeSchreiben, n.schreiben], [f.pfade.hilfeZeichnen, n.zeichnen], [f.pfade.wortFinden, n.wort], [f.pfade.hilfeKarte, n.karte]],
      [[f.pfade.tonhilfe, n.ton], [f.pfade.install, n.install]],
      [[f.pfade.angehoerige, n.angehoerige]],
    ]);
    // Only “App installieren” disappears in the installed app.
    expect([...dok.querySelectorAll('[data-app-only-browser] a')].map((a) => a.getAttribute('href'))).toEqual([f.pfade.install]);
    expect(title(f.pfade.anleitung)).toBe(n.hilfe);
    expect(back(f.pfade.anleitung)).toBe(f.pfade.hilfe);
  });

  it.each(LANGUAGES)('shows every topic on its own page, without disclosures, external content or onward paths (%s)', (language) => {
    const f = appContent(language);
    const t = helpTexts(language);
    const topics = [
      [f.pfade.hilfeKacheln, t.nav.kacheln, [...t.kacheln, ...t.tafeln.steps, ...t.tafeln.after]],
      [f.pfade.hilfeEigene, t.nav.eigene, [...t.eigene.steps, ...t.eigene.after]],
      [f.pfade.hilfeAnordnen, t.nav.anordnen, t.anordnen],
      [f.pfade.hilfeSchreiben, t.nav.schreiben, t.schreiben],
      [f.pfade.hilfeZeichnen, t.nav.zeichnen, t.zeichnen],
      [f.pfade.hilfeKarte, t.nav.karte, t.karte],
      [f.pfade.angehoerige, t.nav.angehoerige, t.angehoerige.flatMap((a) => a.paragraphs)],
    ] as const;
    for (const [path, name, texts] of topics) {
      expect(title(path), path).toBe(name);
      expect(sentences(path, '.app-topic p, .app-topic li'), path).toEqual(texts);
      expect(mainPart(path).querySelectorAll('a, button, details, img, iframe, video, input'), path).toHaveLength(0);
      expect(back(path), path).toBe(f.pfade.anleitung);
    }
    expect(sentences(f.pfade.hilfeKacheln, 'h2')).toEqual([t.tafeln.titel]);
    expect(sentences(f.pfade.angehoerige, 'h2')).toEqual(t.angehoerige.map((a) => a.titel));
    for (const path of [f.pfade.wortFinden, f.pfade.install]) expect(back(path), path).toBe(f.pfade.anleitung);
  });

  it.each(LANGUAGES)('shows steps and notes under “Ein Wort finden” with only the provider link (%s)', (language) => {
    const f = appContent(language);
    const w = helpTexts(language).wort;
    expect(title(f.pfade.wortFinden)).toBe(helpTexts(language).nav.wort);
    expect(sentences(f.pfade.wortFinden, 'h2')).toEqual([w.so, w.important]);
    expect(sentences(f.pfade.wortFinden, '.app-fw-text p')).toEqual([...w.steps, ...(WORD_PROVIDER.ruecklinks ? w.ruecklinks : []), ...w.notices]);
    expect([...mainPart(f.pfade.wortFinden).querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([WORD_PROVIDER.privacy]);
    expect(mainPart(f.pfade.wortFinden).querySelectorAll('button, details')).toHaveLength(0);
  });

  it.each(LANGUAGES)('shows the notes, voice test and path to voice choice under “Kein Ton?” (%s)', (language) => {
    const f = appContent(language);
    const t = helpTexts(language);
    const dok = mainPart(f.pfade.tonhilfe);
    expect(sentences(f.pfade.tonhilfe, '.app-hints p:not([data-app-voices-device])')).toEqual(t.ton.notices);
    expect(dok.querySelector('.app-hints p[data-app-voices-device="iphone"]')!.textContent).toBe(f.helpPage.soundCheckIphone);
    const test = dok.querySelector('[data-app-voice-test]')!;
    expect(test.textContent).toContain(t.ton.testen);
    expect(test.classList.contains('app-button-main')).toBe(true);
    expect([...dok.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([f.pfade.stimme]);
    expect(title(f.pfade.tonhilfe)).toBe(t.nav.ton);
    // One target for both paths; from both starting points “Zurück” leads back.
    expect(sentences(f.pfade.ton, `a[href="${f.pfade.tonhilfe}"]`)).toEqual([t.nav.ton]);
    expect(back(f.pfade.tonhilfe)).toBe(f.pfade.ton);
    expect(JSON.parse(doc(f.pfade.tonhilfe).querySelector<HTMLElement>('a.app-back')!.dataset.appBackToo!)).toContain(f.pfade.anleitung);
  });

  it.each(LANGUAGES)('shows introduction, action, steps and the “installed” state under “App installieren” (%s)', (language) => {
    const f = appContent(language);
    const t = helpTexts(language).install;
    const dok = mainPart(f.pfade.install);
    expect(sentences(f.pfade.install, '[data-app-only-browser] p')).toEqual(t.intro);
    expect(dok.querySelector('[data-app-install-button]')!.textContent).toContain(f.install.knopf);
    expect([...dok.querySelectorAll('[data-app-install-path="iphone"] li')].map((li) => li.textContent)).toEqual(t.iphone);
    expect([...dok.querySelectorAll('[data-app-install-path="android"] li')].map((li) => li.textContent)).toEqual(t.android);
    expect(dok.querySelector('[data-app-install-done]')!.textContent).toBe(t.fertig);
    expect(dok.querySelector('[data-app-install-icon]')!.textContent).toBe(t.symbol);
    // The names on the icon menu and in the help are the same.
    for (const { name } of manifest(language).shortcuts.filter((_, i) => i % 2 === 0)) expect(t.symbol).toContain(name);
    expect(dok.querySelectorAll('details')).toHaveLength(0);
    expect(title(f.pfade.install)).toBe(helpTexts(language).nav.install);
  });

  it.each(LANGUAGES)('keeps all help pages available offline (%s)', (language) => {
    const p = appContent(language).pfade;
    expect(offlinePages(language)).toEqual(expect.arrayContaining([p.anleitung, p.hilfeKacheln, p.hilfeEigene, p.hilfeAnordnen, p.hilfeSchreiben, p.hilfeZeichnen, p.hilfeKarte, p.angehoerige, p.wortFinden, p.tonhilfe, p.install]));
  });

  it('translates every text with the same structure, without open placeholders or dashes', () => {
    for (const language of LANGUAGES) {
      const t = helpTexts(language);
      expect(form(t), language).toEqual(form(helpTexts('de')));
      for (const text of allTexts(t)) {
        expect(text.trim(), language).not.toBe('');
        expect(text, language).not.toMatch(/[{}–—]/);
      }
      if (language !== 'en') for (const sentence of [...t.kacheln, ...t.anordnen, ...t.schreiben, ...t.zeichnen, ...t.karte]) expect(helpTexts('en').kacheln.concat(helpTexts('en').anordnen, helpTexts('en').schreiben, helpTexts('en').zeichnen, helpTexts('en').karte)).not.toContain(sentence);
    }
    expect(Object.values(helpTexts('fr').nav)).toEqual(['Aide', 'Communiquer avec les cases', 'Créer ses propres cases', 'Adapter les cases', 'Écrire', 'Dessiner', 'Trouver un mot', 'Ma carte d’aphasie', 'Pas de son ?', 'Installer l’app', 'Pour les proches']);
    expect(Object.values(helpTexts('de').nav)).toEqual(['Hilfe', 'Mit Kacheln sprechen', 'Eigene Kacheln erstellen', 'Kacheln anpassen', 'Schreiben', 'Zeichnen', 'Ein Wort finden', 'Meine Aphasiekarte', 'Kein Ton?', 'App installieren', 'Für Angehörige']);
  });
});

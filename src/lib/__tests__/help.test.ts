// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { appContent, LANGUAGES, type Language } from '../app';
import { boardsPrintPath } from '../board-templates';
import { FIRST_USE_TEXTS } from '../first-use-texts';
import { helpTexts, TOPICS, type Topic } from '../help-texts';
import { SETTINGS_TEXTS } from '../settings-texts';
import { TERMS } from '../terms';
import { manifest, offlinePages } from '../worker';
import { WORD_PROVIDER } from '../word-provider';
import { readingPaths } from '../reading-paths';
import { readLabel } from '../reading-texts';

/** Settings > Help: nine topics, each with its own page. Sound additionally under “Stimme”. */
const page = (path: string) => readFileSync(resolve(process.cwd(), `dist${path}index.html`), 'utf8');
const doc = (path: string) => new DOMParser().parseFromString(page(path), 'text/html');
const mainPart = (path: string) => doc(path).querySelector('.app-content')!;
const title = (path: string) => doc(path).querySelector('h1')!.textContent!.trim();
const back = (path: string) => doc(path).querySelector('a.app-back')!.getAttribute('href');
const sentences = (path: string, selection: string) => [...mainPart(path).querySelectorAll(selection)].map((e) => e.textContent!.trim());
const allTexts = (value: unknown): string[] => (typeof value === 'string' ? [value] : Object.values(value as object).flatMap(allTexts));
const sentencesOf = (language: Language) => TOPICS.flatMap((topic) => helpTexts(language).topics[topic].flatMap((a) => [...(a.steps ?? []), ...(a.saetze ?? [])]));
const form = (value: unknown): unknown => (typeof value === 'string' ? 'text' : Array.isArray(value) ? value.map(form) : Object.fromEntries(Object.entries(value as object).map(([k, w]) => [k, form(w)])));

describe('Sprechhilfe: help', () => {
  it.each(LANGUAGES)('lists ten entries in the settings, “Hilfe” before “Über” (%s)', (language) => {
    const f = appContent(language);
    const groups = [...mainPart(f.pfade.hilfe).querySelectorAll('.app-paths')].map((u) => [...u.querySelectorAll('a')].map((a) => a.getAttribute('href')));
    expect(groups).toEqual([[f.pfade.karteVerwalten, `${f.pfade.tafel}#kacheln-anordnen`, f.pfade.themen], [f.pfade.ton, f.pfade.sprache, f.pfade.darstellung], [f.pfade.sicherung], [boardsPrintPath(language)], [f.pfade.anleitung, f.pfade.info]]);
  });

  it.each(LANGUAGES)('lists all topics under “Hilfe” in three groups named after what people want to do (%s)', (language) => {
    const f = appContent(language);
    const n = helpTexts(language).nav;
    const dok = mainPart(f.pfade.anleitung);
    const s = SETTINGS_TEXTS[language];
    expect([...dok.querySelectorAll('h2')].map((h) => h.textContent)).toEqual([s.groupSay, s.groupSetup, s.groupDaily]);
    expect(dok.querySelectorAll('p:not(.einschub, .app-intro), details, input')).toHaveLength(0);
    // First the introduction, which opens over the page; the topics follow.
    expect([...dok.querySelectorAll('button')].map((b) => b.textContent!.trim())).toEqual([FIRST_USE_TEXTS[language].again]);
    expect(doc(f.pfade.anleitung).querySelectorAll('dialog[data-app-firstuse="help"]')).toHaveLength(1);
    expect([...dok.querySelectorAll('.app-paths')].slice(1).map((u) => [...u.querySelectorAll('a')].map((a) => [a.getAttribute('href'), a.textContent!.trim()]))).toEqual([
      [[f.pfade.hilfeKacheln, n.kacheln], [f.pfade.hilfeSchreiben, n.schreiben], [f.pfade.hilfeZeichnen, n.zeichnen], [readingPaths(language).help, readLabel(language)], [f.pfade.wortFinden, n.wort], [f.pfade.hilfeKarte, n.karte]],
      [[f.pfade.hilfeEigene, TERMS[language].myHome], [f.pfade.hilfeThemen, TERMS[language].myTopics], [f.pfade.install, n.install]],
      [[f.pfade.tonhilfe, n.ton], [f.pfade.angehoerige, n.angehoerige]],
    ]);
    // Only “App installieren” disappears in the installed app.
    expect([...dok.querySelectorAll('[data-app-only-browser] a')].map((a) => a.getAttribute('href'))).toEqual([f.pfade.install]);
    expect(title(f.pfade.anleitung)).toBe(n.hilfe);
    expect(back(f.pfade.anleitung)).toBe(f.pfade.hilfe);
  });

  it.each(LANGUAGES)('shows every topic on its own page, without disclosures, external content or onward paths (%s)', (language) => {
    const f = appContent(language);
    const t = helpTexts(language);
    const names: Record<Topic, string> = { hilfeKacheln: t.nav.kacheln, hilfeEigene: TERMS[language].myHome, hilfeThemen: TERMS[language].myTopics, hilfeSchreiben: t.nav.schreiben, hilfeZeichnen: t.nav.zeichnen, hilfeKarte: t.nav.karte, angehoerige: t.nav.angehoerige };
    for (const topic of TOPICS) {
      const path = f.pfade[topic];
      const sections = t.topics[topic];
      expect(title(path), path).toBe(names[topic]);
      expect(sentences(path, '.app-article li, .app-article p:not(.app-intro)'), path).toEqual(sections.flatMap((a) => [...(a.steps ?? []), ...(a.saetze ?? [])]));
      expect(sentences(path, 'ol li'), path).toEqual(sections.flatMap((a) => a.steps ?? []));
      expect(sentences(path, 'h2'), path).toEqual(sections.flatMap((a) => a.titel ?? []));
      expect(mainPart(path).querySelectorAll('a, button, details, img, iframe, video, input'), path).toHaveLength(0);
      expect(back(path), path).toBe(f.pfade.anleitung);
    }
    for (const path of [f.pfade.wortFinden, f.pfade.install]) expect(back(path), path).toBe(f.pfade.anleitung);
  });

  it.each(LANGUAGES)('names the button “Wort finden” in the help on writing, as it is called there (%s)', (language) => {
    const f = appContent(language);
    const button = doc(f.pfade.schreiben).querySelector('[data-app-mode="wort-finden"]')!.textContent!.trim();
    expect(sentences(f.pfade.hilfeSchreiben, '.app-article p').filter((s) => s.includes(button))).toHaveLength(1);
  });

  it.each(LANGUAGES)('shows steps and notes under “Ein Wort finden” with only the provider link (%s)', (language) => {
    const f = appContent(language);
    const w = helpTexts(language).wort;
    expect(title(f.pfade.wortFinden)).toBe(helpTexts(language).nav.wort);
    expect(sentences(f.pfade.wortFinden, 'h2')).toEqual([w.important, w.so]);
    expect(sentences(f.pfade.wortFinden, '.app-article section p')).toEqual([w.intro, ...w.notices, ...(WORD_PROVIDER.ruecklinks ? w.ruecklinks : [])]);
    expect(sentences(f.pfade.wortFinden, 'ol li')).toEqual(w.steps);
    expect([...mainPart(f.pfade.wortFinden).querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([WORD_PROVIDER.privacy]);
    expect(mainPart(f.pfade.wortFinden).querySelectorAll('button, details')).toHaveLength(0);
  });

  it.each(LANGUAGES)('shows the notes, voice test and path to voice choice under “Kein Ton?” (%s)', (language) => {
    const f = appContent(language);
    const t = helpTexts(language);
    const dok = mainPart(f.pfade.tonhilfe);
    expect(sentences(f.pfade.tonhilfe, '.app-article-steps li:not([data-app-voices-device])')).toEqual(t.ton.notices);
    expect(dok.querySelector('.app-article-steps li[data-app-voices-device="iphone"]')!.textContent).toBe(f.helpPage.soundCheckIphone);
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
    expect(offlinePages(language)).toEqual(expect.arrayContaining([p.anleitung, p.hilfeKacheln, p.hilfeEigene, p.hilfeThemen, p.hilfeAnordnen, p.hilfeSchreiben, p.hilfeZeichnen, p.hilfeKarte, p.angehoerige, p.wortFinden, p.tonhilfe, p.install]));
  });

  it('translates every text with the same structure, without open placeholders or dashes', () => {
    for (const language of LANGUAGES) {
      const t = helpTexts(language);
      expect(form(t), language).toEqual(form(helpTexts('de')));
      for (const text of allTexts(t)) {
        expect(text.trim(), language).not.toBe('');
        expect(text, language).not.toMatch(/[{}–—]/);
      }
      if (language !== 'en') for (const sentence of sentencesOf(language)) expect(sentencesOf('en')).not.toContain(sentence);
    }
    expect(Object.values(helpTexts('fr').nav)).toEqual(['Aide', 'Communiquer avec les cases', 'Écrire', 'Dessiner', 'Trouver un mot', 'Ma carte d’aphasie', 'Pas de son ?', 'Installer l’app', 'Pour les proches']);
    expect(Object.values(helpTexts('de').nav)).toEqual(['Hilfe', 'Mit Kacheln sprechen', 'Schreiben', 'Zeichnen', 'Ein Wort finden', 'Mein Aphasie-Ausweis', 'Kein Ton?', 'App installieren', 'Für Angehörige']);
  });
});

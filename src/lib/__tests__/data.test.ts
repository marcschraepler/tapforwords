// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { appContent, LANGUAGES } from '../app';
import { boardsPrintPath } from '../board-templates';
import { DATA_TEXTS } from '../data-texts';
import { FULL_RESET_TEXTS } from '../full-reset-texts';
import { APPEARANCE_TEXTS } from '../appearance-texts';
import { UPDATE_TEXTS } from '../update-texts';
import { SETTINGS_TEXTS } from '../settings-texts';
import { TILE_SHARE_TEXTS } from '../tile-share-texts';
import { DRAW_TEXTS } from '../draw-texts';
import { TOPIC_TEXTS } from '../topic-texts';

/** Settings: the approved groups of AGENTS.md, “Settings information architecture”; „Meine Daten“ holds only backup, restore and reset. */
const page = (path: string) => readFileSync(resolve(process.cwd(), `dist${path}index.html`), 'utf8');
const mainPart = (path: string) => new DOMParser().parseFromString(page(path), 'text/html').querySelector('.app-content')!;
const title = (path: string) => new DOMParser().parseFromString(page(path), 'text/html').querySelector('h1')!.textContent!.trim();

describe('Sprechhilfe: settings and Meine Daten', () => {
  it.each(LANGUAGES)('keeps the approved groups: customizing, preferences, data, printing on its own, then help, without a visible heading (%s)', (language) => {
    const f = appContent(language);
    const dok = mainPart(f.pfade.hilfe);
    const groups = [...dok.querySelectorAll('.app-paths')];
    // A product decision, not a description of the page: if this fails, correct the page, or ask Marc first.
    const customizing = [f.pfade.karteVerwalten, `${f.pfade.tafel}#kacheln-anordnen`, f.pfade.themen];
    const preferences = [f.pfade.ton, f.pfade.sprache, f.pfade.darstellung];
    const print = boardsPrintPath(language);
    expect(groups.map((g) => [...g.querySelectorAll('a')].map((a) => a.getAttribute('href')))).toEqual([
      customizing,
      preferences,
      [f.pfade.sicherung],
      [print],
      [f.pfade.anleitung, f.pfade.info],
    ]);
    // No entry outside the groups, none twice, and no switch or button smuggled in beside the rows.
    expect(groups.map((g) => g.children.length)).toEqual([3, 3, 1, 1, 2]);
    expect(dok.querySelectorAll('a, button, input, select, textarea')).toHaveLength(10);
    expect(dok.querySelectorAll(`a[href="${print}"]`)).toHaveLength(1);
    expect(dok.querySelectorAll('h2, h3')).toHaveLength(0);
    // The group names remain for screen readers.
    expect(groups.every((g) => (g.getAttribute('aria-label') ?? '') !== '')).toBe(true);
    expect([groups[2]!, groups[3]!].map((g) => g.getAttribute('aria-label'))).toEqual([DATA_TEXTS[language].titel, SETTINGS_TEXTS[language].printBoards]);
    const names = dok.querySelectorAll('.app-paths a');
    const entry = (href: string) => dok.querySelector(`.app-paths a[href="${href}"]`)!;
    const named = (href: string) => entry(href).textContent!.trim();
    expect(customizing.map(named)).toEqual([f.cardPage.heading, DRAW_TEXTS[language].myStartPage, TOPIC_TEXTS[language].title]);
    expect(named(f.pfade.sicherung)).toBe(DATA_TEXTS[language].titel);
    expect(named(print)).toBe(SETTINGS_TEXTS[language].printBoards);
    expect(entry(print).closest('.app-paths')!.className).toBe(entry(f.pfade.sicherung).closest('.app-paths')!.className);
    // The one second line: an app update, invisible until there is one.
    const updates = dok.querySelectorAll('[data-app-update-note]');
    expect([...updates].map((n) => [n.closest('a')!.getAttribute('href'), n.hasAttribute('hidden'), n.textContent])).toEqual([[f.pfade.info, true, UPDATE_TEXTS[language].available]]);
    updates.forEach((n) => n.remove());
    // One pattern: symbol, name, arrow, and a value only in the group with choices. No explaining second line.
    names.forEach((a) => {
      const choice = preferences.includes(a.getAttribute('href')!);
      expect(a.querySelectorAll('svg')).toHaveLength(2);
      expect(a.querySelectorAll('.app-path-value')).toHaveLength(choice ? 1 : 0);
      expect(a.querySelectorAll('.app-entry-inner > span > span')).toHaveLength(choice ? 2 : 0);
    });
    const { system } = APPEARANCE_TEXTS[language];
    expect(JSON.parse(entry(f.pfade.darstellung).querySelector<HTMLElement>('[data-values]')!.dataset.values!).system).toBe(system);
    expect(entry(f.pfade.ton).querySelector('[data-app-gender-value]')).not.toBeNull();
    expect(entry(f.pfade.sprache).querySelector('.app-path-value')).not.toBeNull();
  });

  it('names the entries in German and English as specified', () => {
    expect(DATA_TEXTS.de.titel).toBe('Meine Daten');
    expect(DATA_TEXTS.en.titel).toBe('My data');
    expect(appContent('de').cardPage.heading).toBe('Mein Aphasie-Ausweis');
    expect(appContent('en').cardPage.heading).toBe('My aphasia card');
    expect(DATA_TEXTS.de.info).toBe('Ihre persönlichen Kacheln, Fotos und Aufnahmen bleiben auf diesem Gerät.');
    expect(DATA_TEXTS.en.info).toBe('Your personal tiles, photos and recordings stay on this device.');
  });

  it.each(LANGUAGES)('shows under „Meine Daten“ three titled sections: backup, passing on tiles and deleting, nothing about printing (%s)', (language) => {
    const f = appContent(language);
    const d = DATA_TEXTS[language];
    const dok = mainPart(f.pfade.sicherung);
    expect(dok.querySelector('[data-app-data-info]')!.textContent).toBe(d.info);
    const groups = [...dok.querySelectorAll('.app-paths')];
    expect(groups).toHaveLength(3);
    const actions = [...groups[0]!.querySelectorAll('button')];
    expect(actions.map((b) => b.textContent!.trim())).toEqual([d.save, d.restore]);
    expect(actions.map((b) => b.hasAttribute('data-app-backup-save') || b.hasAttribute('data-app-backup-load'))).toEqual([true, true]);
    expect(groups[0]!.querySelectorAll('.app-entry-arrow, a')).toHaveLength(0);
    expect([...groups[1]!.querySelectorAll('button')].map((b) => b.textContent!.trim())).toEqual([TILE_SHARE_TEXTS[language].give, TILE_SHARE_TEXTS[language].add]);
    expect([...groups[2]!.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([f.pfade.zuruecksetzen]);
    expect(dok.innerHTML).not.toContain(f.pfade.tafelDrucken);
    expect(groups[2]!.textContent).toContain(f.helpPage.zuruecksetzen.own);
    // Loading a backup asks first; the question names the action exactly like the row.
    const question = dok.querySelector('dialog[data-app-restore]')!;
    const s = SETTINGS_TEXTS[language];
    expect([question.querySelector('h2')!.textContent, question.querySelector('p')!.textContent]).toEqual([s.restoreQuestion, s.restoreText]);
    expect([...question.querySelectorAll('button')].map((b) => b.textContent)).toEqual([f.myPage.abbrechen, d.restore]);
    // No second delete function and no blue primary buttons on the entry page; the closed dialogs have their own.
    dok.querySelectorAll('dialog').forEach((el) => el.remove());
    expect([...dok.querySelectorAll('h2')].map((h) => h.textContent)).toEqual([s.backupTitle, s.shareTitle, s.deleteTitle]);
    expect(dok.querySelectorAll('[data-app-reset], .app-button-blue, .app-button-main, details')).toHaveLength(0);
    expect(title(f.pfade.sicherung)).toBe(d.titel);
  });

  it.each(LANGUAGES)('puts deleting on its own page that leads back to „Meine Daten“ (%s)', (language) => {
    const f = appContent(language);
    const z = f.helpPage.zuruecksetzen;
    const dok = mainPart(f.pfade.zuruecksetzen);
    expect(title(f.pfade.zuruecksetzen)).toBe(z.own);
    expect(page(f.pfade.zuruecksetzen)).toContain(`href="${f.pfade.sicherung}" class="app-back"`);
    // Deleting stays behind the same confirmation (Keep is the main button) and is not triggered on opening.
    expect(dok.querySelector('[data-app-reset-custom]')!.textContent).toContain(z.own);
    expect(dok.querySelector('[data-app-reset-confirm]')!.hasAttribute('hidden')).toBe(true);
    expect(dok.querySelector('[data-app-reset-keep]')!.classList.contains('app-button-blue')).toBe(true);
    expect(dok.querySelector('[data-app-reset-delete]')).not.toBeNull();
    expect(dok.querySelector('[data-app-reset-empty]')!.textContent).toBe(z.nichts);
    // Starting over stands below it with its own question; the settings have no entry for it.
    const full = dok.querySelector('[data-app-full]')!;
    expect(full.textContent).toContain(FULL_RESET_TEXTS[language].title);
    expect(dok.querySelector('[data-app-reset-custom]')!.compareDocumentPosition(full) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(dok.querySelector('[data-app-full-confirm]')!.hasAttribute('hidden')).toBe(true);
    expect(dok.querySelector('[data-app-full-keep]')!.classList.contains('app-button-blue')).toBe(true);
    expect(page(f.pfade.hilfe)).not.toContain(FULL_RESET_TEXTS[language].title);
    expect(dok.querySelector('[data-app-backup]')).toBeNull();
    expect(page(f.pfade.zuruecksetzen)).not.toContain('class="app-tab"');
  });

  it('translates every text completely and without placeholders', () => {
    for (const language of LANGUAGES) {
      expect(Object.keys(DATA_TEXTS[language])).toEqual(Object.keys(DATA_TEXTS.de));
      for (const text of Object.values(DATA_TEXTS[language])) expect(text).not.toMatch(/[{}]/);
    }
    expect(new Set(LANGUAGES.map((s) => DATA_TEXTS[s].restore)).size).toBe(LANGUAGES.length);
  });
});

describe('Sprechhilfe: Weg zur Tonhilfe', () => {
  // Without an available voice the voice block stays hidden: the way to sound help has to be outside it.
  it.each(LANGUAGES)('sits outside the hideable voice block (%s)', (language) => {
    const f = appContent(language);
    expect(mainPart(f.pfade.ton).querySelector(`a[href="${f.pfade.tonhilfe}"]`)!.closest('[hidden]')).toBeNull();
  });
});

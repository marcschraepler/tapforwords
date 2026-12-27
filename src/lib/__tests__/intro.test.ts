// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { appContent, LANGUAGES } from '../app';
import { boardsPrintPath } from '../board-templates';
import { INTRO_TEXTS, type IntroPage } from '../intro-texts';
import { SETTINGS_TEXTS } from '../settings-texts';

const read = (path: string) => new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${path}index.html`), 'utf8'), 'text/html');
const sentences = (text: string) => text.match(/[.!?。？]+(?=\s|$|[^\s\d])/gu)?.length ?? 0;

describe.skipIf(!existsSync(resolve(process.cwd(), 'dist/index.html')))('Settings: one sentence says what a page is for', () => {
  it.each(LANGUAGES)('directly below the header, once, before anything else (%s)', (language) => {
    const { pfade: p, boardTools } = appContent(language);
    const t = INTRO_TEXTS[language];
    const pages: [string, string][] = [
      ...(Object.entries({
        settings: p.hilfe, voice: p.ton, language: p.sprache, appearance: p.darstellung, data: p.sicherung, help: p.anleitung,
        speak: p.hilfeKacheln, write: p.hilfeSchreiben, draw: p.hilfeZeichnen, own: p.hilfeEigene, arrange: p.hilfeAnordnen, family: p.angehoerige,
        sound: p.tonhilfe, otherVoices: p.stimme, licences: p.lizenzen,
        cardManage: p.karteVerwalten, cardEdit: p.karteBearbeiten, cardSave: p.karteSpeichern, cardPrint: p.karteDrucken, lockScreen: p.ausweis,
      }) as [IntroPage, string][]).map(([key, path]): [string, string] => [path, t[key]]),
      [boardsPrintPath(language), SETTINGS_TEXTS[language].printFor],
      [p.tafelDrucken, boardTools.printPurpose],
    ];
    for (const [path, text] of pages) {
      const content = read(path).querySelector('.app-content')!;
      const found = content.querySelectorAll('.app-intro');
      expect([...found].map((e) => e.textContent), path).toEqual([text]);
      const first = [...content.querySelectorAll('p, h2, h3, a, button, li')].find((e) => !e.closest('noscript, .app-note, [hidden]'));
      expect(first, path).toBe(found[0]);
    }
  });

  it.each(LANGUAGES)('“My tiles” names the button that edits a tile (%s)', (language) => {
    expect(INTRO_TEXTS[language].tiles).toContain(appContent(language).myPage.listenEdit);
  });

  it.each(LANGUAGES)('is short in every language (%s)', (language) => {
    for (const [page, text] of Object.entries(INTRO_TEXTS[language])) {
      // “Dark” explains itself only to those who know it: each choice gets its own short sentence.
      expect(sentences(text), page).toBeLessThanOrEqual(page === 'appearance' ? 3 : 2);
      expect(text.length, page).toBeLessThanOrEqual(150);
    }
  });
});

// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { homePage } from '../client/home';
import { STORAGE_KEYS } from '../constants';
import { DEFAULT_START_IDS } from '../library';
import { sentenceUid } from '../order';
import { appContent } from '../app';
import { DRAW_TEXTS } from '../draw-texts';
import { readLabel } from '../reading-texts';

vi.mock('../client/turnstile', () => ({ botProtection: () => async () => {} }));

/** Board follow-up: order in the sheet, focus, labelling and messages (plan D, E, F). */
const page = resolve(process.cwd(), 'dist/de/index.html');
const source = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

describe.skipIf(!existsSync(page))('Board: follow-up in the DOM', () => {
  let root: HTMLElement;
  let from: AbortController;
  const f = appContent('de');
  const t = f.client;
  const q = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const click = (s: string) => q(s).click();
  const tile = (k: string) => q(`[data-app-tiles] > li[data-app-id="${k}"]`);
  const edit = (k: string) => {
    q('[data-app-large-edit]').dataset.appUid = k;
    click('[data-app-large-edit]');
  };
  const fadeOut = (...uids: string[]) =>
    localStorage.setItem(STORAGE_KEYS.ORDER, JSON.stringify({ tafel: { r: [...DEFAULT_START_IDS], aus: uids } }));
  const before = (a: Node, b: Node) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  const send = (sentence: string) => {
    q<HTMLTextAreaElement>('#app-new-sentence').value = sentence;
    q<HTMLFormElement>('[data-app-new]').requestSubmit();
  };
  const start = (hash = '', sentences: string[] = []) => {
    history.replaceState(null, '', hash || '/');
    if (sentences.length) localStorage.setItem(STORAGE_KEYS.SENTENCES, JSON.stringify(sentences));
    const dok = new DOMParser().parseFromString(readFileSync(page, 'utf8'), 'text/html');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-app-root]')!, true);
    document.body.append(root);
    from = new AbortController();
    homePage(root, from.signal, () => undefined);
  };
  const wait = () => new Promise<void>((r) => setTimeout(r, 0));

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => {
    from.abort();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    history.replaceState(null, '', '/');
  });

  describe('refused storage', () => {
    it('reports no “Hinzugefügt.” and shows the error line above the grid', () => {
      start();
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('full', 'QuotaExceededError');
      });
      click('[data-app-tile-new]');
      send('Ich heiße Anna.');
      expect(q('[data-app-added]').textContent).toBe('');
      expect(q('[data-app-saveerror]').hidden).toBe(false);
      expect(before(q('[data-app-saveerror]'), q('[data-app-tiles]'))).toBe(true);
      expect(tile(sentenceUid('Ich heiße Anna.'))).not.toBeNull();
    });
  });

  describe('live region “Hinzugefügt.”', () => {
    // Visibly, the highlighted tile shows what is new; a visible line above the grid made all tiles shorter.
    it('stays in the DOM, is only read aloud and takes no space from the grid', () => {
      start();
      const status = q('[data-app-added]');
      expect(status.getAttribute('role')).toBe('status');
      expect(status.textContent).toBe('');
      expect(status.classList.contains('sr-only')).toBe(true);
    });
  });

  describe('sheet “Ausgeblendete Kacheln”', () => {
    it('shows image, word and one button per row, and “Schließen” is in the header', () => {
      fadeOut('durst');
      start('#ausgeblendete-kacheln');
      const line = q('[data-app-hidden-list] li');
      expect(line.querySelector('svg.app-image, img')).not.toBeNull();
      expect(line.querySelector('.app-hidden-word')!.textContent).toBe('Durst');
      expect(line.querySelector('button.app-button')!.textContent).toBe(t.show);
      const sheet = q('dialog[data-app-hidden-sheet]');
      expect(sheet.querySelector('.app-sheet-header [data-app-hidden-close]')).not.toBeNull();
      expect(sheet.querySelector('.app-sheet-footer')).toBeNull();
    });

    it('styles the script-generated rows globally', () => {
      expect(source('src/components/app/CustomTileManager.astro')).toMatch(/\.app-hidden-list\s*:global\(li\)/);
    });
  });

  describe('header and footer of the editor sheet', () => {
    it('has “Schließen” as text in the header and only “Speichern” in the footer, in the wireframe order', () => {
      start();
      edit('durst');
      const sheet = q('dialog[data-app-sheet]');
      const to = sheet.querySelector<HTMLElement>('.app-sheet-header [data-app-sheet-close]')!;
      expect(to.textContent!.trim()).toBe(f.myPage.close);
      // The exit is top left everywhere: “Zurück” on pages, “Schließen” in sheets.
      for (const head of root.querySelectorAll('.app-sheet-header')) expect(head.firstElementChild!.matches('button.app-back')).toBe(true);
      const footer = sheet.querySelector('.app-sheet-footer')!;
      expect([...footer.querySelectorAll('button')].map((b) => b.type)).toEqual(['submit']);
      const follow = ['#app-new-sentence', '#app-word', '[data-app-image-change]', '[data-app-hide]', '[data-app-listen]', '.app-sheet-footer button[type="submit"]'].map((s) => q(s));
      for (let i = 1; i < follow.length; i++) expect(before(follow[i - 1], follow[i]), `${i}`).toBe(true);
    });

    it('puts “Kachel löschen” for own items before “Speichern”', () => {
      start('', ['Eins.']);
      edit(sentenceUid('Eins.'));
      expect(before(q('[data-app-tile-delete]'), q('[data-app-sheet] [data-app-listen]'))).toBe(true);
      expect(before(q('[data-app-sheet] [data-app-listen]'), q('.app-sheet-footer button[type="submit"]'))).toBe(true);
    });

    it('makes title and both labels equally bold', () => {
      const css = source('src/components/app/CustomTileManager.astro');
      expect(source('src/components/AppLayout.astro')).toMatch(/\.app-sheet-header h2\s*\{[^}]*font-weight:\s*700/);
      expect(css).toMatch(/\.app-sheet form > label, \.app-tilefields > label\s*\{[^}]*font-weight:\s*700/);
    });
  });

  describe('image choice', () => {
    it('shows no symbols in the sheet; the choice leads back via own views and sets focus on “Bild ändern”', () => {
      start();
      click('[data-app-tile-new]');
      expect(q('[data-app-imagechoice]').hidden).toBe(true);
      expect(q('[data-app-new]').contains(q('[data-app-symbol]'))).toBe(false);
      q<HTMLTextAreaElement>('#app-new-sentence').value = 'Mein Text';
      click('[data-app-image-add]');
      expect(q('[data-app-new]').hidden).toBe(true);
      expect(q('[data-app-imagesources]').hidden).toBe(false);
      expect(q('[data-app-sheet-title]').textContent).toBe(f.myPage.imageAdd);
      expect(document.activeElement).toBe(q('[data-app-photo-new]'));
      click('[data-app-symbol-choice]');
      expect(q('[data-app-imagechoice]').hidden).toBe(false);
      const visible = [...root.querySelectorAll<HTMLElement>('[data-app-symbol]')].filter((k) => !k.hidden);
      expect(visible).toHaveLength(12);
      click('[data-app-more-images]');
      expect(document.activeElement).toBe([...root.querySelectorAll<HTMLElement>('[data-app-symbol]')][12]);
      click('[data-app-sheet-close]');
      expect(q('[data-app-imagesources]').hidden).toBe(false);
      click('[data-app-symbol-choice]');
      visible[0].click();
      expect(q('[data-app-new]').hidden).toBe(false);
      expect(q<HTMLTextAreaElement>('#app-new-sentence').value).toBe('Mein Text');
      expect(q('[data-app-image-preview]').hidden).toBe(false);
      expect(document.activeElement).toBe(q('[data-app-image-change]'));
    });

    it('goes to the symbols without an intermediate step for bundled tiles', () => {
      start();
      edit('durst');
      click('[data-app-image-change]');
      expect(q('[data-app-imagechoice]').hidden).toBe(false);
      expect(q('[data-app-imagesources]').hidden).toBe(true);
      click('[data-app-sheet-close]');
      expect(q('[data-app-new]').hidden).toBe(false);
      expect(document.activeElement).toBe(q('[data-app-image-change]'));
    });
  });

  describe('focus after changes', () => {
    it('moves to the tile in the same place after “Ausblenden”', async () => {
      start();
      edit('durst');
      click('[data-app-hide]');
      await wait();
      expect(document.activeElement).toBe(tile('schmerzen').querySelector('.app-tile'));
    });

    it('moves to the previous tile after “Ausblenden” of the last tile', async () => {
      start();
      edit('mit-mir-reden');
      click('[data-app-hide]');
      await wait();
      expect(document.activeElement).toBe(tile('mitreden').querySelector('.app-tile'));
    });

    it('moves to the gear after “Ausblenden” of the only tile', async () => {
      localStorage.setItem(STORAGE_KEYS.ORDER, JSON.stringify({ tafel: { r: [...DEFAULT_START_IDS], aus: DEFAULT_START_IDS.filter((k) => k !== 'hilfe') } }));
      start();
      // Otherwise paging first shows the distribution of tiles, which does not run here.
      q('.app-paging').hidden = false;
      edit('hilfe');
      click('[data-app-hide]');
      await wait();
      expect(document.activeElement).toBe(q('[data-app-settings-link]'));
    });

    it('moves to the tile in the same place after deleting', async () => {
      start('', ['Eins.', 'Zwei.']);
      const k = sentenceUid('Eins.');
      edit(k);
      click('[data-app-tile-delete]');
      click('[data-app-alarm-yes]');
      await wait();
      expect(document.activeElement).toBe(tile(sentenceUid('Zwei.')).querySelector('.app-tile'));
    });

    it('moves to the next row after “Einblenden”, and to the restored tile when the list is empty', async () => {
      fadeOut('durst', 'schmerzen');
      start('#ausgeblendete-kacheln');
      const sheet = q<HTMLDialogElement>('dialog[data-app-hidden-sheet]');
      const buttons = () => [...root.querySelectorAll<HTMLElement>('[data-app-unhide]')];
      expect(buttons()).toHaveLength(2);
      buttons()[0].click();
      expect(document.activeElement).toBe(buttons()[0]);
      const last = buttons()[0].dataset.appUnhide!;
      buttons()[0].click();
      expect(sheet.hasAttribute('open')).toBe(false);
      sheet.dispatchEvent(new Event('close'));
      expect(document.activeElement).toBe(tile(last).querySelector('.app-tile'));
    });
  });

  describe('header and bar of the board', () => {
    it('shows name, aphasia card and the way to the topics at the top, and write, draw, read and settings at the bottom', () => {
      start();
      expect(q('.app-bar').querySelectorAll(':is(a, button):not([hidden])')).toHaveLength(2);
      expect(q('.app-bar .app-title').textContent!.trim()).toBe(f.name);
      expect(q('.app-bar .app-idcard-banner').textContent!.trim()).toBe(f.boardPage.cardShort);
      const bar = [...q('[data-app-actions]').querySelectorAll('a')].map((e) => e.textContent!.trim());
      expect(bar).toEqual([DRAW_TEXTS.de.schreiben, DRAW_TEXTS.de.zeichnen, readLabel('de'), f.tabs.hilfe]);
      const boards = q('.app-bar [data-app-boards-link]');
      expect(boards.getAttribute('href')).toBe('/de/boards/');
      expect(boards.textContent!.trim()).toBe('Themen');
      expect(boards.hasAttribute('aria-label')).toBe(false);
      expect(q('[data-app-actions] [data-app-settings-link]').getAttribute('href')).toBe(f.pfade.hilfe);
    });
  });

  describe('design (style source code)', () => {
    const frame = source('src/components/AppLayout.astro');
    it('makes “Speichern” visible in the disabled state in write', () => {
      expect(source('src/components/app/WritePage.astro')).toMatch(/app-write-actions > button\[aria-disabled='true'\]\s*\{[^}]*opacity/);
    });
    it('does not break the words of the tools mid-word, neither at the bottom nor in the left rail', () => {
      expect(frame).toMatch(/\n {2}\.app-action\s*\{[^}]*hyphens:\s*none/);
      expect(frame).not.toMatch(/\.app-action[^{},]*\{[^}]*(?:hyphens:\s*auto|overflow-wrap:\s*(?:anywhere|break-word))/);
    });
  });
});

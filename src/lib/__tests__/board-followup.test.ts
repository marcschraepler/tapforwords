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
  const tile = (k: string) => q(`[data-sh-kacheln] > li[data-sh-id="${k}"]`);
  const edit = (k: string) => {
    q('[data-sh-gross-bearbeiten]').dataset.shKennung = k;
    click('[data-sh-gross-bearbeiten]');
  };
  const fadeOut = (...uids: string[]) =>
    localStorage.setItem(STORAGE_KEYS.ORDER, JSON.stringify({ tafel: { r: [...DEFAULT_START_IDS], aus: uids } }));
  const before = (a: Node, b: Node) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  const send = (sentence: string) => {
    q<HTMLTextAreaElement>('#sh-neuer-satz').value = sentence;
    q<HTMLFormElement>('[data-sh-neu]').requestSubmit();
  };
  const start = (hash = '', sentences: string[] = []) => {
    history.replaceState(null, '', hash || '/');
    if (sentences.length) localStorage.setItem(STORAGE_KEYS.SENTENCES, JSON.stringify(sentences));
    const dok = new DOMParser().parseFromString(readFileSync(page, 'utf8'), 'text/html');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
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
      click('[data-sh-kachel-neu]');
      send('Ich heiße Anna.');
      expect(q('[data-sh-hinzugefuegt]').textContent).toBe('');
      expect(q('[data-sh-speicherfehler]').hidden).toBe(false);
      expect(before(q('[data-sh-speicherfehler]'), q('[data-sh-kacheln]'))).toBe(true);
      expect(tile(sentenceUid('Ich heiße Anna.'))).not.toBeNull();
    });
  });

  describe('live region “Hinzugefügt.”', () => {
    // Visibly, the highlighted tile shows what is new; a visible line above the grid made all tiles shorter.
    it('stays in the DOM, is only read aloud and takes no space from the grid', () => {
      start();
      const status = q('[data-sh-hinzugefuegt]');
      expect(status.getAttribute('role')).toBe('status');
      expect(status.textContent).toBe('');
      expect(status.classList.contains('sr-only')).toBe(true);
    });
  });

  describe('sheet “Ausgeblendete Kacheln”', () => {
    it('shows image, word and one button per row, and “Schließen” is in the header', () => {
      fadeOut('durst');
      start('#ausgeblendete-kacheln');
      const line = q('[data-sh-ausgeblendete-liste] li');
      expect(line.querySelector('svg.sh-bild, img')).not.toBeNull();
      expect(line.querySelector('.sh-ausgeblendet-wort')!.textContent).toBe('Durst');
      expect(line.querySelector('button.sh-knopf')!.textContent).toBe(t.show);
      const sheet = q('dialog[data-sh-ausgeblendete-blatt]');
      expect(sheet.querySelector('.sh-blatt-kopf [data-sh-ausgeblendete-zu]')).not.toBeNull();
      expect(sheet.querySelector('.sh-blatt-fuss')).toBeNull();
    });

    it('styles the script-generated rows globally', () => {
      expect(source('src/components/app/CustomTileManager.astro')).toMatch(/\.sh-ausgeblendete-liste\s*:global\(li\)/);
    });
  });

  describe('header and footer of the editor sheet', () => {
    it('has “Schließen” as text in the header and only “Speichern” in the footer, in the wireframe order', () => {
      start();
      edit('durst');
      const sheet = q('dialog[data-sh-blatt]');
      const to = sheet.querySelector<HTMLElement>('.sh-blatt-kopf [data-sh-blatt-zu]')!;
      expect(to.textContent!.trim()).toBe(f.myPage.close);
      // The exit is top left everywhere: “Zurück” on pages, “Schließen” in sheets.
      for (const head of root.querySelectorAll('.sh-blatt-kopf')) expect(head.firstElementChild!.matches('button.sh-zurueck')).toBe(true);
      const footer = sheet.querySelector('.sh-blatt-fuss')!;
      expect([...footer.querySelectorAll('button')].map((b) => b.type)).toEqual(['submit']);
      const follow = ['#sh-neuer-satz', '#sh-wort', '[data-sh-bild-aendern]', '[data-sh-ausblenden]', '[data-sh-anhoeren]', '.sh-blatt-fuss button[type="submit"]'].map((s) => q(s));
      for (let i = 1; i < follow.length; i++) expect(before(follow[i - 1], follow[i]), `${i}`).toBe(true);
    });

    it('puts “Kachel löschen” for own items before “Speichern”', () => {
      start('', ['Eins.']);
      edit(sentenceUid('Eins.'));
      expect(before(q('[data-sh-kachel-loeschen]'), q('[data-sh-blatt] [data-sh-anhoeren]'))).toBe(true);
      expect(before(q('[data-sh-blatt] [data-sh-anhoeren]'), q('.sh-blatt-fuss button[type="submit"]'))).toBe(true);
    });

    it('makes title and both labels equally bold', () => {
      const css = source('src/components/app/CustomTileManager.astro');
      expect(source('src/components/AppLayout.astro')).toMatch(/\.sh-blatt-kopf h2\s*\{[^}]*font-weight:\s*700/);
      expect(css).toMatch(/\.sh-blatt form > label, \.sh-kachelfelder > label\s*\{[^}]*font-weight:\s*700/);
    });
  });

  describe('image choice', () => {
    it('shows no symbols in the sheet; the choice leads back via own views and sets focus on “Bild ändern”', () => {
      start();
      click('[data-sh-kachel-neu]');
      expect(q('[data-sh-bildwahl]').hidden).toBe(true);
      expect(q('[data-sh-neu]').contains(q('[data-sh-symbol]'))).toBe(false);
      q<HTMLTextAreaElement>('#sh-neuer-satz').value = 'Mein Text';
      click('[data-sh-bild-hinzu]');
      expect(q('[data-sh-neu]').hidden).toBe(true);
      expect(q('[data-sh-bildquellen]').hidden).toBe(false);
      expect(q('[data-sh-blatt-titel]').textContent).toBe(f.myPage.imageAdd);
      expect(document.activeElement).toBe(q('[data-sh-foto-neu]'));
      click('[data-sh-symbol-wahl]');
      expect(q('[data-sh-bildwahl]').hidden).toBe(false);
      const visible = [...root.querySelectorAll<HTMLElement>('[data-sh-symbol]')].filter((k) => !k.hidden);
      expect(visible).toHaveLength(12);
      click('[data-sh-mehr-bilder]');
      expect(document.activeElement).toBe([...root.querySelectorAll<HTMLElement>('[data-sh-symbol]')][12]);
      click('[data-sh-blatt-zu]');
      expect(q('[data-sh-bildquellen]').hidden).toBe(false);
      click('[data-sh-symbol-wahl]');
      visible[0].click();
      expect(q('[data-sh-neu]').hidden).toBe(false);
      expect(q<HTMLTextAreaElement>('#sh-neuer-satz').value).toBe('Mein Text');
      expect(q('[data-sh-bild-vorschau]').hidden).toBe(false);
      expect(document.activeElement).toBe(q('[data-sh-bild-aendern]'));
    });

    it('goes to the symbols without an intermediate step for bundled tiles', () => {
      start();
      edit('durst');
      click('[data-sh-bild-aendern]');
      expect(q('[data-sh-bildwahl]').hidden).toBe(false);
      expect(q('[data-sh-bildquellen]').hidden).toBe(true);
      click('[data-sh-blatt-zu]');
      expect(q('[data-sh-neu]').hidden).toBe(false);
      expect(document.activeElement).toBe(q('[data-sh-bild-aendern]'));
    });
  });

  describe('focus after changes', () => {
    it('moves to the tile in the same place after “Ausblenden”', async () => {
      start();
      edit('durst');
      click('[data-sh-ausblenden]');
      await wait();
      expect(document.activeElement).toBe(tile('schmerzen').querySelector('.sh-kachel'));
    });

    it('moves to the previous tile after “Ausblenden” of the last tile', async () => {
      start();
      edit('mit-mir-reden');
      click('[data-sh-ausblenden]');
      await wait();
      expect(document.activeElement).toBe(tile('mitreden').querySelector('.sh-kachel'));
    });

    it('moves to the gear after “Ausblenden” of the only tile', async () => {
      localStorage.setItem(STORAGE_KEYS.ORDER, JSON.stringify({ tafel: { r: [...DEFAULT_START_IDS], aus: DEFAULT_START_IDS.filter((k) => k !== 'hilfe') } }));
      start();
      // Otherwise paging first shows the distribution of tiles, which does not run here.
      q('.sh-blaettern').hidden = false;
      edit('hilfe');
      click('[data-sh-ausblenden]');
      await wait();
      expect(document.activeElement).toBe(q('[data-sh-einstellungen-link]'));
    });

    it('moves to the tile in the same place after deleting', async () => {
      start('', ['Eins.', 'Zwei.']);
      const k = sentenceUid('Eins.');
      edit(k);
      click('[data-sh-kachel-loeschen]');
      click('[data-sh-alarm-ja]');
      await wait();
      expect(document.activeElement).toBe(tile(sentenceUid('Zwei.')).querySelector('.sh-kachel'));
    });

    it('moves to the next row after “Einblenden”, and to the restored tile when the list is empty', async () => {
      fadeOut('durst', 'schmerzen');
      start('#ausgeblendete-kacheln');
      const sheet = q<HTMLDialogElement>('dialog[data-sh-ausgeblendete-blatt]');
      const buttons = () => [...root.querySelectorAll<HTMLElement>('[data-sh-einblenden]')];
      expect(buttons()).toHaveLength(2);
      buttons()[0].click();
      expect(document.activeElement).toBe(buttons()[0]);
      const last = buttons()[0].dataset.shEinblenden!;
      buttons()[0].click();
      expect(sheet.hasAttribute('open')).toBe(false);
      sheet.dispatchEvent(new Event('close'));
      expect(document.activeElement).toBe(tile(last).querySelector('.sh-kachel'));
    });
  });

  describe('header and bar of the board', () => {
    it('shows name, gear and subtitle at the top and only write and draw at the bottom', () => {
      start();
      expect(q('.sh-leiste').querySelectorAll('a, button:not([hidden])')).toHaveLength(1);
      expect(q('.sh-leiste .sh-titel').textContent!.trim()).toBe(f.name);
      expect(q('.sh-leiste + .sh-unterzeile').textContent).toBe(f.boardPage.subtitle);
      const bar = [...q('[data-sh-aktionen]').children].map((e) => e.textContent!.trim());
      expect(bar).toEqual([DRAW_TEXTS.de.schreiben, DRAW_TEXTS.de.zeichnen]);
      const gear = q('.sh-leiste [data-sh-einstellungen-link]');
      expect(gear.getAttribute('href')).toBe(f.pfade.hilfe);
      expect(gear.getAttribute('aria-label')).toBe(f.tabs.hilfe);
    });
  });

  describe('design (style source code)', () => {
    const frame = source('src/components/AppLayout.astro');
    it('makes “Speichern” visible in the disabled state in write', () => {
      expect(source('src/components/app/WritePage.astro')).toMatch(/sh-schreib-aktionen > button\[aria-disabled='true'\]\s*\{[^}]*opacity/);
    });
    it('does not break “Schreiben” and “Zeichnen” mid-word in the left rail', () => {
      expect(frame).toMatch(/orientation: landscape[\s\S]*\.sh-aktion\s*\{[^}]*hyphens:\s*none/);
    });
  });
});

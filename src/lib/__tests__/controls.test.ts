// @vitest-environment jsdom
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { saveNewSentence } from '../client/custom-save';
import { homePage } from '../client/home';
import { writePage } from '../client/write';
import { tileGrid } from '../client/tiles';
import { comeBack } from '../client/return';
import { STORAGE_KEYS } from '../constants';
import { DEFAULT_START_IDS } from '../library';
import { sentenceUid } from '../order';
import { gender, chooseVoice } from '../voice';
import { appContent, LANGUAGES } from '../app';
import { boardsPrintPath } from '../board-templates';

// The Turnstile script never loads in jsdom; the check itself is tested by contact-bot-protection.test.ts.
vi.mock('../client/turnstile', () => ({ botProtection: () => async () => {} }));

/**
 * Custom sentences on Start (Marc, 08.12.2026) in the DOM (not just data structures): add, change,
 * delete and undo, storage errors, import message, sharing with selection.
 * The markup comes from the build so that the real pages are tested.
 */
const page = resolve(process.cwd(), 'dist/de/index.html');

describe('Sprechhilfe: hooks of script and page', () => {
  it('finds every data-app hook of the scripts in pages or frames', () => {
    const read = (folder: string) =>
      readdirSync(resolve(process.cwd(), folder))
        .filter((d) => d.endsWith('.ts') || d.endsWith('.astro'))
        .map((d) => readFileSync(resolve(process.cwd(), folder, d), 'utf8'))
        .join('\n');
    const client = read('src/lib/client');
    const pages = read('src/components/app') + read('src/components/app/content') + readFileSync(resolve(process.cwd(), 'src/components/AppLayout.astro'), 'utf8');
    const hook = new Set([...client.matchAll(/\[(data-app-[\w-]+)\]/g)].map((m) => m[1]));
    expect(hook.size).toBeGreaterThan(20);
    // created dynamically in the script
    const dynamic = new Set(['data-app-announcement', 'data-app-photo', 'data-app-unhide', 'data-app-word-suggestion', 'data-app-remove', 'data-app-add', 'data-app-handle', 'data-app-row', 'data-app-switch', 'data-app-pagenumber', 'data-app-order-step', 'data-app-sort-box', 'data-app-sort-reset', 'data-app-step', 'data-app-eye', 'data-app-sort-buttons', 'data-app-sort-status']);
    for (const h of hook) if (!dynamic.has(h)) expect(pages, h).toContain(h);
  });
});

describe.skipIf(!existsSync(page))('Sprechhilfe: board in the DOM', () => {
  let root: HTMLElement;
  let abort: AbortController;
  let large: Mock<(sentence: string, from: HTMLElement, image?: string) => void>;
  const f = appContent('de');
  const list = () => [...document.querySelectorAll('[data-app-custom] li')].map((b) => b.textContent);
  const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEYS.SENTENCES) ?? '[]');
  const order = () => JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDER) ?? '{}');
  const click = (selektor: string) => root.querySelector<HTMLElement>(selektor)!.click();
  const send = (sentence: string, word = '', image = '') => {
    root.querySelector<HTMLInputElement>('#app-new-sentence')!.value = sentence;
    root.querySelector<HTMLInputElement>('#app-word')!.value = word;
    const remove = root.querySelector<HTMLElement>('[data-app-image-remove]')!;
    if (image) click(`[data-app-symbol="${image}"]`);
    else if (!remove.hidden && !remove.closest('[hidden]')) remove.click();
    root.querySelector<HTMLFormElement>('[data-app-new]')!.requestSubmit();
  };
  const tap = (sentence: string, word?: string, image?: string) => {
    click('[data-app-tile-new]');
    send(sentence, word, image);
  };
  const tile = (uid: string) => root.querySelector<HTMLElement>(`[data-app-tiles] > li[data-app-id="${uid}"]`)!;
  /** “Bearbeiten” in the large display; there the ID is otherwise entered by showLarge, which is replaced here. */
  const edit = (uid: string) => {
    const button = root.querySelector<HTMLElement>('[data-app-large-edit]')!;
    button.dataset.appUid = uid;
    button.click();
  };
  const all = () => [...root.querySelectorAll<HTMLElement>('[data-app-start] [data-app-tiles] > li')];
  const visible = () => all().filter((li) => !li.hasAttribute('data-app-hidden')).map((li) => li.dataset.appId);

  const start = (sentences: string[] = [], hash = '') => {
    history.replaceState(null, '', hash || '/');
    if (sentences.length) localStorage.setItem(STORAGE_KEYS.SENTENCES, JSON.stringify(sentences));
    const dok = new DOMParser().parseFromString(readFileSync(page, 'utf8'), 'text/html');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-app-root]')!, true);
    document.body.append(root);
    abort = new AbortController();
    large = vi.fn();
    homePage(root, abort.signal, large);
  };

  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
  afterEach(() => {
    abort.abort();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    history.replaceState(null, '', '/');
  });

  describe('two open tabs', () => {
    const foreign = () => saveNewSentence('Handtuch', stored());

    it('does not overwrite a word from another tab when adding', () => {
      start(['Brille']);
      foreign();
      tap('Apfel');
      expect(stored()).toEqual(['Brille', 'Handtuch', 'Apfel']);
      expect(list()).toEqual(['Brille', 'Handtuch', 'Apfel']);
    });

    it('does not overwrite a word from another tab when deleting', async () => {
      start(['Brille']);
      foreign();
      tap('Apfel');
      await vi.waitFor(() => expect(stored()).toEqual(['Brille', 'Handtuch', 'Apfel']));
      saveNewSentence('Seife', stored());
      edit(sentenceUid('Brille'));
      click('[data-app-tile-delete]');
      click('[data-app-alarm-yes]');
      await vi.waitFor(() => expect(stored()).toEqual(['Handtuch', 'Apfel', 'Seife']));
    });

    it('shows words from elsewhere immediately and on returning to the tab', () => {
      start();
      foreign();
      window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEYS.SENTENCES }));
      expect(list()).toEqual(['Handtuch']);
      saveNewSentence('Seife', stored());
      document.dispatchEvent(new Event('visibilitychange'));
      expect(list()).toEqual(['Handtuch', 'Seife']);
    });

    it('keeps tiles of the session when the browser refuses to save', () => {
      start();
      const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('voll', 'QuotaExceededError'); });
      tap('Apfel');
      setItem.mockRestore();
      foreign();
      document.dispatchEvent(new Event('visibilitychange'));
      expect(list()).toEqual(['Apfel']);
      expect(tile(sentenceUid('Apfel'))).not.toBeNull();
    });
  });

  it('shows bundled tiles in the order of the plan, saved sentences without a board in the place shown so far, without changing sentences', () => {
    start(['Ich heiße Anna.', 'Ich trinke nur Tee.']);
    const ids = visible();
    expect(ids).toEqual([...DEFAULT_START_IDS.slice(0, 6), sentenceUid('Ich heiße Anna.'), sentenceUid('Ich trinke nur Tee.'), ...DEFAULT_START_IDS.slice(6)]);
    expect(all()[0].querySelector<HTMLElement>('.app-tile')!.dataset.sentence).toBe(f.library.byId.get('hilfe')!.text);
    expect(stored()).toEqual(['Ich heiße Anna.', 'Ich trinke nur Tee.']);
    expect(STORAGE_KEYS.SENTENCES).toBe('navigator-sprechhilfe-saetze');
  });

  it('leads the former address #bearbeiten to the normal board', () => {
    start([], '#bearbeiten');
    expect(location.hash).toBe('');
    expect(root.querySelector('dialog[open]')).toBeNull();
    tile('durst').querySelector<HTMLElement>('.app-tile')!.click();
    expect(root.querySelector('dialog[data-app-sheet]')!.hasAttribute('open')).toBe(false);
  });

  it('opens the add sheet for #aussagen-hinzufuegen and takes the address back', () => {
    start([], '#aussagen-hinzufuegen');
    expect(root.querySelector('dialog[data-app-sheet]')!.hasAttribute('open')).toBe(true);
    expect(location.hash).toBe('');
  });

  it('opens the sheet with the sentence of the tile from the large display', () => {
    start();
    edit('durst');
    expect(root.querySelector('dialog[data-app-sheet]')!.hasAttribute('open')).toBe(true);
    expect(root.querySelector<HTMLInputElement>('#app-new-sentence')!.value).toBe(f.library.byId.get('durst')!.text);
    expect(root.querySelector<HTMLElement>('[data-app-hide]')!.hidden).toBe(false);
  });

  it('adds, highlights the new tile, announces it and rejects duplicates', () => {
    start();
    tap('Ich trinke nur Tee.');
    expect(list()).toEqual(['Ich trinke nur Tee.']);
    expect(stored()).toEqual(['Ich trinke nur Tee.']);
    const id = sentenceUid('Ich trinke nur Tee.');
    expect(tile(id).classList.contains('app-new-there')).toBe(true);
    expect(document.activeElement).toBe(tile(id).querySelector('.app-tile'));
    const status = root.querySelector<HTMLElement>('[data-app-added]')!;
    expect(status.textContent).toBe(f.myPage.added);
    expect(status.getAttribute('role')).toBe('status');
    expect(root.querySelector('dialog[data-app-sheet]')!.hasAttribute('open')).toBe(false);
    expect(order().tafel.r.at(-1)).toBe(id);
    root.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    expect(status.textContent).toBe('');
    expect(tile(id).classList.contains('app-new-there')).toBe(false);
    tap('Ich trinke nur Tee.');
    expect(root.querySelector<HTMLElement>('[data-app-error]')!.hidden).toBe(false);
    expect(list()).toHaveLength(1);
  });

  it('always shows “Anhören”, disables it without text without message or focus change and enables it with text', () => {
    start();
    click('[data-app-tile-new]');
    const listen = root.querySelector<HTMLElement>('[data-app-listen]')!;
    const field = root.querySelector<HTMLTextAreaElement>('#app-new-sentence')!;
    expect(listen.hidden).toBe(false);
    expect(listen.getAttribute('aria-disabled')).toBe('true');
    // No autofocus: the keyboard would otherwise cover the picture selection.
    expect(document.activeElement).toBe(root.querySelector('[data-app-sheet-title]'));
    const before = document.activeElement;
    listen.click();
    expect(root.querySelector<HTMLElement>('[data-app-error]')!.hidden).toBe(true);
    expect(document.activeElement).toBe(before);
    field.value = 'Hallo';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    expect(listen.getAttribute('aria-disabled')).toBe('false');
    field.value = '  ';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    expect(listen.getAttribute('aria-disabled')).toBe('true');
  });

  it('disables “Speichern” without text and photo and then creates nothing, not even via Enter', () => {
    start();
    click('[data-app-tile-new]');
    const save = root.querySelector<HTMLElement>('[data-app-save]')!;
    expect(save.getAttribute('aria-disabled')).toBe('true');
    root.querySelector<HTMLFormElement>('[data-app-new]')!.requestSubmit();
    expect(root.querySelector<HTMLElement>('[data-app-error]')!.hidden).toBe(true);
    expect(root.querySelector('dialog[data-app-sheet]')!.hasAttribute('open')).toBe(true);
    expect(stored()).toEqual([]);
  });

  it('fills in the sentence of the symbol when the field is empty, leaves typed text in place and shows the picture immediately', () => {
    start();
    click('[data-app-tile-new]');
    click('[data-app-image-add]');
    click('[data-app-symbol="durst"]');
    const field = root.querySelector<HTMLTextAreaElement>('#app-new-sentence')!;
    expect(field.value).toBe('Ich habe Durst.');
    // Untouched, the sentence follows the next symbol.
    click('[data-app-image-change]');
    click('[data-app-symbol-choice]');
    click('[data-app-symbol="muede"]');
    expect(field.value).toBe('Ich bin müde.');
    expect(root.querySelector<HTMLElement>('[data-app-image-preview]')!.hidden).toBe(false);
    expect(root.querySelector<HTMLElement>('[data-app-image-add]')!.hidden).toBe(true);
    expect(root.querySelector<HTMLElement>('[data-app-save]')!.getAttribute('aria-disabled')).toBe('false');
    field.value = 'Ich brauche Wasser.';
    click('[data-app-image-change]');
    click('[data-app-symbol-choice]');
    click('[data-app-symbol="durst"]');
    expect(field.value).toBe('Ich brauche Wasser.');
    click('[data-app-image-remove]');
    expect(root.querySelector<HTMLElement>('[data-app-image-preview]')!.hidden).toBe(true);
    expect(document.activeElement).toBe(root.querySelector('[data-app-image-add]'));
    root.querySelector<HTMLFormElement>('[data-app-new]')!.requestSubmit();
    expect(tile(sentenceUid('Ich brauche Wasser.')).querySelector('.app-image')).toBeNull();
  });

  it('removes the picture of a bundled tile', () => {
    start();
    edit('durst');
    click('[data-app-image-remove]');
    root.querySelector<HTMLFormElement>('[data-app-new]')!.requestSubmit();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.TILES) ?? '{}').durst).toEqual({ b: '' });
  });

  it('assigns the word itself when adding with a picture and shows the picture selection without a word field', () => {
    start();
    click('[data-app-tile-new]');
    expect(root.querySelector<HTMLElement>('[data-app-tilefields]')!.hidden).toBe(true);
    send('Ich habe Durst.', '', 'durst');
    const li = tile(sentenceUid('Ich habe Durst.'));
    expect(li.querySelector('image')!.getAttribute('href')).toContain('durst');
    expect(li.querySelector('.app-word')!.textContent).toBeTruthy();
  });

  it('deletes only after confirmation in the sheet and undoes the deletion in the same place, with word and picture', () => {
    start(['Eins.']);
    tap('Zwei.', 'Zwo', 'durst');
    tap('Drei.');
    const row = visible();
    edit(sentenceUid('Zwei.'));
    click('[data-app-tile-delete]');
    expect(root.querySelector('[data-app-alarm]')!.hasAttribute('open')).toBe(true);
    expect(stored()).toEqual(['Eins.', 'Zwei.', 'Drei.']);
    click('[data-app-alarm-stay]');
    expect(root.querySelector('[data-app-alarm]')!.hasAttribute('open')).toBe(false);
    click('[data-app-tile-delete]');
    click('[data-app-alarm-yes]');
    expect(list()).toEqual(['Eins.', 'Drei.']);
    expect(root.querySelector('[data-app-return-text]')!.textContent).toContain('Zwei.');
    click('[data-app-return-button]');
    expect(stored()).toEqual(['Eins.', 'Zwei.', 'Drei.']);
    expect(visible()).toEqual(row);
    const two = tile(sentenceUid('Zwei.'));
    expect(two.querySelector('.app-word')!.textContent).toBe('Zwo');
    expect(two.querySelector('image')!.getAttribute('href')).toContain('durst');
  });

  it('hides a bundled tile and undoes it', () => {
    start();
    edit('schmerzen');
    expect(root.querySelector<HTMLElement>('[data-app-tile-delete]')!.hidden).toBe(true);
    click('[data-app-hide]');
    expect(tile('schmerzen').hasAttribute('data-app-hidden')).toBe(true);
    expect(order().tafel.aus).toContain('schmerzen');
    expect(root.querySelector('[data-app-return-text]')!.textContent).toContain('Ausgeblendet');
    click('[data-app-return-button]');
    expect(tile('schmerzen').hasAttribute('data-app-hidden')).toBe(false);
  });

  it('brings back hidden tiles via #ausgeblendete-kacheln', () => {
    localStorage.setItem(STORAGE_KEYS.ORDER, JSON.stringify({ tafel: { r: [...DEFAULT_START_IDS], aus: ['schmerzen'] } }));
    start([], '#ausgeblendete-kacheln');
    expect(location.hash).toBe('');
    expect(root.querySelector('dialog[data-app-hidden-sheet]')!.hasAttribute('open')).toBe(true);
    const show = root.querySelector<HTMLElement>('[data-app-hidden-list] [data-app-unhide]')!;
    expect(show.dataset.appUnhide).toBe('schmerzen');
    show.click();
    expect(tile('schmerzen').hasAttribute('data-app-hidden')).toBe(false);
    expect(order().tafel.aus).not.toContain('schmerzen');
  });

  it('does not open an empty sheet without hidden tiles', () => {
    start([], '#ausgeblendete-kacheln');
    expect(root.querySelector('dialog[open]')).toBeNull();
  });

  it('keeps the position of a changed tile when saving', () => {
    start(['Eins.', 'Zwei.', 'Drei.']);
    const before = visible();
    edit(sentenceUid('Zwei.'));
    root.querySelector<HTMLInputElement>('#app-new-sentence')!.value = 'Zwei geändert.';
    root.querySelector<HTMLFormElement>('[data-app-new]')!.requestSubmit();
    expect(visible()).toEqual(before.map((k) => (k === sentenceUid('Zwei.') ? sentenceUid('Zwei geändert.') : k)));
    expect(stored()).toEqual(['Eins.', 'Zwei geändert.', 'Drei.']);
  });

  it('opens the sheet even when the tile grid is already paging', () => {
    start();
    tileGrid(root, abort.signal);
    click('[data-app-tile-new]');
    expect(root.querySelector('dialog[data-app-sheet]')!.hasAttribute('open')).toBe(true);
  });

  it('asks before discarding and keeps the text when you continue writing', () => {
    start();
    const sentence = root.querySelector<HTMLInputElement>('#app-new-sentence')!;
    click('[data-app-tile-new]');
    sentence.value = 'Ich möchte eine Pause.';
    click('[data-app-sheet-close]');
    expect(root.querySelector('[data-app-alarm]')!.hasAttribute('open')).toBe(true);
    click('[data-app-alarm-stay]');
    expect(sentence.value).toBe('Ich möchte eine Pause.');
    root.querySelector<HTMLFormElement>('[data-app-new]')!.requestSubmit();
    expect(list()).toEqual(['Ich möchte eine Pause.']);
  });

  it('leaves “start” and “phrases” in storage unchanged and only reads “tafel”', () => {
    const alt = { start: { r: ['durst', 'hilfe'], aus: ['toilette'] }, phrases: { r: ['langsamer'], aus: [] } };
    localStorage.setItem(STORAGE_KEYS.ORDER, JSON.stringify(alt));
    start();
    tap('Neu.');
    const o = order();
    expect(o.start).toEqual(alt.start);
    expect(o.phrases).toEqual(alt.phrases);
    expect(o.tafel).toBeDefined();
  });

  it('simplifies the settings overview and removes “Kacheln oder Liste” from “Startseite anpassen”', () => {
    const helpDok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${f.pfade.hilfe}index.html`), 'utf8'), 'text/html');
    const routes = [...helpDok.querySelectorAll<HTMLAnchorElement>('[data-app-settings] a.app-path-link')].map((a) => a.getAttribute('href'));
    expect(routes).toEqual([f.pfade.karteVerwalten, `${f.pfade.tafel}#kacheln-anordnen`, f.pfade.themen, f.pfade.ton, f.pfade.sprache, f.pfade.darstellung, f.pfade.sicherung, boardsPrintPath('de'), f.pfade.anleitung, f.pfade.info]);
  });

  it('orders the board as header with card, tiles with paging, dock with answers and tools; answers only on the board', () => {
    const startHtml = readFileSync(resolve(process.cwd(), `dist${f.pfade.tafel}index.html`), 'utf8');
    const startDok = new DOMParser().parseFromString(startHtml, 'text/html');
    // Reading and focus order are the visible order.
    const zones = ['.app-bar .app-title', '.app-bar .app-idcard-banner', '.app-bar [data-app-boards-link]', '.app-content [data-app-tiles]', '.app-content [data-app-paging]', '.app-dock .app-yn', '.app-dock [data-app-write-link]', '.app-dock [data-app-draw-link]', '.app-dock [data-app-read-link]', '.app-dock [data-app-settings-link]'].map((s) => startDok.querySelector(s)!);
    for (const [i, zone] of zones.entries()) {
      expect(zone, String(i)).not.toBeNull();
      if (i) expect(Boolean(zones[i - 1]!.compareDocumentPosition(zone) & Node.DOCUMENT_POSITION_FOLLOWING), String(i)).toBe(true);
    }
    // Writing, drawing, reading and the settings are ways out of the board, not tabs: no entry for the board itself and no selected state.
    const tools = startDok.querySelector('[data-app-actions]')!;
    expect(tools.querySelectorAll('a, button')).toHaveLength(4);
    expect(tools.querySelector('[aria-current], [role="tab"], [aria-selected]')).toBeNull();

    const frameCss = readFileSync(resolve(process.cwd(), 'src/components/AppLayout.astro'), 'utf8');
    expect(frameCss).not.toContain('.app-yes { background:');
    expect(frameCss).not.toContain('.app-no { background:');

    for (const path of [f.pfade.hilfe, f.pfade.schreiben, f.pfade.forschung, f.pfade.ton, f.pfade.karte]) {
      const dok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${path}index.html`), 'utf8'), 'text/html');
      expect(dok.querySelector('.app-yn'), path).toBeNull();
    }
  });

  it('reports when the browser refuses to save, and keeps working', () => {
    start();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('voll', 'QuotaExceededError');
    });
    tap('Ich heiße Anna.');
    expect(root.querySelector<HTMLElement>('[data-app-saveerror]')!.hidden).toBe(false);
    expect(list()).toEqual(['Ich heiße Anna.']);
  });
});

describe.skipIf(!existsSync(resolve(process.cwd(), 'dist/de/write/index.html')))('Sprechhilfe: writing in the DOM', () => {
  const abcPage = resolve(process.cwd(), 'dist/de/write/index.html');
  let root: HTMLElement;
  let abort: AbortController;
  let shown: string[] = [];

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    shown = [];
    const html = readFileSync(abcPage, 'utf8');
    const dok = new DOMParser().parseFromString(html, 'text/html');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-app-root]')!, true);
    document.body.append(root);
    abort = new AbortController();
    writePage(root, abort.signal, (sentence) => shown.push(sentence));
  });

  afterEach(() => {
    abort.abort();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    history.replaceState(null, '', location.pathname);
  });

  it('shows writing directly, without list, entry tiles and aphasia card', () => {
    const f = appContent('de');
    expect(root.querySelector<HTMLElement>('[data-app-board="schreiben"]')!.hidden).toBe(false);
    for (const route of ['[data-app-entry]', '[data-app-library-view]', '[data-app-library-list]', '[data-app-card]', '.app-write-entry', '.app-sentences-edit', '.app-tab']) {
      expect(root.querySelector(route), route).toBeNull();
    }
    expect(root.querySelector('.app-title:not(.app-managed-title)')!.textContent).toBe(f.writePage.messageWrite);
    expect(root.querySelector('a.app-back')!.getAttribute('href')).toBe(f.pfade.tafel);
    for (const route of ['[data-app-write-save]', '[data-app-write-share]']) expect(root.querySelector(route), route).toBeNull();
    const label = root.querySelector<HTMLLabelElement>('label[for="app-writefield"]')!;
    expect(label.textContent).toBe(f.writePage.nachricht);
    expect(label.classList.contains('sr-only')).toBe(true);
    expect([...root.querySelectorAll('.app-write-actions > button')].map((b) => b.textContent!.trim())).toEqual([f.writePage.wortFinden.titel, f.writePage.leeren]);
  });

  it('toggles the large ABC and 123 keys within writing and keeps the text', () => {
    const field = root.querySelector<HTMLTextAreaElement>('[data-app-field]')!;
    expect(root.querySelector<HTMLElement>('[data-app-keypad]')!.hidden).toBe(true);
    expect(root.querySelector('[data-app-clear]')!.getAttribute('aria-disabled')).toBe('true');

    field.value = 'Hallo ';
    field.dispatchEvent(new Event('input'));
    expect(root.querySelector('[data-app-clear]')!.getAttribute('aria-disabled')).toBe('false');

    root.querySelector<HTMLElement>('[data-app-keys-toggle]')!.click();
    expect(root.querySelector<HTMLElement>('[data-app-keypad]')!.hidden).toBe(false);
    root.querySelector<HTMLElement>('[data-app-key="t"]')!.click();
    root.querySelector<HTMLElement>('[data-app-key="e"]')!.click();
    root.querySelector<HTMLElement>('[data-app-key="e"]')!.click();
    expect(field.value).toBe('Hallo tee');

    root.querySelector<HTMLElement>('[data-app-keys-kind="123"]')!.click();
    expect(root.querySelector<HTMLElement>('[data-app-keys-123]')!.hidden).toBe(false);
    root.querySelector<HTMLElement>('[data-app-key="5"]')!.click();
    expect(field.value).toBe('Hallo tee5');

    root.querySelector<HTMLElement>('[data-app-sign-back]')!.click();
    expect(field.value).toBe('Hallo tee');

    root.querySelector<HTMLElement>('[data-app-show]')!.click();
    expect(shown).toEqual(['Hallo tee']);
  });

  it('keeps the started message across a page change', () => {
    const field = root.querySelector<HTMLTextAreaElement>('[data-app-field]')!;
    field.value = 'Ich möchte morgen';
    window.dispatchEvent(new Event('pagehide'));
    field.value = '';
    window.dispatchEvent(new Event('pageshow'));
    expect(field.value).toBe('Ich möchte morgen');
    sessionStorage.clear();
  });

  it('undoes an accidental clearing with one click', () => {
    const field = root.querySelector<HTMLTextAreaElement>('[data-app-field]')!;
    field.value = 'Ich brauche meine Brille.';
    field.dispatchEvent(new Event('input'));
    root.querySelector<HTMLElement>('[data-app-clear]')!.click();
    expect(field.value).toBe('');
    expect(root.querySelector<HTMLElement>('[data-app-write-return]')!.hidden).toBe(false);
    root.querySelector<HTMLElement>('[data-app-write-return-button]')!.click();
    expect(field.value).toBe('Ich brauche meine Brille.');
    expect(root.querySelector<HTMLElement>('[data-app-write-return]')!.hidden).toBe(true);
  });

  describe('restore deleted text', () => {
    const TEXT = '  Liebe Zoë,\n\n„Çedille“ & <b>ß</b> – 3 €?\n👋🏽 ';
    const el = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
    const field = () => el<HTMLTextAreaElement>('[data-app-field]');
    const back = () => el('[data-app-write-return]');
    const removal = (text = TEXT) => {
      field().value = text;
      field().dispatchEvent(new Event('input'));
      el('[data-app-clear]').click();
    };

    it('restores lines, spaces and special characters unchanged, also as a draft', () => {
      removal();
      expect(field().value).toBe('');
      el('[data-app-write-return-button]').click();
      expect(field().value).toBe(TEXT);
      expect(sessionStorage.getItem(STORAGE_KEYS.DRAFT)).toBe(TEXT);
      expect(back().hidden).toBe(true);
      expect(el('[data-app-show]').getAttribute('aria-disabled')).toBe('false');
    });

    it.each(['[data-app-clear]', '[data-app-show]', '[data-app-sign-back]', '[data-app-key=" "]'])(
      'keeps “Rückgängig” after another tap on %s',
      (button) => {
        removal();
        el(button).click();
        expect(back().hidden).toBe(false);
        expect(el('[data-app-empty]').hidden).toBe(true);
        el('[data-app-write-return-button]').click();
        expect(field().value).toBe(TEXT);
      },
    );

    it('never overwrites newly written text', () => {
      removal();
      field().value = 'Neu';
      field().dispatchEvent(new Event('input'));
      expect(back().hidden).toBe(true);
      el('[data-app-write-return-button]').click();
      expect(field().value).toBe('Neu');

      removal();
      el('[data-app-key="a"]').click();
      expect(back().hidden).toBe(true);
      el('[data-app-write-return-button]').click();
      expect(field().value).toBe('A');
    });

    it('restores the most recently deleted text after deleting twice', () => {
      removal('Eins');
      removal('Zwei');
      el('[data-app-write-return-button]').click();
      expect(field().value).toBe('Zwei');
    });

    it('does not store the deleted text anywhere', () => {
      removal('Geheimer Satz');
      window.dispatchEvent(new Event('pagehide'));
      for (const ort of [localStorage, sessionStorage]) expect(JSON.stringify({ ...ort })).not.toContain('Geheimer');
      expect(location.href + JSON.stringify(history.state)).not.toContain('Geheimer');
    });

    it('names message and button in every language', () => {
      const texts = LANGUAGES.map((s) => appContent(s).writePage);
      expect(texts.map((t) => t.cleared)).toEqual(expect.arrayContaining(['Text gelöscht', 'Text cleared']));
      expect(new Set(texts.map((t) => t.cleared)).size).toBe(LANGUAGES.length);
      for (const t of texts) expect(t.undo).toBeTruthy();
    });
  });

  describe('fixed buttons and one message', () => {
    const f = appContent('de');
    const messages = () =>
      ['[data-app-empty]', '[data-app-write-return]'].filter((sel) => !root.querySelector<HTMLElement>(sel)!.hidden).length;
    const write = (text: string) => {
      const field = root.querySelector<HTMLTextAreaElement>('[data-app-field]')!;
      field.value = text;
      field.dispatchEvent(new Event('input'));
    };

    it.each(['[data-app-show]', '[data-app-clear]'])('shows “Bitte zuerst etwas schreiben.” and nothing else for %s with an empty field', (button) => {
      const el = root.querySelector<HTMLElement>(button)!;
      expect(el.hidden).toBe(false);
      expect(el.getAttribute('aria-disabled')).toBe('true');
      el.click();
      expect(root.querySelector<HTMLElement>('[data-app-empty]')!.hidden).toBe(false);
      expect(root.querySelector('[data-app-empty]')!.textContent).toBe(f.writePage.onlyWrite);
      expect(messages()).toBe(1);
    });

    it('empties a field containing only spaces and reports that there is nothing there', () => {
      write('   ');
      root.querySelector<HTMLElement>('[data-app-clear]')!.click();
      expect(root.querySelector<HTMLTextAreaElement>('[data-app-field]')!.value).toBe('');
      expect(root.querySelector<HTMLElement>('[data-app-empty]')!.hidden).toBe(false);
      expect(root.querySelector<HTMLElement>('[data-app-write-return]')!.hidden).toBe(true);
    });

    it('always shows only one message: after deleting the hint disappears, after typing the undo row', () => {
      root.querySelector<HTMLElement>('[data-app-show]')!.click();
      expect(messages()).toBe(1);
      write('Ich brauche Hilfe.');
      root.querySelector<HTMLElement>('[data-app-clear]')!.click();
      expect(root.querySelector<HTMLElement>('[data-app-empty]')!.hidden).toBe(true);
      expect(messages()).toBe(1);
      root.querySelector<HTMLElement>('[data-app-keys-toggle]')!.click();
      root.querySelector<HTMLElement>('[data-app-key="a"]')!.click();
      expect(messages()).toBe(0);
    });
  });
});

const frPage = (name: string) => resolve(process.cwd(), `dist/fr/${name ? `${name}/` : ''}index.html`);

describe.skipIf(!existsSync(frPage('write')))('Sprechhilfe French: operation in the DOM', () => {
  let abort: AbortController;
  const load = (name: string) => {
    const dok = new DOMParser().parseFromString(readFileSync(frPage(name), 'utf8'), 'text/html');
    document.body.innerHTML = dok.querySelector('#app-texts')!.outerHTML;
    const root = document.importNode(dok.querySelector<HTMLElement>('[data-app-root]')!, true);
    document.body.append(root);
    abort = new AbortController();
    return root;
  };

  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
  afterEach(() => {
    abort.abort();
    document.body.innerHTML = '';
    Reflect.deleteProperty(navigator, 'share');
  });

  it('writes accented letters from the ABC board', () => {
    const root = load('write');
    writePage(root, abort.signal, () => {});
    root.querySelector<HTMLElement>('[data-app-keys-toggle]')!.click();
    root.querySelector<HTMLElement>('[data-app-key="é"]')!.click();
    expect(root.querySelector<HTMLTextAreaElement>('[data-app-field]')!.value.toLowerCase()).toBe('é');
  });

  it('reports in French when adding a custom sentence', () => {
    const root = load('');
    homePage(root, abort.signal, () => {});
    root.querySelector<HTMLElement>('[data-app-tile-new]')!.click();
    root.querySelector<HTMLInputElement>('#app-new-sentence')!.value = 'Bonjour.';
    root.querySelector<HTMLFormElement>('[data-app-new]')!.requestSubmit();
    expect(root.querySelector('[data-app-sheet-title]')!.textContent).not.toBe('Eigener Satz');
    expect(root.querySelector('[data-app-custom]')!.textContent).toContain('Bonjour.');
    expect(root.querySelector<HTMLElement>('[data-app-undo]')!.hidden).toBe(true);
    expect(root.querySelector('[data-app-added]')!.textContent).toBe(appContent('fr').myPage.added);
  });
});

describe.skipIf(!existsSync(page))('Sprechhilfe: language selection in the settings', () => {
  const load = (path: string) => new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${path}index.html`), 'utf8'), 'text/html');

  it.each(LANGUAGES)('offers the language selection exclusively under Einstellungen → Sprache (%s)', (language) => {
    const f = appContent(language);
    expect(load(f.pfade.tafel).querySelector('.app-bar [popovertarget="app-languagechoice"]')).toBeNull();
    expect(load(f.pfade.tafel).querySelector('.app-dock [data-app-settings-link]')!.getAttribute('href')).toBe(f.pfade.hilfe);
    const dok = load(f.pfade.sprache);
    expect(dok.querySelector(`.app-languages-list a[data-app-language="${language}"]`)!.getAttribute('aria-current')).toBe('page');
    for (const other of LANGUAGES.filter((x) => x !== language)) {
      const target = dok.querySelector(`.app-languages-list a[data-app-language="${other}"]`)!.getAttribute('href')!;
      expect(target, language).toBe(appContent(other).pfade.hilfe);
      expect(existsSync(resolve(process.cwd(), `dist${target}index.html`)), target).toBe(true);
    }
  });
});

describe.skipIf(!existsSync(resolve(process.cwd(), 'dist/index.html')))('Sprechhilfe: tile grid', () => {
  it.each(LANGUAGES)('fits every grid on one screen: short and unambiguous words, full sentence included (%s)', (language) => {
    const f = appContent(language);
    const dok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${f.pfade.tafel}index.html`), 'utf8'), 'text/html');
    const tiles = [...dok.querySelectorAll('.app-tiles li .app-tile')];
    expect(tiles).toHaveLength(111);
    const words = tiles.map((k) => (k.querySelector('.app-word') ?? k).textContent!.trim());
    for (const word of words) expect(word.length, word).toBeLessThanOrEqual(16);
    for (const k of tiles.filter((k) => k.hasAttribute('data-sentence'))) expect(k.textContent, f.pfade.tafel).toContain(k.getAttribute('data-sentence'));
  });
});

/** Male or female voice (Marc, 07.12.2026). */
describe('Sprechhilfe: gender of the voice', () => {
  const s = (name: string, voiceURI = name, lang = 'de-DE') => ({ name, voiceURI, lang, localService: true });

  it('takes the gender from the vendor information', () => {
    for (const n of ['Anna', 'Anna (Erweitert)', 'Microsoft Hedda - German (Germany)', 'Google UK English Female']) expect(gender(s(n)), n).toBe('w');
    for (const n of ['Microsoft Stefan - German (Germany)', 'Google UK English Male']) expect(gender(s(n)), n).toBe('m');
    expect(gender(s('Anna', 'com.apple.voice.compact.de-DE.Anna'))).toBe('w');
    expect(gender(s('Daniel (Premium)', 'x', 'en-GB'))).toBe('m');
    expect(gender(s('Amélie', 'x', 'fr-CA'))).toBe('w');
    expect(gender(s('Petra'))).toBe('w');
    expect(gender(s('Markus (Enhanced)'))).toBe('m');
    expect(gender(s('Aurélie (Enhanced)', 'x', 'fr-FR'))).toBe('w');
    expect(gender(s('Nicolas', 'x', 'fr-CA'))).toBe('m');
    expect(gender(s('Ava (Premium)', 'x', 'en-US'))).toBe('w');
    expect(gender(s('Oliver', 'x', 'en-GB'))).toBe('m');
  });

  it('infers nothing from an unknown first name', () => {
    for (const n of ['Gisela', 'Konrad', 'Microsoft Unbekannt - German (Germany)']) expect(gender(s(n)), n).toBeNull();
  });

  it('does not guess when Android only names the language', () => {
    expect(gender(s('Deutsch Deutschland'))).toBeNull();
    expect(gender(s('German (Germany)'))).toBeNull();
  });

  it('chooses by gender and falls back to the existing voice', () => {
    const stefan = 'Microsoft Stefan';
    const all = [s('Anna'), s(stefan)];
    expect(chooseVoice(all, 'de', null, 'm')?.name).toBe(stefan);
    expect(chooseVoice(all, 'de', 'Anna', 'm')?.name).toBe(stefan);
    expect(chooseVoice(all, 'de', stefan, 'm')?.name).toBe(stefan);
    expect(chooseVoice([s('Anna')], 'de', null, 'm')?.name).toBe('Anna');
  });
});

describe.skipIf(!existsSync(page))('Sprechhilfe: voice tiles in the build', () => {
  const load = (path: string) => new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${path}index.html`), 'utf8'), 'text/html');

  // In the build both are there; the browser hides the choice where the device can speak with one gender only (one-voice.test.ts).
  it.each(LANGUAGES)('%s: the gender tiles are always there', (language) => {
    const f = appContent(language);
    const dok = load(f.pfade.ton);
    expect([...dok.querySelectorAll('[data-app-gender]')].map((k) => k.textContent?.trim())).toEqual([f.helpPage.male, f.helpPage.weiblich]);
    expect(dok.querySelector('[data-app-gender-choice]')?.hasAttribute('hidden')).toBe(false);
    expect(dok.getElementById('app-audio')?.textContent).toContain(`"sprache":"${language}"`);
    // A tap on the voice speaks the sample; a separate button for it is dropped (Marc, 16.12.2026).
    expect(dok.querySelector('[data-app-voice-test], [data-app-load]')).toBeNull();
    expect(dok.querySelector('[data-app-voices] [data-app-test-mute]')).not.toBeNull();
    // Choosing a voice comes before downloading one.
    const parts = [...load(f.pfade.stimme).querySelectorAll('[data-app-voices-list], [data-app-load]')];
    expect(parts.map((el) => el.hasAttribute('data-app-load'))).toEqual([false, true]);
    expect(dok.querySelector('[data-app-slower][role="switch"]')).not.toBeNull();
    expect(load(f.pfade.stimme).querySelector('[data-app-speed]')).toBeNull();
  });

  /** The paging buttons sit below the tiles with an arrow and a short word; the word is their accessible name. */
  it.each(LANGUAGES)('%s: the start board has two labelled page buttons below the tiles, the number between them, spoken in full', (language) => {
    const f = appContent(language);
    const dok = load(f.pfade.tafel);
    const buttons = [...dok.querySelectorAll('[data-app-paging] button[data-app-page]')];
    expect(buttons.map((k) => k.textContent?.trim())).toEqual([f.frame.previousPage, f.frame.nextPage]);
    expect(buttons.map((k) => k.querySelector('svg')?.getAttribute('aria-hidden'))).toEqual(['true', 'true']);
    expect(dok.querySelectorAll('[data-app-paging] button')).toHaveLength(2);
    const order = [...dok.querySelectorAll('[data-app-start] [data-app-tiles], [data-app-start] [data-app-paging] > *')].map((e) => (e.matches('[data-app-tiles]') ? 'tiles' : (e.getAttribute('data-app-page') ?? 'number')));
    expect(order).toEqual(['tiles', '-1', 'number', '1']);
    const status = dok.querySelector('[data-app-paging] [role="status"]')!;
    expect(status.querySelector('[data-app-state]')!.getAttribute('aria-hidden')).toBe('true');
    expect(status.querySelector('[data-app-state-full]')!.getAttribute('data-template')).toBe(f.frame.stateFull);
    expect(dok.querySelector('.app-tiles .app-tile-card')).toBeNull();
    expect(dok.querySelector('.app-idcard-banner span')?.textContent).toBe(f.boardPage.cardShort);
    expect(dok.querySelector('.app-idcard-banner .app-idcard-banner-below')).toBeNull();
  });
});

describe('Sprechhilfe: paging', () => {
  it('keeps hidden tiles hidden even against stronger page rules', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/components/AppLayout.astro'), 'utf8');
    expect(css).toContain('.app-tiles li[data-app-off] { display: none !important; }');
  });
});

describe.skipIf(!existsSync(page))('Sprechhilfe: choosing voice and sound in the DOM', () => {
  const f = appContent('de');
  const voices = ['Anna', 'Microsoft Stefan'].map((name) => ({ name, voiceURI: name, lang: 'de-DE', localService: true }));
  let abort: AbortController;
  const spoken: string[] = [];

  const load = (path: string) => {
    const dok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${path}index.html`), 'utf8'), 'text/html');
    document.body.replaceChildren(...[...dok.body.children].map((k) => document.importNode(k, true)));
    return document.querySelector<HTMLElement>('[data-app-root]')!;
  };
  const place = (list: typeof voices) => {
    vi.stubGlobal('speechSynthesis', { getVoices: () => list, addEventListener: () => undefined, speak: (a: { voice: { name: string } }) => spoken.push(a.voice.name), cancel: () => undefined, resume: () => undefined });
    vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} });
    vi.stubGlobal('CSS', { escape: (x: string) => x });
  };

  beforeEach(() => {
    localStorage.clear();
    spoken.length = 0;
    abort = new AbortController();
  });
  afterEach(async () => {
    (await import('../client/speak')).stop();
    abort.abort();
    vi.unstubAllGlobals();
    vi.useRealTimers();
    document.body.replaceChildren();
  });

  it('says only after three seconds without voices that there is none', async () => {
    const { initVoice, voicesState } = await import('../client/speak');
    vi.useFakeTimers();
    place([]);
    load(f.pfade.ton);
    document.getElementById('app-audio')?.remove();
    initVoice(abort.signal, () => undefined);
    vi.advanceTimersByTime(2900);
    expect(voicesState()).toBe('laedt');
    vi.advanceTimersByTime(200);
    expect(voicesState()).toBe('keine');
  });

  it('switches the voice with one tap, speaks the sample and names the device voice', async () => {
    const { initVoice } = await import('../client/speak');
    const { voicesChoice } = await import('../client/mine');
    place(voices);
    const root = load(f.pfade.ton);
    initVoice(abort.signal, () => undefined);
    voicesChoice(root, abort.signal)();
    const line = (kind: string) => root.querySelector<HTMLElement>(`[data-app-gender="${kind}"]`)!;
    const name = () => root.querySelector('[data-app-active-voice]')!.textContent;
    expect(line('w').getAttribute('aria-checked')).toBe('true');
    expect(name()).toBe('Anna');
    line('m').click();
    expect(spoken).toEqual(['Microsoft Stefan']);
    expect(line('m').getAttribute('aria-checked')).toBe('true');
    expect(line('w').getAttribute('aria-checked')).toBe('false');
    expect(name()).toBe('Microsoft Stefan');
  });

  it('plays the voice when listening without changing the choice', async () => {
    const { initVoice, activeVoice } = await import('../client/speak');
    const { voicesChoice } = await import('../client/mine');
    place(voices);
    const root = load(f.pfade.stimme);
    initVoice(abort.signal, () => undefined);
    voicesChoice(root, abort.signal)();
    root.querySelector<HTMLElement>('[data-app-listen="Microsoft Stefan"]')!.click();
    expect(spoken).toEqual(['Microsoft Stefan']);
    expect(activeVoice()).toBe('Anna');
    expect(localStorage.getItem(STORAGE_KEYS.VOICE)).toBeNull();
  });
});

describe.skipIf(!existsSync(page))('Sprechhilfe: feedback in the DOM', () => {
  const f = appContent('de');
  let abort: AbortController;
  const start = async () => {
    const { feedback } = await import('../client/feedback');
    const dok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${f.pfade.rueckmeldung}index.html`), 'utf8'), 'text/html');
    document.body.replaceChildren(...[...dok.body.children].map((k) => document.importNode(k, true)));
    const form = document.querySelector<HTMLFormElement>('[data-app-report]')!;
    abort = new AbortController();
    feedback(form, abort.signal);
    return form;
  };
  const choose = (form: HTMLFormElement, value: string) => form.querySelector<HTMLInputElement>(`input[value="${value}"]`)!.click();
  const send = async (form: HTMLFormElement) => {
    form.requestSubmit();
    await new Promise((done) => setTimeout(done));
  };
  afterEach(() => {
    abort.abort();
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  it('asks about the problem only for “Etwas klappt nicht”', async () => {
    const form = await start();
    const field = form.querySelector<HTMLElement>('[data-app-report-problem]')!;
    expect(field.hidden).toBe(true);
    choose(form, 'problem');
    choose(form, 'kein-ton');
    expect(field.hidden).toBe(false);
    choose(form, 'gefaellt');
    expect(field.hidden).toBe(true);
    expect(new FormData(form).get('problem')).toBeNull();
  });

  it('sends without text and distinguishes server errors from a missing connection', async () => {
    const form = await start();
    const error = () => form.querySelector('[data-app-report-error]')!.textContent;
    choose(form, 'gefaellt');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 429 }));
    await send(form);
    expect(error()).toBe(f.helpPage.report.errorServer);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    await send(form);
    expect(error()).toBe(f.helpPage.report.fehler);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
    await send(form);
    expect(form.hidden).toBe(true);
    expect(document.querySelector<HTMLElement>('[data-app-report-thanks]')!.hidden).toBe(false);
  });
});

// Marc, 08.12.2026: after a place, “Zurück” leads to the same tile page, a new visit starts at the beginning.
describe.skipIf(!existsSync(page))('Sprechhilfe: return to the tile page', () => {
  let abort: AbortController;
  const start = () => {
    const dok = new DOMParser().parseFromString(readFileSync(page, 'utf8'), 'text/html');
    document.body.innerHTML = '';
    const root = document.importNode(dok.querySelector<HTMLElement>('[data-app-root]')!, true);
    document.body.append(root);
    abort?.abort();
    abort = new AbortController();
    const again = comeBack(root, abort.signal);
    tileGrid(root, abort.signal, again.blatt);
    again.fokus();
    return root;
  };
  const state = (root: HTMLElement) => root.querySelector('[data-app-state]')!.textContent;
  const memo = () => JSON.parse(sessionStorage.getItem(STORAGE_KEYS.RETURN) ?? '{}')[location.pathname];

  beforeEach(() => sessionStorage.clear());
  afterEach(() => {
    abort.abort();
    document.body.innerHTML = '';
  });

  it('remembers the current page on leaving and restores it after “Zurück”', () => {
    let root = start();
    root.querySelector<HTMLElement>('[data-app-page="1"]')!.click();
    expect(state(root)).toBe('2 von 3');
    window.dispatchEvent(new Event('pagehide'));
    expect(memo().blatt).toBe(1);

    expect(state(start())).toBe('1 von 3');

    const everything = JSON.parse(sessionStorage.getItem(STORAGE_KEYS.RETURN)!);
    everything[location.pathname].zurueck = true;
    sessionStorage.setItem(STORAGE_KEYS.RETURN, JSON.stringify(everything));
    root = start();
    expect(state(root)).toBe('2 von 3');
    expect(memo().zurueck).toBeUndefined();
  });

  it('restores the tile page via “Zurück” after switching to “Schreiben”, not on a new visit', () => {
    const root = start();
    const action = document.createElement('a');
    action.className = 'app-action';
    action.href = '/anderer-bereich/';
    action.addEventListener('click', (e) => e.preventDefault());
    root.append(action);
    root.querySelector<HTMLElement>('[data-app-page="1"]')!.click();
    action.click();
    const everything = JSON.parse(sessionStorage.getItem(STORAGE_KEYS.RETURN)!);
    expect(everything[location.pathname].blatt).toBe(1);
    expect(everything['/anderer-bereich/']).toBeUndefined();
    const back = document.createElement('a');
    back.setAttribute('data-app-back', '');
    back.href = location.pathname;
    back.addEventListener('click', (e) => e.preventDefault());
    root.append(back);
    back.click();
    expect(state(start())).toBe('2 von 3');
    expect(memo().zurueck).toBeUndefined();
    expect(state(start())).toBe('1 von 3');
  });

  it('records the current page on leaving, not that of an earlier visit', () => {
    let root = start();
    root.querySelector<HTMLElement>('[data-app-page="1"]')!.click();
    window.dispatchEvent(new Event('pagehide'));
    expect(memo().blatt).toBe(1);
    root = start();
    expect(state(root)).toBe('1 von 3');
    window.dispatchEvent(new Event('pagehide'));
    expect(memo()).toEqual({ blatt: 0, ziel: '' });
  });
});

describe('Sprechhilfe: swiping leaves the focus where it is', () => {
  it('pages without moving the focus', () => {
    const abort = new AbortController();
    const tiles = Array.from({ length: 13 }, (_, i) => `<li data-app-id="k${i}"><button class="app-tile">${i}</button></li>`).join('');
    document.body.innerHTML = `<div id="w"><button id="anderswo">x</button><div><ul data-app-tiles>${tiles}</ul>
      <div data-app-paging><button data-app-page="-1">‹</button><button data-app-page="1">›</button></div></div></div>`;
    const root = document.getElementById('w')!;
    tileGrid(root, abort.signal);
    const grid = root.querySelector<HTMLElement>('[data-app-tiles]')!;
    const elsewhere = document.getElementById('anderswo')!;
    elsewhere.focus();
    grid.dispatchEvent(new MouseEvent('pointerdown', { clientX: 300, clientY: 0 }));
    grid.dispatchEvent(new MouseEvent('pointerup', { clientX: 100, clientY: 0 }));
    expect(grid.dataset.appPagenumber).toBe('1');
    expect(document.activeElement).toBe(elsewhere);
    abort.abort();
    document.body.innerHTML = '';
  });
});

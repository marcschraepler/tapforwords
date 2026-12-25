// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { backup } from '../client/backup';
import { reset as resetAll } from '../client/reset';
import { buildBackup } from '../backup';
import { STORAGE_KEYS } from '../constants';
import { appContent, LANGUAGES } from '../app';
import { OLD_START_IDS } from '../board';
import { mergeStart, initialPhrases, PHRASES, DEFAULT_PHRASE_IDS, uidFrom, loadOrder, migrateStartOrder, mergeOrder, order, orderStart, sentenceUid, switchOff, move, BACK_OWN, BACK_SETTINGS } from '../order';

describe('Sprechhilfe: order of the bundled sentences', () => {
  it('survives broken saved states', () => {
    for (const raw of [null, 'kein json', '[]', '3', 'null', '{"arzt":3}', '{"arzt":{"r":"a","aus":{}}}']) expect(loadOrder(raw), String(raw)).toEqual({});
    expect(loadOrder('{"arzt":{"r":["a",3,"","a"]},"amt":null}')).toEqual({ arzt: { r: ['a'], aus: [] } });
  });

  it('silently drops removed IDs', () => {
    const o = order(['a', 'b'], { r: ['weg', 'b', 'a'], aus: ['weg', 'a'] });
    expect(o.sequence).toEqual(['b', 'a']);
    expect([...o.aus]).toEqual(['a']);
  });

  it('places new sentences after their predecessor, without a predecessor at the end, always visible', () => {
    expect(order(['a', 'neu', 'b'], { r: ['b', 'a'], aus: [] }).sequence).toEqual(['b', 'a', 'neu']);
    expect(order(['a', 'neu', 'b'], { r: ['a', 'b'], aus: [] }).sequence).toEqual(['a', 'neu', 'b']);
    expect(order(['neu', 'a', 'b'], { r: ['b', 'a'], aus: [] }).sequence).toEqual(['b', 'a', 'neu']);
    expect(order(['a', 'b', 'c'], { r: [], aus: ['b'] }).sequence).toEqual(['a', 'b', 'c']);
    expect(order(['a', 'b']).sequence).toEqual(['a', 'b']);
  });

  it('moves by one position and not at all at the edges', () => {
    expect(move(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c']);
    expect(move(['a', 'b', 'c'], 'a', -1)).toEqual(['a', 'b', 'c']);
    expect(move(['a', 'b', 'c'], 'c', 1)).toEqual(['a', 'b', 'c']);
  });

  it('on Start places new fixed tiles after the predecessor and new custom ones at the end', () => {
    const entry = { r: ['b', 's:1', 'a'], aus: ['a', 'weg'] };
    expect(orderStart(['a', 'neu', 'b'], ['s:1', 's:2'], entry)).toEqual({ sequence: ['b', 's:1', 'a', 'neu', 's:2'], aus: new Set(['a']) });
    expect(orderStart(['a', 'b'], ['s:1']).sequence).toEqual(['a', 'b', 's:1']);
  });

  it('keeps the places of currently missing IDs free', () => {
    expect(mergeOrder(['c', 'a'], ['a', 's:weg', 'c'])).toEqual(['c', 'a', 's:weg']);
    expect(sentenceUid('Ich heiße Anna.')).toMatch(/^s:[a-z0-9]+$/);
  });

  it('knows the fixed tiles on Start under the same IDs in every language', () => {
    const uids = LANGUAGES.map((s) => {
      const file = resolve(process.cwd(), 'dist', `.${appContent(s).basis}`, 'index.html');
      if (!existsSync(file)) return null;
      const dok = new DOMParser().parseFromString(readFileSync(file, 'utf8'), 'text/html');
      return [...dok.querySelectorAll<HTMLElement>('[data-app-start] [data-app-order="tafel"] > li')].map((li) => li.dataset.appId);
    }).filter(Boolean);
    for (const k of uids) expect(k).toEqual(uids[0]);
    if (uids[0]) expect(new Set(uids[0]).size).toBe(111);
  });

  it('migrates old start page settings with folders/tools idempotently and keeps direct statements as well as custom content', () => {
    // Case A: unchanged default (no start entry)
    expect(migrateStartOrder({})).toEqual({ ordnung: {}, changed: false, tilesChanged: false });

    // Case B1: old folders/tools are removed, direct statements and own positions stay;
    // formerly default statements (“langsamer”, “aufschreiben”, “nicht-das”) stay visible via “ein”.
    const visible = migrateStartOrder(
      {
        start: { r: ['s:eigen', 'durst', 'gespraech', 'arzt', 'langsamer', 'thema', 'wie-sehr'], aus: ['schmerzen'] },
      },
      { gespraech: { w: 'Talk' }, arzt: { w: 'Doctor' }, durst: { w: 'Wasser' } },
    );
    expect(visible.changed).toBe(true);
    expect(visible.tilesChanged).toBe(true);
    expect(visible.ordnung.start.r).toEqual(['s:eigen', 'durst', 'langsamer']);
    expect(visible.ordnung.start.ein).toEqual(['langsamer']);
    expect(visible.ordnung.start.aus).toEqual(['schmerzen']);

    // Idempotence: a second run changes nothing
    expect(migrateStartOrder(visible.ordnung).changed).toBe(false);

    // Case B2: hidden folders do not cause new tiles to be shown
    const hidden = migrateStartOrder({
      start: { r: ['hilfe', 'gespraech', 'zuhause'], aus: ['gespraech', 'zuhause'] },
    });
    expect(hidden.ordnung.start.r).toEqual(['hilfe']);
    expect(hidden.ordnung.start.aus).toEqual([]);
  });

  it('treats standardAus tiles in ordneStart() as visible only after explicit activation via “ein”', () => {
    const std = ['hilfe', 'durst', 'warten', 'zeigen'];
    const stdOff = ['warten', 'zeigen'];
    const withoutOn = orderStart(std, ['s:1'], undefined, stdOff);
    expect(withoutOn.sequence).toEqual(['hilfe', 'durst', 's:1', 'warten', 'zeigen']);
    expect([...withoutOn.aus]).toEqual(['warten', 'zeigen']);

    const withOn = orderStart(std, ['s:1'], { r: ['hilfe', 'durst', 's:1', 'warten'], aus: [], ein: ['warten'] }, stdOff);
    expect([...withOn.aus]).toEqual(['zeigen']);
  });

  it('hides and shows again', () => {
    const off = switchOff({ r: [], aus: [] }, 'a');
    expect(off.aus).toEqual(['a']);
    expect(switchOff(off, 'a').aus).toEqual([]);
  });

  it.each(LANGUAGES)('has unique IDs on every sentence page, the same as in German (%s)', (language) => {
    const pages = (f: ReturnType<typeof appContent>) => [
      ...f.situationen.map((s) => [...s.felder, ...s.saetze]),
      f.gespraechshilfe,
      f.esGehtUm,
    ].map((list) => list.map((s, i) => uidFrom(s.symbol, i)));
    for (const list of pages(appContent(language))) expect(new Set(list).size, list.join()).toBe(list.length);
    expect(pages(appContent(language))).toEqual(pages(appContent('de')));
  });

  it("does not touch anything of the user's own when resetting order and settings", () => {
    expect(BACK_SETTINGS).not.toContain(STORAGE_KEYS.SENTENCES);
    expect(BACK_SETTINGS).not.toContain(STORAGE_KEYS.ORDER);
    expect(BACK_SETTINGS).not.toContain(STORAGE_KEYS.SETTINGS);
    expect(BACK_OWN).toContain(STORAGE_KEYS.SENTENCES);
    expect(BACK_OWN).toContain(STORAGE_KEYS.APP_CARD);
    expect(BACK_OWN).toContain(STORAGE_KEYS.TILES);
  });
});

describe.skipIf(!existsSync(resolve(process.cwd(), 'dist/de/index.html')))('Sprechhilfe: ordering in the build', () => {
  const load = () => {
    const dok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), 'dist/de/index.html'), 'utf8'), 'text/html');
    const root = document.importNode(dok.querySelector<HTMLElement>('[data-app-root]')!, true);
    document.body.replaceChildren(root);
    return root;
  };
  const follow = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-app-start] [data-app-order="tafel"] > li')].map((li) => li.dataset.appId!);
  const beforeThePaint = (root: HTMLElement) => {
    const script = [...root.querySelectorAll('script')].find((s) => s.textContent?.includes('ul.dataset.appOrder'))!;
    Object.defineProperty(document, 'currentScript', { value: script, configurable: true });
    new Function(script.textContent!)();
  };

  afterEach(() => {
    localStorage.clear();
    Reflect.deleteProperty(document, 'currentScript');
    document.body.replaceChildren();
  });

  it('orders before the first paint exactly like ordneStart()', () => {
    const fallbackValue = follow(load());
    const defaultOff = [...load().querySelectorAll<HTMLElement>('[data-app-start] [data-app-order="tafel"] > li[data-app-default-off]')].map((li) => li.dataset.appId!);
    const entry = { r: ['weg', ...fallbackValue.slice(0, 12).reverse()], aus: [fallbackValue[2], 'weg'], ein: ['warten'] };
    localStorage.setItem(STORAGE_KEYS.ORDER, JSON.stringify({ tafel: entry }));
    const root = load();
    beforeThePaint(root);
    const should = orderStart(fallbackValue, [], entry, defaultOff);
    expect(follow(root)).toEqual(should.sequence);
    expect([...root.querySelectorAll<HTMLElement>('[data-app-hidden]')].map((li) => li.dataset.appId)).toEqual([...should.aus]);
  });

  it('no longer offers an arrange button on active communication pages', () => {
    const root = load();
    expect(root.querySelector('[data-app-sort-button]')).toBeNull();
  });
});

describe('Sprechhilfe: loading a backup', () => {
  afterEach(() => {
    localStorage.clear();
    document.body.replaceChildren();
  });

  it('overwrites the order only for pages that are in the file', async () => {
    localStorage.setItem(STORAGE_KEYS.ORDER, JSON.stringify({ arzt: { r: ['a'], aus: [] }, amt: { r: [], aus: ['b'] } }));
    document.body.innerHTML = '<script type="application/json" id="app-texts">{"t":{"sicherungGeladen":"","sicherungOrdnungGeladen":"ok","saetzeViele":"","fotosViele":""}}</script><div data-app-backup><p data-app-backup-message></p><input type="file" data-app-backup-file></div>';
    const abort = new AbortController();
    backup(document.body, abort.signal);
    const choice = document.querySelector<HTMLInputElement>('[data-app-backup-file]')!;
    const content = JSON.stringify(buildBackup([], [], { arzt: { r: ['c'], aus: ['c'] } }));
    Object.defineProperty(choice, 'files', { value: [{ text: async () => content }] });
    choice.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(document.querySelector('[data-app-backup-message]')!.textContent).toContain('ok'));
    expect(loadOrder(localStorage.getItem(STORAGE_KEYS.ORDER))).toEqual({ arzt: { r: ['c'], aus: ['c'] }, amt: { r: [], aus: ['b'] } });
    abort.abort();
  });

  const loadFile = async (local: object, file: Parameters<typeof buildBackup>[2]) => {
    localStorage.setItem(STORAGE_KEYS.ORDER, JSON.stringify(local));
    document.body.innerHTML = '<script type="application/json" id="app-texts">{"t":{"sicherungGeladen":"","sicherungOrdnungGeladen":"ok","saetzeViele":"","fotosViele":""}}</script><div data-app-backup><p data-app-backup-message></p><input type="file" data-app-backup-file></div>';
    const abort = new AbortController();
    backup(document.body, abort.signal);
    const choice = document.querySelector<HTMLInputElement>('[data-app-backup-file]')!;
    Object.defineProperty(choice, 'files', { value: [{ text: async () => JSON.stringify(buildBackup([], [], file)) }] });
    choice.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(document.querySelector('[data-app-backup-message]')!.textContent).toContain('ok'));
    abort.abort();
    return loadOrder(localStorage.getItem(STORAGE_KEYS.ORDER)).tafel;
  };

  it('on Start keeps hidden what the file does not know', async () => {
    const start = await loadFile(
      { tafel: { r: ['durst', 's:neu'], aus: ['s:neu'] } },
      { tafel: { r: ['schmerzen', 'durst'], aus: ['schmerzen'] } },
    );
    expect(start).toEqual({ r: ['schmerzen', 'durst', 's:neu'], aus: ['schmerzen', 's:neu'] });
  });

  it('transfers an older backup with Start and words to the board without touching “start” or “phrases” locally', async () => {
    const local = { start: { r: ['durst'], aus: [] }, phrases: { r: ['langsamer'], aus: [] } };
    const board = await loadFile(local, { start: { r: [...OLD_START_IDS], aus: ['toilette'] }, phrases: { r: ['hilfe'], aus: [] } });
    expect(board?.aus).toContain('toilette');
    const o = loadOrder(localStorage.getItem(STORAGE_KEYS.ORDER));
    expect(o.start).toEqual(local.start);
    expect(o.phrases).toEqual(local.phrases);
  });

  it('creates nothing from a backup without a board order and leaves the local board as it is', async () => {
    const board = await loadFile({ tafel: { r: ['hilfe', 'durst'], aus: ['durst'] } }, { arzt: { r: ['a'], aus: [] } });
    expect(board).toEqual({ r: ['hilfe', 'durst'], aus: ['durst'] });
  });

  it('keeps locally activated items if the file has no “ein”', () => {
    expect(mergeStart({ r: [], aus: [], ein: ['warten'] }, { r: ['durst'], aus: [] })).toEqual({ r: ['durst'], aus: [], ein: ['warten'] });
    expect(mergeStart({ r: [], aus: [] }, { r: ['durst'], aus: [], ein: [] })).toEqual({ r: ['durst'], aus: [] });
  });

  it('uses the state from the file for known tiles', async () => {
    const start = await loadFile(
      { tafel: { r: ['durst', 'warten'], aus: ['durst'], ein: ['warten'] } },
      { tafel: { r: ['warten', 'durst'], aus: [] } },
    );
    expect(start).toEqual({ r: ['warten', 'durst'], aus: [] });
  });
});

const MANAGEMENT = resolve(process.cwd(), 'dist/de/help/backup/index.html');
const RESET = resolve(process.cwd(), 'dist/de/help/reset/index.html');

describe.skipIf(!existsSync(MANAGEMENT) || !existsSync(RESET))('Sprechhilfe: back up and reset', () => {
  const custom = '["Mein Satz"]';
  const order = '{"arzt":{"r":[],"aus":["rezept"]}}';
  let abort: AbortController;

  const load = async () => {
    const dok = new DOMParser().parseFromString(readFileSync(MANAGEMENT, 'utf8'), 'text/html');
    const root = document.importNode(dok.querySelector<HTMLElement>('[data-app-root]')!, true);
    // Since 15.12.2026, backing up and resetting are on two pages; the client logic works on both parts together.
    const reset = new DOMParser().parseFromString(readFileSync(RESET, 'utf8'), 'text/html');
    root.append(document.importNode(reset.querySelector<HTMLElement>('[data-app-reset]')!, true));
    const texts = dok.getElementById('app-texts')!;
    document.body.replaceChildren(root);
    if (!document.getElementById('app-texts')) document.body.append(document.importNode(texts, true));
    localStorage.setItem(STORAGE_KEYS.SENTENCES, custom);
    localStorage.setItem(STORAGE_KEYS.ORDER, order);
    localStorage.setItem(STORAGE_KEYS.TEMPO, 'langsam');
    abort = new AbortController();
    resetAll(root, abort.signal);
    backup(root, abort.signal);
    const el = (s: string) => root.querySelector<HTMLButtonElement>(s)!;
    await vi.waitFor(() => expect(el('[data-app-reset-custom]').hidden).toBe(false));
    return el;
  };
  const state = () => [STORAGE_KEYS.SENTENCES, STORAGE_KEYS.ORDER, STORAGE_KEYS.TEMPO].map((k) => localStorage.getItem(k));

  afterEach(() => {
    abort.abort();
    vi.useRealTimers();
    localStorage.clear();
    document.body.replaceChildren();
  });

  it("offers no general reset and hides deletion when there is nothing of the user's own", async () => {
    const el = await load();
    expect(document.querySelector('[data-app-reset-order]')).toBeNull();
    expect(document.querySelector('[data-app-reset-settings]')).toBeNull();
    expect(el('[data-app-reset-custom]').hidden).toBe(false);
    expect(state()).toEqual([custom, order, 'langsam']);
  });

  it('changes nothing on “Behalten” and deletes only after a short lock', async () => {
    const el = await load();
    el('[data-app-reset-custom]').click();
    el('[data-app-reset-keep]').click();
    expect(state()).toEqual([custom, order, 'langsam']);
    vi.useFakeTimers({ toFake: ['Date'] });
    el('[data-app-reset-custom]').click();
    el('[data-app-reset-delete]').click();
    expect(state()).toEqual([custom, order, 'langsam']);
    vi.setSystemTime(Date.now() + 1000);
    el('[data-app-reset-delete]').click();
    expect(state()).toEqual([null, order, 'langsam']);
  });

  it('keeps the added bundled tiles when deleting', async () => {
    const el = await load();
    localStorage.setItem(STORAGE_KEYS.ORDER, JSON.stringify({ start: { r: ['durst'], aus: [], ein: ['ruhe', 's:abc'] } }));
    vi.useFakeTimers({ toFake: ['Date'] });
    el('[data-app-reset-custom]').click();
    vi.setSystemTime(Date.now() + 1000);
    el('[data-app-reset-delete]').click();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDER)!).start.ein).toEqual(['ruhe']);
  });

  it('also deletes when only one bundled tile text has been changed', async () => {
    const el = await load();
    localStorage.clear();
    localStorage.setItem(STORAGE_KEYS.TILES, JSON.stringify({ durst: { w: 'Wasser' } }));
    document.querySelector('[data-app-root]')!.dispatchEvent(new CustomEvent('app-mine-new'));
    await vi.waitFor(() => expect(el('[data-app-reset-inventory]').textContent).toBe(''));
    expect(el('[data-app-reset-custom]').hidden).toBe(false);
    vi.useFakeTimers({ toFake: ['Date'] });
    el('[data-app-reset-custom]').click();
    vi.setSystemTime(Date.now() + 1000);
    el('[data-app-reset-delete]').click();
    expect(localStorage.getItem(STORAGE_KEYS.TILES)).toBeNull();
  });

  it.each([
    ['eine beschädigte Datei', '{"art":"sprechhilfe-sich'],
    ['eine alte Sicherung ohne Reihenfolge', JSON.stringify({ art: 'sprechhilfe-sicherung', version: 1, saetze: ['Alter Satz'], fotos: [] })],
  ])('verliert durch %s nichts', async (_, content) => {
    const el = await load();
    const choice = document.querySelector<HTMLInputElement>('[data-app-backup-file]')!;
    Object.defineProperty(choice, 'files', { value: [{ text: async () => content }] });
    const question = document.querySelector<HTMLDialogElement>('[data-app-restore]')!;
    question.showModal ??= () => question.setAttribute('open', '');
    question.close ??= () => question.removeAttribute('open');
    choice.dispatchEvent(new Event('change'));
    await vi.waitFor(() => {
      document.querySelector<HTMLElement>('[data-app-restore-yes]')!.click();
      expect(el('[data-app-backup-message]').textContent).not.toBe('');
    });
    expect(localStorage.getItem(STORAGE_KEYS.SENTENCES)).toContain('Mein Satz');
    expect(localStorage.getItem(STORAGE_KEYS.ORDER)).toBe(order);
  });
});

describe('Personal statements', () => {
  it('takes over the old list order once and adds personal entries without duplicates', () => {
    const ids = initialPhrases(undefined, true, ['toilette', 'hilfe'], ['hilfe', 'f:foto']);
    expect(ids).toEqual(['toilette', 'hilfe', 'f:foto']);
    expect(initialPhrases(ids, true, ['hilfe', 'toilette'], [])).toEqual(ids);
  });
  it('distinguishes an empty selection from the initial set', () => {
    expect(initialPhrases(undefined, false, [], [])).toEqual(DEFAULT_PHRASE_IDS);
    const state = loadOrder(JSON.stringify({ [PHRASES]: { r: [], aus: [] } }));
    expect(initialPhrases(state[PHRASES].r, false, [], [])).toEqual([]);
  });
});

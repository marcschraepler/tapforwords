// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createWordInternSearch, type WordInternSearch } from '../client/word-internal';

const MARKUP = `
  <div data-app-board="wort-finden" data-app-word-internal data-app-word-language="de" data-app-word-searching="Suche …" data-app-word-no="Nichts gefunden." data-app-word-error-internal="Fehler.">
    <textarea data-app-word-field></textarea>
    <div data-app-word-suggestions hidden><h2 data-app-word-suggestions-title tabindex="-1">Meinen Sie?</h2><div data-app-word-suggestions-list></div></div>
    <div data-app-word-external-block hidden><button data-app-word-external>Mit ChatGPT</button></div>
  </div>`;

const response = (words: unknown, ok = true) => ({ ok, json: async () => ({ woerter: words }) }) as unknown as Response;
const free = () => new Promise((r) => setTimeout(r, 0));

describe('In-app word search: flow in the DOM', () => {
  let board: HTMLElement;
  let field: HTMLTextAreaElement;
  let status: string[];
  let chosen: string[];
  let fetchFn: ReturnType<typeof vi.fn>;
  let search: WordInternSearch;
  let abort: AbortController;
  const list = () => [...board.querySelectorAll<HTMLElement>('[data-app-word-suggestion]')].map((k) => k.textContent);
  const visible = (s: string) => !board.querySelector<HTMLElement>(s)!.hidden;

  const start = (fn: typeof fetchFn) => {
    fetchFn = fn;
    search = createWordInternSearch({ tafel: board, setStatus: (t) => status.push(t), choose: (w) => chosen.push(w), signal: abort.signal, fetcher: fetchFn as unknown as typeof fetch })!;
  };

  beforeEach(() => {
    document.body.innerHTML = MARKUP;
    board = document.querySelector('[data-app-board]')!;
    field = board.querySelector('[data-app-word-field]')!;
    status = [];
    chosen = [];
    abort = new AbortController();
    field.value = '  Damit macht man Haare trocken.  ';
    start(vi.fn(async () => response(['Föhn', 'Haartrockner'])));
  });
  afterEach(() => {
    abort.abort();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('sends language and cleaned description to the own address and shows the words', async () => {
    await search.suche();
    const [url, opt] = fetchFn.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/wort');
    expect(opt.method).toBe('POST');
    expect(JSON.parse(opt.body as string)).toEqual({ sprache: 'de', beschreibung: 'Damit macht man Haare trocken.' });
    expect(list()).toEqual(['Föhn', 'Haartrockner']);
    expect(visible('[data-app-word-suggestions]')).toBe(true);
    expect(visible('[data-app-word-external-block]')).toBe(true);
    expect(status).toEqual(['Suche …', '']);
    expect(document.activeElement).toBe(board.querySelector('[data-app-word-suggestions-title]'));
  });

  it('selects a word only on tap and opens nothing by itself', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    await search.suche();
    expect(chosen).toEqual([]);
    board.querySelectorAll<HTMLElement>('[data-app-word-suggestion]')[1].click();
    expect(chosen).toEqual(['Haartrockner']);
    expect(open).not.toHaveBeenCalled();
    open.mockRestore();
  });

  it('passes words on as text only and discards invalid ones', async () => {
    start(vi.fn(async () => response(['<img src=x onerror=alert(1)>', 'Föhn', 5, 'https://a.de', 'Uhr', 'Brille', 'Tasse'])));
    await search.suche();
    expect(list()).toEqual(['Föhn', 'Uhr', 'Brille']);
    expect(board.querySelector('img')).toBeNull();
  });

  it('ignores a second tap while searching', async () => {
    let done!: (r: Response) => void;
    start(vi.fn(() => new Promise<Response>((r) => (done = r))));
    const first = search.suche();
    void search.suche();
    expect(fetchFn).toHaveBeenCalledTimes(1);
    done(response(['Uhr']));
    await first;
    expect(list()).toEqual(['Uhr']);
  });

  it('sends nothing when the description is empty', async () => {
    field.value = '   ';
    await search.suche();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('shows the hint and the fallback for an empty list, but no suggestions', async () => {
    start(vi.fn(async () => response([])));
    await search.suche();
    expect(status.at(-1)).toBe('Nichts gefunden.');
    expect(visible('[data-app-word-suggestions]')).toBe(false);
    expect(visible('[data-app-word-external-block]')).toBe(true);
  });

  it.each([
    ['Serverfehler', () => response([], false)],
    ['network error', () => Promise.reject(new Error('offline'))],
  ])('meldet bei %s den Fehler und bietet den Ausweichweg an', async (_n, fn) => {
    start(vi.fn(async () => fn()));
    await search.suche();
    expect(status.at(-1)).toBe('Fehler.');
    expect(visible('[data-app-word-external-block]')).toBe(true);
    expect(list()).toEqual([]);
  });

  it('aborts after the time limit and reports the error', async () => {
    vi.useFakeTimers();
    start(vi.fn((_u: string, o: RequestInit) => new Promise<Response>((_r, no) => o.signal!.addEventListener('abort', () => no(new Error('abort'))))));
    const run = search.suche();
    await vi.advanceTimersByTimeAsync(10_001);
    await run;
    expect(status.at(-1)).toBe('Fehler.');
  });

  it('discards a late response after the description has changed', async () => {
    let done!: (r: Response) => void;
    start(vi.fn(() => new Promise<Response>((r) => (done = r))));
    const run = search.suche();
    field.value = 'etwas ganz anderes';
    search.zuruecksetzen();
    done(response(['Uhr']));
    await run;
    await free();
    expect(list()).toEqual([]);
    expect(visible('[data-app-word-suggestions]')).toBe(false);
  });

  it('removes suggestions as soon as the description changes, but not for the same content', async () => {
    await search.suche();
    search.checkChange('Damit macht man Haare trocken.  ');
    expect(list()).toHaveLength(2);
    search.checkChange('Damit macht man Haare');
    expect(list()).toEqual([]);
    expect(visible('[data-app-word-external-block]')).toBe(false);
  });

  it('stores nothing and writes nothing into the address', async () => {
    localStorage.clear();
    sessionStorage.clear();
    history.replaceState(null, '', '/');
    await search.suche();
    board.querySelector<HTMLElement>('[data-app-word-suggestion]')!.click();
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    expect(location.hash).toBe('');
    expect(location.search).toBe('');
  });

  it('returns null when the markup is missing', () => {
    document.body.innerHTML = '<div data-app-board="wort-finden"></div>';
    expect(createWordInternSearch({ tafel: document.querySelector('[data-app-board]')!, setStatus() {}, choose() {}, signal: abort.signal })).toBeNull();
  });
});

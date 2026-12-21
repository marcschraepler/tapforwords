import { normalizeDescription, checkWord, WORD_LIST_MAX } from '../find-word';

const TIME_LIMIT_MS = 10_000;

export interface WordInternSearch {
  suche(): Promise<void>;
  /** A changed description invalidates the suggestions shown. */
  checkChange(value: string): void;
  zuruecksetzen(): void;
}

interface Optionen {
  tafel: HTMLElement;
  setStatus(text: string): void;
  choose(word: string): void;
  signal: AbortSignal;
  fetcher?: typeof fetch;
}

/**
 * Word search via our own function `/api/wort`. Description and words live only in this view's memory:
 * not in storage, not in the address, not in the statistics. Nothing is spoken, saved or forwarded automatically.
 */
export function createWordInternSearch({ tafel: board, setStatus, choose, signal, fetcher = (...a) => fetch(...a) }: Optionen): WordInternSearch | null {
  const field = board.querySelector<HTMLTextAreaElement>('[data-app-word-field]');
  const block = board.querySelector<HTMLElement>('[data-app-word-suggestions]');
  const title = board.querySelector<HTMLElement>('[data-app-word-suggestions-title]');
  const list = board.querySelector<HTMLElement>('[data-app-word-suggestions-list]');
  if (!field || !block || !title || !list) return null;
  const extern = board.querySelector<HTMLElement>('[data-app-word-external-block]');
  const d = board.dataset;

  let run = 0;
  let abort: AbortController | null = null;
  let running = false;
  let searched = '';

  const clear = () => {
    list.replaceChildren();
    block.hidden = true;
    if (extern) extern.hidden = true;
  };

  const reset = () => {
    run++;
    abort?.abort();
    abort = null;
    running = false;
    searched = '';
    clear();
  };

  const show = (words: string[]) => {
    list.replaceChildren(
      ...words.map((word) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'app-button-main app-word-button app-word-suggestion';
        button.dataset.appWordSuggestion = '';
        button.textContent = word;
        return button;
      }),
    );
    block.hidden = words.length === 0;
    if (extern) extern.hidden = false;
    if (words.length > 0) {
      title.focus({ preventScroll: true });
      block.scrollIntoView?.({ block: 'nearest' });
    }
  };

  list.addEventListener(
    'click',
    (e) => {
      const button = (e.target as HTMLElement).closest<HTMLElement>('[data-app-word-suggestion]');
      const word = button?.textContent ? checkWord(button.textContent) : null;
      if (word) choose(word);
    },
    { signal },
  );
  signal.addEventListener('abort', () => abort?.abort(), { once: true });

  const search = async () => {
    const description = normalizeDescription(field.value);
    if (!description || running) return;
    reset();
    running = true;
    searched = description;
    const my = run;
    const controls = new AbortController();
    abort = controls;
    const timer = setTimeout(() => controls.abort(), TIME_LIMIT_MS);
    setStatus(d.appWordSearching ?? '');
    try {
      const response = await fetcher('/api/wort', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sprache: d.appWordLanguage, beschreibung: description }),
        cache: 'no-store',
        signal: controls.signal,
      });
      if (my !== run) return;
      if (!response.ok) throw new Error('status');
      const data = (await response.json()) as { woerter?: unknown };
      if (my !== run) return;
      const words = (Array.isArray(data.woerter) ? data.woerter : [])
        .map((w) => (typeof w === 'string' ? checkWord(w) : null))
        .filter((w): w is string => w !== null)
        .slice(0, WORD_LIST_MAX);
      running = false;
      show(words);
      setStatus(words.length === 0 ? (d.appWordNo ?? '') : '');
    } catch {
      if (my !== run) return;
      running = false;
      show([]);
      setStatus(d.appWordErrorInternal ?? '');
    } finally {
      clearTimeout(timer);
    }
  };

  return {
    suche: search,
    zuruecksetzen: reset,
    checkChange(value) {
      if (searched !== '' && normalizeDescription(value) !== searched) reset();
    },
  };
}

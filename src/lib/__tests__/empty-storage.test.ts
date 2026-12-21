// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveNewSentence } from '../client/custom-save';
import { homePage } from '../client/home';
import { allPhotos, newPhoto, type Photo } from '../client/photos';
import { STORAGE_KEYS } from '../constants';
import { DEFAULT_START_IDS } from '../library';
import { sentenceUid } from '../order';

vi.mock('../client/turnstile', () => ({ botProtection: () => async () => {} }));
vi.mock('../client/shrink-image', () => ({ shrink: async (b: Blob) => b }));
vi.mock('../client/photos', () => ({
  allPhotos: vi.fn(async () => []),
  deletePhoto: vi.fn(async () => undefined),
  savePhoto: vi.fn(async () => undefined),
  newPhoto: vi.fn(async () => undefined),
}));

/** Fresh device: the first own entry must never touch page 1, it goes on page 2. */
const startPage = resolve(process.cwd(), 'dist/de/index.html');
const board = () => JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDER) ?? '{}').tafel as { r: string[]; aus: string[] };
const expectDefaultFront = () => {
  expect(board().r.slice(0, DEFAULT_START_IDS.length)).toEqual([...DEFAULT_START_IDS]);
  expect(board().aus).toEqual([]);
};

let from: AbortController;
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  from = new AbortController();
  URL.createObjectURL = () => 'blob:test';
  URL.revokeObjectURL = () => undefined;
});
afterEach(() => {
  from.abort();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
  history.replaceState(null, '', '/');
});

const load = (path: string) => {
  const dok = new DOMParser().parseFromString(readFileSync(path, 'utf8'), 'text/html');
  const root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
  document.body.append(root);
  return root;
};
const page1 = (root: HTMLElement) => {
  const view = [...root.querySelectorAll<HTMLElement>('[data-sh-kacheln] > li')].filter((li) => !li.hasAttribute('data-sh-ausgeblendet') && !li.hidden);
  return view.slice(0, 6).map((li) => li.dataset.shId);
};

describe('Empty storage: speichereNeuenSatz (write and “Wort speichern”)', () => {
  it('keeps the default order in front and appends the sentence at the end', () => {
    expect(saveNewSentence('Brille', [])).toBe('gespeichert');
    expectDefaultFront();
    expect(board().r.at(-1)).toBe(sentenceUid('Brille'));
    expect(board().r).toHaveLength(DEFAULT_START_IDS.length + 1);
  });
});

describe.skipIf(!existsSync(startPage))('Empty storage: adding on the board', () => {
  it('sentence: page 1 stays exactly the default page', () => {
    const root = load(startPage);
    homePage(root, from.signal, () => undefined);
    root.querySelector<HTMLElement>('[data-sh-kachel-neu]')!.click();
    root.querySelector<HTMLInputElement>('#sh-neuer-satz')!.value = 'Brille';
    root.querySelector<HTMLFormElement>('[data-sh-neu]')!.requestSubmit();
    expectDefaultFront();
    expect(page1(root)).toEqual(DEFAULT_START_IDS.slice(0, 6));
    expect(root.querySelector('[data-sh-seitenstand], .sh-seitenstand')?.textContent ?? '').not.toMatch(/^1 von/);
  });

  it('photo: page 1 stays exactly the default page', async () => {
    vi.mocked(newPhoto).mockImplementation(async (photo: Photo) => {
      vi.mocked(allPhotos).mockResolvedValue([photo]);
    });
    const root = load(startPage);
    homePage(root, from.signal, () => undefined);
    root.querySelector<HTMLElement>('[data-sh-kachel-neu]')!.click();
    const choice = root.querySelector<HTMLInputElement>('[data-sh-foto-wahl]')!;
    Object.defineProperty(choice, 'files', { configurable: true, value: [new File(['x'], 'a.jpg', { type: 'image/jpeg' })] });
    choice.dispatchEvent(new Event('change'));
    await new Promise((r) => setTimeout(r, 20));
    root.querySelector<HTMLInputElement>('#sh-neuer-satz')!.value = 'Hund';
    root.querySelector<HTMLFormElement>('[data-sh-neu]')!.requestSubmit();
    await vi.waitFor(() => expect(newPhoto).toHaveBeenCalled());
    await vi.waitFor(() => expect(board()).toBeDefined());
    expectDefaultFront();
    expect(board().r.at(-1)).toMatch(/^f:/);
    expect(page1(root)).toEqual(DEFAULT_START_IDS.slice(0, 6));
  });
});

describe.skipIf(!existsSync(startPage))('Empty storage: further write paths', () => {
  it('“Ausblenden” writes a complete order', () => {
    const root = load(startPage);
    homePage(root, from.signal, () => undefined);
    const edit = root.querySelector<HTMLElement>('[data-sh-gross-bearbeiten]')!;
    edit.dataset.shKennung = 'durst';
    edit.click();
    root.querySelector<HTMLElement>('[data-sh-kachel-ausblenden], [data-sh-ausblenden]')!.click();
    expect(board().r.slice(0, DEFAULT_START_IDS.length)).toEqual([...DEFAULT_START_IDS]);
    expect(board().aus).toEqual(['durst']);
  });
});

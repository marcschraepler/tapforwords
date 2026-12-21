// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveNewSentence } from '../client/custom-save';
import { writePage } from '../client/write';
import { speak, speaksCurrent, stop } from '../client/speak';
import { STORAGE_KEYS } from '../constants';
import { sentenceUid } from '../order';
import { appContent, LANGUAGES } from '../app';
import { helpTexts } from '../help-texts';

vi.mock('../client/speak', () => ({
  SPEAK_EVENT: 'sprechhilfe-sprechen',
  SOUND_ERROR_EVENT: 'sprechhilfe-tonfehler',
  speak: vi.fn(() => true),
  speaksCurrent: vi.fn(() => false),
  stop: vi.fn(),
}));

/** Markup comes from the build; without a build the file is skipped, like the other DOM tests. */
const dist = (path: string) => resolve(process.cwd(), 'dist', path);
const f = appContent('de');
const pageWrite = dist(`${f.pfade.schreiben.slice(1)}index.html`);
const pageHelp = dist(`${f.pfade.hilfe.slice(1)}index.html`);

describe.skipIf(!existsSync(pageWrite))('Wort finden: Bedienung im DOM', () => {
  let root: HTMLElement;
  let abort: AbortController;
  let opened: ReturnType<typeof vi.fn>;
  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const start = (removeWord = false) => {
    const dok = new DOMParser().parseFromString(readFileSync(pageWrite, 'utf8'), 'text/html');
    if (removeWord) dok.querySelectorAll('[data-sh-modus="wort-finden"], [data-sh-tafel="wort-finden"]').forEach((e) => e.remove());
    root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    abort = new AbortController();
    writePage(root, abort.signal, () => {});
  };
  /** `history.back()` only takes effect later; under load a fixed wait is not enough. */
  const afterSwitch = async (trigger: () => void) => {
    const switched = new Promise((r) => window.addEventListener('hashchange', r, { once: true }));
    trigger();
    await switched;
  };
  const back = () => afterSwitch(() => q('[data-sh-schreib-zurueck]').click());
  const openWord = () => q('[data-sh-modus="wort-finden"]').click();
  const write = (text: string) => {
    const field = q<HTMLTextAreaElement>('[data-sh-wort-feld]');
    field.value = text;
    field.dispatchEvent(new Event('input'));
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    opened = vi.fn(() => null);
    vi.stubGlobal('open', opened);
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    start();
  });
  afterEach(() => {
    abort.abort();
    document.body.innerHTML = '';
    history.replaceState(null, '', location.pathname);
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('shows „Wort finden“ as a button below the writing actions, without library list and aphasia card', () => {
    const button = q('[data-sh-tafel="schreiben"] [data-sh-modus="wort-finden"]');
    expect(button.textContent).toContain(f.writePage.wortFinden.titel);
    expect(button.querySelector('svg')).not.toBeNull();
    expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(false);
    for (const route of ['[data-sh-bib-liste]', '[data-sh-bib-ansicht]', '.sh-schreiben-einstieg', '[data-sh-karte]', '.sh-saetze-bearbeiten']) expect(root.querySelector(route), route).toBeNull();
    expect(root.querySelector('.sh-jn, .sh-jn-knopf, [data-sh-zaehl]')).toBeNull();
    expect(root.querySelector('.sh-titel')!.textContent).toBe(f.writePage.messageWrite);
    const backLink = root.querySelector<HTMLAnchorElement>('a.sh-zurueck')!;
    expect(backLink.getAttribute('href')).toBe(f.pfade.tafel);
  });

  it('opens the sub-view, hides writing and returns', async () => {
    openWord();
    expect(location.hash).toBe('#wort-finden');
    expect(q('[data-sh-tafel="wort-finden"]').hidden).toBe(false);
    expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(true);
    expect(q('[data-sh-schreib-zurueck]').hidden).toBe(false);
    expect(root.querySelector<HTMLElement>('a.sh-zurueck')!.hidden).toBe(true);
    expect(q('[data-sh-schreiben]').hasAttribute('data-unter')).toBe(true);
    expect(root.querySelector('.sh-titel')!.textContent).toBe(f.writePage.wortFinden.titel);
    expect(document.activeElement).toBe(q('[data-sh-wort-feld]'));

    await back();
    expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(false);
    expect(q('[data-sh-tafel="wort-finden"]').hidden).toBe(true);
    expect(q('[data-sh-schreiben]').hasAttribute('data-unter')).toBe(false);
    expect(q('[data-sh-schreib-zurueck]').hidden).toBe(true);
    expect(root.querySelector<HTMLElement>('a.sh-zurueck')!.hidden).toBe(false);
  });

  it('on direct entry via the hash leads back to writing and leaves other hashes working', () => {
    abort.abort();
    document.body.innerHTML = '';
    history.replaceState(null, '', '#wort-finden');
    start();
    expect(q('[data-sh-tafel="wort-finden"]').hidden).toBe(false);
    q('[data-sh-schreib-zurueck]').click();
    expect(location.hash).toBe('');
    expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(false);

    openWord();
    expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(true);
    history.replaceState(null, '', '#abc');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(false);
    expect(q('[data-sh-tastenfeld]').hidden).toBe(false);
  });

  it('shows „Schreiben“ with an empty hash and with #schreiben', () => {
    expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(false);
    history.replaceState(null, '', '#schreiben');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(false);
  });

  it('follows the browser back button', async () => {
    openWord();
    await afterSwitch(() => history.back());
    expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(false);
    expect(q('[data-sh-tafel="wort-finden"]').hidden).toBe(true);
  });

  it('hands over nothing for empty input, shows the notice and focuses the field', () => {
    openWord();
    expect(q('[data-sh-wort-los]').getAttribute('aria-disabled')).toBe('true');
    write('   ');
    q('[data-sh-wort-los]').click();
    expect(opened).not.toHaveBeenCalled();
    expect(q('[data-sh-wort-status]').textContent).toBe(f.writePage.wortFinden.leer);
    expect(document.activeElement).toBe(q('[data-sh-wort-feld]'));
    write('Föhn');
    expect(q('[data-sh-wort-status]').textContent).toBe('');
    expect(q('[data-sh-wort-los]').getAttribute('aria-disabled')).toBe('false');
  });

  it('opens the provider exactly once for valid input, without sending anything beforehand', () => {
    openWord();
    write('Damit macht man Haare trocken.');
    expect(opened).not.toHaveBeenCalled();
    expect(root.querySelector('a[href*="chatgpt"], link[rel=preconnect], link[rel=prefetch]')).toBeNull();
    q('[data-sh-wort-los]').click();
    expect(opened).toHaveBeenCalledTimes(1);
    const [url, target, features] = opened.mock.calls[0];
    const u = new URL(url);
    expect(u.origin).toBe('https://chatgpt.com');
    expect(u.searchParams.get('q')).toContain('„Damit macht man Haare trocken.“');
    expect([...u.searchParams.keys()]).toEqual(['q']);
    expect(target).toBe('_blank');
    expect(features).toBe('noopener,noreferrer');
    expect(q<HTMLTextAreaElement>('[data-sh-wort-feld]').value).toBe('Damit macht man Haare trocken.');
    expect(q('[data-sh-wort-status]').textContent).toBe('');
  });

  it('does not treat the null return value of window.open as an error and reports real exceptions', () => {
    openWord();
    write('Uhr');
    q('[data-sh-wort-los]').click();
    expect(q('[data-sh-wort-status]').textContent).toBe('');
    opened.mockImplementation(() => { throw new Error('x'); });
    q('[data-sh-wort-los]').click();
    expect(q('[data-sh-wort-status]').textContent).toBe(f.writePage.wortFinden.fehler);
  });

  it('stays without navigation when offline, keeps the input and clears the notice when the connection returns', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    openWord();
    write('Regenschirm');
    q('[data-sh-wort-los]').click();
    expect(opened).not.toHaveBeenCalled();
    expect(q('[data-sh-wort-status]').textContent).toBe(f.writePage.wortFinden.offline);
    expect(q<HTMLTextAreaElement>('[data-sh-wort-feld]').value).toBe('Regenschirm');
    window.dispatchEvent(new Event('online'));
    expect(q('[data-sh-wort-status]').textContent).toBe('');
    expect(opened).not.toHaveBeenCalled();
  });

  it('drives the same keypad for the active field and keeps it separate from the message field', async () => {
    sessionStorage.setItem(STORAGE_KEYS.DRAFT, 'Mein Entwurf');
    window.dispatchEvent(new Event('pageshow'));
    const message = q<HTMLTextAreaElement>('[data-sh-feld]');
    expect(message.value).toBe('Mein Entwurf');
    openWord();
    const word = q<HTMLTextAreaElement>('[data-sh-wort-feld]');
    expect(root.querySelectorAll('[data-sh-tastenfeld]')).toHaveLength(1);
    q('[data-sh-tasten-umschalten]').click();
    expect(q('[data-sh-wort-tasten]').contains(q('[data-sh-tastenfeld]'))).toBe(true);
    q('[data-sh-taste="u"]').click();
    q('[data-sh-taste="h"]').click();
    q('[data-sh-taste="r"]').click();
    q('[data-sh-tasten-art="123"]').click();
    q('[data-sh-taste="5"]').click();
    q('[data-sh-zeichen-zurueck]').click();
    expect(word.value).toBe('Uhr');
    expect(message.value).toBe('Mein Entwurf');
    expect(sessionStorage.getItem(STORAGE_KEYS.DRAFT)).toBe('Mein Entwurf');
    expect(q('[data-sh-wort-leeren]').hidden).toBe(false);

    await back();
    expect(q('[data-sh-tafel="schreiben"]').contains(q('[data-sh-tastenfeld]'))).toBe(true);
    q('[data-sh-taste="x"]').click();
    expect(message.value).toBe('Mein Entwurfx');
    expect(word.value).toBe('');
  });

  it('clears and restores only the word description', () => {
    sessionStorage.setItem(STORAGE_KEYS.DRAFT, 'Mein Entwurf');
    window.dispatchEvent(new Event('pageshow'));
    openWord();
    expect(q('[data-sh-wort-leeren]').hidden).toBe(true);
    write('Korkenzieher');
    q('[data-sh-wort-leeren]').click();
    expect(q<HTMLTextAreaElement>('[data-sh-wort-feld]').value).toBe('');
    expect(q('[data-sh-wort-rueck]').hidden).toBe(false);
    q('[data-sh-wort-rueck-knopf]').click();
    expect(q<HTMLTextAreaElement>('[data-sh-wort-feld]').value).toBe('Korkenzieher');
    expect(q<HTMLTextAreaElement>('[data-sh-feld]').value).toBe('Mein Entwurf');
  });

  it('stores the description nowhere and discards it on leaving', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    openWord();
    write('Geheime Beschreibung');
    q('[data-sh-wort-leeren]').click();
    q('[data-sh-wort-rueck-knopf]').click();
    window.dispatchEvent(new Event('pagehide'));
    document.dispatchEvent(new Event('visibilitychange'));
    expect(q<HTMLTextAreaElement>('[data-sh-wort-feld]').value).toBe('Geheime Beschreibung');
    for (const [, value] of setItem.mock.calls) expect(String(value)).not.toContain('Geheime');
    expect(JSON.stringify({ ...localStorage })).not.toContain('Geheime');
    expect(JSON.stringify({ ...sessionStorage })).not.toContain('Geheime');
    expect(location.href).not.toContain('Geheime');
    expect(JSON.stringify(history.state)).not.toContain('Geheime');

    await back();
    openWord();
    expect(q<HTMLTextAreaElement>('[data-sh-wort-feld]').value).toBe('');
    expect(q('[data-sh-wort-rueck]').hidden).toBe(true);
  });

  it('uses no stored material from the app in the prompt', () => {
    localStorage.setItem(STORAGE_KEYS.SENTENCES, JSON.stringify(['Ich heiße Anna Muster.']));
    openWord();
    write('Uhr');
    q('[data-sh-wort-los]').click();
    const q2 = new URL(opened.mock.calls[0][0]).searchParams.get('q')!;
    expect(q2).not.toContain('Anna');
  });

  it('links field, label and data notice, shows the example only in the empty field and marks the external destination', () => {
    const field = q<HTMLTextAreaElement>('[data-sh-wort-feld]');
    expect(root.querySelector(`label[for="${field.id}"]`)!.textContent).toBe(f.writePage.wortFinden.label);
    const ids = field.getAttribute('aria-describedby')!.split(' ');
    expect(ids.map((i) => root.querySelector(`#${i}`)?.textContent)).toEqual([f.writePage.wortFinden.hinweis.replace('{anbieter}', 'ChatGPT')]);
    expect(field.placeholder).toBe(f.writePage.wortFinden.example);
    expect(field.maxLength).toBe(200);
    expect(field.rows).toBe(3);
    const button = q('[data-sh-wort-los]');
    expect(button.textContent).toContain('Mit ChatGPT finden');
    expect(root.querySelector(`#${button.getAttribute('aria-describedby')}`)!.textContent).toBe(`${f.writePage.wortFinden.send.replace('{anbieter}', 'ChatGPT')} ${f.writePage.wortFinden.returnLinkHelp}`);
    expect(button.textContent).toContain(f.frame.newWindow);
    expect(button.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(q('[data-sh-wort-status]').getAttribute('role')).toBe('status');
    expect(root.textContent).toContain('Ihre Beschreibung wird an ChatGPT gesendet.');
  });

  it('behaves as before with the provider switched off', () => {
    abort.abort();
    document.body.innerHTML = '';
    history.replaceState(null, '', '#wort-finden');
    start(true);
    expect(root.querySelector('[data-sh-modus="wort-finden"]')).toBeNull();
    expect(q('[data-sh-schreiben]').hasAttribute('data-unter')).toBe(false);
    expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(false);
    q('[data-sh-feld]').focus();
    q('[data-sh-tasten-umschalten]').click();
    q('[data-sh-taste="a"]').click();
    expect(q<HTMLTextAreaElement>('[data-sh-feld]').value).toBe('A');
  });
  describe('Backlink from the provider', () => {
    const NAME = STORAGE_KEYS.SENTENCES;
    const order = () => JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDER) ?? '{}');
    const custom = () => JSON.parse(localStorage.getItem(NAME) ?? '[]') as string[];
    const newStart = (hash: string) => {
      abort.abort();
      document.body.innerHTML = '';
      history.replaceState(null, '', hash);
      start();
    };
    const result = () => q('[data-sh-tafel="wort-gefunden"]');
    const word = () => q('[data-sh-wort-ergebnis]').textContent;

    it('shows a valid word large, cleans the address and triggers nothing by itself', () => {
      const setItem = vi.spyOn(Storage.prototype, 'setItem');
      newStart('#wort=F%C3%B6hn');
      expect(result().hidden).toBe(false);
      expect(word()).toBe('Föhn');
      expect(q('[data-sh-wort-ergebnis]').tagName).toBe('H2');
      expect(location.hash).toBe('#wort-gefunden');
      expect(location.href).not.toMatch(/F%C3|Föhn/);
      expect(JSON.stringify(history.state)).not.toContain('hn');
      expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(true);
      expect(q('[data-sh-schreib-zurueck]').hidden).toBe(false);
      expect(root.querySelector('.sh-titel')!.textContent).toBe(f.writePage.wortFinden.titel);
      expect(document.activeElement).toBe(q('[data-sh-wort-ergebnis]'));
      expect(document.activeElement).not.toBeInstanceOf(HTMLTextAreaElement);
      expect(speak).not.toHaveBeenCalled();
      expect(setItem).not.toHaveBeenCalled();
      expect(opened).not.toHaveBeenCalled();
      expect(document.title).not.toContain('Föhn');
      expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain('Föhn');
    });

    it.each([['Haartrockner', '#wort=Haartrockner'], ['Straße', '#wort=Stra%C3%9Fe'], ['crème solaire', '#wort=cr%C3%A8me%20solaire']])('shows „%s“', (expected, hash) => {
      newStart(hash);
      expect(word()).toBe(expected);
    });

    it('replaces a word already shown with a newly arriving one', () => {
      newStart('#wort=F%C3%B6hn');
      history.replaceState(null, '', '#wort=Handtuch');
      window.dispatchEvent(new HashChangeEvent('hashchange'));
      expect(word()).toBe('Handtuch');
      expect(location.hash).toBe('#wort-gefunden');
    });

    it('opens the word search with a notice for an invalid word, without focus, speech or storage', () => {
      for (const hash of ['#wort=', '#wort=%E0%A4%A', '#wort=%253Cb%253E', '#wort=<b>x</b>', '#wort=a%0Ab', '#wort=https%3A%2F%2Fa.de', '#wort=Föhn&x=1', `#wort=${'a'.repeat(31)}`]) {
        newStart(hash);
        expect(q('[data-sh-tafel="wort-finden"]').hidden, hash).toBe(false);
        expect(result().hidden, hash).toBe(true);
        expect(q('[data-sh-wort-status]').textContent, hash).toBe(f.writePage.wortFinden.ungueltig);
        expect(location.hash, hash).toBe('#wort-finden');
        expect(document.activeElement, hash).not.toBe(q('[data-sh-wort-feld]'));
        expect(word()).toBe('');
      }
      expect(speak).not.toHaveBeenCalled();
      expect(localStorage.length).toBe(0);
    });

    it('leaves other hashes alone and shows the word search after reloading the cleaned address', () => {
      newStart('#wort-gefunden');
      expect(q('[data-sh-tafel="wort-finden"]').hidden).toBe(false);
      expect(result().hidden).toBe(true);
      expect(location.hash).toBe('#wort-finden');
      newStart('#abc');
      expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(false);
    });

    it('leads Back to writing and „Anderes Wort suchen“ into the word search, also in a fresh tab', () => {
      newStart('#wort=F%C3%B6hn');
      const button = q('[data-sh-schreib-zurueck]');
      expect(button.textContent!.trim()).toBe(f.writePage.messageWrite);
      button.click();
      expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(false);
      expect(location.hash).toBe('');
      expect(word()).toBe('');
      openWord();
      expect(button.textContent!.trim()).toBe(f.frame.zurueck);

      newStart('#wort=Handtuch');
      q('[data-sh-wort-anderes]').click();
      expect(q('[data-sh-tafel="wort-finden"]').hidden).toBe(false);
      expect(word()).toBe('');
      expect(opened).not.toHaveBeenCalled();
    });

    it('leaves a message draft untouched when showing and leaving', () => {
      sessionStorage.setItem(STORAGE_KEYS.DRAFT, 'Mein Entwurf');
      newStart('#wort=F%C3%B6hn');
      q('[data-sh-wort-anderes]').click();
      expect(sessionStorage.getItem(STORAGE_KEYS.DRAFT)).toBe('Mein Entwurf');
      expect(q<HTMLTextAreaElement>('[data-sh-feld]').value).toBe('Mein Entwurf');
    });

    it('reads aloud only on tap, switches to „Stoppen“ and stops on leaving', () => {
      newStart('#wort=F%C3%B6hn');
      const button = q('[data-sh-wort-vorlesen]');
      expect(button.textContent).toContain(f.frame.readAloud);
      button.click();
      expect(speak).toHaveBeenCalledWith('Föhn');
      vi.mocked(speaksCurrent).mockReturnValue(true);
      document.dispatchEvent(new CustomEvent('sprechhilfe-sprechen'));
      expect(button.textContent).toContain(f.frame.stopp);
      button.click();
      expect(stop).toHaveBeenCalled();
      vi.mocked(speaksCurrent).mockReturnValue(false);
      document.dispatchEvent(new CustomEvent('sprechhilfe-sprechen'));
      expect(button.textContent).toContain(f.frame.readAloud);
      vi.mocked(stop).mockClear();
      q('[data-sh-wort-anderes]').click();
      expect(stop).toHaveBeenCalled();
    });

    it('reports missing sound, keeps the word readable and saving possible', () => {
      newStart('#wort=F%C3%B6hn');
      vi.mocked(speak).mockReturnValueOnce(false);
      q('[data-sh-wort-vorlesen]').click();
      expect(q('[data-sh-wort-ergebnis-status]').textContent).toBe(f.client.soundError);
      expect(word()).toBe('Föhn');
      q('[data-sh-wort-sichern]').click();
      expect(custom()).toEqual(['Föhn']);
    });

    it('saves only on tap, exactly once and like quick add', () => {
      const images = JSON.stringify({ Hallo: { w: 'Hi' } });
      localStorage.setItem(STORAGE_KEYS.SENTENCE_IMAGES, images);
      localStorage.setItem(NAME, JSON.stringify(['Hallo']));
      newStart('#wort=F%C3%B6hn');
      expect(custom()).toEqual(['Hallo']);
      const button = q('[data-sh-wort-sichern]');
      expect(button.textContent).toContain(f.writePage.wortFinden.speichern);
      button.click();
      expect(custom()).toEqual(['Hallo', 'Föhn']);
      expect(button.textContent).toContain(f.writePage.wortFinden.gespeichert);
      expect(button.dataset.gespeichert).toBe('true');
      const o = order();
      expect(o.tafel.r.at(-1)).toBe(sentenceUid('Föhn'));
      expect(o.tafel.aus).not.toContain(sentenceUid('Föhn'));
      expect(o.start).toBeUndefined();
      expect(o.phrases).toBeUndefined();
      expect(localStorage.getItem(STORAGE_KEYS.SENTENCE_IMAGES)).toBe(images);
      button.click();
      expect(custom()).toEqual(['Hallo', 'Föhn']);
    });

    it('creates no duplicate and does not change existing entries', () => {
      localStorage.setItem(NAME, JSON.stringify(['Föhn']));
      const before = JSON.stringify(order());
      newStart('#wort=F%C3%B6hn');
      expect(q('[data-sh-wort-sichern]').textContent).toContain(f.writePage.wortFinden.alreadyStored);
      q('[data-sh-wort-sichern]').click();
      expect(custom()).toEqual(['Föhn']);
      expect(q('[data-sh-wort-sichern]').textContent).toContain(f.writePage.wortFinden.alreadyStored);
      expect(JSON.stringify(order())).toBe(before);
    });

    it('files the saved word for the board, which shows and highlights the page on the next visit', () => {
      newStart('#wort=F%C3%B6hn');
      q('[data-sh-wort-sichern]').click();
      expect(sessionStorage.getItem(STORAGE_KEYS.NEW_SENTENCE)).toBe(sentenceUid('Föhn'));
    });

    it('picks up words from another tab', () => {
      newStart('#wort=F%C3%B6hn');
      localStorage.setItem(NAME, JSON.stringify(['Föhn']));
      window.dispatchEvent(new StorageEvent('storage', { key: NAME }));
      expect(q('[data-sh-wort-sichern]').textContent).toContain(f.writePage.wortFinden.alreadyStored);
    });

    it('respects the collection limit and deletes nothing', () => {
      const full = Array.from({ length: 20 }, (_, i) => `Satz ${i}`);
      localStorage.setItem(NAME, JSON.stringify(full));
      newStart('#wort=F%C3%B6hn');
      q('[data-sh-wort-sichern]').click();
      expect(custom()).toEqual(full);
      expect(q('[data-sh-wort-ergebnis-status]').textContent).toBe(f.client.voll.replace('{max}', '20'));
      expect(q('[data-sh-wort-sichern]').dataset.gespeichert).toBe('false');
      expect(word()).toBe('Föhn');
    });

    it('shows no success on storage errors and leaves no partial collection', () => {
      localStorage.setItem(NAME, JSON.stringify(['Hallo']));
      newStart('#wort=F%C3%B6hn');
      const real = Storage.prototype.setItem;
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) {
        if (k === STORAGE_KEYS.ORDER) throw new DOMException('voll', 'QuotaExceededError');
        return real.call(this, k, v);
      });
      q('[data-sh-wort-sichern]').click();
      expect(q('[data-sh-wort-sichern]').dataset.gespeichert).toBe('false');
      expect(q('[data-sh-wort-ergebnis-status]').textContent).toBe(f.client.saveLocked);
      expect(custom()).toEqual(['Hallo']);
    });

    it('continues the word search with the provider prompt after a backlink too', () => {
      newStart('#wort=F%C3%B6hn');
      q('[data-sh-wort-anderes]').click();
      write('Uhr');
      q('[data-sh-wort-los]').click();
      const prompt = new URL(opened.mock.calls[0][0]).searchParams.get('q')!;
      expect(prompt).toContain(`https://tapforwords.app${f.pfade.schreiben}#wort=`);
      expect(prompt).not.toContain('{');
    });
  });
});

describe.skipIf(!existsSync(pageHelp))('Wort finden: settings and pages', () => {
  const load = (path: string) => new DOMParser().parseFromString(readFileSync(path, 'utf8'), 'text/html');

  it('leads the entry from „Hilfe“ to the subpage, not from settings or „Über“', () => {
    const settings = load(pageHelp);
    expect([...settings.querySelectorAll('.sh a')].some((a) => a.getAttribute('href') === f.pfade.wortFinden)).toBe(false);
    expect(load(dist(`${f.pfade.info.slice(1)}index.html`)).querySelector(`.sh-wege a[href="${f.pfade.wortFinden}"]`)).toBeNull();
    const help = load(dist(`${f.pfade.anleitung.slice(1)}index.html`));
    const entry = help.querySelector<HTMLAnchorElement>(`.sh-wege a[href="${f.pfade.wortFinden}"]`)!;
    expect(entry.textContent).toContain(helpTexts('de').nav.wort);
  });

  it('explains „Wort finden“ on its own page with a privacy link', () => {
    const dok = load(dist(`${f.pfade.wortFinden.slice(1)}index.html`));
    const text = dok.querySelector('main')!.textContent!;
    expect(dok.title).toContain(helpTexts('de').nav.wort);
    expect(dok.querySelector('h1')!.textContent).toContain(helpTexts('de').nav.wort);
    expect(text).toContain('Sie kann auch im Browserverlauf erscheinen.');
    for (const sentence of ['Geben Sie keine Namen, Adressen oder Gesundheitsdaten ein.', 'Ihre Beschreibung wird an ChatGPT gesendet, wenn Sie auf „Mit ChatGPT finden“ tippen.', 'Die Vorschläge können falsch sein.']) expect(text).toContain(sentence);
    expect(text).toContain('Wenn ein Wort als Link angezeigt wird, können Sie darauf tippen.');
    expect(text).toContain('Sie können es vorlesen lassen oder als Kachel speichern.');
    expect(text).not.toContain('temporären Chat');
    expect(dok.querySelectorAll('details')).toHaveLength(0);
    const link = [...dok.querySelectorAll<HTMLAnchorElement>('main a')].find((a) => a.href.startsWith('https://openai.com/'))!;
    expect(link.href).toBe('https://openai.com/policies/eu-privacy-policy/');
    expect(link.textContent).toContain('Datenschutz bei OpenAI');
    expect(dok.querySelector('.sh-zurueck')!.getAttribute('href')).toBe(f.pfade.anleitung);
  });

  it('extends the privacy pages and preloads nothing from the provider', () => {
    for (const p of ['de/privacy', 'privacy', 'fr/privacy']) {
      const html = readFileSync(dist(`${p}/index.html`), 'utf8');
      expect(html, p).toMatch(/ChatGPT/);
      expect(html, p).toContain('OpenAI');
    }
    for (const s of LANGUAGES) {
      const html = readFileSync(dist(`${appContent(s).pfade.schreiben.slice(1)}index.html`), 'utf8');
      expect(html, s).not.toMatch(/rel="(?:preconnect|dns-prefetch|prefetch|preload)"[^>]*(?:chatgpt|openai)/i);
      expect(html, s).not.toMatch(/href="https:\/\/chatgpt\.com/);
    }
  });
});

describe('Shared save operation for new own phrases', () => {
  beforeEach(() => localStorage.clear());
  const read = () => ({
    saetze: JSON.parse(localStorage.getItem(STORAGE_KEYS.SENTENCES) ?? '[]') as string[],
    ordnung: JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDER) ?? '{}'),
  });

  it('appends the phrase to the end of the board and leaves „start“ and „phrases“ untouched', () => {
    localStorage.setItem(STORAGE_KEYS.ORDER, JSON.stringify({ start: { r: ['durst'], aus: [] }, phrases: { r: ['a'], aus: [] } }));
    expect(saveNewSentence('Föhn', ['Hallo'])).toBe('gespeichert');
    const { saetze: sentences, ordnung: order } = read();
    expect(sentences).toEqual(['Hallo', 'Föhn']);
    expect(order.tafel.r.at(-1)).toBe(sentenceUid('Föhn'));
    expect(order.tafel.aus).not.toContain(sentenceUid('Föhn'));
    expect(order.start).toEqual({ r: ['durst'], aus: [] });
    expect(order.phrases).toEqual({ r: ['a'], aus: [] });
  });

  it('detects duplicates and the limit without writing anything', () => {
    expect(saveNewSentence('Hallo', ['Hallo'])).toBe('schon-da');
    expect(saveNewSentence('Neu', Array.from({ length: 20 }, (_, i) => `s${i}`))).toBe('voll');
    expect(localStorage.length).toBe(0);
  });

  it('restores the collection on a storage error', () => {
    localStorage.setItem(STORAGE_KEYS.SENTENCES, JSON.stringify(['Hallo']));
    const real = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) {
      if (k === STORAGE_KEYS.ORDER) throw new DOMException('voll', 'QuotaExceededError');
      return real.call(this, k, v);
    });
    expect(saveNewSentence('Föhn', ['Hallo'])).toBe('nicht-gespeichert');
    expect(read().saetze).toEqual(['Hallo']);
    vi.restoreAllMocks();
  });
});

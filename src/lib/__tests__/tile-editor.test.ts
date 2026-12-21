// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { homePage } from '../client/home';
import { stop } from '../client/speak';
import { STORAGE_KEYS } from '../constants';
import { appContent } from '../app';
import { LANGUAGES } from '../bases';
import { sentenceUid } from '../order';

vi.mock('../client/turnstile', () => ({ botProtection: () => async () => {} }));

const page = resolve(process.cwd(), 'dist/de/index.html');

describe.skipIf(!existsSync(page))('Tile editor: content, listen, save', () => {
  let root: HTMLElement;
  let from: AbortController;
  let announce: { text: string; onstart?: () => void; onend?: () => void }[];
  const q = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const click = (s: string) => q(s).click();
  const button = () => q('[data-sh-blatt] [data-sh-anhoeren]');
  const tap = (text: string) => {
    const field = q<HTMLTextAreaElement>('#sh-neuer-satz');
    field.value = text;
    field.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const start = () => {
    const dok = new DOMParser().parseFromString(readFileSync(page, 'utf8'), 'text/html');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    from = new AbortController();
    homePage(root, from.signal, () => undefined);
    click('[data-sh-kachel-neu]');
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    announce = [];
    const voice = { voiceURI: 'anna', name: 'Anna', lang: 'de-DE', localService: true, default: true };
    vi.stubGlobal('speechSynthesis', { speaking: false, pending: false, paused: false, getVoices: () => [voice], addEventListener: () => undefined, speak: (a: (typeof announce)[number]) => announce.push(a), cancel: () => undefined, resume: () => undefined });
    vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} });
    if (!HTMLDialogElement.prototype.showModal) HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  });
  afterEach(() => {
    stop();
    from.abort();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('no longer has sentence suggestions and puts “Anhören” after the content directly before “Speichern”', () => {
    start();
    expect(root.querySelector('[data-sh-vorschlaege], [data-sh-themen], [data-sh-saetze]')).toBeNull();
    expect(q('[data-sh-bildteil]').compareDocumentPosition(button()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(button().nextElementSibling!.matches('.sh-blatt-fuss')).toBe(true);
  });

  it('starts, stops, returns after the end and reads the changed text next time', async () => {
    start();
    button().click();
    expect(announce).toHaveLength(0);
    tap('Erster Text');
    expect(announce).toHaveLength(0);
    button().click();
    await vi.waitFor(() => expect(announce).toHaveLength(1));
    announce[0].onstart!();
    expect(button().dataset.stopp).toBe('true');
    // Stopping stays reachable even if the field is cleared meanwhile.
    tap('');
    expect(button().getAttribute('aria-disabled')).toBe('false');
    button().click();
    expect(button().dataset.stopp).toBe('false');
    expect(button().getAttribute('aria-disabled')).toBe('true');
    tap('Zweiter Text');
    button().click();
    await vi.waitFor(() => expect(announce).toHaveLength(2));
    expect(announce[1].text).toBe('Zweiter Text');
    announce[1].onstart!();
    announce[1].onend!();
    expect(button().dataset.stopp).toBe('false');
    expect(button().getAttribute('aria-disabled')).toBe('false');
  });

  it('ends the announcement when the editor is closed', async () => {
    start();
    tap('Hallo');
    button().click();
    await vi.waitFor(() => expect(announce).toHaveLength(1));
    announce[0].onstart!();
    click('[data-sh-blatt-zu]');
    click('[data-sh-alarm-ja]');
    expect(button().dataset.stopp).toBe('false');
  });

  it('keeps a tile created earlier from a suggestion editable', () => {
    const sentence = appContent('de').library.byId.get('preis')!.text;
    localStorage.setItem(STORAGE_KEYS.SENTENCES, JSON.stringify([sentence]));
    start();
    click('[data-sh-blatt-zu]');
    const large = q('[data-sh-gross-bearbeiten]');
    large.dataset.shKennung = sentenceUid(sentence);
    large.click();
    expect(q<HTMLTextAreaElement>('#sh-neuer-satz').value).toBe(sentence);
    expect(button().getAttribute('aria-disabled')).toBe('false');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.SENTENCES)!)).toEqual([sentence]);
  });

  const open = (s: string) => q(s).hasAttribute('open');

  it('asks only for unsaved changes and keeps everything on “Weiter bearbeiten”', () => {
    start();
    click('[data-sh-blatt-zu]');
    expect([open('[data-sh-alarm]'), open('[data-sh-blatt]')]).toEqual([false, false]);

    click('[data-sh-kachel-neu]');
    tap('   ');
    click('[data-sh-blatt-zu]');
    expect(open('[data-sh-blatt]')).toBe(false);

    click('[data-sh-kachel-neu]');
    tap('Brille');
    click('[data-sh-blatt-zu]');
    click('[data-sh-blatt-zu]');
    expect(q('[data-sh-alarm-titel]').textContent).toBe('Kachel verwerfen?');
    expect(document.activeElement).toBe(q('[data-sh-alarm-bleiben]'));
    q('[data-sh-alarm]').dispatchEvent(new Event('cancel', { cancelable: true }));
    expect([open('[data-sh-alarm]'), open('[data-sh-blatt]')]).toEqual([false, true]);
    expect(q<HTMLTextAreaElement>('#sh-neuer-satz').value).toBe('Brille');

    tap('');
    click('[data-sh-blatt-zu]');
    expect(open('[data-sh-blatt]')).toBe(false);
  });

  it('discards only the changes on saved tiles and deletes only after confirmation', () => {
    localStorage.setItem(STORAGE_KEYS.SENTENCES, JSON.stringify(['Brille']));
    start();
    click('[data-sh-blatt-zu]');
    const edit = () => {
      const button = q('[data-sh-gross-bearbeiten]');
      button.dataset.shKennung = sentenceUid('Brille');
      button.click();
    };
    edit();
    tap('Lesebrille');
    tap('Brille');
    click('[data-sh-blatt-zu]');
    expect(open('[data-sh-blatt]')).toBe(false);

    edit();
    tap('Lesebrille');
    click('[data-sh-blatt-zu]');
    expect(q('[data-sh-alarm-titel]').textContent).toBe('Änderungen verwerfen?');
    expect(q('[data-sh-alarm-ja]').classList.contains('sh-knopf-gefahr')).toBe(false);
    click('[data-sh-alarm-ja]');
    expect([open('[data-sh-alarm]'), open('[data-sh-blatt]')]).toEqual([false, false]);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.SENTENCES)!)).toEqual(['Brille']);

    edit();
    click('[data-sh-kachel-loeschen]');
    expect(q('[data-sh-alarm-titel]').textContent).toBe('Kachel löschen?');
    expect(q('[data-sh-alarm-bleiben]').textContent).toBe('Abbrechen');
    expect(q('[data-sh-alarm-ja]').classList.contains('sh-knopf-gefahr')).toBe(true);
    click('[data-sh-alarm-ja]');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.SENTENCES)!)).toEqual([]);
  });

  it.each(LANGUAGES)('%s: the button has “Anhören” and “Stoppen” in the page language', (language) => {
    const f = appContent(language);
    const dok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${f.pfade.tafel}index.html`), 'utf8'), 'text/html');
    const spans = [...dok.querySelectorAll('[data-sh-blatt] .sh-anhoeren-knopf span:not(.sh-welle, .sh-welle span)')].map((s) => s.textContent);
    expect(spans).toEqual([f.myPage.listen, f.frame.stopp]);
  });
});

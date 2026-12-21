// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startseite } from '../client/sprechhilfe-startseite';
import { stoppe } from '../client/sprechhilfe-sprechen';
import { STORAGE_KEYS } from '../constants';
import { sprechhilfe } from '../sprechhilfe';
import { SPRACHEN } from '../sprechhilfe-basen';
import { satzKennung } from '../sprechhilfe-ordnung';

vi.mock('../client/turnstile', () => ({ botSchutz: () => async () => {} }));

const seite = resolve(process.cwd(), 'dist/de/index.html');

describe.skipIf(!existsSync(seite))('Kachel-Editor: Inhalt, Anhören, Speichern', () => {
  let root: HTMLElement;
  let ab: AbortController;
  let ansagen: { text: string; onstart?: () => void; onend?: () => void }[];
  const q = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const klick = (s: string) => q(s).click();
  const knopf = () => q('[data-sh-blatt] [data-sh-anhoeren]');
  const tippe = (text: string) => {
    const feld = q<HTMLTextAreaElement>('#sh-neuer-satz');
    feld.value = text;
    feld.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const starte = () => {
    const dok = new DOMParser().parseFromString(readFileSync(seite, 'utf8'), 'text/html');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    ab = new AbortController();
    startseite(root, ab.signal, () => undefined);
    klick('[data-sh-kachel-neu]');
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    ansagen = [];
    const stimme = { voiceURI: 'anna', name: 'Anna', lang: 'de-DE', localService: true, default: true };
    vi.stubGlobal('speechSynthesis', { speaking: false, pending: false, paused: false, getVoices: () => [stimme], addEventListener: () => undefined, speak: (a: (typeof ansagen)[number]) => ansagen.push(a), cancel: () => undefined, resume: () => undefined });
    vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} });
    if (!HTMLDialogElement.prototype.showModal) HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  });
  afterEach(() => {
    stoppe();
    ab.abort();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('hat keine Satzvorschläge mehr und stellt „Anhören“ nach den Inhalten direkt vor „Speichern“', () => {
    starte();
    expect(root.querySelector('[data-sh-vorschlaege], [data-sh-themen], [data-sh-saetze]')).toBeNull();
    expect(q('[data-sh-bildteil]').compareDocumentPosition(knopf()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(knopf().nextElementSibling!.matches('.sh-blatt-fuss')).toBe(true);
  });

  it('startet, stoppt, kehrt nach dem Ende zurück und liest beim nächsten Mal den geänderten Text', async () => {
    starte();
    knopf().click();
    expect(ansagen).toHaveLength(0);
    tippe('Erster Text');
    expect(ansagen).toHaveLength(0);
    knopf().click();
    await vi.waitFor(() => expect(ansagen).toHaveLength(1));
    ansagen[0].onstart!();
    expect(knopf().dataset.stopp).toBe('true');
    // Stoppen bleibt erreichbar, auch wenn das Feld währenddessen geleert wird.
    tippe('');
    expect(knopf().getAttribute('aria-disabled')).toBe('false');
    knopf().click();
    expect(knopf().dataset.stopp).toBe('false');
    expect(knopf().getAttribute('aria-disabled')).toBe('true');
    tippe('Zweiter Text');
    knopf().click();
    await vi.waitFor(() => expect(ansagen).toHaveLength(2));
    expect(ansagen[1].text).toBe('Zweiter Text');
    ansagen[1].onstart!();
    ansagen[1].onend!();
    expect(knopf().dataset.stopp).toBe('false');
    expect(knopf().getAttribute('aria-disabled')).toBe('false');
  });

  it('beendet die Ansage beim Schließen des Editors', async () => {
    starte();
    tippe('Hallo');
    knopf().click();
    await vi.waitFor(() => expect(ansagen).toHaveLength(1));
    ansagen[0].onstart!();
    klick('[data-sh-blatt-zu]');
    klick('[data-sh-alarm-ja]');
    expect(knopf().dataset.stopp).toBe('false');
  });

  it('hält eine früher aus einem Vorschlag entstandene Kachel bearbeitbar', () => {
    const satz = sprechhilfe('de').bibliothek.nachId.get('preis')!.text;
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify([satz]));
    starte();
    klick('[data-sh-blatt-zu]');
    const gross = q('[data-sh-gross-bearbeiten]');
    gross.dataset.shKennung = satzKennung(satz);
    gross.click();
    expect(q<HTMLTextAreaElement>('#sh-neuer-satz').value).toBe(satz);
    expect(knopf().getAttribute('aria-disabled')).toBe('false');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_SAETZE)!)).toEqual([satz]);
  });

  const offen = (s: string) => q(s).hasAttribute('open');

  it('fragt nur bei ungespeicherten Änderungen und behält bei „Weiter bearbeiten“ alles', () => {
    starte();
    klick('[data-sh-blatt-zu]');
    expect([offen('[data-sh-alarm]'), offen('[data-sh-blatt]')]).toEqual([false, false]);

    klick('[data-sh-kachel-neu]');
    tippe('   ');
    klick('[data-sh-blatt-zu]');
    expect(offen('[data-sh-blatt]')).toBe(false);

    klick('[data-sh-kachel-neu]');
    tippe('Brille');
    klick('[data-sh-blatt-zu]');
    klick('[data-sh-blatt-zu]');
    expect(q('[data-sh-alarm-titel]').textContent).toBe('Kachel verwerfen?');
    expect(document.activeElement).toBe(q('[data-sh-alarm-bleiben]'));
    q('[data-sh-alarm]').dispatchEvent(new Event('cancel', { cancelable: true }));
    expect([offen('[data-sh-alarm]'), offen('[data-sh-blatt]')]).toEqual([false, true]);
    expect(q<HTMLTextAreaElement>('#sh-neuer-satz').value).toBe('Brille');

    tippe('');
    klick('[data-sh-blatt-zu]');
    expect(offen('[data-sh-blatt]')).toBe(false);
  });

  it('verwirft an gespeicherten Kacheln nur die Änderungen und löscht erst nach der Rückfrage', () => {
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify(['Brille']));
    starte();
    klick('[data-sh-blatt-zu]');
    const bearbeite = () => {
      const knopf = q('[data-sh-gross-bearbeiten]');
      knopf.dataset.shKennung = satzKennung('Brille');
      knopf.click();
    };
    bearbeite();
    tippe('Lesebrille');
    tippe('Brille');
    klick('[data-sh-blatt-zu]');
    expect(offen('[data-sh-blatt]')).toBe(false);

    bearbeite();
    tippe('Lesebrille');
    klick('[data-sh-blatt-zu]');
    expect(q('[data-sh-alarm-titel]').textContent).toBe('Änderungen verwerfen?');
    expect(q('[data-sh-alarm-ja]').classList.contains('sh-knopf-gefahr')).toBe(false);
    klick('[data-sh-alarm-ja]');
    expect([offen('[data-sh-alarm]'), offen('[data-sh-blatt]')]).toEqual([false, false]);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_SAETZE)!)).toEqual(['Brille']);

    bearbeite();
    klick('[data-sh-kachel-loeschen]');
    expect(q('[data-sh-alarm-titel]').textContent).toBe('Kachel löschen?');
    expect(q('[data-sh-alarm-bleiben]').textContent).toBe('Abbrechen');
    expect(q('[data-sh-alarm-ja]').classList.contains('sh-knopf-gefahr')).toBe(true);
    klick('[data-sh-alarm-ja]');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_SAETZE)!)).toEqual([]);
  });

  it.each(SPRACHEN)('%s: der Knopf hat „Anhören“ und „Stoppen“ in der Seitensprache', (sprache) => {
    const f = sprechhilfe(sprache);
    const dok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${f.pfade.tafel}index.html`), 'utf8'), 'text/html');
    const spans = [...dok.querySelectorAll('[data-sh-blatt] .sh-anhoeren-knopf span:not(.sh-welle, .sh-welle span)')].map((s) => s.textContent);
    expect(spans).toEqual([f.meineseite.anhoeren, f.rahmen.stopp]);
  });
});

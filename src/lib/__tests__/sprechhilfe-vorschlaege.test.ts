// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startseite } from '../client/sprechhilfe-startseite';
import { STORAGE_KEYS } from '../constants';
import { bildwahl, sprechhilfe } from '../sprechhilfe';
import { SPRACHEN } from '../sprechhilfe-basen';
import { satzKennung } from '../sprechhilfe-ordnung';
import { VORSCHLAG_THEMEN } from '../sprechhilfe-vorschlaege';

vi.mock('../client/turnstile', () => ({ botSchutz: () => async () => {} }));

const alle = VORSCHLAG_THEMEN.flatMap((th) => th.aussagen);

describe('Satzvorschläge: Daten', () => {
  it('hat sieben Themen mit 48 eindeutigen Kennungen', () => {
    expect(VORSCHLAG_THEMEN).toHaveLength(7);
    expect(alle).toHaveLength(48);
    expect(new Set(alle).size).toBe(48);
  });

  it.each(SPRACHEN)('%s: jede Kennung hat Satz, kurzes Wort und ein wählbares Bild; alle Themen haben einen Titel', (sprache) => {
    const f = sprechhilfe(sprache);
    const wahl = new Set(bildwahl(sprache).map((b) => b.name));
    for (const id of alle) {
      const a = f.bibliothek.nachId.get(id);
      expect(a, id).toBeDefined();
      expect(a!.text.trim(), id).not.toBe('');
      expect(a!.wort.replace(/\u00ad/g, '').length, id).toBeLessThanOrEqual(16);
      expect(a!.symbol?.startsWith('bild:'), id).toBe(true);
      expect(wahl.has(a!.symbol!.slice(5)), id).toBe(true);
    }
    for (const th of VORSCHLAG_THEMEN) expect(f.tafelwerkzeuge.themen[th.id].trim()).not.toBe('');
  });
});

const seite = resolve(process.cwd(), 'dist/de/index.html');

describe.skipIf(!existsSync(seite))('Satzvorschläge im Blatt „Neue Kachel“', () => {
  let root: HTMLElement;
  let ab: AbortController;
  const f = sprechhilfe('de');
  const q = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const satz = () => q<HTMLTextAreaElement>('#sh-neuer-satz');
  const wort = () => q<HTMLInputElement>('#sh-wort');
  const bild = () => root.querySelector<HTMLElement>('[data-sh-symbol][aria-pressed="true"]')?.dataset.shSymbol ?? '';
  const oeffne = () => {
    q('[data-sh-kachel-neu]').click();
  };
  const zuThemen = () => q('[data-sh-vorschlaege]').click();
  const thema = (id: string) => q(`[data-sh-thema="${id}"]`).click();
  const vorschlag = (id: string) => q(`[data-sh-vorschlag="${id}"]`).click();
  const zurueck = () => q('[data-sh-blatt-zu]').click();
  const text = (id: string) => f.bibliothek.nachId.get(id)!.text;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    const dok = new DOMParser().parseFromString(readFileSync(seite, 'utf8'), 'text/html');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    ab = new AbortController();
    startseite(root, ab.signal, () => undefined);
    if (!HTMLDialogElement.prototype.showModal) HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
    oeffne();
  });
  afterEach(() => {
    ab.abort();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('zeigt den Einstieg nur bei „Neue Kachel“', () => {
    expect(q('[data-sh-vorschlaege]').hidden).toBe(false);
    expect(q('[data-sh-kachelfelder]').hidden).toBe(true);
  });

  it('übernimmt Satz, Wort und Bild, zeigt das Wortfeld und speichert nichts', () => {
    zuThemen();
    expect(q('[data-sh-themen]').hidden).toBe(false);
    expect(q('[data-sh-blatt-titel]').textContent).toBe(f.meineseite.satzvorschlaege);
    thema('alltag');
    expect(q('[data-sh-blatt-titel]').textContent).toContain(f.tafelwerkzeuge.themen.alltag);
    vorschlag('muede');
    expect(satz().value).toBe(text('muede'));
    expect(wort().value).toBe(f.bibliothek.nachId.get('muede')!.wort.replace(/\u00ad/g, ''));
    expect(bild()).toBe('muede');
    expect(q('[data-sh-kachelfelder]').hidden).toBe(false);
    expect(q('[data-sh-neu]').hidden).toBe(false);
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_SAETZE)).toBeNull();
    // Nicht ins Textfeld: Die Tastatur verdeckte sonst den übernommenen Satz und sein Bild.
    expect(document.activeElement).toBe(q('[data-sh-anhoeren]'));
    expect(q('[data-sh-bild-vorschau]').hidden).toBe(false);
  });

  it('ersetzt vorhandenen Text mit Hinweis und stellt ihn auf „Rückgängig“ wieder her', () => {
    satz().value = 'Mein eigener Satz';
    wort().value = 'Eigen';
    zuThemen();
    thema('alltag');
    vorschlag('kalt');
    expect(q('[data-sh-ersetzt]').hidden).toBe(false);
    expect(q('[data-sh-ersetzt-text]').textContent).toBe(f.client.textErsetzt);
    q('[data-sh-ersetzt-zurueck]').click();
    expect(satz().value).toBe('Mein eigener Satz');
    expect(wort().value).toBe('Eigen');
    expect(bild()).toBe('');
    expect(q('[data-sh-ersetzt]').hidden).toBe(true);
  });

  it('geht Ebene für Ebene zurück und fragt erst danach nach dem Verwerfen', () => {
    zuThemen();
    thema('familie');
    zurueck();
    expect(q('[data-sh-themen]').hidden).toBe(false);
    expect(document.activeElement).toBe(q('[data-sh-thema="familie"]'));
    zurueck();
    expect(q('[data-sh-neu]').hidden).toBe(false);
    expect(document.activeElement).toBe(q('[data-sh-vorschlaege]'));
    zuThemen();
    thema('familie');
    vorschlag('zusammen');
    zurueck();
    expect(q('[data-sh-verwerfen-frage]').hidden).toBe(false);
    q('[data-sh-verwerfen]').click();
    expect(q<HTMLDialogElement>('dialog[data-sh-blatt]').hasAttribute('open')).toBe(false);
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_SAETZE)).toBeNull();
  });

  it('meldet „schon da“, wenn der Satz bereits als eigene Kachel existiert', async () => {
    const f2 = sprechhilfe('de');
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify([text('preis')]));
    document.body.innerHTML = '';
    ab.abort();
    const dok = new DOMParser().parseFromString(readFileSync(seite, 'utf8'), 'text/html');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    ab = new AbortController();
    startseite(root, ab.signal, () => undefined);
    oeffne();
    zuThemen();
    thema('einkaufen');
    vorschlag('preis');
    q<HTMLFormElement>('[data-sh-neu]').dispatchEvent(new Event('submit', { cancelable: true }));
    await vi.waitFor(() => expect(q('[data-sh-fehler]').textContent).toBe(f2.client.schonDa));
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_SAETZE)!)).toEqual([text('preis')]);
  });

  it('speichert die Übernahme als eigene Kachel mit Wort und Bild', () => {
    zuThemen();
    thema('einkaufen');
    vorschlag('preis');
    q<HTMLFormElement>('[data-sh-neu]').dispatchEvent(new Event('submit', { cancelable: true }));
    return vi.waitFor(() => {
      expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_SAETZE)!)).toEqual([text('preis')]);
      const bilder = JSON.parse(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_SATZBILDER)!);
      expect(JSON.stringify(bilder)).toContain('preis');
      expect(satzKennung(text('preis'))).toBeTruthy();
    });
  });
});

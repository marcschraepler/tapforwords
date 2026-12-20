// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startseite } from '../client/sprechhilfe-startseite';
import { STORAGE_KEYS } from '../constants';
import { STANDARD_START_IDS } from '../sprechhilfe-bibliothek';
import { ladeOrdnung, TAFEL } from '../sprechhilfe-ordnung';
import { sprechhilfe } from '../sprechhilfe';

vi.mock('../client/turnstile', () => ({ botSchutz: () => async () => {} }));

const seite = resolve(process.cwd(), 'dist/de/index.html');

describe.skipIf(!existsSync(seite))('Tafel: Kacheln anordnen im DOM', () => {
  let root: HTMLElement;
  let ab: AbortController;
  const f = sprechhilfe('de');
  const w = f.tafelwerkzeuge;
  const q = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const kachel = (k: string) => q(`[data-sh-kacheln] > li[data-sh-id="${k}"]`);
  const wort = (k: string) => kachel(k).querySelector('.sh-wort')!.textContent!.trim();
  const antippen = (k: string) => kachel(k).querySelector<HTMLElement>('.sh-kachel')!.click();
  const gespeichert = () => ladeOrdnung(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG))[TAFEL];
  const modus = () => root.dataset.shModus;
  const starte = (hash = '') => {
    history.replaceState(null, '', hash || '/');
    const dok = new DOMParser().parseFromString(readFileSync(seite, 'utf8'), 'text/html');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    ab = new AbortController();
    startseite(root, ab.signal, () => undefined);
  };
  const starteImModus = async () => {
    starte('#kacheln-anordnen');
    await vi.waitFor(() => expect(modus()).toBe('anordnen'));
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => {
    ab.abort();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    history.replaceState(null, '', '/');
  });

  it('startet über den Anker mit Titel und erster Anweisung', async () => {
    await starteImModus();
    expect(q('.sh-titel').textContent).toBe(w.kachelnAnordnen);
    expect(q('[data-sh-anordnen-text]').textContent).toBe(w.waehleErste);
    expect(q('[data-sh-anordnen]').hidden).toBe(false);
    expect(q('[data-sh-anordnen-fertig]').hidden).toBe(false);
  });

  it('markiert die Kachel, ohne sie zu öffnen, und hebt die Wahl beim erneuten Tippen auf', async () => {
    await starteImModus();
    let geklickt = false;
    root.addEventListener('click', () => (geklickt = true));
    antippen('hilfe');
    expect(geklickt).toBe(false);
    expect(kachel('hilfe').querySelector('.sh-kachel')!.getAttribute('aria-pressed')).toBe('true');
    expect(kachel('hilfe').querySelectorAll('.sh-anordnen-haken')).toHaveLength(1);
    expect(q('[data-sh-anordnen-text]').textContent).toContain(wort('hilfe'));
    antippen('hilfe');
    expect(kachel('hilfe').querySelector('.sh-kachel')!.getAttribute('aria-pressed')).toBe('false');
    expect(q('[data-sh-anordnen-text]').textContent).toBe(w.waehleErste);
  });

  it('fragt nach der zweiten Kachel, kennt „Andere Kachel“ und tauscht dann nur die zwei Plätze', async () => {
    await starteImModus();
    antippen('hilfe');
    antippen('durst');
    expect(q('[data-sh-anordnen-text]').textContent).toBe(w.tauschFrage.replace('{a}', wort('hilfe')).replace('{b}', wort('durst')));
    expect(document.activeElement).toBe(q('[data-sh-anordnen-tauschen]'));
    q('[data-sh-anordnen-andere]').click();
    expect(q('[data-sh-anordnen-knoepfe]').hidden).toBe(true);
    expect(kachel('hilfe').hasAttribute('data-sh-gewaehlt')).toBe(true);
    antippen('durst');
    const vorher = [...STANDARD_START_IDS];
    q('[data-sh-anordnen-tauschen]').click();
    const nachher = gespeichert()!;
    expect(nachher.fest).toBe(true);
    const erwartet = [...vorher];
    const [i, j] = [vorher.indexOf('hilfe'), vorher.indexOf('durst')];
    [erwartet[i], erwartet[j]] = [vorher[j]!, vorher[i]!];
    expect(nachher.r.filter((k) => vorher.includes(k))).toEqual(erwartet);
    expect(q('[data-sh-rueckgaengig]').hidden).toBe(false);
  });

  it('stellt mit „Rückgängig“ den früheren Eintrag wieder her', async () => {
    await starteImModus();
    antippen('hilfe');
    antippen('durst');
    q('[data-sh-anordnen-tauschen]').click();
    q('[data-sh-rueck-knopf]').click();
    await vi.waitFor(() => expect(gespeichert()!.fest).toBeUndefined());
    expect(gespeichert()!.r.slice(0, STANDARD_START_IDS.length)).toEqual([...STANDARD_START_IDS]);
  });

  it('lässt die Reihenfolge unverändert und zeigt den Speicherfehler, wenn der Browser das Speichern verweigert', async () => {
    await starteImModus();
    antippen('hilfe');
    antippen('durst');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('voll', 'QuotaExceededError');
    });
    q('[data-sh-anordnen-tauschen]').click();
    expect(q('[data-sh-speicherfehler]').hidden).toBe(false);
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)).toBeNull();
  });

  it('startet nicht, wenn weniger als zwei Kacheln sichtbar sind, und entfernt den Anker', async () => {
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ tafel: { r: [...STANDARD_START_IDS], aus: STANDARD_START_IDS.filter((k) => k !== 'hilfe') } }));
    starte('#kacheln-anordnen');
    await vi.waitFor(() => expect(location.hash).toBe(''));
    expect(modus()).toBeUndefined();
  });

  it('beendet den Modus mit „Fertig“', async () => {
    await starteImModus();
    q('[data-sh-anordnen-fertig]').click();
    expect(modus()).toBeUndefined();
    expect(q('.sh-titel').textContent).toBe(f.name);
    expect(location.hash).toBe('');
  });

  describe('aus dem Blatt „Satz bearbeiten“', () => {
    const oeffne = (k: string) => {
      q('[data-sh-gross-bearbeiten]').dataset.shKennung = k;
      q('[data-sh-gross-bearbeiten]').click();
    };

    it('zeigt „Position ändern“ nur bei vorhandenen Kacheln und startet den Modus mit vorgewählter Kachel', async () => {
      starte();
      q('[data-sh-kachel-neu]').click();
      expect(q('[data-sh-position]').hidden).toBe(true);
      q('[data-sh-blatt-zu]').click();
      oeffne('hilfe');
      expect(q('[data-sh-position]').hidden).toBe(false);
      q('[data-sh-position]').click();
      await vi.waitFor(() => expect(modus()).toBe('anordnen'));
      expect(kachel('hilfe').hasAttribute('data-sh-gewaehlt')).toBe(true);
    });

    it('fragt bei ungespeicherten Änderungen erst nach: „Weiter bearbeiten“ bleibt, „Verwerfen“ startet den Modus', async () => {
      starte();
      oeffne('hilfe');
      const wortFeld = q<HTMLInputElement>('#sh-wort');
      wortFeld.value = 'Geändert';
      q('[data-sh-position]').click();
      expect(q('[data-sh-verwerfen-frage]').hidden).toBe(false);
      q('[data-sh-weiter]').click();
      expect(modus()).toBeUndefined();
      q('[data-sh-position]').click();
      q('[data-sh-verwerfen]').click();
      await vi.waitFor(() => expect(modus()).toBe('anordnen'));
    });
  });
});

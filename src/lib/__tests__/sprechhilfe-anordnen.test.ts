// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { kachelRaster } from '../client/sprechhilfe-kacheln';
import { startseite } from '../client/sprechhilfe-startseite';
import { STORAGE_KEYS } from '../constants';
import { STANDARD_START_IDS } from '../sprechhilfe-bibliothek';
import { ladeOrdnung, TAFEL } from '../sprechhilfe-ordnung';
import { SPRACHEN, sprechhilfe } from '../sprechhilfe';

vi.mock('../client/turnstile', () => ({ botSchutz: () => async () => {} }));

const seite = resolve(process.cwd(), 'dist/de/index.html');

describe.skipIf(!existsSync(seite))('Tafel: Kacheln anordnen im DOM', () => {
  let root: HTMLElement;
  let ab: AbortController;
  const f = sprechhilfe('de');
  const w = f.tafelwerkzeuge;
  const q = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const kachel = (k: string) => q(`.sh-anordnen-kachel[data-kennung="${k}"]`);
  const antippen = (k: string) => kachel(k).click();
  const folge = () => [...root.querySelectorAll<HTMLElement>('.sh-anordnen-kachel')].map((el) => el.dataset.kennung);
  const getauschte = (a: string, b: string) => STANDARD_START_IDS.map((k) => (k === a ? b : k === b ? a : k));
  const gespeichert = () => ladeOrdnung(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG))[TAFEL];
  const modus = () => root.dataset.shModus;
  const stufe = (g: string) => q(`[data-sh-groesse-wahl="${g}"]`);
  const gewaehlteStufe = () => [...root.querySelectorAll<HTMLElement>('[data-sh-groesse-wahl][aria-checked="true"]')].map((k) => k.dataset.shGroesseWahl);
  const seitenzahl = () => root.querySelectorAll('.sh-uebersicht ul').length;
  const gemerkteGroesse = () => localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE);
  const starte = (hash = '', groesse = '') => {
    history.replaceState(null, '', hash || '/');
    const dok = new DOMParser().parseFromString(readFileSync(seite, 'utf8'), 'text/html');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    if (groesse) q('[data-sh-kacheln]').dataset.shGroesse = groesse;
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

  it('startet über den Anker mit Titel, Hinweis und allen Kacheln nach Seiten', async () => {
    await starteImModus();
    expect(q('.sh-titel').textContent).toBe(w.kachelnAnpassen);
    expect(q('[data-sh-anordnen-text]').textContent).toBe(w.anordnenHinweis);
    expect(q('[data-sh-anordnen]').hidden).toBe(false);
    expect(q('[data-sh-uebersicht]').hidden).toBe(false);
    expect([...root.querySelectorAll('.sh-uebersicht h2')].map((h) => h.textContent)).toEqual(['Startseite', 'Seite 2', 'Seite 3']);
    expect(folge()).toEqual([...STANDARD_START_IDS]);
    expect(root.querySelectorAll('.sh-anordnen-kachel > .sh-anordnen-griff[aria-hidden="true"]')).toHaveLength(18);
  });

  it('bietet „Anpassen“ auch bei nur einer Seite an, ohne Knöpfe zum Blättern', () => {
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ tafel: { r: [...STANDARD_START_IDS], aus: STANDARD_START_IDS.slice(3) } }));
    starte();
    kachelRaster(root, ab.signal);
    const leiste = q('[data-sh-blaettern]');
    expect(leiste.hidden).toBe(false);
    expect(leiste.hasAttribute('data-eine')).toBe(true);
    expect(q('[data-sh-anordnen-start]').hidden).toBe(false);
  });

  it('startet über den Knopf auf der Tafel', async () => {
    starte();
    q('[data-sh-anordnen-start]').click();
    await vi.waitFor(() => expect(modus()).toBe('anordnen'));
  });

  it.each([
    ['gross', 5],
    ['sehr-gross', 9],
  ])('teilt die Übersicht bei „%s“ wie die Tafel', async (groesse, seiten) => {
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE, groesse);
    starte('#kacheln-anordnen', groesse);
    await vi.waitFor(() => expect(modus()).toBe('anordnen'));
    expect(root.querySelectorAll('.sh-uebersicht ul')).toHaveLength(seiten);
    expect(folge()).toEqual([...STANDARD_START_IDS]);
  });

  it('zeigt eigene Kacheln an ihrem Platz und lässt die Lücke ihrer Seite beim Tausch stehen', async () => {
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify(['Eins', 'Zwei']));
    await starteImModus();
    const groessen = () => [...root.querySelectorAll('.sh-uebersicht ul')].map((u) => u.children.length);
    expect(groessen()).toEqual([6, 2, 6, 6]);
    const eigene = folge()[6]!;
    antippen('hilfe');
    antippen(eigene);
    expect(groessen()).toEqual([6, 2, 6, 6]);
    expect(folge()[0]).toBe(eigene);
    expect(folge()[6]).toBe('hilfe');
  });

  it('markiert die Kachel, ohne zu sprechen, und hebt die Wahl beim erneuten Tippen auf', async () => {
    await starteImModus();
    antippen('hilfe');
    expect(kachel('hilfe').getAttribute('aria-pressed')).toBe('true');
    expect(kachel('hilfe').querySelectorAll('.sh-anordnen-haken')).toHaveLength(1);
    expect(kachel('hilfe').closest('[data-satz]')).toBeNull();
    expect(q('[data-sh-anordnen-text]').textContent).toBe(w.waehleZweite);
    antippen('hilfe');
    expect(kachel('hilfe').getAttribute('aria-pressed')).toBe('false');
    expect(q('[data-sh-anordnen-text]').textContent).toBe(w.anordnenHinweis);
  });

  it('tauscht beim zweiten Tipp nur die zwei Plätze, bleibt im Modus und speichert erst mit „Fertig“', async () => {
    await starteImModus();
    antippen('hilfe');
    antippen('durst');
    const erwartet = getauschte('hilfe', 'durst');
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)).toBeNull();
    expect(folge()).toEqual(erwartet);
    expect(modus()).toBe('anordnen');
    expect(document.activeElement).toBe(kachel('hilfe'));
    expect(q('[data-sh-rueckgaengig]').hidden).toBe(true);
    q('[data-sh-anordnen-fertig]').click();
    expect(modus()).toBeUndefined();
    expect(gespeichert()!.fest).toBe(true);
    expect(gespeichert()!.r.filter((k) => STANDARD_START_IDS.includes(k))).toEqual(erwartet);
  });

  it('speichert mehrere Tausche genau so, wie die Übersicht sie zeigt, auch mit eigenen Kacheln', async () => {
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify(['Eins', 'Zwei']));
    await starteImModus();
    const seiten = () => [...root.querySelectorAll('.sh-uebersicht ul')].map((u) => [...u.querySelectorAll<HTMLElement>('.sh-anordnen-kachel')].map((k) => k.dataset.kennung));
    const eigene = folge()[6]!;
    for (const [a, b] of [['hilfe', eigene], ['durst', 'hilfe'], [eigene, 'hunger']]) {
      antippen(a);
      antippen(b);
    }
    const gezeigt = seiten();
    q('[data-sh-anordnen-fertig]').click();
    ab.abort();
    document.body.innerHTML = '';
    await starteImModus();
    expect(seiten()).toEqual(gezeigt);
  });

  it.each([
    ['ohne gespeicherte Reihenfolge', null],
    ['mit gespeicherter Reihenfolge', JSON.stringify({ tafel: { r: [...STANDARD_START_IDS].reverse(), aus: ['hunger'], fest: true } })],
  ])('„Abbrechen“ verwirft nach mehreren Tauschen und „Rückgängig“ alles (%s)', async (_, stand) => {
    if (stand) localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, stand);
    await starteImModus();
    const vorher = folge();
    for (const [a, b] of [['hilfe', 'durst'], ['toilette', 'hilfe'], ['durst', 'toilette']]) {
      antippen(a);
      antippen(b);
    }
    q('[data-sh-anordnen-zurueck]').click();
    antippen('hilfe');
    antippen(vorher[8]!);
    antippen('durst');
    expect(folge()).not.toEqual(vorher);
    q('[data-sh-anordnen-abbrechen]').click();
    expect(modus()).toBeUndefined();
    expect(q('[data-sh-anordnen-abbrechen]').hidden).toBe(true);
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)).toBe(stand);
    q('[data-sh-anordnen-start]').click();
    await vi.waitFor(() => expect(modus()).toBe('anordnen'));
    expect(folge()).toEqual(vorher);
    expect(q('[data-sh-anordnen-zurueck]').getAttribute('aria-disabled')).toBe('true');
  });

  it.each(SPRACHEN)('beschriftet „Abbrechen“ und „Rückgängig“ verschieden (%s)', (sprache) => {
    const dok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${sprechhilfe(sprache).pfade.tafel}index.html`), 'utf8'), 'text/html');
    starte();
    const [a, b] = ['abbrechen', 'zurueck'].map((n) => dok.querySelector(`[data-sh-anordnen-${n}]`)!.textContent!.trim());
    expect(a).not.toBe('');
    expect(a).not.toBe(b);
  });

  it('nimmt mit „Rückgängig“ jeden Tausch einzeln zurück', async () => {
    await starteImModus();
    const zurueck = q('[data-sh-anordnen-zurueck]');
    expect(zurueck.getAttribute('aria-disabled')).toBe('true');
    antippen('hilfe');
    antippen('durst');
    const nachEinem = folge();
    antippen('toilette');
    antippen('hunger');
    zurueck.click();
    expect(folge()).toEqual(nachEinem);
    expect(zurueck.getAttribute('aria-disabled')).toBe('false');
    zurueck.click();
    expect(folge()).toEqual([...STANDARD_START_IDS]);
    expect(zurueck.getAttribute('aria-disabled')).toBe('true');
    zurueck.click();
    expect(folge()).toEqual([...STANDARD_START_IDS]);
  });

  it('zeigt den Speicherfehler bei „Fertig“ und behält den Entwurf, wenn der Browser das Speichern verweigert', async () => {
    await starteImModus();
    antippen('hilfe');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('voll', 'QuotaExceededError');
    });
    antippen('durst');
    q('[data-sh-anordnen-fertig]').click();
    expect(q('[data-sh-speicherfehler]').hidden).toBe(false);
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)).toBeNull();
    expect(modus()).toBe('anordnen');
    expect(folge()).toEqual(getauschte('hilfe', 'durst'));
    expect(q('[data-sh-anordnen-zurueck]').getAttribute('aria-disabled')).toBe('false');
    q('[data-sh-anordnen-abbrechen]').click();
    expect(modus()).toBeUndefined();
    expect(q('[data-sh-speicherfehler]').hidden).toBe(true);
  });

  const nurDiese = (ids: string[]) => localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ tafel: { r: [...STANDARD_START_IDS], aus: STANDARD_START_IDS.filter((k) => !ids.includes(k)) } }));

  it('startet auch ohne sichtbare Kachel, damit man ausgeblendete zurückholen kann', async () => {
    nurDiese([]);
    await starteImModus();
    expect(q('[data-sh-anordnen-start]').hidden).toBe(false);
    const zurueckholen = q('[data-sh-anordnen-ausgeblendete]');
    expect(zurueckholen.hidden).toBe(false);
    expect(zurueckholen.querySelector('[data-sh-zahl]')!.textContent).toBe(`(${STANDARD_START_IDS.length})`);
    zurueckholen.click();
    expect(q('dialog[data-sh-ausgeblendete-blatt]').hasAttribute('open')).toBe(true);
    q('[data-sh-einblenden]').click();
    expect(folge()).toHaveLength(1);
    q('[data-sh-anordnen-abbrechen]').click();
    expect(zurueckholen.hidden).toBe(true);
  });

  it('zeigt ohne ausgeblendete Kacheln keinen Rückholknopf', async () => {
    await starteImModus();
    expect(q('[data-sh-anordnen-ausgeblendete]').hidden).toBe(true);
  });

  it('lässt auch bei einer einzigen Kachel die Größe wählen, ohne zum Tauschen aufzufordern', async () => {
    nurDiese(['hilfe']);
    await starteImModus();
    expect(q('[data-sh-anordnen-text]').textContent).toBe('');
    stufe('gross').click();
    q('[data-sh-anordnen-fertig]').click();
    expect(gemerkteGroesse()).toBe('gross');
  });

  describe('Größe und Reihenfolge zusammen', () => {
    it('gruppiert sofort neu, behält die Reihenfolge und speichert erst mit „Fertig“', async () => {
      await starteImModus();
      expect(gewaehlteStufe()).toEqual(['standard']);
      for (const [g, n] of [['gross', 5], ['sehr-gross', 9], ['standard', 3], ['gross', 5]] as const) {
        stufe(g).click();
        expect(gewaehlteStufe()).toEqual([g]);
        expect(seitenzahl()).toBe(n);
        expect(folge()).toEqual([...STANDARD_START_IDS]);
      }
      expect(gemerkteGroesse()).toBeNull();
      expect(q('[data-sh-kacheln]').dataset.shGroesse).toBeUndefined();
      q('[data-sh-anordnen-fertig]').click();
      expect(modus()).toBeUndefined();
      expect(gemerkteGroesse()).toBe('gross');
      expect(q('[data-sh-kacheln]').dataset.shGroesse).toBe('gross');
      expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)).toBeNull();
    });

    it('lässt die Größe unberührt, wenn nur getauscht wurde', async () => {
      localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE, 'gross');
      starte('#kacheln-anordnen', 'gross');
      await vi.waitFor(() => expect(modus()).toBe('anordnen'));
      antippen('hilfe');
      antippen('durst');
      q('[data-sh-anordnen-fertig]').click();
      expect(gemerkteGroesse()).toBe('gross');
      expect(gespeichert()!.r.filter((k) => STANDARD_START_IDS.includes(k))).toEqual(getauschte('hilfe', 'durst'));
    });

    it('speichert Tausch, Größe und Tausch zusammen; eigene Kacheln und Lücken bleiben', async () => {
      localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify(['Eins', 'Zwei']));
      await starteImModus();
      const eigene = folge()[6]!;
      antippen('hilfe');
      antippen(eigene);
      stufe('gross').click();
      antippen('durst');
      antippen('hunger');
      const gezeigt = folge();
      expect(gezeigt).toHaveLength(20);
      expect(seitenzahl()).toBe(5);
      q('[data-sh-anordnen-fertig]').click();
      ab.abort();
      document.body.innerHTML = '';
      starte('#kacheln-anordnen', gemerkteGroesse()!);
      await vi.waitFor(() => expect(modus()).toBe('anordnen'));
      expect(folge()).toEqual(gezeigt);
      expect(seitenzahl()).toBe(5);
      stufe('standard').click();
      expect(folge()).toEqual(gezeigt);
      expect([...root.querySelectorAll('.sh-uebersicht ul')].map((u) => u.children.length)).toEqual([6, 2, 6, 6]);
    });

    it('nimmt Größenwechsel und Tausche in umgekehrter Folge zurück; dieselbe Stufe ist kein Schritt', async () => {
      await starteImModus();
      const zurueck = q('[data-sh-anordnen-zurueck]');
      stufe('standard').click();
      expect(zurueck.getAttribute('aria-disabled')).toBe('true');
      stufe('gross').click();
      antippen('hilfe');
      antippen('durst');
      stufe('sehr-gross').click();
      zurueck.click();
      expect([gewaehlteStufe(), seitenzahl(), folge()]).toEqual([['gross'], 5, getauschte('hilfe', 'durst')]);
      zurueck.click();
      expect([gewaehlteStufe(), folge()]).toEqual([['gross'], [...STANDARD_START_IDS]]);
      zurueck.click();
      expect([gewaehlteStufe(), seitenzahl()]).toEqual([['standard'], 3]);
      expect(zurueck.getAttribute('aria-disabled')).toBe('true');
      q('[data-sh-anordnen-fertig]').click();
      expect(gemerkteGroesse()).toBeNull();
      expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)).toBeNull();
    });

    it('verwirft mit „Abbrechen“ beides', async () => {
      localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE, 'sehr-gross');
      starte('#kacheln-anordnen', 'sehr-gross');
      await vi.waitFor(() => expect(modus()).toBe('anordnen'));
      stufe('standard').click();
      antippen('hilfe');
      antippen('durst');
      q('[data-sh-anordnen-abbrechen]').click();
      expect(q('[data-sh-anpassen-groesse]').hidden).toBe(true);
      expect(gemerkteGroesse()).toBe('sehr-gross');
      expect(q('[data-sh-kacheln]').dataset.shGroesse).toBe('sehr-gross');
      expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)).toBeNull();
    });

    it.each([
      ['Größe', STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE],
      ['Reihenfolge', STORAGE_KEYS.SPRECHHILFE_ORDNUNG],
    ])('speichert nichts, wenn nur die %s nicht gespeichert werden kann, und ein zweites „Fertig“ gelingt', async (_, gesperrt) => {
      await starteImModus();
      stufe('gross').click();
      antippen('hilfe');
      antippen('durst');
      const setze = Storage.prototype.setItem;
      const sperre = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k, v) {
        if (k === gesperrt) throw new DOMException('voll', 'QuotaExceededError');
        setze.call(this, k, v);
      });
      q('[data-sh-anordnen-fertig]').click();
      expect(modus()).toBe('anordnen');
      expect(q('[data-sh-speicherfehler]').hidden).toBe(false);
      expect([gemerkteGroesse(), localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)]).toEqual([null, null]);
      expect([gewaehlteStufe(), folge()]).toEqual([['gross'], getauschte('hilfe', 'durst')]);
      sperre.mockRestore();
      q('[data-sh-anordnen-fertig]').click();
      expect(modus()).toBeUndefined();
      expect(q('[data-sh-speicherfehler]').hidden).toBe(true);
      expect(gemerkteGroesse()).toBe('gross');
      expect(gespeichert()!.r.filter((k) => STANDARD_START_IDS.includes(k))).toEqual(getauschte('hilfe', 'durst'));
    });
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
      expect(kachel('hilfe').getAttribute('aria-pressed')).toBe('true');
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

// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { speichereNeuenSatz } from '../client/sprechhilfe-eigene-speichern';
import { schreibseite } from '../client/sprechhilfe-schreiben';
import { sprich, sprichtGerade, stoppe } from '../client/sprechhilfe-sprechen';
import { STORAGE_KEYS } from '../constants';
import { satzKennung } from '../sprechhilfe-ordnung';
import { sprechhilfe, SPRACHEN } from '../sprechhilfe';
import { hilfeTexte } from '../sprechhilfe-hilfe-texte';

vi.mock('../client/sprechhilfe-sprechen', () => ({
  SPRECHEN_EREIGNIS: 'sprechhilfe-sprechen',
  TONFEHLER_EREIGNIS: 'sprechhilfe-tonfehler',
  sprich: vi.fn(() => true),
  sprichtGerade: vi.fn(() => false),
  stoppe: vi.fn(),
}));

/** Markup stammt aus dem Build; ohne Build entfällt die Datei wie bei den übrigen DOM-Tests. */
const dist = (pfad: string) => resolve(process.cwd(), 'dist', pfad);
const f = sprechhilfe('de');
const seiteSchreiben = dist(`${f.pfade.schreiben.slice(1)}index.html`);
const seiteHilfe = dist(`${f.pfade.hilfe.slice(1)}index.html`);

describe.skipIf(!existsSync(seiteSchreiben))('Wort finden: Bedienung im DOM', () => {
  let root: HTMLElement;
  let abbruch: AbortController;
  let geoeffnet: ReturnType<typeof vi.fn>;
  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const starte = (entferneWort = false) => {
    const dok = new DOMParser().parseFromString(readFileSync(seiteSchreiben, 'utf8'), 'text/html');
    if (entferneWort) dok.querySelectorAll('[data-sh-modus="wort-finden"], [data-sh-tafel="wort-finden"]').forEach((e) => e.remove());
    root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    abbruch = new AbortController();
    schreibseite(root, abbruch.signal, () => {});
  };
  /** `history.back()` wirkt erst später; unter Last reicht eine feste Wartezeit nicht. */
  const nachWechsel = async (ausloesen: () => void) => {
    const gewechselt = new Promise((r) => window.addEventListener('hashchange', r, { once: true }));
    ausloesen();
    await gewechselt;
  };
  const zurueck = () => nachWechsel(() => q('[data-sh-schreib-zurueck]').click());
  const oeffneWort = () => q('[data-sh-modus="wort-finden"]').click();
  const schreibe = (text: string) => {
    const feld = q<HTMLTextAreaElement>('[data-sh-wort-feld]');
    feld.value = text;
    feld.dispatchEvent(new Event('input'));
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    geoeffnet = vi.fn(() => null);
    vi.stubGlobal('open', geoeffnet);
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    starte();
  });
  afterEach(() => {
    abbruch.abort();
    document.body.innerHTML = '';
    history.replaceState(null, '', location.pathname);
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('zeigt „Wort finden“ als Knopf unter den Schreib-Aktionen, ohne Bibliotheksliste und Aphasiekarte', () => {
    const knopf = q('[data-sh-tafel="schreiben"] [data-sh-modus="wort-finden"]');
    expect(knopf.textContent).toContain(f.schreibseite.wortFinden.titel);
    expect(knopf.querySelector('svg')).not.toBeNull();
    expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(false);
    for (const weg of ['[data-sh-bib-liste]', '[data-sh-bib-ansicht]', '.sh-schreiben-einstieg', '[data-sh-karte]', '.sh-saetze-bearbeiten']) expect(root.querySelector(weg), weg).toBeNull();
    expect(root.querySelector('.sh-jn, .sh-jn-knopf, [data-sh-zaehl]')).toBeNull();
    expect(root.querySelector('.sh-titel')!.textContent).toBe(f.schreibseite.nachrichtSchreiben);
    const zurueckLink = root.querySelector<HTMLAnchorElement>('a.sh-zurueck')!;
    expect(zurueckLink.getAttribute('href')).toBe(f.pfade.tafel);
  });

  it('öffnet die Unteransicht, blendet das Schreiben aus und kehrt zurück', async () => {
    oeffneWort();
    expect(location.hash).toBe('#wort-finden');
    expect(q('[data-sh-tafel="wort-finden"]').hidden).toBe(false);
    expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(true);
    expect(q('[data-sh-schreib-zurueck]').hidden).toBe(false);
    expect(root.querySelector<HTMLElement>('a.sh-zurueck')!.hidden).toBe(true);
    expect(q('[data-sh-schreiben]').hasAttribute('data-unter')).toBe(true);
    expect(root.querySelector('.sh-titel')!.textContent).toBe(f.schreibseite.wortFinden.titel);
    expect(document.activeElement).toBe(q('[data-sh-wort-feld]'));

    await zurueck();
    expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(false);
    expect(q('[data-sh-tafel="wort-finden"]').hidden).toBe(true);
    expect(q('[data-sh-schreiben]').hasAttribute('data-unter')).toBe(false);
    expect(q('[data-sh-schreib-zurueck]').hidden).toBe(true);
    expect(root.querySelector<HTMLElement>('a.sh-zurueck')!.hidden).toBe(false);
  });

  it('führt bei direktem Einstieg über den Hash zurück zum Schreiben und lässt andere Hashes funktionieren', () => {
    abbruch.abort();
    document.body.innerHTML = '';
    history.replaceState(null, '', '#wort-finden');
    starte();
    expect(q('[data-sh-tafel="wort-finden"]').hidden).toBe(false);
    q('[data-sh-schreib-zurueck]').click();
    expect(location.hash).toBe('');
    expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(false);

    oeffneWort();
    expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(true);
    history.replaceState(null, '', '#abc');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(false);
    expect(q('[data-sh-tastenfeld]').hidden).toBe(false);
  });

  it('zeigt „Schreiben“ bei leerem Hash und bei #schreiben', () => {
    expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(false);
    history.replaceState(null, '', '#schreiben');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(false);
  });

  it('folgt dem Zurück des Browsers', async () => {
    oeffneWort();
    await nachWechsel(() => history.back());
    expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(false);
    expect(q('[data-sh-tafel="wort-finden"]').hidden).toBe(true);
  });

  it('übergibt nichts bei leerer Eingabe, zeigt den Hinweis und fokussiert das Feld', () => {
    oeffneWort();
    expect(q('[data-sh-wort-los]').getAttribute('aria-disabled')).toBe('true');
    schreibe('   ');
    q('[data-sh-wort-los]').click();
    expect(geoeffnet).not.toHaveBeenCalled();
    expect(q('[data-sh-wort-status]').textContent).toBe(f.schreibseite.wortFinden.leer);
    expect(document.activeElement).toBe(q('[data-sh-wort-feld]'));
    schreibe('Föhn');
    expect(q('[data-sh-wort-status]').textContent).toBe('');
    expect(q('[data-sh-wort-los]').getAttribute('aria-disabled')).toBe('false');
  });

  it('öffnet bei gültiger Eingabe genau einmal den Anbieter, ohne vorher etwas zu senden', () => {
    oeffneWort();
    schreibe('Damit macht man Haare trocken.');
    expect(geoeffnet).not.toHaveBeenCalled();
    expect(root.querySelector('a[href*="chatgpt"], link[rel=preconnect], link[rel=prefetch]')).toBeNull();
    q('[data-sh-wort-los]').click();
    expect(geoeffnet).toHaveBeenCalledTimes(1);
    const [url, ziel, merkmale] = geoeffnet.mock.calls[0];
    const u = new URL(url);
    expect(u.origin).toBe('https://chatgpt.com');
    expect(u.searchParams.get('q')).toContain('„Damit macht man Haare trocken.“');
    expect([...u.searchParams.keys()]).toEqual(['q']);
    expect(ziel).toBe('_blank');
    expect(merkmale).toBe('noopener,noreferrer');
    expect(q<HTMLTextAreaElement>('[data-sh-wort-feld]').value).toBe('Damit macht man Haare trocken.');
    expect(q('[data-sh-wort-status]').textContent).toBe('');
  });

  it('wertet den null-Rückgabewert von window.open nicht als Fehler und meldet echte Ausnahmen', () => {
    oeffneWort();
    schreibe('Uhr');
    q('[data-sh-wort-los]').click();
    expect(q('[data-sh-wort-status]').textContent).toBe('');
    geoeffnet.mockImplementation(() => { throw new Error('x'); });
    q('[data-sh-wort-los]').click();
    expect(q('[data-sh-wort-status]').textContent).toBe(f.schreibseite.wortFinden.fehler);
  });

  it('bleibt offline ohne Navigation, behält die Eingabe und räumt den Hinweis bei Rückkehr der Verbindung', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    oeffneWort();
    schreibe('Regenschirm');
    q('[data-sh-wort-los]').click();
    expect(geoeffnet).not.toHaveBeenCalled();
    expect(q('[data-sh-wort-status]').textContent).toBe(f.schreibseite.wortFinden.offline);
    expect(q<HTMLTextAreaElement>('[data-sh-wort-feld]').value).toBe('Regenschirm');
    window.dispatchEvent(new Event('online'));
    expect(q('[data-sh-wort-status]').textContent).toBe('');
    expect(geoeffnet).not.toHaveBeenCalled();
  });

  it('bedient dasselbe Tastenfeld für das aktive Feld und trennt es vom Nachrichtenfeld', async () => {
    sessionStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ENTWURF, 'Mein Entwurf');
    window.dispatchEvent(new Event('pageshow'));
    const nachricht = q<HTMLTextAreaElement>('[data-sh-feld]');
    expect(nachricht.value).toBe('Mein Entwurf');
    oeffneWort();
    const wort = q<HTMLTextAreaElement>('[data-sh-wort-feld]');
    expect(root.querySelectorAll('[data-sh-tastenfeld]')).toHaveLength(1);
    q('[data-sh-tasten-umschalten]').click();
    expect(q('[data-sh-wort-tasten]').contains(q('[data-sh-tastenfeld]'))).toBe(true);
    q('[data-sh-taste="u"]').click();
    q('[data-sh-taste="h"]').click();
    q('[data-sh-taste="r"]').click();
    q('[data-sh-tasten-art="123"]').click();
    q('[data-sh-taste="5"]').click();
    q('[data-sh-zeichen-zurueck]').click();
    expect(wort.value).toBe('Uhr');
    expect(nachricht.value).toBe('Mein Entwurf');
    expect(sessionStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ENTWURF)).toBe('Mein Entwurf');
    expect(q('[data-sh-wort-leeren]').hidden).toBe(false);

    await zurueck();
    expect(q('[data-sh-tafel="schreiben"]').contains(q('[data-sh-tastenfeld]'))).toBe(true);
    q('[data-sh-taste="x"]').click();
    expect(nachricht.value).toBe('Mein Entwurfx');
    expect(wort.value).toBe('');
  });

  it('löscht und stellt nur die Wortbeschreibung wieder her', () => {
    sessionStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ENTWURF, 'Mein Entwurf');
    window.dispatchEvent(new Event('pageshow'));
    oeffneWort();
    expect(q('[data-sh-wort-leeren]').hidden).toBe(true);
    schreibe('Korkenzieher');
    q('[data-sh-wort-leeren]').click();
    expect(q<HTMLTextAreaElement>('[data-sh-wort-feld]').value).toBe('');
    expect(q('[data-sh-wort-rueck]').hidden).toBe(false);
    q('[data-sh-wort-rueck-knopf]').click();
    expect(q<HTMLTextAreaElement>('[data-sh-wort-feld]').value).toBe('Korkenzieher');
    expect(q<HTMLTextAreaElement>('[data-sh-feld]').value).toBe('Mein Entwurf');
  });

  it('speichert die Beschreibung nirgends und verwirft sie beim Verlassen', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    oeffneWort();
    schreibe('Geheime Beschreibung');
    q('[data-sh-wort-leeren]').click();
    q('[data-sh-wort-rueck-knopf]').click();
    window.dispatchEvent(new Event('pagehide'));
    document.dispatchEvent(new Event('visibilitychange'));
    expect(q<HTMLTextAreaElement>('[data-sh-wort-feld]').value).toBe('Geheime Beschreibung');
    for (const [, wert] of setItem.mock.calls) expect(String(wert)).not.toContain('Geheime');
    expect(JSON.stringify({ ...localStorage })).not.toContain('Geheime');
    expect(JSON.stringify({ ...sessionStorage })).not.toContain('Geheime');
    expect(location.href).not.toContain('Geheime');
    expect(JSON.stringify(history.state)).not.toContain('Geheime');

    await zurueck();
    oeffneWort();
    expect(q<HTMLTextAreaElement>('[data-sh-wort-feld]').value).toBe('');
    expect(q('[data-sh-wort-rueck]').hidden).toBe(true);
  });

  it('verwendet kein gespeichertes Material aus der App im Prompt', () => {
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify(['Ich heiße Anna Muster.']));
    oeffneWort();
    schreibe('Uhr');
    q('[data-sh-wort-los]').click();
    const q2 = new URL(geoeffnet.mock.calls[0][0]).searchParams.get('q')!;
    expect(q2).not.toContain('Anna');
  });

  it('verknüpft Feld, Label und Datenhinweis, zeigt das Beispiel nur im leeren Feld und kennzeichnet das externe Ziel', () => {
    const feld = q<HTMLTextAreaElement>('[data-sh-wort-feld]');
    expect(root.querySelector(`label[for="${feld.id}"]`)!.textContent).toBe(f.schreibseite.wortFinden.label);
    const ids = feld.getAttribute('aria-describedby')!.split(' ');
    expect(ids.map((i) => root.querySelector(`#${i}`)?.textContent)).toEqual([f.schreibseite.wortFinden.hinweis.replace('{anbieter}', 'ChatGPT')]);
    expect(feld.placeholder).toBe(f.schreibseite.wortFinden.beispiel);
    expect(feld.maxLength).toBe(200);
    expect(feld.rows).toBe(3);
    const knopf = q('[data-sh-wort-los]');
    expect(knopf.textContent).toContain('Mit ChatGPT finden');
    expect(root.querySelector(`#${knopf.getAttribute('aria-describedby')}`)!.textContent).toBe(`${f.schreibseite.wortFinden.senden.replace('{anbieter}', 'ChatGPT')} ${f.schreibseite.wortFinden.ruecklinkHilfe}`);
    expect(knopf.textContent).toContain(f.rahmen.neuesFenster);
    expect(knopf.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(q('[data-sh-wort-status]').getAttribute('role')).toBe('status');
    expect(root.textContent).toContain('Ihre Beschreibung wird an ChatGPT gesendet.');
  });

  it('verhält sich mit abgeschaltetem Anbieter wie zuvor', () => {
    abbruch.abort();
    document.body.innerHTML = '';
    history.replaceState(null, '', '#wort-finden');
    starte(true);
    expect(root.querySelector('[data-sh-modus="wort-finden"]')).toBeNull();
    expect(q('[data-sh-schreiben]').hasAttribute('data-unter')).toBe(false);
    expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(false);
    q('[data-sh-feld]').focus();
    q('[data-sh-tasten-umschalten]').click();
    q('[data-sh-taste="a"]').click();
    expect(q<HTMLTextAreaElement>('[data-sh-feld]').value).toBe('A');
  });
  describe('Rücklink aus dem Anbieter', () => {
    const NAME = STORAGE_KEYS.SPRECHHILFE_SAETZE;
    const ordnung = () => JSON.parse(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG) ?? '{}');
    const eigene = () => JSON.parse(localStorage.getItem(NAME) ?? '[]') as string[];
    const neuStarten = (hash: string) => {
      abbruch.abort();
      document.body.innerHTML = '';
      history.replaceState(null, '', hash);
      starte();
    };
    const ergebnis = () => q('[data-sh-tafel="wort-gefunden"]');
    const wort = () => q('[data-sh-wort-ergebnis]').textContent;

    it('zeigt ein gültiges Wort groß, bereinigt die Adresse und löst nichts von selbst aus', () => {
      const setItem = vi.spyOn(Storage.prototype, 'setItem');
      neuStarten('#wort=F%C3%B6hn');
      expect(ergebnis().hidden).toBe(false);
      expect(wort()).toBe('Föhn');
      expect(q('[data-sh-wort-ergebnis]').tagName).toBe('H2');
      expect(location.hash).toBe('#wort-gefunden');
      expect(location.href).not.toMatch(/F%C3|Föhn/);
      expect(JSON.stringify(history.state)).not.toContain('hn');
      expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(true);
      expect(q('[data-sh-schreib-zurueck]').hidden).toBe(false);
      expect(root.querySelector('.sh-titel')!.textContent).toBe(f.schreibseite.wortFinden.titel);
      expect(document.activeElement).toBe(q('[data-sh-wort-ergebnis]'));
      expect(document.activeElement).not.toBeInstanceOf(HTMLTextAreaElement);
      expect(sprich).not.toHaveBeenCalled();
      expect(setItem).not.toHaveBeenCalled();
      expect(geoeffnet).not.toHaveBeenCalled();
      expect(document.title).not.toContain('Föhn');
      expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain('Föhn');
    });

    it.each([['Haartrockner', '#wort=Haartrockner'], ['Straße', '#wort=Stra%C3%9Fe'], ['crème solaire', '#wort=cr%C3%A8me%20solaire']])('zeigt „%s“', (erwartet, hash) => {
      neuStarten(hash);
      expect(wort()).toBe(erwartet);
    });

    it('ersetzt ein schon gezeigtes Wort durch ein neu eingehendes', () => {
      neuStarten('#wort=F%C3%B6hn');
      history.replaceState(null, '', '#wort=Handtuch');
      window.dispatchEvent(new HashChangeEvent('hashchange'));
      expect(wort()).toBe('Handtuch');
      expect(location.hash).toBe('#wort-gefunden');
    });

    it('öffnet bei ungültigem Wort die Wortsuche mit Hinweis, ohne Fokus, Sprache oder Speicherung', () => {
      for (const hash of ['#wort=', '#wort=%E0%A4%A', '#wort=%253Cb%253E', '#wort=<b>x</b>', '#wort=a%0Ab', '#wort=https%3A%2F%2Fa.de', '#wort=Föhn&x=1', `#wort=${'a'.repeat(31)}`]) {
        neuStarten(hash);
        expect(q('[data-sh-tafel="wort-finden"]').hidden, hash).toBe(false);
        expect(ergebnis().hidden, hash).toBe(true);
        expect(q('[data-sh-wort-status]').textContent, hash).toBe(f.schreibseite.wortFinden.ungueltig);
        expect(location.hash, hash).toBe('#wort-finden');
        expect(document.activeElement, hash).not.toBe(q('[data-sh-wort-feld]'));
        expect(wort()).toBe('');
      }
      expect(sprich).not.toHaveBeenCalled();
      expect(localStorage.length).toBe(0);
    });

    it('lässt andere Hashes unberührt und zeigt nach dem Neuladen der bereinigten Adresse die Wortsuche', () => {
      neuStarten('#wort-gefunden');
      expect(q('[data-sh-tafel="wort-finden"]').hidden).toBe(false);
      expect(ergebnis().hidden).toBe(true);
      expect(location.hash).toBe('#wort-finden');
      neuStarten('#abc');
      expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(false);
    });

    it('führt Zurück zum Schreiben und „Anderes Wort suchen“ in die Wortsuche, auch im frischen Tab', () => {
      neuStarten('#wort=F%C3%B6hn');
      const knopf = q('[data-sh-schreib-zurueck]');
      expect(knopf.textContent!.trim()).toBe(f.schreibseite.nachrichtSchreiben);
      knopf.click();
      expect(q('[data-sh-tafel="schreiben"]').hidden).toBe(false);
      expect(location.hash).toBe('');
      expect(wort()).toBe('');
      oeffneWort();
      expect(knopf.textContent!.trim()).toBe(f.rahmen.zurueck);

      neuStarten('#wort=Handtuch');
      q('[data-sh-wort-anderes]').click();
      expect(q('[data-sh-tafel="wort-finden"]').hidden).toBe(false);
      expect(wort()).toBe('');
      expect(geoeffnet).not.toHaveBeenCalled();
    });

    it('lässt einen Nachrichtenentwurf beim Anzeigen und Verlassen unberührt', () => {
      sessionStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ENTWURF, 'Mein Entwurf');
      neuStarten('#wort=F%C3%B6hn');
      q('[data-sh-wort-anderes]').click();
      expect(sessionStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ENTWURF)).toBe('Mein Entwurf');
      expect(q<HTMLTextAreaElement>('[data-sh-feld]').value).toBe('Mein Entwurf');
    });

    it('liest erst auf Antippen vor, wechselt zu „Stoppen“ und stoppt beim Verlassen', () => {
      neuStarten('#wort=F%C3%B6hn');
      const knopf = q('[data-sh-wort-vorlesen]');
      expect(knopf.textContent).toContain(f.rahmen.vorlesen);
      knopf.click();
      expect(sprich).toHaveBeenCalledWith('Föhn');
      vi.mocked(sprichtGerade).mockReturnValue(true);
      document.dispatchEvent(new CustomEvent('sprechhilfe-sprechen'));
      expect(knopf.textContent).toContain(f.rahmen.stopp);
      knopf.click();
      expect(stoppe).toHaveBeenCalled();
      vi.mocked(sprichtGerade).mockReturnValue(false);
      document.dispatchEvent(new CustomEvent('sprechhilfe-sprechen'));
      expect(knopf.textContent).toContain(f.rahmen.vorlesen);
      vi.mocked(stoppe).mockClear();
      q('[data-sh-wort-anderes]').click();
      expect(stoppe).toHaveBeenCalled();
    });

    it('meldet fehlenden Ton, lässt das Wort lesbar und das Speichern möglich', () => {
      neuStarten('#wort=F%C3%B6hn');
      vi.mocked(sprich).mockReturnValueOnce(false);
      q('[data-sh-wort-vorlesen]').click();
      expect(q('[data-sh-wort-ergebnis-status]').textContent).toBe(f.client.tonFehler);
      expect(wort()).toBe('Föhn');
      q('[data-sh-wort-sichern]').click();
      expect(eigene()).toEqual(['Föhn']);
    });

    it('speichert erst auf Antippen, genau einmal und wie das Schnellhinzufügen', () => {
      const bilder = JSON.stringify({ Hallo: { w: 'Hi' } });
      localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_SATZBILDER, bilder);
      localStorage.setItem(NAME, JSON.stringify(['Hallo']));
      neuStarten('#wort=F%C3%B6hn');
      expect(eigene()).toEqual(['Hallo']);
      const knopf = q('[data-sh-wort-sichern]');
      expect(knopf.textContent).toContain(f.schreibseite.wortFinden.speichern);
      knopf.click();
      expect(eigene()).toEqual(['Hallo', 'Föhn']);
      expect(knopf.textContent).toContain(f.schreibseite.wortFinden.gespeichert);
      expect(knopf.dataset.gespeichert).toBe('true');
      const o = ordnung();
      expect(o.tafel.r.at(-1)).toBe(satzKennung('Föhn'));
      expect(o.tafel.aus).not.toContain(satzKennung('Föhn'));
      expect(o.start).toBeUndefined();
      expect(o.phrases).toBeUndefined();
      expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_SATZBILDER)).toBe(bilder);
      knopf.click();
      expect(eigene()).toEqual(['Hallo', 'Föhn']);
    });

    it('legt kein Duplikat an und ändert Vorhandenes nicht', () => {
      localStorage.setItem(NAME, JSON.stringify(['Föhn']));
      const vorher = JSON.stringify(ordnung());
      neuStarten('#wort=F%C3%B6hn');
      expect(q('[data-sh-wort-sichern]').textContent).toContain(f.schreibseite.wortFinden.schonGespeichert);
      q('[data-sh-wort-sichern]').click();
      expect(eigene()).toEqual(['Föhn']);
      expect(q('[data-sh-wort-sichern]').textContent).toContain(f.schreibseite.wortFinden.schonGespeichert);
      expect(JSON.stringify(ordnung())).toBe(vorher);
    });

    it('legt das gespeicherte Wort für die Tafel ab, die die Seite beim nächsten Besuch zeigt und hervorhebt', () => {
      neuStarten('#wort=F%C3%B6hn');
      q('[data-sh-wort-sichern]').click();
      expect(sessionStorage.getItem(STORAGE_KEYS.SPRECHHILFE_NEUER_SATZ)).toBe(satzKennung('Föhn'));
    });

    it('übernimmt Wörter aus einem anderen Tab', () => {
      neuStarten('#wort=F%C3%B6hn');
      localStorage.setItem(NAME, JSON.stringify(['Föhn']));
      window.dispatchEvent(new StorageEvent('storage', { key: NAME }));
      expect(q('[data-sh-wort-sichern]').textContent).toContain(f.schreibseite.wortFinden.schonGespeichert);
    });

    it('respektiert die Obergrenze der Sammlung und löscht nichts', () => {
      const voll = Array.from({ length: 20 }, (_, i) => `Satz ${i}`);
      localStorage.setItem(NAME, JSON.stringify(voll));
      neuStarten('#wort=F%C3%B6hn');
      q('[data-sh-wort-sichern]').click();
      expect(eigene()).toEqual(voll);
      expect(q('[data-sh-wort-ergebnis-status]').textContent).toBe(f.client.voll.replace('{max}', '20'));
      expect(q('[data-sh-wort-sichern]').dataset.gespeichert).toBe('false');
      expect(wort()).toBe('Föhn');
    });

    it('zeigt bei Speicherfehlern keinen Erfolg und hinterlässt keine halbe Sammlung', () => {
      localStorage.setItem(NAME, JSON.stringify(['Hallo']));
      neuStarten('#wort=F%C3%B6hn');
      const echt = Storage.prototype.setItem;
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) {
        if (k === STORAGE_KEYS.SPRECHHILFE_ORDNUNG) throw new DOMException('voll', 'QuotaExceededError');
        return echt.call(this, k, v);
      });
      q('[data-sh-wort-sichern]').click();
      expect(q('[data-sh-wort-sichern]').dataset.gespeichert).toBe('false');
      expect(q('[data-sh-wort-ergebnis-status]').textContent).toBe(f.client.speichernGesperrt);
      expect(eigene()).toEqual(['Hallo']);
    });

    it('setzt die Wortsuche auch nach einem Rücklink mit dem Anbieter-Prompt fort', () => {
      neuStarten('#wort=F%C3%B6hn');
      q('[data-sh-wort-anderes]').click();
      schreibe('Uhr');
      q('[data-sh-wort-los]').click();
      const prompt = new URL(geoeffnet.mock.calls[0][0]).searchParams.get('q')!;
      expect(prompt).toContain(`https://tapforwords.app${f.pfade.schreiben}#wort=`);
      expect(prompt).not.toContain('{');
    });
  });
});

describe.skipIf(!existsSync(seiteHilfe))('Wort finden: Einstellungen und Seiten', () => {
  const lade = (pfad: string) => new DOMParser().parseFromString(readFileSync(pfad, 'utf8'), 'text/html');

  it('führt den Eintrag aus „Hilfe“ in die Unterseite, nicht aus den Einstellungen oder „Über“', () => {
    const einstellungen = lade(seiteHilfe);
    expect([...einstellungen.querySelectorAll('.sh a')].some((a) => a.getAttribute('href') === f.pfade.wortFinden)).toBe(false);
    expect(lade(dist(`${f.pfade.info.slice(1)}index.html`)).querySelector(`.sh-wege a[href="${f.pfade.wortFinden}"]`)).toBeNull();
    const hilfe = lade(dist(`${f.pfade.anleitung.slice(1)}index.html`));
    const eintrag = hilfe.querySelector<HTMLAnchorElement>(`.sh-wege a[href="${f.pfade.wortFinden}"]`)!;
    expect(eintrag.textContent).toContain(hilfeTexte('de').nav.wort);
  });

  it('erklärt „Wort finden“ auf einer eigenen Seite mit Datenschutzlink', () => {
    const dok = lade(dist(`${f.pfade.wortFinden.slice(1)}index.html`));
    const text = dok.querySelector('main')!.textContent!;
    expect(dok.title).toContain(hilfeTexte('de').nav.wort);
    expect(dok.querySelector('h1')!.textContent).toContain(hilfeTexte('de').nav.wort);
    expect(text).toContain('Sie kann auch im Browserverlauf erscheinen.');
    for (const satz of ['Geben Sie keine Namen, Adressen oder Gesundheitsdaten ein.', 'Ihre Beschreibung wird an ChatGPT gesendet, wenn Sie auf „Mit ChatGPT finden“ tippen.', 'Die Vorschläge können falsch sein.']) expect(text).toContain(satz);
    expect(text).toContain('Wenn ein Wort als Link angezeigt wird, können Sie darauf tippen.');
    expect(text).toContain('Sie können es vorlesen lassen oder als Kachel speichern.');
    expect(text).not.toContain('temporären Chat');
    expect(dok.querySelectorAll('details')).toHaveLength(0);
    const link = [...dok.querySelectorAll<HTMLAnchorElement>('main a')].find((a) => a.href.startsWith('https://openai.com/'))!;
    expect(link.href).toBe('https://openai.com/policies/eu-privacy-policy/');
    expect(link.textContent).toContain('Datenschutz bei OpenAI');
    expect(dok.querySelector('.sh-zurueck')!.getAttribute('href')).toBe(f.pfade.anleitung);
  });

  it('ergänzt die Datenschutzseiten und lädt vorab nichts vom Anbieter', () => {
    for (const p of ['de/privacy', 'privacy', 'fr/privacy']) {
      const html = readFileSync(dist(`${p}/index.html`), 'utf8');
      expect(html, p).toMatch(/ChatGPT/);
      expect(html, p).toContain('OpenAI');
    }
    for (const s of SPRACHEN) {
      const html = readFileSync(dist(`${sprechhilfe(s).pfade.schreiben.slice(1)}index.html`), 'utf8');
      expect(html, s).not.toMatch(/rel="(?:preconnect|dns-prefetch|prefetch|preload)"[^>]*(?:chatgpt|openai)/i);
      expect(html, s).not.toMatch(/href="https:\/\/chatgpt\.com/);
    }
  });
});

describe('Gemeinsame Speicheroperation für neue eigene Sätze', () => {
  beforeEach(() => localStorage.clear());
  const lesen = () => ({
    saetze: JSON.parse(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_SAETZE) ?? '[]') as string[],
    ordnung: JSON.parse(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG) ?? '{}'),
  });

  it('hängt den Satz ans Ende der Tafel und lässt „start“ und „phrases“ unberührt', () => {
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ start: { r: ['durst'], aus: [] }, phrases: { r: ['a'], aus: [] } }));
    expect(speichereNeuenSatz('Föhn', ['Hallo'])).toBe('gespeichert');
    const { saetze, ordnung } = lesen();
    expect(saetze).toEqual(['Hallo', 'Föhn']);
    expect(ordnung.tafel.r.at(-1)).toBe(satzKennung('Föhn'));
    expect(ordnung.tafel.aus).not.toContain(satzKennung('Föhn'));
    expect(ordnung.start).toEqual({ r: ['durst'], aus: [] });
    expect(ordnung.phrases).toEqual({ r: ['a'], aus: [] });
  });

  it('erkennt Duplikate und die Obergrenze, ohne etwas zu schreiben', () => {
    expect(speichereNeuenSatz('Hallo', ['Hallo'])).toBe('schon-da');
    expect(speichereNeuenSatz('Neu', Array.from({ length: 20 }, (_, i) => `s${i}`))).toBe('voll');
    expect(localStorage.length).toBe(0);
  });

  it('stellt die Sammlung bei einem Speicherfehler wieder her', () => {
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify(['Hallo']));
    const echt = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) {
      if (k === STORAGE_KEYS.SPRECHHILFE_ORDNUNG) throw new DOMException('voll', 'QuotaExceededError');
      return echt.call(this, k, v);
    });
    expect(speichereNeuenSatz('Föhn', ['Hallo'])).toBe('nicht-gespeichert');
    expect(lesen().saetze).toEqual(['Hallo']);
    vi.restoreAllMocks();
  });
});

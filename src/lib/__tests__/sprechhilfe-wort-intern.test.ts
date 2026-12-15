// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { erzeugeWortInternSuche, type WortInternSuche } from '../client/sprechhilfe-wort-intern';

const MARKUP = `
  <div data-sh-tafel="wort-finden" data-sh-wort-intern data-sh-wort-sprache="de" data-sh-wort-sucht="Suche …" data-sh-wort-kein="Nichts gefunden." data-sh-wort-fehler-intern="Fehler.">
    <textarea data-sh-wort-feld></textarea>
    <div data-sh-wort-vorschlaege hidden><h2 data-sh-wort-vorschlaege-titel tabindex="-1">Meinen Sie?</h2><div data-sh-wort-vorschlaege-liste></div></div>
    <div data-sh-wort-extern-block hidden><button data-sh-wort-extern>Mit ChatGPT</button></div>
  </div>`;

const antwort = (woerter: unknown, ok = true) => ({ ok, json: async () => ({ woerter }) }) as unknown as Response;
const frei = () => new Promise((r) => setTimeout(r, 0));

describe('Wortsuche in der App: Ablauf im DOM', () => {
  let tafel: HTMLElement;
  let feld: HTMLTextAreaElement;
  let status: string[];
  let gewaehlt: string[];
  let abruf: ReturnType<typeof vi.fn>;
  let suche: WortInternSuche;
  let abbruch: AbortController;
  const liste = () => [...tafel.querySelectorAll<HTMLElement>('[data-sh-wort-vorschlag]')].map((k) => k.textContent);
  const sichtbar = (s: string) => !tafel.querySelector<HTMLElement>(s)!.hidden;

  const starte = (fn: typeof abruf) => {
    abruf = fn;
    suche = erzeugeWortInternSuche({ tafel, setzeStatus: (t) => status.push(t), waehle: (w) => gewaehlt.push(w), signal: abbruch.signal, abrufen: abruf as unknown as typeof fetch })!;
  };

  beforeEach(() => {
    document.body.innerHTML = MARKUP;
    tafel = document.querySelector('[data-sh-tafel]')!;
    feld = tafel.querySelector('[data-sh-wort-feld]')!;
    status = [];
    gewaehlt = [];
    abbruch = new AbortController();
    feld.value = '  Damit macht man Haare trocken.  ';
    starte(vi.fn(async () => antwort(['Föhn', 'Haartrockner'])));
  });
  afterEach(() => {
    abbruch.abort();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('sendet Sprache und bereinigte Beschreibung an die eigene Adresse und zeigt die Wörter', async () => {
    await suche.suche();
    const [url, opt] = abruf.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/wort');
    expect(opt.method).toBe('POST');
    expect(JSON.parse(opt.body as string)).toEqual({ sprache: 'de', beschreibung: 'Damit macht man Haare trocken.' });
    expect(liste()).toEqual(['Föhn', 'Haartrockner']);
    expect(sichtbar('[data-sh-wort-vorschlaege]')).toBe(true);
    expect(sichtbar('[data-sh-wort-extern-block]')).toBe(true);
    expect(status).toEqual(['Suche …', '']);
    expect(document.activeElement).toBe(tafel.querySelector('[data-sh-wort-vorschlaege-titel]'));
  });

  it('wählt ein Wort erst auf Antippen und öffnet nichts von selbst', async () => {
    const offen = vi.spyOn(window, 'open').mockReturnValue(null);
    await suche.suche();
    expect(gewaehlt).toEqual([]);
    tafel.querySelectorAll<HTMLElement>('[data-sh-wort-vorschlag]')[1].click();
    expect(gewaehlt).toEqual(['Haartrockner']);
    expect(offen).not.toHaveBeenCalled();
    offen.mockRestore();
  });

  it('übergibt Wörter nur als Text und verwirft ungültige', async () => {
    starte(vi.fn(async () => antwort(['<img src=x onerror=alert(1)>', 'Föhn', 5, 'https://a.de', 'Uhr', 'Brille', 'Tasse'])));
    await suche.suche();
    expect(liste()).toEqual(['Föhn', 'Uhr', 'Brille']);
    expect(tafel.querySelector('img')).toBeNull();
  });

  it('ignoriert einen zweiten Tipp, solange gesucht wird', async () => {
    let fertig!: (r: Response) => void;
    starte(vi.fn(() => new Promise<Response>((r) => (fertig = r))));
    const erste = suche.suche();
    void suche.suche();
    expect(abruf).toHaveBeenCalledTimes(1);
    fertig(antwort(['Uhr']));
    await erste;
    expect(liste()).toEqual(['Uhr']);
  });

  it('sendet bei leerer Beschreibung nichts', async () => {
    feld.value = '   ';
    await suche.suche();
    expect(abruf).not.toHaveBeenCalled();
  });

  it('zeigt bei leerer Liste den Hinweis und den Ausweichweg, aber keine Vorschläge', async () => {
    starte(vi.fn(async () => antwort([])));
    await suche.suche();
    expect(status.at(-1)).toBe('Nichts gefunden.');
    expect(sichtbar('[data-sh-wort-vorschlaege]')).toBe(false);
    expect(sichtbar('[data-sh-wort-extern-block]')).toBe(true);
  });

  it.each([
    ['Serverfehler', () => antwort([], false)],
    ['Netzwerkfehler', () => Promise.reject(new Error('offline'))],
  ])('meldet bei %s den Fehler und bietet den Ausweichweg an', async (_n, fn) => {
    starte(vi.fn(async () => fn()));
    await suche.suche();
    expect(status.at(-1)).toBe('Fehler.');
    expect(sichtbar('[data-sh-wort-extern-block]')).toBe(true);
    expect(liste()).toEqual([]);
  });

  it('bricht nach der Zeitgrenze ab und meldet den Fehler', async () => {
    vi.useFakeTimers();
    starte(vi.fn((_u: string, o: RequestInit) => new Promise<Response>((_r, nein) => o.signal!.addEventListener('abort', () => nein(new Error('abort'))))));
    const lauf = suche.suche();
    await vi.advanceTimersByTimeAsync(10_001);
    await lauf;
    expect(status.at(-1)).toBe('Fehler.');
  });

  it('verwirft eine verspätete Antwort nach einer Änderung der Beschreibung', async () => {
    let fertig!: (r: Response) => void;
    starte(vi.fn(() => new Promise<Response>((r) => (fertig = r))));
    const lauf = suche.suche();
    feld.value = 'etwas ganz anderes';
    suche.zuruecksetzen();
    fertig(antwort(['Uhr']));
    await lauf;
    await frei();
    expect(liste()).toEqual([]);
    expect(sichtbar('[data-sh-wort-vorschlaege]')).toBe(false);
  });

  it('entfernt Vorschläge, sobald sich die Beschreibung ändert, nicht aber bei gleichem Inhalt', async () => {
    await suche.suche();
    suche.pruefeAenderung('Damit macht man Haare trocken.  ');
    expect(liste()).toHaveLength(2);
    suche.pruefeAenderung('Damit macht man Haare');
    expect(liste()).toEqual([]);
    expect(sichtbar('[data-sh-wort-extern-block]')).toBe(false);
  });

  it('speichert nichts und schreibt nichts in die Adresse', async () => {
    localStorage.clear();
    sessionStorage.clear();
    history.replaceState(null, '', '/');
    await suche.suche();
    tafel.querySelector<HTMLElement>('[data-sh-wort-vorschlag]')!.click();
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    expect(location.hash).toBe('');
    expect(location.search).toBe('');
  });

  it('liefert null, wenn das Markup fehlt', () => {
    document.body.innerHTML = '<div data-sh-tafel="wort-finden"></div>';
    expect(erzeugeWortInternSuche({ tafel: document.querySelector('[data-sh-tafel]')!, setzeStatus() {}, waehle() {}, signal: abbruch.signal })).toBeNull();
  });
});

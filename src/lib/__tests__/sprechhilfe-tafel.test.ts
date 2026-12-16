import { describe, expect, it } from 'vitest';
import { STANDARD_START_IDS } from '../sprechhilfe-bibliothek';
import { PHRASES, START, STANDARD_PHRASES_IDS, type Ordnung } from '../sprechhilfe-ordnung';
import { ALTE_START_IDS, baueTafel, bildeSeiten, brauchtTafel, istEigeneKennung } from '../sprechhilfe-tafel';

const bau = (ordnung: Ordnung, extra: Partial<Parameters<typeof baueTafel>[0]> = {}) =>
  baueTafel({ ordnung, eigene: [], geaendert: [], listenansicht: false, ...extra });
const sichtbar = (e: { r: string[]; aus: string[] }) => e.r.filter((k) => !e.aus.includes(k));

describe('Tafel: Übertragung aus Start und Worte', () => {
  it('liefert ohne alte Daten die 18 Standardkacheln in der Reihenfolge von B.2', () => {
    const t = bau({});
    expect(sichtbar(t)).toEqual([...STANDARD_START_IDS]);
    expect(t.aus).toEqual([]);
    expect(brauchtTafel({}, [])).toBe(false);
  });

  it('übernimmt die Sichtbarkeit der alten Startseite und blendet unbekannte nicht ein', () => {
    const t = bau({ [START]: { r: [...ALTE_START_IDS], aus: ['durst'] } });
    expect(sichtbar(t)).not.toContain('durst');
    expect(t.aus).toContain('durst');
    expect(sichtbar(t)).toContain('hilfe');
  });

  it('übernimmt nur „Worte“: gewählte Aussagen bleiben sichtbar, der Rest der Startkacheln erscheint ebenfalls', () => {
    const t = bau({ [PHRASES]: { r: ['hilfe', 'durst'], aus: [] } });
    expect(sichtbar(t)).toEqual(expect.arrayContaining(['hilfe', 'durst']));
  });

  it('behält eigene Sätze, auch wenn sie auf Start ausgeblendet waren, nicht aber als ausgeblendet in aus', () => {
    const t = bau({ [START]: { r: [...ALTE_START_IDS, 's:abc'], aus: ['s:abc'] } }, { eigene: ['s:abc'] });
    expect(t.aus.filter(istEigeneKennung)).toEqual([]);
    expect(t.r).toContain('s:abc');
  });

  it('übernimmt eine sichtbare optionale Kachel in „ein“', () => {
    const t = bau({ [START]: { r: [...ALTE_START_IDS], aus: [], ein: ['aufschreiben'] } });
    expect(t.ein).toEqual(['aufschreiben']);
    expect(sichtbar(t)).toContain('aufschreiben');
  });

  it('ist idempotent und verändert die Eingabe nicht', () => {
    const ordnung: Ordnung = { [START]: { r: [...ALTE_START_IDS, 's:x'], aus: ['hilfe'] }, [PHRASES]: { r: [...STANDARD_PHRASES_IDS, 's:x'], aus: [] } };
    const kopie = JSON.stringify(ordnung);
    const a = bau(ordnung, { eigene: ['s:x'] });
    const b = bau(ordnung, { eigene: ['s:x'] });
    expect(b).toEqual(a);
    expect(JSON.stringify(ordnung)).toBe(kopie);
  });

  it('läuft nur, wenn tafel fehlt', () => {
    expect(brauchtTafel({ tafel: { r: [], aus: [] } }, ['s:a'])).toBe(false);
    expect(brauchtTafel({ [START]: { r: [], aus: [] } }, [])).toBe(true);
    expect(brauchtTafel({}, ['s:a'])).toBe(true);
  });
});

describe('Tafel: Übertragung, Sonderfälle', () => {
  const alt8 = ['langsamer', 'ja-oder-nein', 'nicht-das', 'entscheiden', 'mitreden', 'erzaehlen', 'mit-mir-reden', 'familie-anrufen'];

  it('behandelt den früheren Standard von „Worte“ mit acht Sätzen wie unverändert', () => {
    expect(bau({ [PHRASES]: { r: alt8, aus: [] } })).toEqual(bau({}));
    expect(bau({ [PHRASES]: { r: alt8, aus: [] } }).aus).toEqual([]);
  });

  it('übernimmt eine bewusst leere Auswahl in „Worte“ als eingerichtet', () => {
    const t = bau({ [PHRASES]: { r: [], aus: [] } });
    expect(sichtbar(t)).toEqual(expect.arrayContaining([...ALTE_START_IDS]));
    expect(sichtbar(t)).not.toContain('langsamer');
  });

  it('zeigt bei früherer Listenansicht die Startkacheln als Aussagen, ohne etwas Neues zu erfinden', () => {
    const t = bau({ [START]: { r: [...ALTE_START_IDS], aus: [] } }, { listenansicht: true });
    expect(sichtbar(t)).toEqual(expect.arrayContaining([...ALTE_START_IDS]));
    expect(t.aus.every((k) => !ALTE_START_IDS.includes(k))).toBe(true);
  });

  it('lässt eine auf Start ausgeblendete Standardkachel ausgeblendet, auch wenn „Worte“ nicht gespeichert ist', () => {
    const t = bau({ [START]: { r: [...ALTE_START_IDS], aus: ['toilette'] } });
    expect(t.aus).toContain('toilette');
    expect(sichtbar(t)).not.toContain('toilette');
  });

  it('wirft alte Ordner und Werkzeuge der Startseite nicht in die Tafel', () => {
    const t = bau({ [START]: { r: ['gespraech', 'zuhause', ...ALTE_START_IDS], aus: ['arzt'] } });
    for (const k of ['gespraech', 'zuhause', 'arzt']) expect(t.r).not.toContain(k);
  });

  it('führt eine Kennung nie doppelt und lässt den Satz aus „Worte“ und Start nur einmal erscheinen', () => {
    const t = bau({ [START]: { r: [...ALTE_START_IDS, 's:x'], aus: [] }, [PHRASES]: { r: [...STANDARD_PHRASES_IDS, 's:x'], aus: [] } }, { eigene: ['s:x'] });
    expect(new Set(t.r).size).toBe(t.r.length);
    expect(t.r.filter((k) => k === 's:x')).toHaveLength(1);
  });

  it('behält ein Foto, das noch nicht geladen ist, über seine Kennung in der alten Ordnung', () => {
    const t = bau({ [START]: { r: [...ALTE_START_IDS, 'f:abc'], aus: [] } });
    expect(t.r).toContain('f:abc');
    expect(t.aus).not.toContain('f:abc');
  });
});

describe('Tafel: Seitenaufteilung', () => {
  const eigen = (n: number) => Array.from({ length: n }, (_, i) => `s:${i}`);
  const std = [...STANDARD_START_IDS];
  const ist = istEigeneKennung;

  it('teilt 18 mitgelieferte in drei Seiten zu je sechs', () => {
    const s = bildeSeiten(std, ist);
    expect(s).toHaveLength(3);
    expect(s[0]).toEqual(std.slice(0, 6));
    expect(s[2]).toEqual(std.slice(12));
  });

  it.each([0, 1, 6, 7, 32])('stellt %i eigene Kacheln hinter Seite 1 und vor die übrigen mitgelieferten', (n) => {
    const s = bildeSeiten([...std.slice(0, 6), ...eigen(n), ...std.slice(6)], ist);
    expect(s[0]).toEqual(std.slice(0, 6));
    const eigeneSeiten = Math.ceil(n / 6);
    expect(s).toHaveLength(1 + eigeneSeiten + 2);
    expect(s.slice(1, 1 + eigeneSeiten).flat()).toEqual(eigen(n));
    expect(s.slice(1 + eigeneSeiten).flat()).toEqual(std.slice(6));
    expect(Math.max(...s.map((x) => x.length))).toBeLessThanOrEqual(6);
  });

  it('kommt mit weniger als sechs mitgelieferten und eigenen innerhalb der ersten Seite zurecht', () => {
    expect(bildeSeiten(['hilfe', 'durst'], ist)).toEqual([['hilfe', 'durst']]);
    expect(bildeSeiten([], ist)).toEqual([]);
    const s = bildeSeiten(['s:a', 'hilfe', 'durst', 'a', 'b', 'c', 'd', 's:b'], ist);
    expect(s[0]).toEqual(['s:a', 'hilfe', 'durst', 'a', 'b', 'c']);
    expect(s[1]).toEqual(['s:b', 'd'].sort((x) => (x === 's:b' ? -1 : 1)).slice(0, 1));
  });
});

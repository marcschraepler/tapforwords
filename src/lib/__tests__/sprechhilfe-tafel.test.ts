import { describe, expect, it } from 'vitest';
import { STANDARD_START_IDS } from '../sprechhilfe-bibliothek';
import { PHRASES, START, STANDARD_PHRASES_IDS, type Ordnung } from '../sprechhilfe-ordnung';
import { ALTE_START_IDS, baueTafel, brauchtTafel, istEigeneKennung } from '../sprechhilfe-tafel';

const bau = (ordnung: Ordnung, extra: Partial<Parameters<typeof baueTafel>[0]> = {}) =>
  baueTafel({ ordnung, eigene: [], geaendert: [], listenansicht: false, ...extra });
const sichtbar = (e: { r: string[]; aus: string[] }) => e.r.filter((k) => !e.aus.includes(k));

describe('Board: transfer from Start and Worte', () => {
  it('delivers the 18 default tiles in the order of B.2 without old data', () => {
    const t = bau({});
    expect(sichtbar(t)).toEqual([...STANDARD_START_IDS]);
    expect(t.aus).toEqual([]);
    expect(brauchtTafel({}, [])).toBe(false);
  });

  it('adopts the visibility of the old start page and does not show unknown items', () => {
    const t = bau({ [START]: { r: [...ALTE_START_IDS], aus: ['durst'] } });
    expect(sichtbar(t)).not.toContain('durst');
    expect(t.aus).toContain('durst');
    expect(sichtbar(t)).toContain('hilfe');
  });

  it('adopts only “Worte”: chosen statements stay visible, the rest of the start tiles appears as well', () => {
    const t = bau({ [PHRASES]: { r: ['hilfe', 'durst'], aus: [] } });
    expect(sichtbar(t)).toEqual(expect.arrayContaining(['hilfe', 'durst']));
  });

  it('keeps own sentences, even if they were hidden on Start, but not as hidden in aus', () => {
    const t = bau({ [START]: { r: [...ALTE_START_IDS, 's:abc'], aus: ['s:abc'] } }, { eigene: ['s:abc'] });
    expect(t.aus.filter(istEigeneKennung)).toEqual([]);
    expect(t.r).toContain('s:abc');
  });

  it('adopts a visible optional tile into “ein”', () => {
    const t = bau({ [START]: { r: [...ALTE_START_IDS], aus: [], ein: ['aufschreiben'] } });
    expect(t.ein).toEqual(['aufschreiben']);
    expect(sichtbar(t)).toContain('aufschreiben');
  });

  it('is idempotent and does not change the input', () => {
    const ordnung: Ordnung = { [START]: { r: [...ALTE_START_IDS, 's:x'], aus: ['hilfe'] }, [PHRASES]: { r: [...STANDARD_PHRASES_IDS, 's:x'], aus: [] } };
    const kopie = JSON.stringify(ordnung);
    const a = bau(ordnung, { eigene: ['s:x'] });
    const b = bau(ordnung, { eigene: ['s:x'] });
    expect(b).toEqual(a);
    expect(JSON.stringify(ordnung)).toBe(kopie);
  });

  it('runs only when tafel is missing', () => {
    expect(brauchtTafel({ tafel: { r: [], aus: [] } }, ['s:a'])).toBe(false);
    expect(brauchtTafel({ [START]: { r: [], aus: [] } }, [])).toBe(true);
    expect(brauchtTafel({}, ['s:a'])).toBe(true);
  });
});

describe('Board: transfer, special cases', () => {
  const alt8 = ['langsamer', 'ja-oder-nein', 'nicht-das', 'entscheiden', 'mitreden', 'erzaehlen', 'mit-mir-reden', 'familie-anrufen'];

  it('treats the former default of “Worte” with eight sentences as unchanged', () => {
    expect(bau({ [PHRASES]: { r: alt8, aus: [] } })).toEqual(bau({}));
    expect(bau({ [PHRASES]: { r: alt8, aus: [] } }).aus).toEqual([]);
  });

  it('adopts a deliberately empty selection in “Worte” as configured', () => {
    const t = bau({ [PHRASES]: { r: [], aus: [] } });
    expect(sichtbar(t)).toEqual(expect.arrayContaining([...ALTE_START_IDS]));
    expect(sichtbar(t)).not.toContain('langsamer');
  });

  it('shows the start tiles as statements for the former list view without inventing anything new', () => {
    const t = bau({ [START]: { r: [...ALTE_START_IDS], aus: [] } }, { listenansicht: true });
    expect(sichtbar(t)).toEqual(expect.arrayContaining([...ALTE_START_IDS]));
    expect(t.aus.every((k) => !ALTE_START_IDS.includes(k))).toBe(true);
  });

  it('leaves a default tile hidden on Start hidden, even if “Worte” is not saved', () => {
    const t = bau({ [START]: { r: [...ALTE_START_IDS], aus: ['toilette'] } });
    expect(t.aus).toContain('toilette');
    expect(sichtbar(t)).not.toContain('toilette');
  });

  it('does not throw old folders and tools of the start page onto the board', () => {
    const t = bau({ [START]: { r: ['gespraech', 'zuhause', ...ALTE_START_IDS], aus: ['arzt'] } });
    for (const k of ['gespraech', 'zuhause', 'arzt']) expect(t.r).not.toContain(k);
  });

  it('never carries an ID twice and shows the sentence from “Worte” and Start only once', () => {
    const t = bau({ [START]: { r: [...ALTE_START_IDS, 's:x'], aus: [] }, [PHRASES]: { r: [...STANDARD_PHRASES_IDS, 's:x'], aus: [] } }, { eigene: ['s:x'] });
    expect(new Set(t.r).size).toBe(t.r.length);
    expect(t.r.filter((k) => k === 's:x')).toHaveLength(1);
  });

  it('keeps a photo that is not yet loaded via its ID in the old order', () => {
    const t = bau({ [START]: { r: [...ALTE_START_IDS, 'f:abc'], aus: [] } });
    expect(t.r).toContain('f:abc');
    expect(t.aus).not.toContain('f:abc');
  });
});

import { describe, expect, it } from 'vitest';
import { DEFAULT_START_IDS } from '../library';
import { PHRASES, START, DEFAULT_PHRASE_IDS, type Order } from '../order';
import { OLD_START_IDS, buildBoard, brauchtBoard, isCustomUid } from '../board';

const build = (order: Order, extra: Partial<Parameters<typeof buildBoard>[0]> = {}) =>
  buildBoard({ ordnung: order, eigene: [], changed: [], listView: false, ...extra });
const visible = (e: { r: string[]; aus: string[] }) => e.r.filter((k) => !e.aus.includes(k));

describe('Board: transfer from Start and Worte', () => {
  it('delivers the 18 default tiles in the order of B.2 without old data', () => {
    const t = build({});
    expect(visible(t)).toEqual([...DEFAULT_START_IDS]);
    expect(t.aus).toEqual([]);
    expect(brauchtBoard({}, [])).toBe(false);
  });

  it('adopts the visibility of the old start page and does not show unknown items', () => {
    const t = build({ [START]: { r: [...OLD_START_IDS], aus: ['durst'] } });
    expect(visible(t)).not.toContain('durst');
    expect(t.aus).toContain('durst');
    expect(visible(t)).toContain('hilfe');
  });

  it('adopts only “Worte”: chosen statements stay visible, the rest of the start tiles appears as well', () => {
    const t = build({ [PHRASES]: { r: ['hilfe', 'durst'], aus: [] } });
    expect(visible(t)).toEqual(expect.arrayContaining(['hilfe', 'durst']));
  });

  it('keeps own sentences, even if they were hidden on Start, but not as hidden in aus', () => {
    const t = build({ [START]: { r: [...OLD_START_IDS, 's:abc'], aus: ['s:abc'] } }, { eigene: ['s:abc'] });
    expect(t.aus.filter(isCustomUid)).toEqual([]);
    expect(t.r).toContain('s:abc');
  });

  it('adopts a visible optional tile into “ein”', () => {
    const t = build({ [START]: { r: [...OLD_START_IDS], aus: [], ein: ['aufschreiben'] } });
    expect(t.ein).toEqual(['aufschreiben']);
    expect(visible(t)).toContain('aufschreiben');
  });

  it('is idempotent and does not change the input', () => {
    const order: Order = { [START]: { r: [...OLD_START_IDS, 's:x'], aus: ['hilfe'] }, [PHRASES]: { r: [...DEFAULT_PHRASE_IDS, 's:x'], aus: [] } };
    const copy = JSON.stringify(order);
    const a = build(order, { eigene: ['s:x'] });
    const b = build(order, { eigene: ['s:x'] });
    expect(b).toEqual(a);
    expect(JSON.stringify(order)).toBe(copy);
  });

  it('runs only when tafel is missing', () => {
    expect(brauchtBoard({ tafel: { r: [], aus: [] } }, ['s:a'])).toBe(false);
    expect(brauchtBoard({ [START]: { r: [], aus: [] } }, [])).toBe(true);
    expect(brauchtBoard({}, ['s:a'])).toBe(true);
  });
});

describe('Board: transfer, special cases', () => {
  const alt8 = ['langsamer', 'ja-oder-nein', 'nicht-das', 'entscheiden', 'mitreden', 'erzaehlen', 'mit-mir-reden', 'familie-anrufen'];

  it('treats the former default of “Worte” with eight sentences as unchanged', () => {
    expect(build({ [PHRASES]: { r: alt8, aus: [] } })).toEqual(build({}));
    expect(build({ [PHRASES]: { r: alt8, aus: [] } }).aus).toEqual([]);
  });

  it('adopts a deliberately empty selection in “Worte” as configured', () => {
    const t = build({ [PHRASES]: { r: [], aus: [] } });
    expect(visible(t)).toEqual(expect.arrayContaining([...OLD_START_IDS]));
    expect(visible(t)).not.toContain('langsamer');
  });

  it('shows the start tiles as statements for the former list view without inventing anything new', () => {
    const t = build({ [START]: { r: [...OLD_START_IDS], aus: [] } }, { listView: true });
    expect(visible(t)).toEqual(expect.arrayContaining([...OLD_START_IDS]));
    expect(t.aus.every((k) => !OLD_START_IDS.includes(k))).toBe(true);
  });

  it('leaves a default tile hidden on Start hidden, even if “Worte” is not saved', () => {
    const t = build({ [START]: { r: [...OLD_START_IDS], aus: ['toilette'] } });
    expect(t.aus).toContain('toilette');
    expect(visible(t)).not.toContain('toilette');
  });

  it('does not throw old folders and tools of the start page onto the board', () => {
    const t = build({ [START]: { r: ['gespraech', 'zuhause', ...OLD_START_IDS], aus: ['arzt'] } });
    for (const k of ['gespraech', 'zuhause', 'arzt']) expect(t.r).not.toContain(k);
  });

  it('never carries an ID twice and shows the sentence from “Worte” and Start only once', () => {
    const t = build({ [START]: { r: [...OLD_START_IDS, 's:x'], aus: [] }, [PHRASES]: { r: [...DEFAULT_PHRASE_IDS, 's:x'], aus: [] } }, { eigene: ['s:x'] });
    expect(new Set(t.r).size).toBe(t.r.length);
    expect(t.r.filter((k) => k === 's:x')).toHaveLength(1);
  });

  it('keeps a photo that is not yet loaded via its ID in the old order', () => {
    const t = build({ [START]: { r: [...OLD_START_IDS, 'f:abc'], aus: [] } });
    expect(t.r).toContain('f:abc');
    expect(t.aus).not.toContain('f:abc');
  });
});

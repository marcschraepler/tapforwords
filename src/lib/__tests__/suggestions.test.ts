import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { belongsToCopy } from '../../../native/web/copy';
import { LANGUAGES } from '../bases';
import { STORAGE_KEYS } from '../constants';
import { DEFAULT_START_IDS } from '../library';
import { LATER_IDS, NEW_START } from '../new-device';
import { BACK_OWN, type OrderEntry } from '../order';
import { applyDraft, countUse, dayOf, FORGET_AFTER_DAYS, nextSuggestion, noSuggestions, readSuggestions, SUGGEST_FROM_DAYS, type Suggestions } from '../suggestions';
import { SUGGESTION_TEXTS } from '../suggestion-texts';

const ALL: OrderEntry = { r: [...DEFAULT_START_IDS], aus: [] };
const TODAY = 20_000;
const A = 'vorlage-brille';
const B = 'vorlage-pause';
const on = (used: Suggestions['used'], declined: string[] = []): Suggestions => ({ used, declined });
const useOn = (uid: string, ...days: number[]) => days.reduce((s, day) => countUse(s, uid, day), noSuggestions());

describe('Counting uses', () => {
  it('counts a tile once a day, however often it is tapped', () => {
    expect(useOn(A, TODAY, TODAY, TODAY, TODAY).used).toEqual({ [A]: [1, TODAY] });
    expect(useOn(A, TODAY, TODAY + 1, TODAY + 1, TODAY + 5).used).toEqual({ [A]: [3, TODAY + 5] });
  });

  it('takes the day of the device, not of Greenwich', () => {
    const evening = new Date(2027, 0, 2, 23, 50);
    const morning = new Date(2027, 0, 3, 0, 10);
    expect(dayOf(morning) - dayOf(evening)).toBe(1);
    expect(dayOf(new Date(2027, 0, 2, 0, 10))).toBe(dayOf(evening));
  });

  it('forgets what has not been used for a month', () => {
    const s = useOn(A, TODAY - 2, TODAY - 1, TODAY);
    expect(countUse(s, B, TODAY + FORGET_AFTER_DAYS).used[A]).toEqual([3, TODAY]);
    expect(countUse(s, B, TODAY + FORGET_AFTER_DAYS + 1).used).toEqual({ [B]: [1, TODAY + FORGET_AFTER_DAYS + 1] });
    expect(countUse(s, A, TODAY + FORGET_AFTER_DAYS + 1).used).toEqual({ [A]: [1, TODAY + FORGET_AFTER_DAYS + 1] });
  });

  it('survives a clock that was set back', () => {
    expect(useOn(A, TODAY, TODAY - 10).used).toEqual({ [A]: [1, TODAY - 10] });
  });

  it('counts neither own or unknown tiles nor declined ones', () => {
    const s = on({}, [B]);
    for (const uid of ['eigen-1', 'gibt-es-nicht', B]) expect(countUse(s, uid, TODAY)).toBe(s);
  });
});

describe('Choosing a suggestion', () => {
  const enough: [number, number] = [SUGGEST_FROM_DAYS, TODAY];

  it('waits for the third day', () => {
    expect(nextSuggestion(on({ [A]: [SUGGEST_FROM_DAYS - 1, TODAY] }), ALL, TODAY)).toBeUndefined();
    expect(nextSuggestion(on({ [A]: enough }), ALL, TODAY)).toBe(A);
    expect(nextSuggestion(on({ [A]: enough }), ALL, TODAY + FORGET_AFTER_DAYS + 1)).toBeUndefined();
  });

  it('puts the more regular first, then the more recent', () => {
    expect(nextSuggestion(on({ [A]: [3, TODAY], [B]: [5, TODAY - 4] }), ALL, TODAY)).toBe(B);
    expect(nextSuggestion(on({ [A]: [3, TODAY - 1], [B]: [3, TODAY] }), ALL, TODAY)).toBe(B);
    expect(nextSuggestion(on({ [A]: [3, TODAY], [B]: [5, TODAY] }), ALL, TODAY, [B])).toBe(A);
  });

  it('never suggests what stands on the home page, was hidden there by the person, or was declined', () => {
    const hilfe = DEFAULT_START_IDS[0]!;
    expect(nextSuggestion(on({ [hilfe]: enough }), ALL, TODAY)).toBeUndefined();
    expect(nextSuggestion(on({ [A]: enough }), { ...ALL, ein: [A] }, TODAY)).toBeUndefined();
    expect(nextSuggestion(on({ [hilfe]: enough }), { ...ALL, aus: [hilfe] }, TODAY)).toBeUndefined();
    expect(nextSuggestion(on({ [A]: enough }), { ...ALL, ein: [A], aus: [A] }, TODAY)).toBeUndefined();
    expect(nextSuggestion(on({ [A]: enough }, [A]), ALL, TODAY)).toBeUndefined();
  });

  it('does suggest default tiles that a new device has not put on the home page yet', () => {
    const later = LATER_IDS[0]!;
    expect(nextSuggestion(on({ [later]: enough }), NEW_START, TODAY)).toBe(later);
  });
});

describe('Storing', () => {
  it('reads nothing, rubbish and unknown tiles without failing', () => {
    for (const raw of [null, '', 'x', '1', 'null', '[]', '{}', '{"used":[]}', '{"used":{},"declined":1}']) expect(readSuggestions(raw), String(raw)).toBeNull();
    expect(readSuggestions(JSON.stringify({ used: { weg: [3, TODAY], [A]: ['3', TODAY], [B]: [3, TODAY, 9], __proto__x: [1, 1] }, declined: ['weg', A] }))).toEqual({ used: { [B]: [3, TODAY] }, declined: [A] });
  });

  it('switching off forgets everything; switching on starts from nothing', () => {
    const s = on({ [A]: [3, TODAY] }, [B]);
    expect(applyDraft(s, { on: false, added: [], declined: [] })).toBeNull();
    expect(applyDraft(null, { on: true, added: [], declined: [] })).toEqual(noSuggestions());
  });

  it('drops the counts of answered tiles and keeps a refusal', () => {
    const s = on({ [A]: [3, TODAY], [B]: [4, TODAY] });
    expect(applyDraft(s, { on: true, added: [A], declined: [B] })).toEqual(on({}, [B]));
  });

  it('goes with “Delete my data” and stays out of the recovery copy and the backup', () => {
    expect(BACK_OWN).toContain(STORAGE_KEYS.SUGGESTIONS);
    expect(belongsToCopy(STORAGE_KEYS.SUGGESTIONS)).toBe(false);
    for (const file of ['src/lib/backup.ts', 'src/lib/client/backup.ts']) expect(readFileSync(file, 'utf8')).not.toMatch(/SUGGESTIONS|vorschlaege/);
  });
});

describe('Texts', () => {
  it('has all of them in every language, without a claim that it helps', () => {
    for (const language of LANGUAGES) {
      const t = SUGGESTION_TEXTS[language];
      for (const text of [t.label, t.text, t.decline]) expect(text, language).toBeTruthy();
      expect(Boolean(t.privacy), language).toBe(['de', 'en', 'fr'].includes(language));
    }
    expect(SUGGESTION_TEXTS.de.label).toBe('Häufige Kacheln vorschlagen');
    expect(SUGGESTION_TEXTS.de.text).toBe('Die App schlägt Kacheln vor, die Sie oft verwenden. Ihre Kacheln behalten ihren Platz.');
  });
});

describe.each(['dist', 'dist-native'])('%s, without the experiment', (folder) => {
  const root = resolve(process.cwd(), folder);
  it.skipIf(!existsSync(root))('has no switch on any page', () => {
    const pages = (readdirSync(root, { recursive: true }) as string[]).filter((f) => f.endsWith('.html'));
    expect(pages.filter((f) => /data-app-suggest|Häufige Kacheln|Suggest frequent tiles|cases fréquentes/.test(readFileSync(resolve(root, f), 'utf8')))).toEqual([]);
  });
});

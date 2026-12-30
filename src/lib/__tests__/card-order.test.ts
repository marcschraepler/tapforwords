import { describe, expect, it } from 'vitest';
import { DEFAULT_CARD, DIFFICULT_IDS, MAIN_REQUESTS, MORE_REQUESTS, REQUEST_IDS, cardContent, cardOrder, cleanCard, emergencyText, isDefault, loadCard, lockAfterEdit, lockChoice, lockContent, lockItem, lockSuggestion, lockWithoutLast, swapOnCard, type Card } from '../card';
import { buildBackup, readBackup } from '../backup';
import { appContent } from '../app';

const t = appContent('de').karte;
const swap = (card: Card, list: 'bitten' | 'schwer', a: string, b: string): Card => cleanCard({ ...card, order: swapOnCard(card, list, a, b) })!;
const five: Card = { ...DEFAULT_CARD, bitten: ['zeit', 'langsam', 'jaNein', 'aufschreiben', 'zeigen'], schwer: ['zahlen', 'lesen'] };

describe('Order of the statements on the card', () => {
  it('is the standard one without an own order, and nothing new is stored', () => {
    expect(cardOrder(DEFAULT_CARD)).toEqual({ bitten: [...REQUEST_IDS], schwer: [...DIFFICULT_IDS] });
    // A card from an earlier version, stored in whatever order.
    const old = loadCard(JSON.stringify({ ...five, bitten: ['jaNein', 'zeit'], schwer: ['lesen', 'zahlen'] }));
    expect([old.bitten, old.schwer]).toEqual([['zeit', 'jaNein'], ['zahlen', 'lesen']]);
    expect(old).not.toHaveProperty('order');
  });

  it('swaps exactly two and leaves ticks and everything else alone', () => {
    const card = swap(five, 'bitten', 'zeit', 'zeigen');
    expect(cardOrder(card).bitten).toEqual(['zeigen', 'langsam', 'jaNein', 'aufschreiben', 'zeit', 'direkt', ...MORE_REQUESTS]);
    expect(card.bitten).toEqual(['zeigen', 'langsam', 'jaNein', 'aufschreiben', 'zeit']);
    expect({ ...card, bitten: five.bitten, order: undefined }).toEqual({ ...five, order: undefined });
    // Swapped back it is the standard card again.
    expect(swap(card, 'bitten', 'zeit', 'zeigen')).toEqual(five);
  });

  it('keeps the place of a statement that is not ticked, also after ticking it off and on', () => {
    const card = swap(DEFAULT_CARD, 'bitten', 'direkt', 'zeit');
    expect(card.bitten).toEqual(['langsam', 'jaNein', 'zeit']);
    expect(isDefault(card)).toBe(false);
    expect(cleanCard({ ...card, bitten: [...card.bitten, 'direkt'] })!.bitten).toEqual(['direkt', 'langsam', 'jaNein', 'zeit']);
    const without = cleanCard({ ...card, bitten: ['jaNein', 'zeit'] })!;
    expect(cleanCard({ ...without, bitten: ['zeit', 'jaNein', 'langsam'] })!.bitten).toEqual(['langsam', 'jaNein', 'zeit']);
  });

  it('repairs damaged orders, keeps the groups apart and puts unknown ones to the end of their group', () => {
    for (const order of [null, 7, 'zeit', [], { bitten: 'zeit' }, { bitten: [null, 3, {}] }]) expect(cardOrder({ order }), JSON.stringify(order)).toEqual(cardOrder({}));
    // “zeit” and “tempo” are missing as if they had been added later; “tempo” of the other group cannot get into the first.
    const order = cardOrder({ order: { bitten: ['hilfeNutzen', 'direkt', 'direkt', 'x', 'langsam', 'jaNein', 'aufschreiben', 'zeigen', 'kurzeSaetze', 'verstehenPruefen'] } });
    expect(order.bitten).toEqual(['direkt', 'langsam', 'jaNein', 'aufschreiben', 'zeigen', 'zeit', 'hilfeNutzen', 'kurzeSaetze', 'verstehenPruefen', 'tempo']);
    expect([...MAIN_REQUESTS, ...MORE_REQUESTS]).toEqual([...REQUEST_IDS]);
  });

  it('reaches card, reading aloud and difficulties', () => {
    const card = swap(swap(five, 'bitten', 'zeit', 'jaNein'), 'schwer', 'zahlen', 'lesen');
    const k = cardContent(t, { ...card, eigeneBitte: 'Bitte warten.' });
    expect(k.bitten.map((b) => b.text)).toEqual([...(['jaNein', 'langsam', 'zeit', 'aufschreiben', 'zeigen'] as const).map((id) => t.bitten[id]), 'Bitte warten.']);
    expect(k.schwer).toEqual([t.schwer.lesen, t.schwer.zahlen]);
    for (const text of [k.spoken, k.parts.join(' ')]) {
      expect(text.indexOf(t.spoken.jaNein)).toBeLessThan(text.indexOf(t.spoken.langsam));
      expect(text.indexOf(t.spoken.langsam)).toBeLessThan(text.indexOf(t.spoken.zeit));
    }
  });

  it('travels in the backup; one from before keeps the standard order', () => {
    const card = swap(five, 'bitten', 'zeit', 'zeigen');
    const file = buildBackup([], [], {}, new Date(), card);
    expect(readBackup(JSON.stringify(file))?.karte).toEqual(card);
    expect(readBackup(JSON.stringify(buildBackup([], [], {}, new Date(), five)))?.karte).toEqual(five);
  });
});

describe('Lock screen and emergency text with an own order', () => {
  const chosen: Card = { ...five, name: 'Erika', kontaktTelefon: '0170', sperrWahl: ['kurz', 'zeit', 'jaNein', 'zeigen'] };

  it('a choice made by the person stays the same choice, only in the new order', () => {
    const card = swap(chosen, 'bitten', 'zeit', 'zeigen');
    expect(card.sperrWahl).toEqual(['kurz', 'zeigen', 'jaNein', 'zeit']);
    expect([...lockAfterEdit(chosen, card)!].sort()).toEqual([...chosen.sperrWahl!].sort());
    expect(card.aufSperrbild).toBe(false);
    expect(lockContent(cardContent(t, card), card, lockChoice(card)).bitten.map((b) => b.text)).toEqual([t.bitten.zeigen, t.bitten.jaNein, t.bitten.zeit]);
    expect(lockItem(card, cardContent(t, card)).map((x) => x.id)).toEqual(['kurz', 'zeigen', 'langsam', 'jaNein', 'aufschreiben', 'zeit', 'schwer']);
    // When space runs out, the last one of the person goes first.
    expect(lockWithoutLast(lockChoice(card))).not.toContain('zeit');
  });

  it('without a choice the first three of the card are suggested, as before', () => {
    expect(lockSuggestion(five)).toEqual(['zeit', 'langsam', 'jaNein']);
    expect(lockSuggestion(swap(five, 'bitten', 'zeit', 'zeigen'))).toEqual(['zeigen', 'langsam', 'jaNein']);
  });

  it('the emergency text follows and still holds neither name nor number', () => {
    const text = emergencyText(t, swap(chosen, 'bitten', 'zeit', 'zeigen'));
    expect(text.split('\n')).toEqual([t.titel, t.spoken.zeigen, t.spoken.jaNein, t.spoken.zeit]);
    expect(text).not.toMatch(/Erika|0170/);
  });
});

// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { REQUEST_IDS, DIFFICULT_IDS, DEFAULT_CARD, cleanCard, cardContent, emergencyText, lockAfterEdit, lockChoice, lockContent, lockItem, lockSuggestion, lockWithoutLast, withoutContact, type Card } from '../card';
import { buildBackup, readBackup } from '../backup';
import { wrap } from '../client/lock-screen';
import { arrange, paperSize } from '../client/card-pdf';
import { cardInLanguage } from '../client/card';
import { STORAGE_KEYS } from '../client/storage';
import { LANGUAGES, appContent } from '../app';

const t = appContent('de').karte;
const full: Card = { ...DEFAULT_CARD, bitten: [...REQUEST_IDS], schwer: [...DIFFICULT_IDS], eigeneBitte: 'Bitte warten.', dank: true, name: 'Erika', kontaktName: 'Jo', kontaktTelefon: '0170 000' };

describe('Lock screen picture selection', () => {
  it('offers every item and suggests explanation, own request and two further requests', () => {
    const content = cardContent(t, full);
    expect(lockItem(full, content).map((p) => p.id)).toEqual(['kurz', ...REQUEST_IDS, 'eigen', 'schwer', 'dank']);
    expect(lockSuggestion({ ...full, kopf: 'aphasie' })).toEqual(['eigen', 'zeit', 'langsam']);
    expect(lockSuggestion({ ...full, kopf: 'worte' })).toEqual(['kurz', 'eigen', 'zeit', 'langsam']);
    const short = lockContent(content, full, lockSuggestion(full));
    expect(short.bitten.map((b) => b.text)).toEqual([t.bitten.zeit, t.bitten.langsam, 'Bitte warten.']);
    expect([short.schwer, short.dank]).toEqual([[], '']);
  });

  it('is preserved with the backup; cards without a selection get no new field', () => {
    const card = { ...full, sperrWahl: ['zeit' as const] };
    expect(readBackup(JSON.stringify(buildBackup([], [], {}, new Date(), card)))?.karte).toEqual(card);
    expect(cleanCard(full)).not.toHaveProperty('sperrWahl');
    expect(cleanCard({ ...full, sperrWahl: ['zeit', 'x'] })?.sperrWahl).toEqual(['zeit']);
  });

  it('wraps Chinese without spaces and never starts a line with punctuation', () => {
    const text = '失语症让我说话和听懂别人的话有困难。失语症本身不影响智力。';
    for (let n = 4; n < 20; n++) {
      const lines = wrap(text, (z) => z.length <= n);
      expect(lines.join('')).toBe(text);
      for (const line of lines) {
        expect(line.length).toBeLessThanOrEqual(n);
        expect(line).not.toMatch(/^[，。]/);
      }
    }
  });

  it('splits words wider than the line without losing characters', () => {
    const lines = wrap(`Ja ${'x'.repeat(25)} nein`, (z) => z.length <= 10);
    expect(lines.every((z) => z.length <= 10)).toBe(true);
    expect(lines.join('').replace(/ /g, '')).toBe(`Ja${'x'.repeat(25)}nein`);
  });
});

describe('Text for emergency information', () => {
  it.each(LANGUAGES)('nennt Überschrift und höchstens drei Bitten, weder Namen noch Telefon (%s)', (language) => {
    const texts = appContent(language).karte;
    const text = emergencyText(texts, full);
    expect(text.split('\n')).toEqual([texts.titel, 'Bitte warten.', texts.spoken.zeit, texts.spoken.langsam]);
    expect(text).not.toMatch(/Erika|Jo\b|0170/);
  });

  it('puts the own request first even if the stored selection lists it last', () => {
    const card: Card = { ...full, sperrWahl: ['zeit', 'langsam', 'jaNein', 'eigen'] };
    expect(emergencyText(t, card).split('\n')[1]).toBe('Bitte warten.');
  });

  it('follows the lock screen selection as far as the card still has the requests', () => {
    const card: Card = { ...DEFAULT_CARD, bitten: ['zeit', 'tempo'], sperrWahl: ['kurz', 'jaNein', 'tempo'] };
    expect(emergencyText(t, card).split('\n')).toEqual([t.titel, t.spoken.tempo]);
  });
});

describe('Card language', () => {
  afterEach(() => localStorage.clear());

  it('changes only the card, leaves own texts as they are and points this out', () => {
    const fr = appContent('fr').karte;
    document.body.innerHTML = `<script type="application/json" id="app-texts">${JSON.stringify({ language: 'de', karte: t })}</script>
      <script type="application/json" id="app-cards">${JSON.stringify({ fr })}</script>
      <div id="box"><p data-app-freetext-hint hidden></p><article><p data-sk="titel"></p><ul data-sk="bitten"></ul></article></div>`;
    const box = document.getElementById('box')!;
    const notice = box.querySelector<HTMLElement>('[data-app-freetext-hint]')!;
    localStorage.setItem(STORAGE_KEYS.APP_CARD, JSON.stringify({ ...DEFAULT_CARD, eigeneBitte: 'Bitte warten.' }));
    const spoken = cardInLanguage(box, 'fr');
    expect(box.querySelector('[data-sk="titel"]')!.textContent).toBe(fr.titel);
    expect(box.textContent).toContain('Bitte warten.');
    expect(spoken.spoken).toContain(fr.spoken.zeit);
    expect(box.querySelector('article')!.lang).toBe('fr');
    expect(notice.hidden).toBe(false);
    cardInLanguage(box, 'de');
    expect(box.querySelector('[data-sk="titel"]')!.textContent).toBe(t.titel);
    expect(notice.hidden).toBe(true);
  });
});

describe('Lock screen selection after editing', () => {
  const before: Card = { ...DEFAULT_CARD, sperrWahl: ['kurz', 'zeit', 'langsam'] };

  it('follows exchanged requests instead of silently losing them', () => {
    expect(lockAfterEdit(before, { ...before, bitten: ['zeit', 'direkt'] })).toEqual(['kurz', 'zeit', 'direkt']);
    expect(lockAfterEdit(before, { ...before, bitten: ['zeit', 'langsam', 'jaNein', 'tempo'] })).toEqual(['kurz', 'zeit', 'langsam', 'tempo']);
  });

  it('goes back to the suggestion when no chosen request is left, and stays without a selection', () => {
    expect(lockAfterEdit(before, { ...before, bitten: ['tempo'] })).toBeUndefined();
    expect(lockAfterEdit(DEFAULT_CARD, { ...DEFAULT_CARD, bitten: ['tempo'] })).toBeUndefined();
  });
});

describe('Lock screen picture that would lose its requests', () => {
  it('falls back to the suggestion when the stored choice names only requests that are gone', () => {
    const card: Card = { ...DEFAULT_CARD, sperrWahl: ['kurz', 'aufschreiben', 'zeigen'] };
    expect(lockChoice(card)).toEqual(lockSuggestion(card));
    expect(lockChoice({ ...card, sperrWahl: ['kurz', 'zeit', 'zeigen'] })).toEqual(['kurz', 'zeit']);
    expect(lockChoice({ ...card, sperrWahl: ['kurz'] })).toEqual(['kurz']);
  });

  it('gives up thanks and difficulties first and one request last', () => {
    const order: string[] = [];
    let choice = ['kurz', 'zeit', 'langsam', 'schwer', 'dank'] as ReturnType<typeof lockChoice>;
    while (choice.length) {
      const next = lockWithoutLast(choice);
      order.push(choice.find((id) => !next.includes(id))!);
      choice = next;
    }
    expect(order).toEqual(['dank', 'schwer', 'langsam', 'kurz', 'zeit']);
  });
});

describe('Card as PDF', () => {
  const A4: [number, number] = [595, 842];
  const wallet = { w: 243.8, h: 153 };

  it('takes Letter only where printers hold it', () => {
    expect(paperSize(['en-US'])).toEqual([612, 792]);
    expect(paperSize(['fr-CA', 'fr'])).toEqual([612, 792]);
    for (const locale of ['de-DE', 'en-GB', 'pt-BR', 'en']) expect(paperSize([locale])[1], locale).toBeCloseTo(841.9, 1);
    expect(paperSize([])[1]).toBeCloseTo(841.9, 1);
  });

  it('puts front and back of the wallet card next to each other without a gap', () => {
    const [front, back] = arrange([wallet, wallet], false, A4);
    expect(back.x - front.x).toBeCloseTo(wallet.w);
    expect([front.page, back.page, front.top - back.top]).toEqual([0, 0, 0]);
    expect(front.x).toBeGreaterThan(28);
  });

  it('breaks large cards onto further pages and never between the lines of one card', () => {
    const places = arrange([{ w: 480, h: 400 }, { w: 480, h: 300 }, { w: 480, h: 500 }], true, A4);
    expect(places.map((p) => p.page)).toEqual([0, 0, 1]);
    // A card higher than the page still gets a page of its own instead of an endless row of empty ones.
    expect(arrange([{ w: 480, h: 900 }], true, A4)[0].page).toBe(0);
  });

  it('leaves out name and contact when asked to', () => {
    const { name, kontaktName, kontaktTelefon, bitten } = withoutContact(full);
    expect([name, kontaktName, kontaktTelefon]).toEqual(['', '', '']);
    expect(bitten).toEqual(full.bitten);
  });
});

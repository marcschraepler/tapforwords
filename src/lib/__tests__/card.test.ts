import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  REQUEST_IDS, CARD_MAX, DIFFICULT_IDS, DEFAULT_CARD, REQUEST_IMAGE, CUSTOM_REQUEST_IMAGE,
  fromOldCard, cleanCard, isDefault, cardContent, readablePhone, loadCard,
} from '../card';
import { buildBackup, readBackup } from '../backup';
import { tileImage } from '../images';
import { LANGUAGES, appContent } from '../app';

describe('Aphasia card', () => {
  it('limits lengths and IDs, but keeps all chosen requests without silent truncation', () => {
    const k = cleanCard({ kopf: 'x', name: 'a'.repeat(99), schwer: ['lesen', 'x'], bitten: [...REQUEST_IDS], eigeneBitte: 'Bitte warten' })!;
    expect(k.kopf).toBe('aphasie');
    expect(k.name).toHaveLength(CARD_MAX.name);
    expect(k.schwer).toEqual(['lesen']);
    expect(k.bitten).toEqual([...REQUEST_IDS]);
    expect(k.eigeneBitte).toBe('Bitte warten');
    expect(cleanCard('x')).toBeNull();
    expect(isDefault(loadCard('kaputt'))).toBe(true);
  });

  it.each(LANGUAGES)('stays the fixed card without any input (%s)', (language) => {
    const t = appContent(language).karte;
    const content = cardContent(t, { ...DEFAULT_CARD });
    expect([content.aphasiaCardTitle, content.titel, content.kurz, content.bitte]).toEqual([t.aphasiaCardTitle, t.titel, t.kurz, t.bitte]);
    expect(content.bitten.map((b) => b.text)).toEqual(t.notices);
    expect(content.spoken).toContain(t.titel);
    expect(content.spoken).toContain(t.kurz);
    for (const id of DEFAULT_CARD.bitten) expect(content.spoken).toContain(t.spoken[id]);
    expect(DIFFICULT_IDS.every((id) => t.schwer[id])).toBe(true);
    expect(REQUEST_IDS.every((id) => t.bitten[id] && t.spoken[id])).toBe(true);
  });

  it('includes communication difficulties and a custom request in the read-aloud text, but never reads out name and phone', () => {
    const t = appContent('de').karte;
    const content = cardContent(t, {
      ...DEFAULT_CARD,
      kopf: 'worte',
      schwer: ['woerter', 'lesen'],
      bitten: ['zeit', 'langsam', 'jaNein', 'aufschreiben', 'direkt'],
      eigeneBitte: 'Bitte Blickkontakt halten.',
      name: 'Erika',
      kontaktName: 'Jo',
      kontaktTelefon: '00 00',
      dank: true,
    });
    expect(content.kurz).toBe(t.wordsShort);
    expect(content.spoken).toContain(t.wordsShort);
    expect(content.spoken).toContain(t.schwer.woerter);
    expect(content.spoken).toContain(t.schwer.lesen);
    expect(content.spoken).toContain('Bitte Blickkontakt halten.');
    expect(content.spoken).toContain(t.dank);
    expect(content.spoken).not.toMatch(/Erika|Jo|00/);
    expect(content.anrufen).toContain('Jo, 00\u00a000');
  });

  it('has an existing pictogram for every request', () => {
    for (const name of [...Object.values(REQUEST_IMAGE), CUSTOM_REQUEST_IMAGE])
      expect(existsSync(resolve(process.cwd(), 'public', tileImage(name).split('?')[0].slice(1))), name).toBe(true);
  });

  it('travels in the backup and is absent there without customisation', () => {
    const card = { ...DEFAULT_CARD, name: 'Erika' };
    expect(readBackup(JSON.stringify(buildBackup([], [], {}, new Date(), card)))?.karte).toEqual(card);
    expect(readBackup(JSON.stringify(buildBackup([], [])))).not.toHaveProperty('karte');
  });

  it('spaces an international number typed in one go, changes no digit and leaves everything else as typed', () => {
    for (const [typed, shown] of [
      ['+436601234567', '+43 660 123 4567'],
      ['+4917012345678', '+49 170 123 456 78'],
      ['+14155550123', '+1 415 555 0123'],
      ['+351912345678', '+351 912 345 678'],
      ['00436601234567', '0043 660 123 4567'],
      ['+43 660 1234567', '+43 660 1234567'],
      ['0171/123456', '0171/123456'],
      ['01711234567', '01711234567'],
      ['+49', '+49'],
      ['', ''],
    ]) {
      expect(readablePhone(typed)).toBe(shown);
      expect(readablePhone(typed).replace(/\D/g, '')).toBe(typed.replace(/\D/g, ''));
    }
    const card = cardContent(appContent('de').karte, { ...DEFAULT_CARD, kontaktTelefon: '+436601234567' });
    expect([card.kontaktTelefon, card.tel]).toEqual(['+43\u00a0660\u00a0123\u00a04567', '+436601234567']);
  });

  it('reads neither name nor contact aloud, in any language', () => {
    for (const language of LANGUAGES) {
      const with_ = cardContent(appContent(language).karte, { ...DEFAULT_CARD, name: 'Erika', kontaktName: 'Hans', kontaktTelefon: '+436601234567' });
      const without = cardContent(appContent(language).karte, DEFAULT_CARD);
      expect([with_.spoken, with_.parts], language).toEqual([without.spoken, without.parts]);
    }
  });

  it('turns the contact person’s phone number into a dialable number, otherwise none', () => {
    const t = appContent('de').karte;
    const tel = (contactTelefon: string) => cardContent(t, { ...DEFAULT_CARD, kontaktName: 'Hans', kontaktTelefon: contactTelefon }).tel;
    expect(tel('+49 (170) 123-45 67')).toBe('+491701234567');
    expect(tel('')).toBe('');
    expect(tel('zu Hause')).toBe('');
    expect(tel('+49 (0) 89 123456')).toBe('+4989123456');
    expect(tel('089/123456')).toBe('089123456');
    expect(tel('089 123456 / 0171 999999')).toBe('089123456');
  });

  it('takes over the former communication card', () => {
    const updated = fromOldCard(JSON.stringify({ name: 'Erika', bitte3: 'Bitte nicht drängen.', kontaktTelefon: '0000' }))!.card;
    expect(updated.kopf).toBe('eigen');
    expect(updated.bitten).toEqual(['zeit', 'langsam']);
    expect(updated.eigeneBitte).toBe('Bitte nicht drängen.');
    expect([updated.name, updated.kontaktTelefon, updated.aufSperrbild]).toEqual(['Erika', '0000', false]);
    expect(fromOldCard(null)).toBeNull();
    // The former page stored its sentence under this German key.
    expect(fromOldCard(JSON.stringify({ hinweisSatz: 'Ich spreche wenig.' }))!.card.eigen).toBe('Ich spreche wenig.');
    const long = ['a', 'b', 'c'].map((c) => c.repeat(90));
    const cut = fromOldCard(JSON.stringify({ bitte1: long[0], bitte2: long[1], bitte3: long[2] }))!;
    expect([cut.card.eigeneBitte, ...cut.rest]).toEqual(long);
  });
});

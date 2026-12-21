import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  BITTE_IDS, KARTE_MAX, SCHWER_IDS, STANDARD_KARTE, BITTE_BILD, EIGENE_BITTE_BILD,
  ausAlterKarte, bereinigeKarte, istStandard, karteInhalt, ladeKarte,
} from '../sprechhilfe-karte';
import { baueSicherung, leseSicherung } from '../sprechhilfe-sicherung';
import { kachelbild } from '../sprechhilfe-bilder';
import { SPRACHEN, sprechhilfe } from '../sprechhilfe';

describe('Aphasia card', () => {
  it('limits lengths and IDs, but keeps all chosen requests without silent truncation', () => {
    const k = bereinigeKarte({ kopf: 'x', name: 'a'.repeat(99), schwer: ['lesen', 'x'], bitten: [...BITTE_IDS], eigeneBitte: 'Bitte warten' })!;
    expect(k.kopf).toBe('aphasie');
    expect(k.name).toHaveLength(KARTE_MAX.name);
    expect(k.schwer).toEqual(['lesen']);
    expect(k.bitten).toEqual([...BITTE_IDS]);
    expect(k.eigeneBitte).toBe('Bitte warten');
    expect(bereinigeKarte('x')).toBeNull();
    expect(istStandard(ladeKarte('kaputt'))).toBe(true);
  });

  it.each(SPRACHEN)('stays the fixed card without any input (%s)', (sprache) => {
    const t = sprechhilfe(sprache).karte;
    const inhalt = karteInhalt(t, { ...STANDARD_KARTE });
    expect([inhalt.ausweisTitel, inhalt.titel, inhalt.kurz, inhalt.bitte]).toEqual([t.ausweisTitel, t.titel, t.kurz, t.bitte]);
    expect(inhalt.bitten.map((b) => b.text)).toEqual(t.hinweise);
    expect(inhalt.gesprochen).toContain(t.titel);
    expect(inhalt.gesprochen).toContain(t.kurz);
    for (const id of STANDARD_KARTE.bitten) expect(inhalt.gesprochen).toContain(t.gesprochen[id]);
    expect(SCHWER_IDS.every((id) => t.schwer[id])).toBe(true);
    expect(BITTE_IDS.every((id) => t.bitten[id] && t.gesprochen[id])).toBe(true);
  });

  it('includes communication difficulties and a custom request in the read-aloud text, but never reads out name and phone', () => {
    const t = sprechhilfe('de').karte;
    const inhalt = karteInhalt(t, {
      ...STANDARD_KARTE,
      kopf: 'worte',
      schwer: ['woerter', 'lesen'],
      bitten: ['zeit', 'langsam', 'jaNein', 'aufschreiben', 'direkt'],
      eigeneBitte: 'Bitte Blickkontakt halten.',
      name: 'Erika',
      kontaktName: 'Jo',
      kontaktTelefon: '00 00',
      dank: true,
    });
    expect(inhalt.kurz).toBe(t.worteKurz);
    expect(inhalt.gesprochen).toContain(t.worteKurz);
    expect(inhalt.gesprochen).toContain(t.schwer.woerter);
    expect(inhalt.gesprochen).toContain(t.schwer.lesen);
    expect(inhalt.gesprochen).toContain('Bitte Blickkontakt halten.');
    expect(inhalt.gesprochen).toContain(t.dank);
    expect(inhalt.gesprochen).not.toMatch(/Erika|Jo|00/);
    expect(inhalt.anrufen).toContain('Jo, 00\u00a000');
  });

  it('has an existing pictogram for every request', () => {
    for (const name of [...Object.values(BITTE_BILD), EIGENE_BITTE_BILD])
      expect(existsSync(resolve(process.cwd(), 'public', kachelbild(name).split('?')[0].slice(1))), name).toBe(true);
  });

  it('travels in the backup and is absent there without customisation', () => {
    const karte = { ...STANDARD_KARTE, name: 'Erika' };
    expect(leseSicherung(JSON.stringify(baueSicherung([], [], {}, new Date(), karte)))?.karte).toEqual(karte);
    expect(leseSicherung(JSON.stringify(baueSicherung([], [])))).not.toHaveProperty('karte');
  });

  it('turns the trusted person’s phone number into a dialable number, otherwise none', () => {
    const t = sprechhilfe('de').karte;
    const tel = (kontaktTelefon: string) => karteInhalt(t, { ...STANDARD_KARTE, kontaktName: 'Hans', kontaktTelefon }).tel;
    expect(tel('+49 (170) 123-45 67')).toBe('+491701234567');
    expect(tel('')).toBe('');
    expect(tel('zu Hause')).toBe('');
  });

  it('takes over the former communication card', () => {
    const neu = ausAlterKarte(JSON.stringify({ name: 'Erika', bitte3: 'Bitte nicht drängen.', kontaktTelefon: '0000' }))!;
    expect(neu.kopf).toBe('eigen');
    expect(neu.bitten).toEqual(['zeit', 'langsam']);
    expect(neu.eigeneBitte).toBe('Bitte nicht drängen.');
    expect([neu.name, neu.kontaktTelefon, neu.aufSperrbild]).toEqual(['Erika', '0000', false]);
    expect(ausAlterKarte(null)).toBeNull();
  });
});

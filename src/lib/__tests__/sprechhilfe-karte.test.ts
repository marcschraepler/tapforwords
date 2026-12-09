import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  BITTE_IDS, BITTEN_MAX, KARTE_MAX, SCHWER_IDS, STANDARD_KARTE, BITTE_BILD, EIGENE_BITTE_BILD,
  ausAlterKarte, bereinigeKarte, istStandard, karteInhalt, ladeKarte,
} from '../sprechhilfe-karte';
import { baueSicherung, leseSicherung } from '../sprechhilfe-sicherung';
import { kachelbild } from '../sprechhilfe-bilder';
import { SPRACHEN, sprechhilfe } from '../sprechhilfe';

describe('Aphasie-Karte', () => {
  it('begrenzt Längen, Kennungen und Anzahl der Bitten', () => {
    const k = bereinigeKarte({ kopf: 'x', name: 'a'.repeat(99), schwer: ['lesen', 'x'], bitten: [...BITTE_IDS], eigeneBitte: 'Bitte warten' })!;
    expect(k.kopf).toBe('aphasie');
    expect(k.name).toHaveLength(KARTE_MAX.name);
    expect(k.schwer).toEqual(['lesen']);
    expect(k.bitten.length + 1).toBe(BITTEN_MAX);
    expect(bereinigeKarte('x')).toBeNull();
    expect(istStandard(ladeKarte('kaputt'))).toBe(true);
  });

  it.each(SPRACHEN)('bleibt ohne Angaben die feste Karte (%s)', (sprache) => {
    const t = sprechhilfe(sprache).karte;
    const inhalt = karteInhalt(t, { ...STANDARD_KARTE });
    expect([inhalt.titel, inhalt.kurz, inhalt.bitte]).toEqual([t.titel, t.kurz, t.bitte]);
    expect(inhalt.bitten.map((b) => b.text)).toEqual(t.hinweise);
    expect(inhalt.gesprochen).toBe(t.text);
    expect(SCHWER_IDS.every((id) => t.schwer[id])).toBe(true);
    expect(BITTE_IDS.every((id) => t.bitten[id] && t.gesprochen[id])).toBe(true);
  });

  it('liest Name und Telefon nicht vor', () => {
    const inhalt = karteInhalt(sprechhilfe('de').karte, { ...STANDARD_KARTE, name: 'Erika', kontaktName: 'Jo', kontaktTelefon: '00 00', dank: true });
    expect(inhalt.gesprochen).not.toMatch(/Erika|Jo|00/);
    expect(inhalt.anrufen).toContain('Jo, 00\u00a000');
  });

  it('hat zu jeder Bitte ein vorhandenes Piktogramm', () => {
    for (const name of [...Object.values(BITTE_BILD), EIGENE_BITTE_BILD])
      expect(existsSync(resolve(process.cwd(), 'public', kachelbild(name).split('?')[0].slice(1))), name).toBe(true);
  });

  it('reist in der Sicherung mit und fehlt dort ohne Anpassung', () => {
    const karte = { ...STANDARD_KARTE, name: 'Erika' };
    expect(leseSicherung(JSON.stringify(baueSicherung([], [], {}, new Date(), karte)))?.karte).toEqual(karte);
    expect(leseSicherung(JSON.stringify(baueSicherung([], [])))).not.toHaveProperty('karte');
  });

  it('macht aus dem Telefon der Vertrauensperson eine wählbare Nummer, sonst keine', () => {
    const t = sprechhilfe('de').karte;
    const tel = (kontaktTelefon: string) => karteInhalt(t, { ...STANDARD_KARTE, kontaktName: 'Hans', kontaktTelefon }).tel;
    expect(tel('+49 (170) 123-45 67')).toBe('+491701234567');
    expect(tel('')).toBe('');
    expect(tel('zu Hause')).toBe('');
  });

  it('übernimmt die frühere Kommunikationskarte', () => {
    const neu = ausAlterKarte(JSON.stringify({ name: 'Erika', bitte3: 'Bitte nicht drängen.', kontaktTelefon: '0000' }))!;
    expect(neu.kopf).toBe('eigen');
    expect(neu.bitten).toEqual(['langsam', 'zeit']);
    expect(neu.eigeneBitte).toBe('Bitte nicht drängen.');
    expect([neu.name, neu.kontaktTelefon, neu.aufSperrbild]).toEqual(['Erika', '0000', false]);
    expect(ausAlterKarte(null)).toBeNull();
  });
});

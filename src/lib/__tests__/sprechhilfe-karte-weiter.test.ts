// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { BITTE_IDS, SCHWER_IDS, STANDARD_KARTE, bereinigeKarte, karteInhalt, notfallText, sperrInhalt, sperrPosten, sperrVorschlag, type Karte } from '../sprechhilfe-karte';
import { baueSicherung, leseSicherung } from '../sprechhilfe-sicherung';
import { umbrechen } from '../client/sprechhilfe-sperrbild';
import { karteInSprache } from '../client/sprechhilfe-karte';
import { STORAGE_KEYS } from '../client/sprechhilfe-speicher';
import { SPRACHEN, sprechhilfe } from '../sprechhilfe';

const t = sprechhilfe('de').karte;
const voll: Karte = { ...STANDARD_KARTE, bitten: [...BITTE_IDS], schwer: [...SCHWER_IDS], eigeneBitte: 'Bitte warten.', dank: true, name: 'Erika', kontaktName: 'Jo', kontaktTelefon: '0170 000' };

describe('Sperrbild-Auswahl', () => {
  it('bietet jede Angabe an und schlägt Erklärung, eigene und zwei weitere Bitten vor', () => {
    const inhalt = karteInhalt(t, voll);
    expect(sperrPosten(voll, inhalt).map((p) => p.id)).toEqual(['kurz', ...BITTE_IDS, 'eigen', 'schwer', 'dank']);
    expect(sperrVorschlag(voll)).toEqual(['kurz', 'eigen', 'zeit', 'langsam']);
    const kurz = sperrInhalt(inhalt, voll, sperrVorschlag(voll));
    expect(kurz.bitten.map((b) => b.text)).toEqual([t.bitten.zeit, t.bitten.langsam, 'Bitte warten.']);
    expect([kurz.schwer, kurz.dank]).toEqual([[], '']);
  });

  it('bleibt mit der Sicherung erhalten; Karten ohne Auswahl bekommen kein neues Feld', () => {
    const karte = { ...voll, sperrWahl: ['zeit' as const] };
    expect(leseSicherung(JSON.stringify(baueSicherung([], [], {}, new Date(), karte)))?.karte).toEqual(karte);
    expect(bereinigeKarte(voll)).not.toHaveProperty('sperrWahl');
    expect(bereinigeKarte({ ...voll, sperrWahl: ['zeit', 'x'] })?.sperrWahl).toEqual(['zeit']);
  });

  it('trennt Wörter, die breiter als die Zeile sind, ohne Zeichen zu verlieren', () => {
    const zeilen = umbrechen(`Ja ${'x'.repeat(25)} nein`, (z) => z.length <= 10);
    expect(zeilen.every((z) => z.length <= 10)).toBe(true);
    expect(zeilen.join('').replace(/ /g, '')).toBe(`Ja${'x'.repeat(25)}nein`);
  });
});

describe('Text für Notfallinformationen', () => {
  it.each(SPRACHEN)('nennt Überschrift und höchstens drei Bitten, weder Namen noch Telefon (%s)', (sprache) => {
    const texte = sprechhilfe(sprache).karte;
    const text = notfallText(texte, voll);
    expect(text.split('\n')).toEqual([texte.titel, 'Bitte warten.', texte.gesprochen.zeit, texte.gesprochen.langsam]);
    expect(text).not.toMatch(/Erika|Jo\b|0170/);
  });

  it('stellt die eigene Bitte voran, auch wenn die gespeicherte Auswahl sie hinten führt', () => {
    const karte: Karte = { ...voll, sperrWahl: ['zeit', 'langsam', 'jaNein', 'eigen'] };
    expect(notfallText(t, karte).split('\n')[1]).toBe('Bitte warten.');
  });

  it('folgt der Auswahl des Sperrbilds, soweit die Karte die Bitten noch hat', () => {
    const karte: Karte = { ...STANDARD_KARTE, bitten: ['zeit', 'tempo'], sperrWahl: ['kurz', 'jaNein', 'tempo'] };
    expect(notfallText(t, karte).split('\n')).toEqual([t.titel, t.gesprochen.tempo]);
  });
});

describe('Kartensprache', () => {
  afterEach(() => localStorage.clear());

  it('wechselt nur die Karte, lässt eigene Texte stehen und weist darauf hin', () => {
    const fr = sprechhilfe('fr').karte;
    document.body.innerHTML = `<script type="application/json" id="sh-texte">${JSON.stringify({ sprache: 'de', karte: t })}</script>
      <script type="application/json" id="sh-karten">${JSON.stringify({ fr })}</script>
      <div id="box"><p data-sh-freitext-hinweis hidden></p><article><p data-sk="titel"></p><ul data-sk="bitten"></ul></article></div>`;
    const box = document.getElementById('box')!;
    const hinweis = box.querySelector<HTMLElement>('[data-sh-freitext-hinweis]')!;
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_KARTE, JSON.stringify({ ...STANDARD_KARTE, eigeneBitte: 'Bitte warten.' }));
    const gesprochen = karteInSprache(box, 'fr');
    expect(box.querySelector('[data-sk="titel"]')!.textContent).toBe(fr.titel);
    expect(box.textContent).toContain('Bitte warten.');
    expect(gesprochen).toContain(fr.gesprochen.zeit);
    expect(box.querySelector('article')!.lang).toBe('fr');
    expect(hinweis.hidden).toBe(false);
    karteInSprache(box, 'de');
    expect(box.querySelector('[data-sk="titel"]')!.textContent).toBe(t.titel);
    expect(hinweis.hidden).toBe(true);
  });
});

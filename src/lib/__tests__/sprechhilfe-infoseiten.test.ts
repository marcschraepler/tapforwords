// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sprechhilfe, SPRACHEN } from '../sprechhilfe';
import { weltTexte } from '../sprechhilfe-welt';
import { versionsText } from '../version';
import { hintergrundTexte, ueberAppTexte, ueberWeltTexte, STUDIEN, PRAXIS, quelleNachId } from '../sprechhilfe-ueber';

/** Informationsseiten in der App (Auftrag 11.12.2026): dieselben Inhalte wie die Website. */
const seite = (pfad: string) => readFileSync(resolve(process.cwd(), `dist${pfad}index.html`), 'utf8');

describe('Sprechhilfe: Informationsseiten in der App', () => {
  const hauptteil = (pfad: string) => new DOMParser().parseFromString(seite(pfad), 'text/html').querySelector('.sh-inhalt')!;

  it.each(SPRACHEN)('zeigt in der App nur die kompakte Produktinformation (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const u = ueberAppTexte(sprache);
    const info = hauptteil(f.pfade.info);
    for (const text of [u.kopf, u.absatz1, u.absatz2, ...u.funktionen.flatMap((x) => [x.titel, x.kurz]), f.desktop.merkmale.split(' · ').slice(0, 3).join(' · '), u.kontaktUnter, u.hintergruende, versionsText(sprache)]) {
      expect(info.textContent).toContain(text);
    }
    expect(info.querySelectorAll('details')).toHaveLength(0);
    expect(info.querySelectorAll('.sh-info-karte li')).toHaveLength(3);
    const wege = [...info.querySelectorAll('.sh-wege a')].map((a) => a.getAttribute('href'));
    expect(wege).toEqual([f.pfade.rueckmeldung, f.pfade.forschung]);
    const recht = [...info.querySelectorAll('a[target="_blank"]')].map((a) => a.getAttribute('href') ?? '');
    expect(recht).toHaveLength(2);
    expect(recht[0]).toMatch(/privacy/);
    expect(recht[1]).toMatch(/legal-notice/);
  });

  it.each(SPRACHEN)('zeigt auf der Hintergrundseite die verlagerten Inhalte in fester Reihenfolge (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const u = ueberWeltTexte(sprache);
    const app = ueberAppTexte(sprache);
    const seite_ = hauptteil(f.pfade.forschung);
    const titel = [...seite_.querySelectorAll('details > summary .sh-aufklapp-titel, h2')].map((e) => e.textContent!.trim());
    expect(titel.slice(0, 4)).toEqual([u.zugangTitel, u.zweckTitel, u.entstehungTitel, weltTexte(sprache).nav.forschung]);
    expect(titel.at(-1)).toBe(app.technikTitel);
    for (const text of [u.zugangKurz, u.stimmeHinweis, u.zweckText]) expect(seite_.textContent).toContain(text);
    const links = [...seite_.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(links).toContain('https://github.com/marcschraepler/tapforwords');
    expect(links).toContain(f.pfade.lizenzen);
    expect(links).toContain(u.navigatorPfad);
  });

  it.each(SPRACHEN)('zeigt in der App alle Prinzipien, Belege und Quellen (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const h = hintergrundTexte(sprache);
    const forschung = hauptteil(f.pfade.forschung);
    expect(h.prinzipien).toHaveLength(7);
    expect(ueberWeltTexte(sprache).funktionen).toHaveLength(5);
    for (const text of [h.einleitungKurz, h.evaluierungHinweis, h.prinzipienTitel, h.studienHinweis, h.austauschKurz, ...h.prinzipien.flatMap((p) => [p.bereich, p.titel, ...p.text])]) {
      expect(forschung.textContent).toContain(text);
    }
    const links = [...forschung.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    for (const id of h.prinzipien.flatMap((p) => p.belege)) expect(links, id).toContain(quelleNachId(id)!.href);
    for (const q of [...STUDIEN, ...PRAXIS]) expect(links, q.zitat).toContain(q.href);
    expect(links).toContain(f.pfade.kontakt);
  });
});

describe('_redirects', () => {
  it('hat alle festen Regeln vor den Platzhalter-Regeln, sonst wertet Cloudflare sie nicht aus', () => {
    const regeln = readFileSync('public/_redirects', 'utf8').split('\n').filter((z) => z && !z.startsWith('#')).map((z) => z.split(/\s+/)[0]);
    const platzhalter = regeln.map((q) => /\*|\/:/.test(q));
    expect(platzhalter.slice(platzhalter.indexOf(true)).every(Boolean)).toBe(true);
  });
});

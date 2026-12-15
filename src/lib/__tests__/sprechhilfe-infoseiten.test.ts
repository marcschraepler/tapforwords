// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sprechhilfe, SPRACHEN } from '../sprechhilfe';
import { hintergrundTexte, ueberWeltTexte, STUDIEN, PRAXIS, quelleNachId } from '../sprechhilfe-ueber';

/** Informationsseiten in der App (Auftrag 11.12.2026): dieselben Inhalte wie die Website. */
const seite = (pfad: string) => readFileSync(resolve(process.cwd(), `dist${pfad}index.html`), 'utf8');

describe('Sprechhilfe: Informationsseiten in der App', () => {
  const hauptteil = (pfad: string) => new DOMParser().parseFromString(seite(pfad), 'text/html').querySelector('.sh-inhalt')!;

  it.each(SPRACHEN)('zeigt in der App dieselbe Produktinformation wie die Website, ohne neuen Tab (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const u = ueberWeltTexte(sprache);
    const info = hauptteil(f.pfade.info);
    const merkmale = f.desktop.merkmale.split(' · ');
    expect(merkmale).toHaveLength(4);
    for (const text of [u.einleitungKurz, ...merkmale, ...u.funktionen.flatMap((x) => [x.titel, x.kurz]), u.zugangKurz, u.stimmeHinweis, u.zweckText]) {
      expect(info.textContent).toContain(text);
    }
    expect(info.querySelectorAll('details')).toHaveLength(3);
    for (const a of info.querySelectorAll('a[target="_blank"]')) {
      expect(a.getAttribute('href')).toMatch(/^https:|privacy|legal-notice/);
    }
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

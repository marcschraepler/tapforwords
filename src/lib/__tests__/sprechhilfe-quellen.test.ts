// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SPRACHEN, sprechhilfe } from '../sprechhilfe';
import { WEB_TEXTE } from '../sprechhilfe-web-texte';
import { hintergrundTexte, PRAXIS, quelleNachId, STUDIEN } from '../sprechhilfe-ueber';

const seite = (pfad: string) => readFileSync(resolve(process.cwd(), `dist${pfad}index.html`), 'utf8');
const hintergrundPfad = (sprache: string) => (sprache === 'en' ? '/background/' : `/${sprache}/background/`);

describe('Quellenverzeichnis', () => {
  it('lists identifiers and addresses only once', () => {
    const ids = [...STUDIEN, ...PRAXIS].flatMap((q) => (q.id ? [q.id] : []));
    expect(new Set(ids).size).toBe(ids.length);
    const hrefs = [...STUDIEN, ...PRAXIS].map((q) => q.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it('finds the new sources under studies and practice, but not the internal pilot study', () => {
    expect(quelleNachId('petroi2014')?.href).toContain('24575783');
    expect(quelleNachId('russo2017')?.href).toContain('28446056');
    expect(quelleNachId('ashaAac')?.href).toBe('https://www.asha.org/practice-portal/professional-issues/augmentative-and-alternative-communication/');
    expect(quelleNachId('nakkawita2023')).toBeUndefined();
    expect(STUDIEN.some((q) => /big cactus/i.test(q.zitat))).toBe(false);
  });

  it.each(SPRACHEN)('backs every principle only with findable sources (%s)', (sprache) => {
    for (const p of hintergrundTexte(sprache).prinzipien) {
      for (const id of p.belege) expect(quelleNachId(id), `${sprache} ${p.titel} ${id}`).toBeDefined();
    }
  });

  it.each(SPRACHEN)('bases principles 1, 3 and 4 on the new sources (%s)', (sprache) => {
    const [p1, , p3, p4] = hintergrundTexte(sprache).prinzipien;
    expect(p1!.belege).toEqual(['petroi2014', 'gomez2023', 'rose2011']);
    expect(p3!.belege).toEqual(['ashaAac', 'sacchett1999', 'brown2019', 'hux2020', 'knollman2022']);
    expect(p4!.belege).toEqual(['light2019', 'ireadmore2022', 'ashaAac']);
  });

  it('gives principles 3 and 4 new, distinct titles in every language', () => {
    const alt = ['Sehen, hören und zeigen', 'See, hear and show', 'Eigene Sätze und Bilder', 'Own phrases and pictures'];
    for (const sprache of SPRACHEN) {
      const titel = hintergrundTexte(sprache).prinzipien.map((p) => p.titel);
      expect(new Set(titel).size).toBe(titel.length);
      for (const a of alt) expect(titel).not.toContain(a);
    }
  });
});

describe('Statements on research and effect', () => {
  const SPERRE: Record<'de' | 'en', RegExp> = {
    de: /klinisch|nachweislich|bewiesen|wirksam|zertifiziert|validiert|Gütesiegel|besser als/i,
    en: /clinically|proven|proves|effective|certified|validated|superior|better than/i,
  };
  it.each(['de', 'en'] as const)('promises no effect in the changed texts (%s)', (sprache) => {
    const w = WEB_TEXTE[sprache];
    const h = hintergrundTexte(sprache);
    const texte = [
      ...w.forschung.kurz.flat(),
      ...w.ueber.eintraege.flat(),
      ...w.ueber.daten,
      sprechhilfe(sprache).desktop.aac,
      ...h.prinzipien.flatMap((p) => [p.titel, ...p.text]),
    ];
    for (const t of texte) expect(t, t).not.toMatch(SPERRE[sprache]);
  });

  it.each(SPRACHEN)('names the science in the side column without a claim of effect (%s)', (sprache) => {
    const aac = sprechhilfe(sprache).desktop.aac;
    expect(aac.length).toBeGreaterThan(60);
    expect(aac).not.toMatch(/\d/);
  });
});

describe('Website: Forschungsseite', () => {
  it('has symbols for all seven principles', () => {
    const quelle = readFileSync(resolve(process.cwd(), 'src/components/sprechhilfe/HintergrundSprechhilfe.astro'), 'utf8');
    const liste = /const symbole = \[([^\]]*)\]/.exec(quelle)![1]!;
    expect((liste.match(/'ph:/g) ?? []).length).toBeGreaterThanOrEqual(7);
  });

  it.each(SPRACHEN)('shows title and short text per principle in this order (%s)', (sprache) => {
    const text = new DOMParser().parseFromString(seite(hintergrundPfad(sprache)), 'text/html').querySelector('main')!.textContent!.replace(/\s+/g, ' ');
    const h = hintergrundTexte(sprache);
    const kurz = WEB_TEXTE[sprache].forschung.kurz;
    let ab = 0;
    for (let i = 0; i < 4; i++) {
      const t = text.indexOf(h.prinzipien[i]!.titel.replace(/\u00ad/g, ''), ab);
      expect(t, `${sprache} title ${i}`).toBeGreaterThanOrEqual(ab);
      const k = text.indexOf(kurz[i]!.join(' ').replace(/\s+/g, ' '), t);
      expect(k, `${sprache} short text ${i}`).toBeGreaterThan(t);
      ab = k;
    }
  });
});

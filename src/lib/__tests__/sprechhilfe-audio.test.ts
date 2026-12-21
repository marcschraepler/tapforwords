import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SPRACHEN, sprechhilfe } from '../sprechhilfe';
import { festeTexte } from '../sprechhilfe-audio-texte';

const ORDNER = 'public/sprechhilfe-audio';
const HINWEIS = 'Text changed? Please run `npm run sprechhilfe:audio`.';
const ARTEN = ['w', 'm'] as const;
const lies = (): Record<string, Record<string, Record<string, string>>> => JSON.parse(readFileSync('src/data/sprechhilfe-audio.json', 'utf8'));

describe('Sprechhilfe: audio of the fixed sentences', () => {
  it('exports texts', () => {
    const ziel = process.env.SPRECHAUDIO_TEXTE;
    if (ziel) writeFileSync(ziel, JSON.stringify(Object.fromEntries(SPRACHEN.map((s) => [s, festeTexte(s)]))));
    expect(festeTexte('de').length).toBeGreaterThan(75);
  });

  it.skipIf(process.env.SPRECHAUDIO_TEXTE)('has a file for every fixed sentence per language and voice type', () => {
    const manifest = lies();
    for (const sprache of SPRACHEN.filter((s) => s in manifest))
      for (const art of ARTEN) {
        const eintraege = manifest[sprache]?.[art] ?? {};
        // Not every language has both voices (Portuguese: no free female voice); then the device speaks.
        if (Object.keys(eintraege).length === 0 && !existsSync(join(ORDNER, sprache, art))) continue;
        expect(Object.keys(eintraege).sort(), `${sprache}/${art}: ${HINWEIS}`).toEqual([...festeTexte(sprache)].sort());
        for (const name of Object.values(eintraege)) expect(existsSync(join(ORDNER, sprache, art, `${name}.m4a`)), HINWEIS).toBe(true);
        expect(readdirSync(join(ORDNER, sprache, art)).sort(), `orphaned files in ${sprache}/${art}`).toEqual([...new Set(Object.values(eintraege))].map((n) => `${n}.m4a`).sort());
      }
  });

  it.skipIf(process.env.SPRECHAUDIO_TEXTE || !existsSync('dist/index.html'))('knows every sentence that a built page offers', () => {
    const entschluesseln = (t: string) => t.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    for (const sprache of SPRACHEN) {
      const bekannt = new Set(festeTexte(sprache));
      const wurzel = join('dist', sprechhilfe(sprache).basis);
      const seiten = readdirSync(wurzel, { recursive: true, encoding: 'utf8' }).filter(
        (p) => p.endsWith('index.html') && (sprache !== 'en' || !/^(?:de|fr|it|sv|es|pt|nl|pl)\//.test(p)),
      );
      for (const seite of seiten)
        for (const treffer of readFileSync(join(wurzel, seite), 'utf8').matchAll(/ data-satz="([^"]+)"/g))
          expect(bekannt.has(entschluesseln(treffer[1])), `${sprache} ${seite}: ${treffer[1]}`).toBe(true);
    }
  });
});

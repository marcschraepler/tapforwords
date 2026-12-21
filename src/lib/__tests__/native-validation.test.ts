import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { RICHTLINIE } from '../../../scripts/lib/native.mjs';
import { pruefeNativ } from '../../../scripts/lib/native-validation.mjs';

const KOPF = `<html><head>${RICHTLINIE}<script src="/bridge.js"></script></head>`;
let ordner = '';
const schreibe = (pfad: string, inhalt: string) => {
  mkdirSync(dirname(join(ordner, pfad)), { recursive: true });
  writeFileSync(join(ordner, pfad), inhalt);
};

beforeEach(() => {
  ordner = mkdtempSync(join(tmpdir(), 'tfw-nativ-'));
  schreibe('bridge.js', '');
  for (const sprache of ['', 'de/', 'fr/', 'it/', 'sv/', 'es/', 'pt/', 'nl/', 'pl/']) {
    for (const seite of ['', 'write/', 'help/', 'my-card/']) {
      const basis = seite === 'write/' ? '<div data-sh-wort-basis="https://tapforwords.app/app/write/#wort="></div>' : '';
      schreibe(`${sprache}${seite}index.html`, `${KOPF}<a href="/de/?v=1#x">x</a><a href="/de/privacy/">y</a>${basis}`);
    }
  }
});
afterEach(() => rmSync(ordner, { recursive: true, force: true }));

describe('Check of the web part of the app', () => {
  it('lets a complete state through', () => {
    expect(pruefeNativ(ordner)).toEqual([]);
  });

  it.each([
    ['extra/index.html', '<html><head></head>', 'bridge'],
    ['extra.html', `${KOPF}<link rel="manifest" href="/bridge.js">`, 'manifest'],
    ['extra.html', `${KOPF}<!-- https://stats.msvg.eu -->`, 'analytics'],
    ['extra.css', '@media (display-mode: standalone){}', 'standalone'],
    ['extra.html', `${KOPF}<script type="application/json" id="sh-audio">{"laden":{"w":1}}</script>`, 'download'],
    ['extra.html', `${KOPF}<script type="application/json" id="sh-audio">{</script>`, 'JSON'],
    ['extra.html', `${KOPF}<img src="/fehlt.webp">`, 'broken reference'],
    ['extra.html', `${KOPF}<script src="https://example.com/x.js"></script>`, 'third-party'],
    ['de/sw.js', '', 'does not belong'],
    ['extra.html', `${KOPF}<dialog data-sh-update></dialog>`, 'hidden'],
    ['extra.js', 'fetch("/api/wort")', 'word search'],
  ])('reports %s: %#', (pfad, inhalt, wort) => {
    schreibe(pfad, inhalt);
    const probleme = pruefeNativ(ordner);
    expect(probleme).toHaveLength(1);
    expect(probleme[0]).toContain(pfad);
    expect(probleme[0]).toContain(wort);
  });

  it('reports a return link that bypasses the app', () => {
    schreibe('de/write/index.html', `${KOPF}<div data-sh-wort-basis="https://tapforwords.app/de/write/#wort="></div>`);
    expect(pruefeNativ(ordner)).toEqual([expect.stringContaining('de/write/index.html: return link')]);
  });

  it('reports a missing page', () => {
    rmSync(join(ordner, 'pl/my-card/index.html'));
    expect(pruefeNativ(ordner)).toEqual(['pl/my-card/index.html: page missing']);
  });
});

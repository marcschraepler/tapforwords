import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BOARD_IDS } from '../board-ids';
import { POLICY } from '../../../scripts/lib/native.mjs';
import { checkNative } from '../../../scripts/lib/native-validation.mjs';

const HEAD = `<html><head>${POLICY}<script src="/bridge.js"></script></head>`;
let folder = '';
const write = (path: string, content: string) => {
  mkdirSync(dirname(join(folder, path)), { recursive: true });
  writeFileSync(join(folder, path), content);
};

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'tfw-nativ-'));
  write('bridge.js', '');
  for (const language of ['', 'de/', 'fr/', 'it/', 'sv/', 'es/', 'pt/', 'nl/', 'pl/', 'tr/', 'uk/', 'ru/', 'zh/']) {
    for (const page of ['', 'write/', 'help/', 'help/my-topics/', 'my-card/', 'boards/', 'boards/mine/', ...BOARD_IDS.map((id) => `boards/${id}/`)]) {
      const base = page === 'write/' ? '<div data-app-word-base="https://tapforwords.app/app/write/#wort="></div>' : '';
      write(`${language}${page}index.html`, `${HEAD}<a href="/de/?v=1#x">x</a><a href="/de/privacy/">y</a>${base}`);
    }
  }
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

describe('Check of the web part of the app', () => {
  it('lets a complete state through', () => {
    expect(checkNative(folder)).toEqual([]);
  });

  it.each([
    ['extra/index.html', '<html><head></head>', 'bridge'],
    ['extra.html', `${HEAD}<link rel="manifest" href="/bridge.js">`, 'manifest'],
    ['extra.html', `${HEAD}<!-- https://stats.msvg.eu -->`, 'analytics'],
    ['extra.css', '@media (display-mode: standalone){}', 'standalone'],
    ['extra.html', `${HEAD}<script type="application/json" id="app-audio">{"laden":{"w":1}}</script>`, 'download'],
    ['extra.html', `${HEAD}<script type="application/json" id="app-audio">{</script>`, 'JSON'],
    ['extra.html', `${HEAD}<img src="/fehlt.webp">`, 'broken reference'],
    ['extra.html', `${HEAD}<script src="https://example.com/x.js"></script>`, 'third-party'],
    ['de/sw.js', '', 'does not belong'],
    ['extra.html', `${HEAD}<dialog data-app-update></dialog>`, 'hidden'],
    ['extra.html', `${HEAD}<span data-app-update-note hidden></span>`, 'hidden'],
    ['pdf/tapforwords-home-de.pdf', '', 'does not belong'],
    ['extra.js', 'fetch("/api/wort")', 'word search'],
    ['extra.js', 'fetch("/api/simplify")', '/api/simplify'],
    ['extra.html', `${HEAD}<form class="x" action="/api/kontakt" method="post"></form>`, 'cannot be sent'],
  ])('reports %s: %#', (path, content, word) => {
    write(path, content);
    const probleme = checkNative(folder);
    expect(probleme).toHaveLength(1);
    expect(probleme[0]).toContain(path);
    expect(probleme[0]).toContain(word);
  });

  it('reports a return link that bypasses the app', () => {
    write('de/write/index.html', `${HEAD}<div data-app-word-base="https://tapforwords.app/de/write/#wort="></div>`);
    expect(checkNative(folder)).toEqual([expect.stringContaining('de/write/index.html: return link')]);
  });

  it('reports a missing board', () => {
    rmSync(join(folder, 'tr/boards/travel/index.html'));
    expect(checkNative(folder)).toEqual(['tr/boards/travel/index.html: page missing']);
  });

  it('reports a missing page', () => {
    rmSync(join(folder, 'pl/my-card/index.html'));
    expect(checkNative(folder)).toEqual(['pl/my-card/index.html: page missing']);
  });
});

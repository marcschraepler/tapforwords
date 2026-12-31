import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { expect, test } from 'vitest';

const root = resolve(import.meta.dirname, '../../..');

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith('.ts') ? [join(dir, e.name)] : []));

const imports = (file: string): string[] =>
  [...readFileSync(file, 'utf8').matchAll(/^\s*(?:import|export)\s(?!type\s)[^'"]*?from\s+['"](\.[^'"]+)['"]/gm)]
    .map((m) => resolve(dirname(file), m[1]))
    .map((p) => [p, `${p}.ts`, join(p, 'index.ts')].find((c) => existsSync(c) && c.endsWith('.ts')))
    .filter((p): p is string => Boolean(p));

// Playwright runs these files in Node without Vite: `import.meta.env` is undefined there, and one read of it stops every browser test in CI.
test('nothing the browser tests import reads a build flag', () => {
  const seen = new Set<string>();
  const open = [...files(join(root, 'e2e')), join(root, 'playwright.config.ts')];
  const flagged: string[] = [];
  for (let file = open.pop(); file; file = open.pop()) {
    if (seen.has(file)) continue;
    seen.add(file);
    if (/import\.meta\.env\b/.test(readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''))) flagged.push(file.slice(root.length + 1));
    open.push(...imports(file));
  }
  expect(seen.size).toBeGreaterThan(60);
  expect(flagged).toEqual([]);
});

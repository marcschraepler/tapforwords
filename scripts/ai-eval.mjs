#!/usr/bin/env node
/**
 * Compares services and models on the same tasks (docs/ai-providers.md). Asks no model and costs nothing:
 *   node scripts/ai-eval.mjs requests text-simplification > requests.json   the requests as the app sends them
 *   node scripts/ai-eval.mjs check text-simplification answers.json         the signs for collected answers
 * answers.json: [{ "id": "de-bill", "answer": "…", "ms": 1800 }, …]. Uses: word-finding, text-simplification.
 */
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

const [command, use, file] = process.argv.slice(2);
if (!['requests', 'check'].includes(command) || !['word-finding', 'text-simplification'].includes(use) || (command === 'check' && !file)) {
  console.error('Usage: node scripts/ai-eval.mjs requests|check word-finding|text-simplification [answers.json]');
  process.exit(2);
}
// The tasks are checked by the app's own code, which is TypeScript: Vite loads it as the tests do.
const vite = await createServer({ configFile: false, appType: 'custom', logLevel: 'error', server: { middlewareMode: true, ws: false, hmr: false }, optimizeDeps: { noDiscovery: true } });
try {
  const { evalRequests, evalReport } = await vite.ssrLoadModule('/src/lib/ai-eval.ts');
  console.log(command === 'requests' ? JSON.stringify(evalRequests(use), null, 2) : evalReport(use, JSON.parse(readFileSync(file, 'utf8'))));
} finally {
  await vite.close();
}

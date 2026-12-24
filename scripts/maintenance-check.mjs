/**
 * Looks from outside whether the published app still works and what will run out. Changes nothing and needs no secret.
 * Runs every month on GitHub (.github/workflows/maintenance.yml); by hand: `npm run maintenance`.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { maintenanceProblems } from './lib/maintenance.mjs';

const SITE = process.argv[2] ?? 'https://tapforwords.app';
const LANGUAGES = ['', 'de/', 'fr/', 'it/', 'es/', 'pt/', 'nl/', 'sv/', 'pl/', 'tr/', 'uk/', 'ru/', 'zh/'];
const voices = JSON.parse(readFileSync('src/data/voices.json', 'utf8'));
const models = voices.stimmen.filter((v) => v.ladbar && v.engine === 'piper');
/** One recording per voice is enough: they are uploaded together. */
const recordings = Object.entries(JSON.parse(readFileSync('src/data/audio.json', 'utf8'))).flatMap(([language, kinds]) =>
  // Portuguese has no female recordings.
  Object.entries(kinds).filter(([, sentences]) => Object.keys(sentences).length).map(([kind, sentences]) => `${language}/${kind}/${Object.values(sentences)[0]}.m4a`),
);

async function get(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    return { url, status: response.status, type: response.headers.get('content-type') ?? '', body: Buffer.from(await response.arrayBuffer()) };
  } catch (error) {
    return { url, status: 0, type: '', body: Buffer.alloc(0), error: String(error.cause?.code ?? error.message) };
  }
}

const pages = await Promise.all(LANGUAGES.map((path) => get(`${SITE}/${path}`)));
const files = await Promise.all([
  get(`${SITE}/sw.js`),
  get(`${SITE}/manifest.webmanifest`),
  ...models.map((v) => get(`${SITE}/sprechhilfe-stimmen/${v.sprache}-${v.art}/index.json`)),
  ...recordings.map((file) => get(`${SITE}/sprechhilfe-audio/${file}`)),
]);
// Google's registry answers for .app; no key, no account.
const registry = await get(`https://pubapi.registry.google/rdap/domain/${new URL(SITE).hostname}`);
const expires = registry.status === 200 ? JSON.parse(registry.body.toString()).events.find((e) => e.eventAction === 'expiration')?.eventDate : undefined;

let audit;
try {
  audit = JSON.parse(execFileSync('npm', ['audit', '--omit=dev', '--json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
} catch (error) {
  // npm ends with an error as soon as there is any advisory; the report is still on stdout.
  audit = JSON.parse(error.stdout || '{}');
}

const problems = maintenanceProblems({ pages, files, expires, advisories: audit.metadata?.vulnerabilities, now: Date.now() });
console.log(`${pages.length} languages, ${files.length} files, domain until ${expires ?? 'unknown'}.`);
if (problems.length) {
  console.error(`Needs attention (docs/operations-and-handover.md):\n${problems.map((p) => `- ${p}`).join('\n')}`);
  process.exit(1);
}
console.log('Nothing to do.');

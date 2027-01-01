/**
 * `node scripts/partner-restore.mjs backup.json > restore.sql`: the file of “Download backup” as SQL for an empty database with the
 * migrations applied (docs/partners/management.md, “Backup”). Writes nothing itself; an id that already exists makes the import fail.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const text = (value) => (value === null || value === undefined ? 'NULL' : typeof value === 'number' ? String(Number(value)) : `'${String(value).replaceAll("'", "''")}'`);

export function restore({ partners }) {
  return partners
    .map((p) => [p.key, p.id, p.status, JSON.stringify(p.draft), p.published && JSON.stringify(p.published), p.version, p.revision, p.createdAt, p.updatedAt, p.publishedAt, p.consentAt].map(text).join(', '))
    .map((values) => `INSERT INTO partners (key, id, status, draft, published, version, revision, created_at, updated_at, published_at, consent_at) VALUES (${values});\n`)
    .join('');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.stdout.write(restore(JSON.parse(readFileSync(process.argv[2], 'utf8'))));

/**
 * `node scripts/partner-seed.mjs > seed.sql`: the two invented organisations as SQL for the database of the preview or of the tests
 * (docs/partners/management.md). Never for production, which also refuses every id with `demo-`.
 */
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { DEMO } from '../src/data/partners/demo.ts';

const text = (value) => `'${value.replaceAll("'", "''")}'`;

export async function seed() {
  const rows = await Promise.all(DEMO.map(async ({ id, content }) => {
    const png = await sharp(fileURLToPath(new URL(`../src/data/partners/${id}.svg`, import.meta.url)), { density: 300 }).resize(256, 256, { fit: 'inside' }).png().toBuffer();
    const profile = text(JSON.stringify({ ...content, logo: `data:image/png;base64,${png.toString('base64')}` }));
    const at = text('2027-01-01T00:00:00.000Z');
    return `INSERT INTO partners (id, status, draft, published, version, revision, created_at, updated_at, published_at) VALUES (${text(id)}, 'active', ${profile}, ${profile}, 2, 1, ${at}, ${at}, ${at}) ON CONFLICT (id) DO NOTHING;`;
  }));
  return `${rows.join('\n')}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.stdout.write(await seed());

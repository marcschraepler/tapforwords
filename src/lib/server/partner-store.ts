/** Partner profiles in D1. Every change is one statement on one row, so a profile is published completely or not at all. */
import { needsConsent, nextStatus, partnerProblems, publicPartner, readContent, type PartnerContent, type PartnerProblem, type PartnerRecord, type PublicPartner } from '../partners';
import { logoProblem } from './logo';

/** The part of D1 that is used here; the tests put SQLite behind it. */
export interface Database {
  prepare(sql: string): { bind(...values: unknown[]): { first<T>(): Promise<T | null>; all<T>(): Promise<{ results: T[] }> } };
}

interface Row {
  key: number; id: string; status: PartnerRecord['status']; draft: string; published: string | null; version: number; revision: number;
  created_at: string; updated_at: string; published_at: string | null; consent_at: string | null;
}

export class PartnerError extends Error {
  constructor(public status: 400 | 404 | 409, message: string, public problems: PartnerProblem[] = []) {
    super(message);
  }
}

const record = (r: Row): PartnerRecord => ({
  key: r.key, id: r.id, status: r.status, draft: JSON.parse(r.draft), published: r.published ? JSON.parse(r.published) : null, version: r.version, revision: r.revision,
  createdAt: r.created_at, updatedAt: r.updated_at, publishedAt: r.published_at, consentAt: r.consent_at,
});

const now = () => new Date().toISOString();

export function partnerStore(db: Database, demos: boolean) {
  const one = (sql: string, ...values: unknown[]) => db.prepare(sql).bind(...values).first<Row>();

  const problemsOf = (id: string, content: PartnerContent, publish = false) => {
    const problems = partnerProblems(id, content, { demos, publish });
    const logo = content.logo && !problems.some((p) => p.field === 'logo') ? logoProblem(content.logo) : null;
    return logo ? [...problems, { field: 'logo' as const, text: logo }] : problems;
  };
  const check = (id: string, content: PartnerContent, publish = false) => {
    const problems = problemsOf(id, content, publish);
    if (problems.length) throw new PartnerError(400, 'Please check the marked fields.', problems);
  };

  async function get(key: number): Promise<PartnerRecord> {
    const row = await one('SELECT * FROM partners WHERE key = ?', key);
    if (!row) throw new PartnerError(404, 'This partner does not exist.');
    return record(row);
  }

  /** Nothing was changed: the row is missing, or somebody changed it in between. */
  async function changed(row: Row | null, key: number): Promise<PartnerRecord> {
    if (row) return record(row);
    await get(key);
    throw new PartnerError(409, 'This partner has since been changed in another window. Please reload.');
  }

  /** The unique index decides, not a question beforehand: two windows could ask at the same moment. */
  async function unique<T>(write: Promise<T>): Promise<T> {
    try {
      return await write;
    } catch (error) {
      if (!/UNIQUE constraint failed/i.test(String(error))) throw error;
      throw new PartnerError(409, 'This partner ID is already taken.', [{ field: 'id', text: 'This partner ID is already taken.' }]);
    }
  }

  return {
    get,

    async list(): Promise<PartnerRecord[]> {
      const { results } = await db.prepare('SELECT * FROM partners ORDER BY created_at, key').bind().all<Row>();
      return results.map(record);
    },

    async create(id: string, raw: unknown): Promise<PartnerRecord> {
      const content = readContent(raw);
      check(id, content);
      const at = now();
      return record((await unique(one('INSERT INTO partners (id, status, draft, version, revision, created_at, updated_at) VALUES (?, ?, ?, 1, 0, ?, ?) RETURNING *', id, 'draft', JSON.stringify(content), at, at)))!);
    },

    /** Changes the draft only: what is published stays until the next publication. */
    async save(key: number, version: number, id: string, raw: unknown): Promise<PartnerRecord> {
      const content = readContent(raw);
      check(id, content);
      const before = await get(key);
      if (before.publishedAt && before.id !== id) throw new PartnerError(409, 'The partner ID cannot be changed after the first publication.', [{ field: 'id', text: 'The partner ID cannot be changed after the first publication.' }]);
      return changed(
        await unique(one('UPDATE partners SET id = ?, draft = ?, updated_at = ?, version = version + 1 WHERE key = ? AND version = ? AND (published_at IS NULL OR id = ?) RETURNING *', id, JSON.stringify(content), now(), key, version, id)),
        key,
      );
    },

    /** `version` makes sure that exactly the draft that was checked here, and looked at in the preview, becomes public. */
    async publish(key: number, version: number, consent: boolean): Promise<PartnerRecord> {
      const before = await get(key);
      if (before.version === version) {
        check(before.id, before.draft, true);
        if (needsConsent(before) && !consent) throw new PartnerError(400, 'Please confirm the written consent of the organisation first.');
      }
      const at = now();
      return changed(
        await one('UPDATE partners SET published = draft, status = ?, published_at = ?, updated_at = ?, consent_at = COALESCE(consent_at, ?), revision = revision + 1, version = version + 1 WHERE key = ? AND version = ? RETURNING *', nextStatus(before.status, 'publish'), at, at, consent ? at : null, key, version),
        key,
      );
    },

    async deactivate(key: number, version: number): Promise<PartnerRecord> {
      const before = await get(key);
      const status = nextStatus(before.status, 'deactivate');
      if (!status) throw new PartnerError(409, 'Only an active partner can be deactivated.');
      return changed(await one('UPDATE partners SET status = ?, updated_at = ?, version = version + 1 WHERE key = ? AND version = ? AND status = ? RETURNING *', status, now(), key, version, before.status), key);
    },

    /** For good, and only what the public cannot see: an active partner is deactivated first. The id is free again afterwards. */
    async remove(key: number, version: number): Promise<PartnerRecord> {
      const before = await get(key);
      if (before.status === 'active') throw new PartnerError(409, 'An active partner cannot be deleted. Please deactivate it first.');
      return changed(await one("DELETE FROM partners WHERE key = ? AND version = ? AND status <> 'active' RETURNING *", key, version), key);
    },

    /** The only way to the public: active, and only what was published. `state` is different for every publication, also when an id is used again. */
    async published(id: string): Promise<{ partner: PublicPartner; state: string } | null> {
      const row = await db.prepare("SELECT key, published, revision FROM partners WHERE id = ? AND status = 'active' AND published IS NOT NULL").bind(id).first<{ key: number; published: string; revision: number }>();
      return row && { partner: publicPartner(id, JSON.parse(row.published), row.revision), state: `${row.key}-${row.revision}` };
    },
  };
}

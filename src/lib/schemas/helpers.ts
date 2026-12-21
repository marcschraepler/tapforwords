import { z } from 'astro/zod';

/** Path from the origin with a trailing slash, as the pages carry it as `SEITE`. */
export const PagePath = z.string().regex(/^\/(?:[^/\s]+\/)*$/, 'Path must start and end with /');

export const IsoDate = z.iso.date();

/** Array check: no key twice, the message names both positions. */
export function unique<T>(key: (entry: T) => string, was: string) {
  return (list: T[], ctx: z.RefinementCtx) => {
    const seen = new Map<string, number>();
    list.forEach((entry, i) => {
      const k = key(entry);
      const before = seen.get(k);
      if (before !== undefined) {
        ctx.addIssue({ code: 'custom', path: [i], message: `${was} "${k}" duplicated (entry ${before} and ${i})` });
      } else {
        seen.set(k, i);
      }
    });
  };
}

/**
 * Validates a JSON file at module import. Throws with file name and
 * field path so that a build error points straight at the broken entry.
 */
export function loadData<T extends z.ZodType>(file: string, schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new Error(`src/data/${file} does not match the schema:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

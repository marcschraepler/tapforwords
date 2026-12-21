import { z } from 'astro/zod';

/** Path from the origin with a trailing slash, as the pages carry it as `SEITE`. */
export const SeitenPfad = z.string().regex(/^\/(?:[^/\s]+\/)*$/, 'Path must start and end with /');

export const IsoDatum = z.iso.date();

/** Array check: no key twice, the message names both positions. */
export function eindeutig<T>(schluessel: (eintrag: T) => string, was: string) {
  return (liste: T[], ctx: z.RefinementCtx) => {
    const gesehen = new Map<string, number>();
    liste.forEach((eintrag, i) => {
      const k = schluessel(eintrag);
      const vorher = gesehen.get(k);
      if (vorher !== undefined) {
        ctx.addIssue({ code: 'custom', path: [i], message: `${was} "${k}" duplicated (entry ${vorher} and ${i})` });
      } else {
        gesehen.set(k, i);
      }
    });
  };
}

/**
 * Validates a JSON file at module import. Throws with file name and
 * field path so that a build error points straight at the broken entry.
 */
export function ladeDaten<T extends z.ZodType>(datei: string, schema: T, daten: unknown): z.infer<T> {
  const ergebnis = schema.safeParse(daten);
  if (!ergebnis.success) {
    throw new Error(`src/data/${datei} does not match the schema:\n${z.prettifyError(ergebnis.error)}`);
  }
  return ergebnis.data;
}

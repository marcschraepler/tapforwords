import { z } from 'astro/zod';

/** Pfad ab Origin mit Schraegstrich am Ende, so wie die Seiten ihn als `SEITE` fuehren. */
export const SeitenPfad = z.string().regex(/^\/(?:[^/\s]+\/)*$/, 'Pfad muss mit / beginnen und enden');

export const IsoDatum = z.iso.date();

/** Array-Pruefung: kein Schluessel doppelt, Meldung nennt beide Positionen. */
export function eindeutig<T>(schluessel: (eintrag: T) => string, was: string) {
  return (liste: T[], ctx: z.RefinementCtx) => {
    const gesehen = new Map<string, number>();
    liste.forEach((eintrag, i) => {
      const k = schluessel(eintrag);
      const vorher = gesehen.get(k);
      if (vorher !== undefined) {
        ctx.addIssue({ code: 'custom', path: [i], message: `${was} "${k}" doppelt (Eintrag ${vorher} und ${i})` });
      } else {
        gesehen.set(k, i);
      }
    });
  };
}

/**
 * Validiert eine JSON-Datei beim Modul-Import. Wirft mit Dateiname und
 * Feldpfad, damit ein Build-Fehler direkt auf den kaputten Eintrag zeigt.
 */
export function ladeDaten<T extends z.ZodType>(datei: string, schema: T, daten: unknown): z.infer<T> {
  const ergebnis = schema.safeParse(daten);
  if (!ergebnis.success) {
    throw new Error(`src/data/${datei} passt nicht zum Schema:\n${z.prettifyError(ergebnis.error)}`);
  }
  return ergebnis.data;
}

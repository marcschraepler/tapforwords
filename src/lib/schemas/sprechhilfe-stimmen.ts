import { z } from 'astro/zod';

const SpracheFeld = z.enum(['de', 'fr', 'it', 'en', 'sv', 'es', 'pt', 'nl', 'pl']);
const Namen = z.record(z.string().min(1), z.string().regex(/^[0-9a-f]{16}$/));

/** sprechhilfe-stimmen.json: die mitgelieferten Stimmen samt Namensnennung. Gepflegt von Hand, nicht im CMS. */
export const SprechhilfeStimmenSchema = z.strictObject({
  ladenAktiv: z.boolean(),
  /** Rechenwerk und Aussprachedaten, komprimiert; kommt beim ersten Laden zum Modell dazu. */
  laufzeitMb: z.number().positive(),
  piperRevision: z.string().regex(/^[0-9a-f]{40}$/),
  stimmen: z.array(
    z.strictObject({
      sprache: SpracheFeld,
      art: z.enum(['w', 'm']),
      name: z.string().min(1),
      engine: z.enum(['piper', 'kokoro']),
      modell: z.string().min(1),
      sprecher: z.string().min(1).optional(),
      basis: z.enum(['hifi_tts_92', 'rdh', 'from scratch', 'NST Swedish TTS Dataset']).optional(),
      ladbar: z.boolean(),
      groesseMb: z.number().positive().optional(),
      datensatz: z.strictObject({ name: z.string().min(1), url: z.url(), lizenz: z.string().min(1), lizenzUrl: z.url() }),
    }),
  ),
});

/** sprechhilfe-audio.json: erzeugt von `npm run sprechhilfe:audio`, Satz zu Dateiname je Sprache und Art. */
export const SprechhilfeAudioSchema = z.partialRecord(SpracheFeld, z.strictObject({ w: Namen, m: Namen }));

/**
 * “Häufige Kacheln vorschlagen” / “Suggest frequent tiles”: an experiment for the preview only. `npm run preview:upload` sets
 * the variable; tapforwords.app and the apps are built without it and then have no switch. Without the switch nothing is ever
 * counted, so the client code needs no flag of its own. Concept and open questions: docs/suggestions.md.
 */
export const SUGGESTIONS: boolean = import.meta.env.PUBLIC_TFW_SUGGESTIONS === '1';

/**
 * Einzige Stelle, die den externen Dienst für „Wort finden“ festlegt (Texte, Datenschutzhinweise und Übergabe lesen nur hier).
 * Wechsel: name, betreiber, datenschutz, temporaererChat und urlErstellen ändern. Abschalten: aktiv auf false. Beides braucht einen neuen Build.
 * ruecklinks: false lässt die Wortsuche wie bisher, bittet den Anbieter aber nicht mehr um Links zurück in die App.
 * temporaererChat: nur true, wenn urlErstellen wirklich einen temporären Chat anfordert (steuert den Hinweis in den Einstellungen).
 * Abhängig vom URL-Verhalten des Anbieters (?q=; temporary-chat=true ist getestet und verhindert bei Nutzern ohne Konto die sofortige Antwort), das dort jederzeit enden kann; nach jedem Wechsel manuell prüfen.
 */
export interface Wortanbieter {
  aktiv: boolean;
  ruecklinks: boolean;
  temporaererChat?: boolean;
  name: string;
  betreiber: string;
  datenschutz: string;
  urlErstellen(prompt: string): string;
}

export const WORTANBIETER: Wortanbieter = {
  aktiv: true,
  ruecklinks: true,
  temporaererChat: false,
  name: 'ChatGPT',
  betreiber: 'OpenAI',
  datenschutz: 'https://openai.com/policies/eu-privacy-policy/',

  urlErstellen(prompt: string): string {
    const url = new URL('https://chatgpt.com/');
    url.searchParams.set('q', prompt);
    return url.toString();
  },
};

export interface WortsucheIntern {
  aktiv: boolean;
  modell: string;
  betreiber: string;
  datenschutz: string;
}

/**
 * Wortsuche direkt in der App über die eigene Funktion `functions/api/wort.ts` (Cloudflare Workers AI).
 * Einziger Schalter für App und Server; `aktiv: false` lässt die ChatGPT-Übergabe unverändert, und `/api/wort` antwortet mit 404.
 * Einschalten erst nach der Checkliste in docs/ios-hig-audit-and-design-system.md. Wirkt erst nach neuem Build und Veröffentlichung.
 * Modell wechseln: `modell` ändern und den Modelltest (scripts/wortsuche-modelltest-faelle.json) wiederholen; Cloudflare schaltet Modelle ab.
 */
export const WORTSUCHE_INTERN: WortsucheIntern = {
  aktiv: false,
  modell: '@cf/google/gemma-4-26b-a4b-it',
  betreiber: 'Cloudflare',
  datenschutz: 'https://www.cloudflare.com/privacypolicy/',
};

/** Steht „Wort finden“ in irgendeiner Form zur Verfügung? Steuert Hilfeseite und alle Erwähnungen. */
export const WORT_FINDEN_AKTIV: boolean = WORTANBIETER.aktiv || WORTSUCHE_INTERN.aktiv;

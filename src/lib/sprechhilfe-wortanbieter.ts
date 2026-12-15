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

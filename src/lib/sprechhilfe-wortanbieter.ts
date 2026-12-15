/**
 * Einzige Stelle, die den externen Dienst für „Wort finden“ festlegt (Texte, Datenschutzhinweise und Übergabe lesen nur hier).
 * Wechsel: name, betreiber, datenschutz und urlErstellen ändern. Abschalten: aktiv auf false. Beides braucht einen neuen Build.
 * Abhängig vom URL-Verhalten des Anbieters (?q=), das dort jederzeit enden kann; nach jedem Wechsel manuell prüfen.
 */
export interface Wortanbieter {
  aktiv: boolean;
  name: string;
  betreiber: string;
  datenschutz: string;
  urlErstellen(prompt: string): string;
}

export const WORTANBIETER: Wortanbieter = {
  aktiv: true,
  name: 'ChatGPT',
  betreiber: 'OpenAI',
  datenschutz: 'https://openai.com/policies/eu-privacy-policy/',

  urlErstellen(prompt: string): string {
    const url = new URL('https://chatgpt.com/');
    url.searchParams.set('q', prompt);
    return url.toString();
  },
};

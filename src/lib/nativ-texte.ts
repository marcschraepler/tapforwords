/** Texts that read differently in the apps than in the browser. */
import type { Sprache } from './sprechhilfe';

export const SPEICHERFEHLER_APP: Record<Sprache, string> = {
  de: 'Speichern ist gerade nicht möglich. Vielleicht ist der Speicher des Geräts voll.',
  en: 'Saving is not possible right now. The device storage may be full.',
  fr: 'Impossible d’enregistrer pour le moment. La mémoire de l’appareil est peut-être pleine.',
  it: 'Al momento non è possibile salvare. La memoria del dispositivo potrebbe essere piena.',
  sv: 'Det går inte att spara just nu. Enhetens lagring kan vara full.',
  es: 'Ahora no es posible guardar. Quizá el almacenamiento del dispositivo esté lleno.',
  pt: 'Não é possível salvar agora. Talvez o espaço do aparelho esteja cheio.',
  nl: 'Opslaan is nu niet mogelijk. Mogelijk is het geheugen vol.',
  pl: 'Teraz nie można zapisać. Pamięć urządzenia może być pełna.',
};

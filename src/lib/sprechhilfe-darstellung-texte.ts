import type { Darstellung } from './sprechhilfe-darstellung';
import type { Sprache } from './sprechhilfe-basen';

type Texte = { titel: string; title: string; description: string } & Record<Darstellung, string>;

export const DARSTELLUNG_TEXTE: Record<Sprache, Texte> = {
  de: { titel: 'Darstellung', title: 'Tap for Words: Darstellung', description: 'Helle oder dunkle Darstellung wählen oder der Einstellung Ihres Geräts folgen.', hell: 'Hell', dunkel: 'Dunkel', system: 'Systemeinstellung' },
  en: { titel: 'Appearance', title: 'Tap for Words: Appearance', description: 'Choose light or dark appearance, or follow the setting of your device.', hell: 'Light', dunkel: 'Dark', system: 'System' },
  fr: { titel: 'Apparence', title: 'Tap for Words : Apparence', description: 'Choisir une apparence claire ou sombre, ou suivre le réglage de votre appareil.', hell: 'Claire', dunkel: 'Sombre', system: 'Réglage du système' },
  it: { titel: 'Aspetto', title: 'Tap for Words: Aspetto', description: 'Scegliere l’aspetto chiaro o scuro, oppure seguire l’impostazione del dispositivo.', hell: 'Chiaro', dunkel: 'Scuro', system: 'Impostazione di sistema' },
  sv: { titel: 'Utseende', title: 'Tap for Words: Utseende', description: 'Välj ljust eller mörkt utseende, eller följ enhetens inställning.', hell: 'Ljust', dunkel: 'Mörkt', system: 'Systeminställning' },
  es: { titel: 'Apariencia', title: 'Tap for Words: Apariencia', description: 'Elegir apariencia clara u oscura, o seguir el ajuste de su dispositivo.', hell: 'Clara', dunkel: 'Oscura', system: 'Ajuste del sistema' },
  pt: { titel: 'Aparência', title: 'Tap for Words: Aparência', description: 'Escolher aparência clara ou escura, ou seguir a configuração do dispositivo.', hell: 'Clara', dunkel: 'Escura', system: 'Configuração do sistema' },
  nl: { titel: 'Weergave', title: 'Tap for Words: Weergave', description: 'Lichte of donkere weergave kiezen, of de instelling van uw apparaat volgen.', hell: 'Licht', dunkel: 'Donker', system: 'Systeeminstelling' },
  pl: { titel: 'Wygląd', title: 'Tap for Words: Wygląd', description: 'Wybór jasnego lub ciemnego wyglądu albo ustawienia urządzenia.', hell: 'Jasny', dunkel: 'Ciemny', system: 'Ustawienie systemowe' },
};

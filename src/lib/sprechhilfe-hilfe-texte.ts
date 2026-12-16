/** Kurze Texte der Seiten „Ich höre keinen Ton“ und „App hinzufügen“. */
import type { Sprache } from './sprechhilfe-basen';

export interface HilfeTexte {
  nav: { ton: string; install: string };
  installTitel: string;
  ton: { hinweise: [string, string]; testen: string };
  install: { einleitung: string; ohne: string };
}

export const HILFE_TEXTE: Record<Sprache, HilfeTexte> = {
  de: {
    nav: { ton: 'Ich höre keinen Ton', install: 'App zum Startbildschirm hinzufügen' },
    installTitel: 'App hinzufügen',
    ton: { hinweise: ['Machen Sie Ihr Gerät lauter.', 'Prüfen Sie, ob Kopfhörer verbunden sind.'], testen: 'Stimme testen' },
    install: { einleitung: 'Öffnen Sie Tap for Words direkt vom Startbildschirm Ihres Geräts.', ohne: 'Auch ohne Installation nutzbar.' },
  },
  en: {
    nav: { ton: 'I hear no sound', install: 'Add app to Home Screen' },
    installTitel: 'Add app',
    ton: { hinweise: ['Turn up the volume on your device.', 'Check whether headphones are connected.'], testen: 'Test voice' },
    install: { einleitung: 'Open Tap for Words straight from the Home Screen of your device.', ohne: 'Also works without installing.' },
  },
  fr: {
    nav: { ton: 'Je n’entends pas de son', install: 'Ajouter l’app à l’écran d’accueil' },
    installTitel: 'Ajouter l’app',
    ton: { hinweise: ['Augmentez le volume de votre appareil.', 'Vérifiez si un casque est branché.'], testen: 'Tester la voix' },
    install: { einleitung: 'Ouvrez Tap for Words directement depuis l’écran d’accueil de votre appareil.', ohne: 'Utilisable aussi sans installation.' },
  },
  it: {
    nav: { ton: 'Non sento nessun suono', install: 'Aggiungi l’app alla schermata Home' },
    installTitel: 'Aggiungi l’app',
    ton: { hinweise: ['Alzi il volume del dispositivo.', 'Controlli se sono collegate le cuffie.'], testen: 'Provare la voce' },
    install: { einleitung: 'Apra Tap for Words direttamente dalla schermata Home del dispositivo.', ohne: 'Utilizzabile anche senza installazione.' },
  },
  sv: {
    nav: { ton: 'Jag hör inget ljud', install: 'Lägg appen på hemskärmen' },
    installTitel: 'Lägg till appen',
    ton: { hinweise: ['Höj volymen på enheten.', 'Kontrollera om hörlurar är anslutna.'], testen: 'Testa rösten' },
    install: { einleitung: 'Öppna Tap for Words direkt från enhetens hemskärm.', ohne: 'Fungerar också utan installation.' },
  },
  es: {
    nav: { ton: 'No oigo ningún sonido', install: 'Añadir la app a la pantalla de inicio' },
    installTitel: 'Añadir la app',
    ton: { hinweise: ['Suba el volumen del dispositivo.', 'Compruebe si hay auriculares conectados.'], testen: 'Probar la voz' },
    install: { einleitung: 'Abra Tap for Words directamente desde la pantalla de inicio de su dispositivo.', ohne: 'También se puede usar sin instalar.' },
  },
  pt: {
    nav: { ton: 'Não ouço nenhum som', install: 'Adicionar o app à tela inicial' },
    installTitel: 'Adicionar o app',
    ton: { hinweise: ['Aumente o volume do dispositivo.', 'Verifique se há fones conectados.'], testen: 'Testar a voz' },
    install: { einleitung: 'Abra o Tap for Words direto da tela inicial do seu dispositivo.', ohne: 'Também funciona sem instalação.' },
  },
  nl: {
    nav: { ton: 'Ik hoor geen geluid', install: 'App op het beginscherm zetten' },
    installTitel: 'App toevoegen',
    ton: { hinweise: ['Zet het geluid van uw apparaat harder.', 'Controleer of er een koptelefoon is aangesloten.'], testen: 'Stem testen' },
    install: { einleitung: 'Open Tap for Words direct vanaf het beginscherm van uw apparaat.', ohne: 'Ook zonder installatie te gebruiken.' },
  },
  pl: {
    nav: { ton: 'Nie słyszę dźwięku', install: 'Dodaj aplikację do ekranu głównego' },
    installTitel: 'Dodaj aplikację',
    ton: { hinweise: ['Zwiększ głośność urządzenia.', 'Sprawdź, czy podłączone są słuchawki.'], testen: 'Sprawdź głos' },
    install: { einleitung: 'Otwórz Tap for Words prosto z ekranu głównego urządzenia.', ohne: 'Można też używać bez instalacji.' },
  },
};

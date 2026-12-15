/** Kurze Texte der Hilfe in den Einstellungen: vier Einträge und ihre Detailseiten. Anbieter nur als Platzhalter {anbieter}. */
import type { Sprache } from './sprechhilfe-basen';

export interface HilfeTexte {
  nav: { funktion: string; wort: string; ton: string; install: string };
  installTitel: string;
  funktion: { tippen: string; vorgelesen: string; weiter: string; worte: string; karte: string };
  wort: { handlung: string; beispiel: string; beispielText: string; erklaerung: string };
  ton: { hinweise: [string, string]; testen: string };
  install: { einleitung: string; ohne: string };
}

export const HILFE_TEXTE: Record<Sprache, HilfeTexte> = {
  de: {
    nav: { funktion: 'So funktioniert die App', wort: 'Mir fehlt ein Wort', ton: 'Ich höre keinen Ton', install: 'App zum Startbildschirm hinzufügen' },
    installTitel: 'App hinzufügen',
    funktion: { tippen: 'Tippen Sie auf ein Bild.', vorgelesen: 'Der Satz wird vorgelesen.', weiter: 'Mehr Sätze sehen.', worte: 'Sätze finden oder schreiben.', karte: 'Anderen zeigen, was hilft.' },
    wort: { handlung: 'Beschreiben Sie, was Sie meinen.', beispiel: 'Beispiel', beispielText: 'Damit macht man Haare trocken.', erklaerung: '{anbieter} schlägt passende Wörter vor.' },
    ton: { hinweise: ['Machen Sie Ihr Gerät lauter.', 'Prüfen Sie, ob Kopfhörer verbunden sind.'], testen: 'Stimme testen' },
    install: { einleitung: 'Öffnen Sie Tap for Words direkt vom Startbildschirm Ihres Geräts.', ohne: 'Auch ohne Installation nutzbar.' },
  },
  en: {
    nav: { funktion: 'How the app works', wort: 'I am missing a word', ton: 'I hear no sound', install: 'Add app to Home Screen' },
    installTitel: 'Add app',
    funktion: { tippen: 'Tap a picture.', vorgelesen: 'The sentence is read aloud.', weiter: 'See more sentences.', worte: 'Find or write sentences.', karte: 'Show others what helps.' },
    wort: { handlung: 'Describe what you mean.', beispiel: 'Example', beispielText: 'You use it to dry your hair.', erklaerung: '{anbieter} suggests matching words.' },
    ton: { hinweise: ['Turn up the volume on your device.', 'Check whether headphones are connected.'], testen: 'Test voice' },
    install: { einleitung: 'Open Tap for Words straight from the Home Screen of your device.', ohne: 'Also works without installing.' },
  },
  fr: {
    nav: { funktion: 'Comment fonctionne l’app', wort: 'Il me manque un mot', ton: 'Je n’entends pas de son', install: 'Ajouter l’app à l’écran d’accueil' },
    installTitel: 'Ajouter l’app',
    funktion: { tippen: 'Touchez une image.', vorgelesen: 'La phrase est lue à voix haute.', weiter: 'Voir plus de phrases.', worte: 'Trouver ou écrire des phrases.', karte: 'Montrer aux autres ce qui aide.' },
    wort: { handlung: 'Décrivez ce que vous voulez dire.', beispiel: 'Exemple', beispielText: 'Ça sert à sécher les cheveux.', erklaerung: '{anbieter} propose des mots adaptés.' },
    ton: { hinweise: ['Augmentez le volume de votre appareil.', 'Vérifiez si un casque est branché.'], testen: 'Tester la voix' },
    install: { einleitung: 'Ouvrez Tap for Words directement depuis l’écran d’accueil de votre appareil.', ohne: 'Utilisable aussi sans installation.' },
  },
  it: {
    nav: { funktion: 'Come funziona l’app', wort: 'Mi manca una parola', ton: 'Non sento nessun suono', install: 'Aggiungi l’app alla schermata Home' },
    installTitel: 'Aggiungi l’app',
    funktion: { tippen: 'Tocchi un’immagine.', vorgelesen: 'La frase viene letta ad alta voce.', weiter: 'Vedere altre frasi.', worte: 'Trovare o scrivere frasi.', karte: 'Mostrare agli altri che cosa aiuta.' },
    wort: { handlung: 'Descriva che cosa intende.', beispiel: 'Esempio', beispielText: 'Serve per asciugare i capelli.', erklaerung: '{anbieter} propone parole adatte.' },
    ton: { hinweise: ['Alzi il volume del dispositivo.', 'Controlli se sono collegate le cuffie.'], testen: 'Provare la voce' },
    install: { einleitung: 'Apra Tap for Words direttamente dalla schermata Home del dispositivo.', ohne: 'Utilizzabile anche senza installazione.' },
  },
  sv: {
    nav: { funktion: 'Så fungerar appen', wort: 'Jag saknar ett ord', ton: 'Jag hör inget ljud', install: 'Lägg appen på hemskärmen' },
    installTitel: 'Lägg till appen',
    funktion: { tippen: 'Tryck på en bild.', vorgelesen: 'Meningen läses upp.', weiter: 'Se fler meningar.', worte: 'Hitta eller skriv meningar.', karte: 'Visa andra vad som hjälper.' },
    wort: { handlung: 'Beskriv vad du menar.', beispiel: 'Exempel', beispielText: 'Med den torkar man håret.', erklaerung: '{anbieter} föreslår passande ord.' },
    ton: { hinweise: ['Höj volymen på enheten.', 'Kontrollera om hörlurar är anslutna.'], testen: 'Testa rösten' },
    install: { einleitung: 'Öppna Tap for Words direkt från enhetens hemskärm.', ohne: 'Fungerar också utan installation.' },
  },
  es: {
    nav: { funktion: 'Cómo funciona la app', wort: 'Me falta una palabra', ton: 'No oigo ningún sonido', install: 'Añadir la app a la pantalla de inicio' },
    installTitel: 'Añadir la app',
    funktion: { tippen: 'Toque una imagen.', vorgelesen: 'La frase se lee en voz alta.', weiter: 'Ver más frases.', worte: 'Buscar o escribir frases.', karte: 'Mostrar a otros lo que ayuda.' },
    wort: { handlung: 'Describa lo que quiere decir.', beispiel: 'Ejemplo', beispielText: 'Sirve para secar el pelo.', erklaerung: '{anbieter} sugiere palabras adecuadas.' },
    ton: { hinweise: ['Suba el volumen del dispositivo.', 'Compruebe si hay auriculares conectados.'], testen: 'Probar la voz' },
    install: { einleitung: 'Abra Tap for Words directamente desde la pantalla de inicio de su dispositivo.', ohne: 'También se puede usar sin instalar.' },
  },
  pt: {
    nav: { funktion: 'Como o app funciona', wort: 'Está faltando uma palavra', ton: 'Não ouço nenhum som', install: 'Adicionar o app à tela inicial' },
    installTitel: 'Adicionar o app',
    funktion: { tippen: 'Toque em uma imagem.', vorgelesen: 'A frase é lida em voz alta.', weiter: 'Ver mais frases.', worte: 'Encontrar ou escrever frases.', karte: 'Mostrar aos outros o que ajuda.' },
    wort: { handlung: 'Descreva o que você quer dizer.', beispiel: 'Exemplo', beispielText: 'Serve para secar o cabelo.', erklaerung: '{anbieter} sugere palavras adequadas.' },
    ton: { hinweise: ['Aumente o volume do dispositivo.', 'Verifique se há fones conectados.'], testen: 'Testar a voz' },
    install: { einleitung: 'Abra o Tap for Words direto da tela inicial do seu dispositivo.', ohne: 'Também funciona sem instalação.' },
  },
  nl: {
    nav: { funktion: 'Zo werkt de app', wort: 'Ik mis een woord', ton: 'Ik hoor geen geluid', install: 'App op het beginscherm zetten' },
    installTitel: 'App toevoegen',
    funktion: { tippen: 'Tik op een afbeelding.', vorgelesen: 'De zin wordt voorgelezen.', weiter: 'Meer zinnen zien.', worte: 'Zinnen zoeken of schrijven.', karte: 'Anderen laten zien wat helpt.' },
    wort: { handlung: 'Beschrijf wat u bedoelt.', beispiel: 'Voorbeeld', beispielText: 'Daarmee droog je je haar.', erklaerung: '{anbieter} stelt passende woorden voor.' },
    ton: { hinweise: ['Zet het geluid van uw apparaat harder.', 'Controleer of er een koptelefoon is aangesloten.'], testen: 'Stem testen' },
    install: { einleitung: 'Open Tap for Words direct vanaf het beginscherm van uw apparaat.', ohne: 'Ook zonder installatie te gebruiken.' },
  },
  pl: {
    nav: { funktion: 'Jak działa aplikacja', wort: 'Brakuje mi słowa', ton: 'Nie słyszę dźwięku', install: 'Dodaj aplikację do ekranu głównego' },
    installTitel: 'Dodaj aplikację',
    funktion: { tippen: 'Dotknij obrazka.', vorgelesen: 'Zdanie zostanie odczytane.', weiter: 'Zobacz więcej zdań.', worte: 'Znajdź lub napisz zdania.', karte: 'Pokaż innym, co pomaga.' },
    wort: { handlung: 'Opisz, co masz na myśli.', beispiel: 'Przykład', beispielText: 'Tym suszy się włosy.', erklaerung: '{anbieter} proponuje pasujące słowa.' },
    ton: { hinweise: ['Zwiększ głośność urządzenia.', 'Sprawdź, czy podłączone są słuchawki.'], testen: 'Sprawdź głos' },
    install: { einleitung: 'Otwórz Tap for Words prosto z ekranu głównego urządzenia.', ohne: 'Można też używać bez instalacji.' },
  },
};

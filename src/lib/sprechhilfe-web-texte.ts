/**
 * Kurztexte nur für die Website („Über die App“, „Forschung & Gestaltung“).
 * Die App-Ansichten behalten ihre Texte aus sprechhilfe-ueber.ts.
 */
import type { Sprache } from './sprechhilfe-basen';

type Eintrag = [titel: string, text: string];

export interface WebTexte {
  ueber: {
    einleitung: string;
    machenTitel: string;
    /** Sätze, Schreiben, Wort finden, Aphasiekarte, Anpassen. */
    eintraege: [Eintrag, Eintrag, Eintrag, Eintrag, Eintrag];
    brauchen: Eintrag;
    sprachenOffline: string;
    daten: Eintrag;
    datenWort: string;
    therapie: Eintrag;
    ausprobieren: string;
    forschungLink: string;
    quellcode: string;
  };
  forschung: {
    ueberschrift: string;
    einleitung: string;
    /** Kürzere Fassung der ersten drei Gestaltungsprinzipien. */
    kurz: [string[], string[], string[]];
    austausch: [string, string];
  };
}

export const WEB_TEXTE: Record<Sprache, WebTexte> = {
  de: {
    ueber: {
      einleitung: 'Tap for Words hilft Menschen mit Aphasie, sich im Alltag zu verständigen. Zu Hause, beim Arzt und unterwegs.',
      machenTitel: 'Was kann ich damit machen?',
      eintraege: [
        ['Sätze sprechen lassen', 'Ein Bild antippen. Der Satz wird angezeigt und vorgelesen.'],
        ['Eigene Nachrichten schreiben', 'Schreiben und vorlesen lassen.'],
        ['Fehlende Wörter finden', 'Mit Unterstützung von {anbieter}.'],
        ['Meine Aphasiekarte zeigen', 'Anderen erklären, was mir im Gespräch hilft.'],
        ['Die App persönlich anpassen', 'Eigene Sätze und Fotos hinzufügen.'],
      ],
      brauchen: ['Was brauche ich dafür?', 'Ein Handy, Tablet oder einen Computer. Keine Anmeldung und keine Installation.'],
      sprachenOffline: 'Es gibt 9 Sprachen. Nach dem ersten Öffnen geht es auch ohne Internet.',
      daten: ['Was passiert mit meinen Daten?', 'Ihre eigenen Sätze, Fotos und Ihre Aphasiekarte bleiben auf Ihrem Gerät.'],
      datenWort: '„Wort finden“ braucht Internet. Ihre Beschreibung wird an {anbieter} ({betreiber}) übermittelt.',
      therapie: ['Ist Tap for Words eine Therapie?', 'Nein. Tap for Words ist eine Hilfe für Gespräche im Alltag, keine Therapie und keine Diagnostik.'],
      ausprobieren: 'Tap for Words ausprobieren',
      forschungLink: 'Forschung und wissenschaftliche Grundlagen',
      quellcode: 'Quellcode ansehen',
    },
    forschung: {
      ueberschrift: 'Forschung und Gestaltung',
      einleitung: 'Tap for Words orientiert sich an Erkenntnissen aus der Aphasie-Forschung, der unterstützten Kommunikation und der digitalen Barrierefreiheit.',
      kurz: [
        ['Wenige große Bildkacheln pro Ansicht. Weitere Sätze sind durch Blättern erreichbar.'],
        ['Große Schaltflächen. Keine notwendige Wischgeste.'],
        ['Ein Tipp zeigt den Satz groß und liest ihn vor. Bild, Text und Sprachausgabe ergänzen sich.'],
      ],
      austausch: ['Arbeiten Sie mit Menschen mit Aphasie?', 'Wir freuen uns über Ihre Erfahrungen, Anregungen und Rückmeldungen zu Tap for Words.'],
    },
  },
  en: {
    ueber: {
      einleitung: 'Tap for Words helps people with aphasia make themselves understood in everyday life. At home, at the doctor’s and out and about.',
      machenTitel: 'What can I do with it?',
      eintraege: [
        ['Have phrases spoken', 'Tap a picture. The phrase is shown and read aloud.'],
        ['Write my own messages', 'Write them and have them read aloud.'],
        ['Find missing words', 'With help from {anbieter}.'],
        ['Show my aphasia card', 'Explain to others what helps me in conversation.'],
        ['Make the app my own', 'Add your own phrases and photos.'],
      ],
      brauchen: ['What do I need?', 'A phone, tablet or computer. No sign-up and no installation.'],
      sprachenOffline: 'There are 9 languages. After the first visit it also works without the internet.',
      daten: ['What happens to my data?', 'Your own phrases, photos and your aphasia card stay on your device.'],
      datenWort: '“Find a word” needs the internet. Your description is sent to {anbieter} ({betreiber}).',
      therapie: ['Is Tap for Words a therapy?', 'No. Tap for Words helps with everyday conversations. It is not therapy and not diagnosis.'],
      ausprobieren: 'Try Tap for Words',
      forschungLink: 'Research and scientific background',
      quellcode: 'View source code',
    },
    forschung: {
      ueberschrift: 'Research and design',
      einleitung: 'Tap for Words draws on findings from aphasia research, augmentative and alternative communication and digital accessibility.',
      kurz: [
        ['A few large picture tiles per view. You reach more phrases page by page.'],
        ['Large buttons. No swipe gesture needed.'],
        ['One tap shows the phrase large and reads it aloud. Picture, text and speech support each other.'],
      ],
      austausch: ['Do you work with people with aphasia?', 'We welcome your experiences, ideas and feedback on Tap for Words.'],
    },
  },
  fr: {
    ueber: {
      einleitung: 'Tap for Words aide les personnes aphasiques à se faire comprendre au quotidien. À la maison, chez le médecin et dehors.',
      machenTitel: 'Que puis-je faire avec ?',
      eintraege: [
        ['Faire dire des phrases', 'Touchez une image. La phrase s’affiche et est lue à voix haute.'],
        ['Écrire mes messages', 'Écrire et faire lire à voix haute.'],
        ['Trouver les mots qui manquent', 'Avec l’aide de {anbieter}.'],
        ['Montrer ma carte d’aphasie', 'Expliquer aux autres ce qui m’aide dans la conversation.'],
        ['Personnaliser l’application', 'Ajouter vos phrases et vos photos.'],
      ],
      brauchen: ['De quoi ai-je besoin ?', 'D’un téléphone, d’une tablette ou d’un ordinateur. Sans inscription et sans installation.'],
      sprachenOffline: 'Il y a 9 langues. Après la première ouverture, l’application fonctionne aussi sans Internet.',
      daten: ['Que deviennent mes données ?', 'Vos phrases, vos photos et votre carte d’aphasie restent sur votre appareil.'],
      datenWort: '« Trouver un mot » nécessite Internet. Votre description est envoyée à {anbieter} ({betreiber}).',
      therapie: ['Tap for Words est-il une thérapie ?', 'Non. Tap for Words aide à converser au quotidien. Ce n’est ni une thérapie ni un diagnostic.'],
      ausprobieren: 'Essayer Tap for Words',
      forschungLink: 'Recherche et fondements scientifiques',
      quellcode: 'Voir le code source',
    },
    forschung: {
      ueberschrift: 'Recherche et conception',
      einleitung: 'Tap for Words s’appuie sur les connaissances issues de la recherche sur l’aphasie, de la communication alternative et améliorée et de l’accessibilité numérique.',
      kurz: [
        ['Quelques grandes tuiles illustrées par écran. Les autres phrases s’atteignent page par page.'],
        ['De grands boutons. Aucun geste de balayage nécessaire.'],
        ['Un toucher affiche la phrase en grand et la lit. Image, texte et voix se complètent.'],
      ],
      austausch: ['Travaillez-vous avec des personnes aphasiques ?', 'Vos expériences, idées et avis sur Tap for Words sont les bienvenus.'],
    },
  },
  it: {
    ueber: {
      einleitung: 'Tap for Words aiuta le persone con afasia a farsi capire nella vita di tutti i giorni. A casa, dal medico e fuori.',
      machenTitel: 'Che cosa posso fare?',
      eintraege: [
        ['Far dire delle frasi', 'Tocchi un’immagine. La frase viene mostrata e letta ad alta voce.'],
        ['Scrivere i miei messaggi', 'Scrivere e far leggere ad alta voce.'],
        ['Trovare le parole che mancano', 'Con l’aiuto di {anbieter}.'],
        ['Mostrare la mia scheda afasia', 'Spiegare agli altri che cosa mi aiuta nella conversazione.'],
        ['Personalizzare l’app', 'Aggiungere frasi e foto proprie.'],
      ],
      brauchen: ['Che cosa mi serve?', 'Un telefono, un tablet o un computer. Senza registrazione e senza installazione.'],
      sprachenOffline: 'Ci sono 9 lingue. Dopo la prima apertura funziona anche senza Internet.',
      daten: ['Che cosa succede ai miei dati?', 'Le sue frasi, le foto e la scheda afasia restano sul suo dispositivo.'],
      datenWort: '«Trova una parola» richiede Internet. La sua descrizione viene inviata a {anbieter} ({betreiber}).',
      therapie: ['Tap for Words è una terapia?', 'No. Tap for Words aiuta nelle conversazioni di tutti i giorni. Non è una terapia né una diagnosi.'],
      ausprobieren: 'Provare Tap for Words',
      forschungLink: 'Ricerca e basi scientifiche',
      quellcode: 'Vedi il codice sorgente',
    },
    forschung: {
      ueberschrift: 'Ricerca e design',
      einleitung: 'Tap for Words si basa su conoscenze della ricerca sull’afasia, della comunicazione aumentativa e alternativa e dell’accessibilità digitale.',
      kurz: [
        ['Pochi grandi riquadri con immagini per schermata. Le altre frasi si raggiungono pagina per pagina.'],
        ['Pulsanti grandi. Non serve alcun gesto di scorrimento.'],
        ['Un tocco mostra la frase in grande e la legge. Immagine, testo e voce si completano.'],
      ],
      austausch: ['Lavora con persone con afasia?', 'Accogliamo volentieri esperienze, suggerimenti e commenti su Tap for Words.'],
    },
  },
  sv: {
    ueber: {
      einleitung: 'Tap for Words hjälper personer med afasi att göra sig förstådda i vardagen. Hemma, hos läkaren och ute.',
      machenTitel: 'Vad kan jag göra med appen?',
      eintraege: [
        ['Få meningar upplästa', 'Tryck på en bild. Meningen visas och läses upp.'],
        ['Skriva egna meddelanden', 'Skriv och få det uppläst.'],
        ['Hitta ord som saknas', 'Med hjälp av {anbieter}.'],
        ['Visa mitt afasikort', 'Förklara för andra vad som hjälper mig i samtal.'],
        ['Anpassa appen', 'Lägg till egna meningar och foton.'],
      ],
      brauchen: ['Vad behöver jag?', 'En mobil, surfplatta eller dator. Inget konto och ingen installation.'],
      sprachenOffline: 'Det finns 9 språk. Efter första besöket fungerar den även utan internet.',
      daten: ['Vad händer med mina uppgifter?', 'Dina egna meningar, foton och ditt afasikort stannar på din enhet.'],
      datenWort: 'Att hitta ord kräver internet. Din beskrivning skickas till {anbieter} ({betreiber}).',
      therapie: ['Är Tap for Words en behandling?', 'Nej. Tap for Words är en hjälp i vardagliga samtal, inte terapi och inte diagnostik.'],
      ausprobieren: 'Prova Tap for Words',
      forschungLink: 'Forskning och vetenskaplig grund',
      quellcode: 'Visa källkoden',
    },
    forschung: {
      ueberschrift: 'Forskning och design',
      einleitung: 'Tap for Words bygger på kunskap från afasiforskning, alternativ och kompletterande kommunikation och digital tillgänglighet.',
      kurz: [
        ['Några få stora bildrutor per vy. Fler meningar når du genom att bläddra.'],
        ['Stora knappar. Ingen svepgest behövs.'],
        ['Ett tryck visar meningen stort och läser upp den. Bild, text och tal stöder varandra.'],
      ],
      austausch: ['Arbetar du med personer med afasi?', 'Vi tar gärna emot dina erfarenheter, förslag och synpunkter om Tap for Words.'],
    },
  },
  es: {
    ueber: {
      einleitung: 'Tap for Words ayuda a las personas con afasia a hacerse entender en el día a día. En casa, en el médico y fuera.',
      machenTitel: '¿Qué puedo hacer con ella?',
      eintraege: [
        ['Hacer que se digan frases', 'Toque una imagen. La frase se muestra y se lee en voz alta.'],
        ['Escribir mis mensajes', 'Escribir y hacer que se lean en voz alta.'],
        ['Encontrar palabras que faltan', 'Con la ayuda de {anbieter}.'],
        ['Mostrar mi tarjeta de afasia', 'Explicar a los demás qué me ayuda al conversar.'],
        ['Adaptar la aplicación', 'Añadir frases y fotos propias.'],
      ],
      brauchen: ['¿Qué necesito?', 'Un móvil, una tableta o un ordenador. Sin registro y sin instalación.'],
      sprachenOffline: 'Hay 9 idiomas. Tras la primera visita también funciona sin Internet.',
      daten: ['¿Qué pasa con mis datos?', 'Sus frases, fotos y su tarjeta de afasia permanecen en su dispositivo.'],
      datenWort: 'La búsqueda de palabras necesita Internet. Su descripción se envía a {anbieter} ({betreiber}).',
      therapie: ['¿Es Tap for Words una terapia?', 'No. Tap for Words ayuda en las conversaciones diarias. No es terapia ni diagnóstico.'],
      ausprobieren: 'Probar Tap for Words',
      forschungLink: 'Investigación y bases científicas',
      quellcode: 'Ver el código fuente',
    },
    forschung: {
      ueberschrift: 'Investigación y diseño',
      einleitung: 'Tap for Words se basa en conocimientos de la investigación sobre la afasia, la comunicación aumentativa y alternativa y la accesibilidad digital.',
      kurz: [
        ['Pocas casillas grandes con imágenes en cada vista. Las demás frases se alcanzan pasando página.'],
        ['Botones grandes. No hace falta deslizar.'],
        ['Un toque muestra la frase en grande y la lee. Imagen, texto y voz se complementan.'],
      ],
      austausch: ['¿Trabaja con personas con afasia?', 'Agradecemos sus experiencias, ideas y comentarios sobre Tap for Words.'],
    },
  },
  pt: {
    ueber: {
      einleitung: 'O Tap for Words ajuda pessoas com afasia a se fazerem entender no dia a dia. Em casa, no médico e na rua.',
      machenTitel: 'O que posso fazer com ele?',
      eintraege: [
        ['Fazer frases serem faladas', 'Toque em uma imagem. A frase aparece e é lida em voz alta.'],
        ['Escrever minhas mensagens', 'Escrever e ouvir em voz alta.'],
        ['Encontrar palavras que faltam', 'Com a ajuda do {anbieter}.'],
        ['Mostrar meu cartão de afasia', 'Explicar aos outros o que me ajuda na conversa.'],
        ['Adaptar o aplicativo', 'Adicionar frases e fotos próprias.'],
      ],
      brauchen: ['Do que preciso?', 'De um celular, tablet ou computador. Sem cadastro e sem instalação.'],
      sprachenOffline: 'Há 9 idiomas. Depois da primeira visita, funciona também sem internet.',
      daten: ['O que acontece com meus dados?', 'Suas frases, fotos e seu cartão de afasia ficam no seu dispositivo.'],
      datenWort: 'A busca de palavras precisa de internet. Sua descrição é enviada ao {anbieter} ({betreiber}).',
      therapie: ['O Tap for Words é uma terapia?', 'Não. O Tap for Words ajuda nas conversas do dia a dia. Não é terapia nem diagnóstico.'],
      ausprobieren: 'Experimentar o Tap for Words',
      forschungLink: 'Pesquisa e bases científicas',
      quellcode: 'Ver o código-fonte',
    },
    forschung: {
      ueberschrift: 'Pesquisa e design',
      einleitung: 'O Tap for Words se baseia em conhecimentos da pesquisa sobre afasia, da comunicação aumentativa e alternativa e da acessibilidade digital.',
      kurz: [
        ['Poucos blocos grandes com imagens em cada tela. Outras frases aparecem ao virar a página.'],
        ['Botões grandes. Nenhum gesto de deslizar é necessário.'],
        ['Um toque mostra a frase em tamanho grande e a lê. Imagem, texto e voz se complementam.'],
      ],
      austausch: ['Você trabalha com pessoas com afasia?', 'Agradecemos suas experiências, sugestões e comentários sobre o Tap for Words.'],
    },
  },
  nl: {
    ueber: {
      einleitung: 'Tap for Words helpt mensen met afasie zich in het dagelijks leven verstaanbaar te maken. Thuis, bij de dokter en onderweg.',
      machenTitel: 'Wat kan ik ermee doen?',
      eintraege: [
        ['Zinnen laten uitspreken', 'Tik op een afbeelding. De zin wordt getoond en voorgelezen.'],
        ['Eigen berichten schrijven', 'Schrijven en laten voorlezen.'],
        ['Ontbrekende woorden vinden', 'Met hulp van {anbieter}.'],
        ['Mijn afasiekaart laten zien', 'Anderen uitleggen wat mij in een gesprek helpt.'],
        ['De app aanpassen', 'Eigen zinnen en foto’s toevoegen.'],
      ],
      brauchen: ['Wat heb ik nodig?', 'Een telefoon, tablet of computer. Geen registratie en geen installatie.'],
      sprachenOffline: 'Er zijn 9 talen. Na het eerste bezoek werkt de app ook zonder internet.',
      daten: ['Wat gebeurt er met mijn gegevens?', 'Uw eigen zinnen, foto’s en uw afasiekaart blijven op uw apparaat.'],
      datenWort: 'Een woord zoeken vraagt internet. Uw beschrijving wordt naar {anbieter} ({betreiber}) gestuurd.',
      therapie: ['Is Tap for Words een therapie?', 'Nee. Tap for Words helpt bij alledaagse gesprekken. Het is geen therapie en geen diagnostiek.'],
      ausprobieren: 'Tap for Words uitproberen',
      forschungLink: 'Onderzoek en wetenschappelijke grondslagen',
      quellcode: 'Broncode bekijken',
    },
    forschung: {
      ueberschrift: 'Onderzoek en ontwerp',
      einleitung: 'Tap for Words sluit aan bij inzichten uit afasieonderzoek, ondersteunde communicatie en digitale toegankelijkheid.',
      kurz: [
        ['Een paar grote tegels met afbeeldingen per scherm. Meer zinnen bereikt u door te bladeren.'],
        ['Grote knoppen. Geen veeggebaar nodig.'],
        ['Eén tik toont de zin groot en leest hem voor. Beeld, tekst en spraak vullen elkaar aan.'],
      ],
      austausch: ['Werkt u met mensen met afasie?', 'Wij horen graag uw ervaringen, ideeën en reacties over Tap for Words.'],
    },
  },
  pl: {
    ueber: {
      einleitung: 'Tap for Words pomaga osobom z afazją porozumiewać się na co dzień. W domu, u lekarza i poza domem.',
      machenTitel: 'Co mogę z tym zrobić?',
      eintraege: [
        ['Wypowiadać zdania', 'Dotknij obrazka. Zdanie zostanie pokazane i odczytane.'],
        ['Pisać własne wiadomości', 'Napisać i odsłuchać.'],
        ['Znajdować brakujące słowa', 'Z pomocą {anbieter}.'],
        ['Pokazać moją kartę afazji', 'Wyjaśnić innym, co pomaga mi w rozmowie.'],
        ['Dopasować aplikację', 'Dodać własne zdania i zdjęcia.'],
      ],
      brauchen: ['Czego potrzebuję?', 'Telefonu, tabletu lub komputera. Bez rejestracji i bez instalacji.'],
      sprachenOffline: 'Dostępnych jest 9 języków. Po pierwszym otwarciu działa też bez internetu.',
      daten: ['Co dzieje się z moimi danymi?', 'Twoje zdania, zdjęcia i karta afazji zostają na urządzeniu.'],
      datenWort: 'Szukanie słowa wymaga internetu. Twój opis jest wysyłany do {anbieter} ({betreiber}).',
      therapie: ['Czy Tap for Words to terapia?', 'Nie. Tap for Words pomaga w codziennych rozmowach. To nie terapia ani diagnostyka.'],
      ausprobieren: 'Wypróbuj Tap for Words',
      forschungLink: 'Badania i podstawy naukowe',
      quellcode: 'Zobacz kod źródłowy',
    },
    forschung: {
      ueberschrift: 'Badania i projekt',
      einleitung: 'Tap for Words czerpie z wiedzy z badań nad afazją, komunikacji wspomagającej i alternatywnej oraz dostępności cyfrowej.',
      kurz: [
        ['Kilka dużych kafelków z obrazkami na ekranie. Kolejne zdania są na następnych stronach.'],
        ['Duże przyciski. Nie trzeba przesuwać palcem.'],
        ['Jedno dotknięcie pokazuje zdanie w dużym rozmiarze i je odczytuje. Obraz, tekst i mowa się uzupełniają.'],
      ],
      austausch: ['Pracujesz z osobami z afazją?', 'Chętnie poznamy Twoje doświadczenia, pomysły i opinie o Tap for Words.'],
    },
  },
};

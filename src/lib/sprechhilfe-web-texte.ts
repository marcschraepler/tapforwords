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
    hinter: [titel: string, wer: string, warum: string];
    ausprobieren: string;
    forschungLink: string;
    quellcode: string;
  };
  forschung: {
    ueberschrift: string;
    einleitung: string;
    quellen: string;
    /** Kürzere Fassung der ersten vier Gestaltungsprinzipien. */
    kurz: [string[], string[], string[], string[]];
    austausch: [string, string];
  };
}

export const WEB_TEXTE: Record<Sprache, WebTexte> = {
  de: {
    ueber: {
      einleitung: 'Tap for Words ist eine kostenlose App zur Unterstützten Kommunikation (UK, international AAC). Sie hilft Erwachsenen mit Aphasie, sich im Alltag zu verständigen. Zu Hause, beim Arzt und unterwegs.',
      machenTitel: 'Was kann ich damit machen?',
      eintraege: [
        ['Sätze vorlesen lassen', 'Ein Bild antippen. Der Satz wird angezeigt und vorgelesen.'],
        ['Eigene Nachrichten schreiben', 'Eigene Texte schreiben, groß anzeigen, vorlesen lassen oder teilen.'],
        ['Fehlende Wörter finden', 'Beschreiben, was gemeint ist. {anbieter} schlägt Wörter vor.'],
        ['Meine Aphasiekarte zeigen', 'Anderen erklären, was mir im Gespräch hilft.'],
        ['Die App persönlich anpassen', 'Eigene Sätze und Fotos hinzufügen. Kacheln individuell anordnen, vergrößern und die persönliche Kommunikationstafel ausdrucken.'],
      ],
      brauchen: ['Was brauche ich dafür?', 'Ein Handy, Tablet oder einen Computer. Keine Anmeldung und keine Installation.'],
      sprachenOffline: 'Es gibt 9 Sprachen. Nach dem ersten Öffnen geht es auch ohne Internet.',
      daten: ['Was passiert mit meinen Daten?', 'Ihre eigenen Sätze, Fotos und Ihre Aphasiekarte bleiben auf Ihrem Gerät. Sie verlassen es nur, wenn Sie selbst etwas teilen, sichern oder drucken.'],
      datenWort: '„Wort finden“ braucht Internet. Ihre Beschreibung wird an {anbieter} ({betreiber}) übermittelt.',
      therapie: ['Ist Tap for Words eine Therapie?', 'Nein. Tap for Words ist eine Hilfe für Gespräche im Alltag, keine Therapie und keine Diagnostik.'],
      hinter: ['Wer hinter Tap for Words steht', 'Marc Schraepler von Gerlach hat Tap for Words entwickelt. Er ist Digital Architect, lebt in Österreich und hatte selbst eine Hirnblutung.', 'Durch diese Erfahrung ist die Idee zu einer einfachen, barrierefreien Kommunikationshilfe für Menschen mit Aphasie entstanden. Tap for Words ist ein unabhängiges, nicht kommerzielles Projekt.'],
      ausprobieren: 'Tap for Words ausprobieren',
      forschungLink: 'Forschung und wissenschaftliche Grundlagen',
      quellcode: 'Quellcode ansehen',
    },
    forschung: {
      ueberschrift: 'Forschung und Gestaltung',
      einleitung: 'Tap for Words ist eine App zur Unterstützten Kommunikation (UK, international AAC) für Erwachsene mit Aphasie. Die Gestaltung orientiert sich an Forschung zu Aphasie, UK und digitaler Barrierefreiheit.',
      quellen: 'Quellen',
      kurz: [
        ['Wenige große Bildkacheln pro Ansicht. Die Anzahl und Größe der Kacheln lassen sich individuell einstellen. Weitere Sätze sind durch Blättern erreichbar.'],
        ['Große Schaltflächen und eine einfache Navigation. Keine Wischgeste erforderlich.'],
        ['Bilder, geschriebene Texte und Sprachausgabe ergänzen sich. Die persönliche Kommunikationstafel lässt sich auch ausdrucken.'],
        ['Eigene Sätze, persönliche Fotos und eine individuell anpassbare Kachelreihenfolge. Satzvorschläge helfen dabei, die persönliche Kommunikationstafel zusammenzustellen.'],
      ],
      austausch: ['Arbeiten Sie mit Erwachsenen mit Aphasie?', 'Wir freuen uns über Ihre Erfahrungen, Anregungen und Rückmeldungen zu Tap for Words als Kommunikationshilfe im Alltag.'],
    },
  },
  en: {
    ueber: {
      einleitung: 'Tap for Words is a free app for augmentative and alternative communication (AAC). It helps adults with aphasia communicate in everyday life. At home, at the doctor’s and out and about.',
      machenTitel: 'What can I do with it?',
      eintraege: [
        ['Have phrases read aloud', 'Tap a picture. The phrase is shown and read aloud.'],
        ['Write my own messages', 'Write your own texts, show them large, have them read aloud or share them.'],
        ['Find missing words', 'Describe what you mean. {anbieter} suggests words.'],
        ['Show my aphasia card', 'Explain to others what helps me in conversation.'],
        ['Make the app my own', 'Add your own phrases and photos. Arrange and enlarge tiles individually and print your personal communication board.'],
      ],
      brauchen: ['What do I need?', 'A phone, tablet or computer. No sign-up and no installation.'],
      sprachenOffline: 'There are 9 languages. After the first visit it also works without the internet.',
      daten: ['What happens to my data?', 'Your own phrases, photos and your aphasia card stay on your device. They leave it only when you share, back up or print something yourself.'],
      datenWort: '“Find a word” needs the internet. Your description is sent to {anbieter} ({betreiber}).',
      therapie: ['Is Tap for Words a therapy?', 'No. Tap for Words helps with everyday conversations. It is not therapy and not diagnosis.'],
      hinter: ['Behind Tap for Words', 'Tap for Words was created by Marc Schraepler von Gerlach, a digital architect based in Austria who survived a brain hemorrhage.', 'His own experience inspired him to develop a simple, accessible communication aid for people with aphasia. Tap for Words is an independent, non-commercial project.'],
      ausprobieren: 'Try Tap for Words',
      forschungLink: 'Research and scientific background',
      quellcode: 'View source code',
    },
    forschung: {
      ueberschrift: 'Research and design',
      einleitung: 'Tap for Words is an augmentative and alternative communication (AAC) app designed for adults with aphasia. Its design draws on research into aphasia, AAC and digital accessibility.',
      quellen: 'Sources',
      kurz: [
        ['A few large picture tiles per view. The number and size of the tiles can be set individually. More phrases are reached by turning pages.'],
        ['Large buttons and simple navigation. No swipe gesture required.'],
        ['Pictures, written text and speech output complement each other. The personal communication board can also be printed.'],
        ['Own phrases, personal photos and an individually adjustable tile order. Phrase suggestions help to put together the personal communication board.'],
      ],
      austausch: ['Do you work with adults with aphasia?', 'We welcome your experiences, suggestions and feedback on Tap for Words as an everyday communication aid.'],
    },
  },
  fr: {
    ueber: {
      einleitung: 'Tap for Words est une application gratuite de communication alternative et améliorée (CAA). Elle aide les adultes aphasiques à se faire comprendre au quotidien. À la maison, chez le médecin et dehors.',
      machenTitel: 'Que puis-je faire avec ?',
      eintraege: [
        ['Faire lire des phrases', 'Touchez une image. La phrase s’affiche et est lue à voix haute.'],
        ['Écrire mes messages', 'Écrire vos textes, les afficher en grand, les faire lire à voix haute ou les partager.'],
        ['Trouver les mots qui manquent', 'Décrire ce que vous voulez dire. {anbieter} propose des mots.'],
        ['Montrer ma carte d’aphasie', 'Expliquer aux autres ce qui m’aide dans la conversation.'],
        ['Personnaliser l’application', 'Ajouter vos phrases et vos photos. Organiser et agrandir les cases individuellement et imprimer votre tableau de communication personnel.'],
      ],
      brauchen: ['De quoi ai-je besoin ?', 'D’un téléphone, d’une tablette ou d’un ordinateur. Sans inscription et sans installation.'],
      sprachenOffline: 'Il y a 9 langues. Après la première ouverture, l’application fonctionne aussi sans Internet.',
      daten: ['Que deviennent mes données ?', 'Vos phrases, vos photos et votre carte d’aphasie restent sur votre appareil. Elles ne le quittent que si vous partagez, sauvegardez ou imprimez quelque chose vous-même.'],
      datenWort: '« Trouver un mot » nécessite Internet. Votre description est envoyée à {anbieter} ({betreiber}).',
      therapie: ['Tap for Words est-il une thérapie ?', 'Non. Tap for Words aide à converser au quotidien. Ce n’est ni une thérapie ni un diagnostic.'],
      hinter: ['Derrière Tap for Words', 'Tap for Words a été créé par Marc Schraepler von Gerlach, architecte numérique établi en Autriche, qui a lui-même survécu à une hémorragie cérébrale.', 'Son expérience l’a amené à développer une aide à la communication simple et accessible pour les personnes aphasiques. Tap for Words est un projet indépendant et non commercial.'],
      ausprobieren: 'Essayer Tap for Words',
      forschungLink: 'Recherche et fondements scientifiques',
      quellcode: 'Voir le code source',
    },
    forschung: {
      ueberschrift: 'Recherche et conception',
      einleitung: 'Tap for Words est une application de communication alternative et améliorée (CAA) conçue pour les adultes aphasiques. Sa conception s’appuie sur la recherche sur l’aphasie, la CAA et l’accessibilité numérique.',
      quellen: 'Sources ',
      kurz: [
        ['Quelques grandes cases illustrées par écran. Leur nombre et leur taille se règlent individuellement. Les autres phrases s’atteignent page par page.'],
        ['De grands boutons et une navigation simple. Aucun geste de balayage nécessaire.'],
        ['Images, texte écrit et voix se complètent. Le tableau de communication personnel peut aussi être imprimé.'],
        ['Vos propres phrases, vos photos personnelles et un ordre des cases réglable individuellement. Les suggestions de phrases aident à composer le tableau de communication personnel.'],
      ],
      austausch: ['Travaillez-vous avec des adultes aphasiques ?', 'Vos expériences, idées et avis sur Tap for Words comme aide à la communication au quotidien sont les bienvenus.'],
    },
  },
  it: {
    ueber: {
      einleitung: 'Tap for Words è un’app gratuita di Comunicazione Aumentativa Alternativa (CAA). Aiuta gli adulti con afasia a farsi capire nella vita di tutti i giorni. A casa, dal medico e fuori.',
      machenTitel: 'Che cosa posso fare?',
      eintraege: [
        ['Far leggere delle frasi', 'Tocchi un’immagine. La frase viene mostrata e letta ad alta voce.'],
        ['Scrivere i miei messaggi', 'Scrivere testi propri, mostrarli in grande, farli leggere ad alta voce o condividerli.'],
        ['Trovare le parole che mancano', 'Descrivere cosa si intende. {anbieter} propone parole.'],
        ['Mostrare la mia scheda afasia', 'Spiegare agli altri che cosa mi aiuta nella conversazione.'],
        ['Personalizzare l’app', 'Aggiungere frasi e foto proprie. Disporre e ingrandire le caselle individualmente e stampare la tavola di comunicazione personale.'],
      ],
      brauchen: ['Che cosa mi serve?', 'Un telefono, un tablet o un computer. Senza registrazione e senza installazione.'],
      sprachenOffline: 'Ci sono 9 lingue. Dopo la prima apertura funziona anche senza Internet.',
      daten: ['Che cosa succede ai miei dati?', 'Le sue frasi, le foto e la scheda afasia restano sul suo dispositivo. Lo lasciano solo quando condivide, salva o stampa qualcosa di sua iniziativa.'],
      datenWort: '«Trova una parola» richiede Internet. La sua descrizione viene inviata a {anbieter} ({betreiber}).',
      therapie: ['Tap for Words è una terapia?', 'No. Tap for Words aiuta nelle conversazioni di tutti i giorni. Non è una terapia né una diagnosi.'],
      hinter: ['Chi c’è dietro Tap for Words', 'Tap for Words è stato creato da Marc Schraepler von Gerlach, architetto digitale che vive in Austria e che ha avuto un’emorragia cerebrale.', 'La sua esperienza personale lo ha portato a sviluppare un ausilio alla comunicazione semplice e accessibile per le persone con afasia. Tap for Words è un progetto indipendente e non commerciale.'],
      ausprobieren: 'Provare Tap for Words',
      forschungLink: 'Ricerca e basi scientifiche',
      quellcode: 'Vedi il codice sorgente',
    },
    forschung: {
      ueberschrift: 'Ricerca e design',
      einleitung: 'Tap for Words è un’app di Comunicazione Aumentativa Alternativa (CAA) pensata per adulti con afasia. Il design si basa sulla ricerca su afasia, CAA e accessibilità digitale.',
      quellen: 'Fonti',
      kurz: [
        ['Poche grandi caselle con immagini per schermata. Numero e dimensione delle caselle si impostano individualmente. Le altre frasi si raggiungono pagina per pagina.'],
        ['Pulsanti grandi e navigazione semplice. Non serve alcun gesto di scorrimento.'],
        ['Immagini, testo scritto e voce si completano. La tavola di comunicazione personale si può anche stampare.'],
        ['Frasi proprie, foto personali e un ordine delle caselle regolabile individualmente. I suggerimenti di frasi aiutano a comporre la tavola di comunicazione personale.'],
      ],
      austausch: ['Lavora con adulti con afasia?', 'Accogliamo volentieri esperienze, suggerimenti e commenti su Tap for Words come ausilio per la comunicazione di tutti i giorni.'],
    },
  },
  sv: {
    ueber: {
      einleitung: 'Tap for Words är en gratis app för alternativ och kompletterande kommunikation (AKK). Den hjälper vuxna med afasi att göra sig förstådda i vardagen. Hemma, hos läkaren och ute.',
      machenTitel: 'Vad kan jag göra med appen?',
      eintraege: [
        ['Få meningar upplästa', 'Tryck på en bild. Meningen visas och läses upp.'],
        ['Skriva egna meddelanden', 'Skriv egna texter, visa dem stort, få dem upplästa eller dela dem.'],
        ['Hitta ord som saknas', 'Beskriv vad du menar. {anbieter} föreslår ord.'],
        ['Visa mitt afasikort', 'Förklara för andra vad som hjälper mig i samtal.'],
        ['Anpassa appen', 'Lägg till egna meningar och foton. Ordna och förstora rutorna individuellt och skriv ut den personliga kommunikationstavlan.'],
      ],
      brauchen: ['Vad behöver jag?', 'En mobil, surfplatta eller dator. Inget konto och ingen installation.'],
      sprachenOffline: 'Det finns 9 språk. Efter första besöket fungerar den även utan internet.',
      daten: ['Vad händer med mina uppgifter?', 'Dina egna meningar, foton och ditt afasikort stannar på din enhet. De lämnar den bara när du själv delar, säkerhetskopierar eller skriver ut något.'],
      datenWort: 'Att hitta ord kräver internet. Din beskrivning skickas till {anbieter} ({betreiber}).',
      therapie: ['Är Tap for Words en behandling?', 'Nej. Tap for Words är en hjälp i vardagliga samtal, inte terapi och inte diagnostik.'],
      hinter: ['Bakom Tap for Words', 'Tap for Words har skapats av Marc Schraepler von Gerlach, digital arkitekt i Österrike som själv har haft en hjärnblödning.', 'Hans egen erfarenhet fick honom att utveckla ett enkelt och tillgängligt kommunikationshjälpmedel för personer med afasi. Tap for Words är ett oberoende, icke-kommersiellt projekt.'],
      ausprobieren: 'Prova Tap for Words',
      forschungLink: 'Forskning och vetenskaplig grund',
      quellcode: 'Visa källkoden',
    },
    forschung: {
      ueberschrift: 'Forskning och design',
      einleitung: 'Tap for Words är en app för alternativ och kompletterande kommunikation (AKK), utformad för vuxna med afasi. Utformningen bygger på forskning om afasi, AKK och digital tillgänglighet.',
      quellen: 'Källor',
      kurz: [
        ['Några få stora bildrutor per vy. Antalet och storleken på rutorna kan ställas in individuellt. Fler meningar når du genom att bläddra.'],
        ['Stora knappar och enkel navigering. Ingen svepgest behövs.'],
        ['Bild, skriven text och tal stöder varandra. Den personliga kommunikationstavlan kan också skrivas ut.'],
        ['Egna meningar, personliga foton och en individuellt anpassningsbar ordning på rutorna. Förslag på fraser hjälper till att sätta ihop den personliga kommunikationstavlan.'],
      ],
      austausch: ['Arbetar du med vuxna med afasi?', 'Vi tar gärna emot dina erfarenheter, förslag och synpunkter om Tap for Words som kommunikationsstöd i vardagen.'],
    },
  },
  es: {
    ueber: {
      einleitung: 'Tap for Words es una aplicación gratuita de comunicación aumentativa y alternativa (CAA). Ayuda a los adultos con afasia a hacerse entender en el día a día. En casa, en el médico y fuera.',
      machenTitel: '¿Qué puedo hacer con ella?',
      eintraege: [
        ['Hacer que se lean frases', 'Toque una imagen. La frase se muestra y se lee en voz alta.'],
        ['Escribir mis mensajes', 'Escribir textos propios, mostrarlos en grande, hacer que se lean en voz alta o compartirlos.'],
        ['Encontrar palabras que faltan', 'Describir lo que se quiere decir. {anbieter} propone palabras.'],
        ['Mostrar mi tarjeta de afasia', 'Explicar a los demás qué me ayuda al conversar.'],
        ['Adaptar la aplicación', 'Añadir frases y fotos propias. Ordenar y agrandar las casillas de forma individual e imprimir el tablero de comunicación personal.'],
      ],
      brauchen: ['¿Qué necesito?', 'Un móvil, una tableta o un ordenador. Sin registro y sin instalación.'],
      sprachenOffline: 'Hay 9 idiomas. Tras la primera visita también funciona sin Internet.',
      daten: ['¿Qué pasa con mis datos?', 'Sus frases, fotos y su tarjeta de afasia permanecen en su dispositivo. Solo salen de él cuando usted comparte, guarda una copia o imprime algo por su cuenta.'],
      datenWort: 'La búsqueda de palabras necesita Internet. Su descripción se envía a {anbieter} ({betreiber}).',
      therapie: ['¿Es Tap for Words una terapia?', 'No. Tap for Words ayuda en las conversaciones diarias. No es terapia ni diagnóstico.'],
      hinter: ['Quién está detrás de Tap for Words', 'Marc Schraepler von Gerlach, arquitecto digital afincado en Austria y superviviente de una hemorragia cerebral, creó Tap for Words.', 'Su propia experiencia le llevó a desarrollar una ayuda de comunicación sencilla y accesible para personas con afasia. Tap for Words es un proyecto independiente y sin fines comerciales.'],
      ausprobieren: 'Probar Tap for Words',
      forschungLink: 'Investigación y bases científicas',
      quellcode: 'Ver el código fuente',
    },
    forschung: {
      ueberschrift: 'Investigación y diseño',
      einleitung: 'Tap for Words es una aplicación de comunicación aumentativa y alternativa (CAA) diseñada para adultos con afasia. Su diseño se basa en la investigación sobre la afasia, la CAA y la accesibilidad digital.',
      quellen: 'Fuentes',
      kurz: [
        ['Pocas casillas grandes con imágenes en cada vista. El número y el tamaño de las casillas se pueden ajustar de forma individual. Las demás frases se alcanzan pasando página.'],
        ['Botones grandes y navegación sencilla. No hace falta deslizar.'],
        ['Imágenes, texto escrito y voz se complementan. El tablero de comunicación personal también se puede imprimir.'],
        ['Frases propias, fotos personales y un orden de las casillas ajustable de forma individual. Las sugerencias de frases ayudan a componer el tablero de comunicación personal.'],
      ],
      austausch: ['¿Trabaja con adultos con afasia?', 'Agradecemos sus experiencias, sugerencias y comentarios sobre Tap for Words como ayuda para comunicarse en el día a día.'],
    },
  },
  pt: {
    ueber: {
      einleitung: 'O Tap for Words é um aplicativo gratuito de comunicação aumentativa e alternativa (CAA). Ele ajuda adultos com afasia a se fazerem entender no dia a dia. Em casa, no médico e na rua.',
      machenTitel: 'O que posso fazer com ele?',
      eintraege: [
        ['Fazer frases serem lidas', 'Toque em uma imagem. A frase aparece e é lida em voz alta.'],
        ['Escrever minhas mensagens', 'Escrever textos próprios, mostrá-los em tamanho grande, ouvi-los em voz alta ou compartilhá-los.'],
        ['Encontrar palavras que faltam', 'Descrever o que se quer dizer. O {anbieter} sugere palavras.'],
        ['Mostrar meu cartão de afasia', 'Explicar aos outros o que me ajuda na conversa.'],
        ['Adaptar o aplicativo', 'Adicionar frases e fotos próprias. Organizar e ampliar os blocos individualmente e imprimir a prancha de comunicação pessoal.'],
      ],
      brauchen: ['Do que preciso?', 'De um celular, tablet ou computador. Sem cadastro e sem instalação.'],
      sprachenOffline: 'Há 9 idiomas. Depois da primeira visita, funciona também sem internet.',
      daten: ['O que acontece com meus dados?', 'Suas frases, fotos e seu cartão de afasia ficam no seu dispositivo. Eles só saem dele quando você compartilha, faz uma cópia de segurança ou imprime algo por conta própria.'],
      datenWort: 'A busca de palavras precisa de internet. Sua descrição é enviada ao {anbieter} ({betreiber}).',
      therapie: ['O Tap for Words é uma terapia?', 'Não. O Tap for Words ajuda nas conversas do dia a dia. Não é terapia nem diagnóstico.'],
      hinter: ['Quem está por trás do Tap for Words', 'O Tap for Words foi criado por Marc Schraepler von Gerlach, arquiteto digital que vive na Áustria e sobreviveu a uma hemorragia cerebral.', 'A sua própria experiência levou-o a desenvolver uma ajuda à comunicação simples e acessível para pessoas com afasia. O Tap for Words é um projeto independente e não comercial.'],
      ausprobieren: 'Experimentar o Tap for Words',
      forschungLink: 'Pesquisa e bases científicas',
      quellcode: 'Ver o código-fonte',
    },
    forschung: {
      ueberschrift: 'Pesquisa e design',
      einleitung: 'O Tap for Words é um aplicativo de comunicação aumentativa e alternativa (CAA) criado para adultos com afasia. Seu design se baseia em pesquisas sobre afasia, CAA e acessibilidade digital.',
      quellen: 'Fontes',
      kurz: [
        ['Poucos blocos grandes com imagens em cada tela. O número e o tamanho dos blocos podem ser ajustados individualmente. Outras frases aparecem ao virar a página.'],
        ['Botões grandes e navegação simples. Nenhum gesto de deslizar é necessário.'],
        ['Imagens, texto escrito e voz se complementam. A prancha de comunicação pessoal também pode ser impressa.'],
        ['Frases próprias, fotos pessoais e uma ordem dos blocos ajustável individualmente. As sugestões de frases ajudam a montar a prancha de comunicação pessoal.'],
      ],
      austausch: ['Você trabalha com adultos com afasia?', 'Agradecemos suas experiências, sugestões e comentários sobre o Tap for Words como recurso de comunicação no dia a dia.'],
    },
  },
  nl: {
    ueber: {
      einleitung: 'Tap for Words is een gratis app voor ondersteunde communicatie (OC). De app helpt volwassenen met afasie zich in het dagelijks leven verstaanbaar te maken. Thuis, bij de dokter en onderweg.',
      machenTitel: 'Wat kan ik ermee doen?',
      eintraege: [
        ['Zinnen laten voorlezen', 'Tik op een afbeelding. De zin wordt getoond en voorgelezen.'],
        ['Eigen berichten schrijven', 'Eigen teksten schrijven, groot tonen, laten voorlezen of delen.'],
        ['Ontbrekende woorden vinden', 'Beschrijven wat u bedoelt. {anbieter} stelt woorden voor.'],
        ['Mijn afasiekaart laten zien', 'Anderen uitleggen wat mij in een gesprek helpt.'],
        ['De app aanpassen', 'Eigen zinnen en foto’s toevoegen. Tegels individueel ordenen en vergroten en het persoonlijke communicatiebord printen.'],
      ],
      brauchen: ['Wat heb ik nodig?', 'Een telefoon, tablet of computer. Geen registratie en geen installatie.'],
      sprachenOffline: 'Er zijn 9 talen. Na het eerste bezoek werkt de app ook zonder internet.',
      daten: ['Wat gebeurt er met mijn gegevens?', 'Uw eigen zinnen, foto’s en uw afasiekaart blijven op uw apparaat. Ze verlaten het alleen als u zelf iets deelt, een back-up maakt of print.'],
      datenWort: 'Een woord zoeken vraagt internet. Uw beschrijving wordt naar {anbieter} ({betreiber}) gestuurd.',
      therapie: ['Is Tap for Words een therapie?', 'Nee. Tap for Words helpt bij alledaagse gesprekken. Het is geen therapie en geen diagnostiek.'],
      hinter: ['Wie er achter Tap for Words zit', 'Tap for Words is gemaakt door Marc Schraepler von Gerlach, digital architect in Oostenrijk, die zelf een hersenbloeding heeft gehad.', 'Door zijn eigen ervaring ontwikkelde hij een eenvoudig, toegankelijk communicatiehulpmiddel voor mensen met afasie. Tap for Words is een onafhankelijk, niet-commercieel project.'],
      ausprobieren: 'Tap for Words uitproberen',
      forschungLink: 'Onderzoek en wetenschappelijke grondslagen',
      quellcode: 'Broncode bekijken',
    },
    forschung: {
      ueberschrift: 'Onderzoek en ontwerp',
      einleitung: 'Tap for Words is een app voor ondersteunde communicatie (OC), ontworpen voor volwassenen met afasie. Het ontwerp sluit aan bij onderzoek naar afasie, OC en digitale toegankelijkheid.',
      quellen: 'Bronnen',
      kurz: [
        ['Een paar grote tegels met afbeeldingen per scherm. Het aantal en de grootte van de tegels stelt u individueel in. Meer zinnen bereikt u door te bladeren.'],
        ['Grote knoppen en eenvoudige navigatie. Geen veeggebaar nodig.'],
        ['Beeld, geschreven tekst en spraak vullen elkaar aan. Het persoonlijke communicatiebord kan ook worden geprint.'],
        ['Eigen zinnen, persoonlijke foto’s en een individueel aanpasbare volgorde van de tegels. Voorbeeldzinnen helpen bij het samenstellen van het persoonlijke communicatiebord.'],
      ],
      austausch: ['Werkt u met volwassenen met afasie?', 'Wij horen graag uw ervaringen, suggesties en reacties over Tap for Words als communicatiehulp in het dagelijks leven.'],
    },
  },
  pl: {
    ueber: {
      einleitung: 'Tap for Words to bezpłatna aplikacja do komunikacji wspomagającej i alternatywnej (AAC). Pomaga dorosłym z afazją porozumiewać się na co dzień. W domu, u lekarza i poza domem.',
      machenTitel: 'Co mogę z tym zrobić?',
      eintraege: [
        ['Odczytywać zdania', 'Dotknij obrazka. Zdanie zostanie pokazane i odczytane.'],
        ['Pisać własne wiadomości', 'Pisać własne teksty, pokazywać je w dużym rozmiarze, odsłuchiwać lub udostępniać.'],
        ['Znajdować brakujące słowa', 'Opisać, co ma się na myśli. {anbieter} proponuje słowa.'],
        ['Pokazać moją kartę afazji', 'Wyjaśnić innym, co pomaga mi w rozmowie.'],
        ['Dopasować aplikację', 'Dodać własne zdania i zdjęcia. Indywidualnie układać i powiększać kafelki oraz wydrukować osobistą tablicę komunikacyjną.'],
      ],
      brauchen: ['Czego potrzebuję?', 'Telefonu, tabletu lub komputera. Bez rejestracji i bez instalacji.'],
      sprachenOffline: 'Dostępnych jest 9 języków. Po pierwszym otwarciu działa też bez internetu.',
      daten: ['Co dzieje się z moimi danymi?', 'Twoje zdania, zdjęcia i karta afazji zostają na urządzeniu. Opuszczają je tylko wtedy, gdy coś udostępnisz, zapiszesz w kopii zapasowej lub wydrukujesz.'],
      datenWort: 'Szukanie słowa wymaga internetu. Twój opis jest wysyłany do {anbieter} ({betreiber}).',
      therapie: ['Czy Tap for Words to terapia?', 'Nie. Tap for Words pomaga w codziennych rozmowach. To nie terapia ani diagnostyka.'],
      hinter: ['Kto stoi za Tap for Words', 'Autorem Tap for Words jest Marc Schraepler von Gerlach, architekt cyfrowy mieszkający w Austrii, który sam przeszedł krwotok mózgowy.', 'Własne doświadczenie skłoniło go do stworzenia prostej i dostępnej pomocy w komunikacji dla osób z afazją. Tap for Words to niezależny, niekomercyjny projekt.'],
      ausprobieren: 'Wypróbuj Tap for Words',
      forschungLink: 'Badania i podstawy naukowe',
      quellcode: 'Zobacz kod źródłowy',
    },
    forschung: {
      ueberschrift: 'Badania i projekt',
      einleitung: 'Tap for Words to aplikacja do komunikacji wspomagającej i alternatywnej (AAC) dla dorosłych z afazją. Jej projekt opiera się na badaniach nad afazją, AAC i dostępnością cyfrową.',
      quellen: 'Źródła',
      kurz: [
        ['Kilka dużych kafelków z obrazkami na ekranie. Liczbę i rozmiar kafelków można ustawić indywidualnie. Kolejne zdania są na następnych stronach.'],
        ['Duże przyciski i prosta nawigacja. Nie trzeba przesuwać palcem.'],
        ['Obraz, tekst pisany i mowa się uzupełniają. Osobistą tablicę komunikacyjną można też wydrukować.'],
        ['Własne zdania, osobiste zdjęcia i indywidualnie ustawiana kolejność kafelków. Propozycje zdań pomagają zestawić osobistą tablicę komunikacyjną.'],
      ],
      austausch: ['Pracujesz z dorosłymi z afazją?', 'Chętnie poznamy Twoje doświadczenia, pomysły i opinie o Tap for Words jako pomocy w codziennej komunikacji.'],
    },
  },
};

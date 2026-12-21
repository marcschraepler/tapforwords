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
    /** Sätze, Schreiben, Zeichnen, Wort finden, Aphasiekarte, Anpassen. */
    eintraege: [Eintrag, Eintrag, Eintrag, Eintrag, Eintrag, Eintrag];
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
      einleitung: 'Tap for Words ist eine kostenlose und werbefreie Kommunikationshilfe für Erwachsene mit Aphasie. Die App hilft bei Gesprächen im Alltag. Fachlich heißt das Unterstützte Kommunikation (UK, international AAC).',
      machenTitel: 'Was kann ich damit machen?',
      eintraege: [
        ['Sätze vorlesen lassen', 'Tippen Sie auf ein Bild. Die App zeigt den Satz und liest ihn vor.'],
        ['Eigene Texte schreiben', 'Schreiben Sie, was Sie sagen möchten. Zeigen Sie den Text groß oder lassen Sie ihn vorlesen.'],
        ['Zeichnen und von Hand schreiben', 'Zeichnen Sie mit dem Finger Bilder, Zahlen oder Wörter. Sie können die Zeichnung direkt jemandem zeigen.'],
        ['Fehlende Wörter finden', 'Beschreiben Sie, was Sie meinen. Dann öffnet sich {anbieter}. Das Programm nutzt künstliche Intelligenz (KI) und schlägt Wörter vor.'],
        ['Die Aphasiekarte zeigen', 'Die Karte erklärt anderen, was Ihnen im Gespräch hilft.'],
        ['Die App anpassen', 'Fügen Sie eigene Sätze und Fotos hinzu. Ändern Sie Größe und Reihenfolge der Kacheln. Sie können Ihre Kommunikationstafel auch drucken.'],
      ],
      brauchen: ['Was brauche ich dafür?', 'Ein Handy, ein Tablet oder einen Computer. Sie müssen sich nicht anmelden und nichts installieren.'],
      sprachenOffline: 'Es gibt 9 Sprachen. Öffnen Sie die App zuerst einmal mit Internet. Danach geht vieles auch ohne. Prüfen Sie vorher, ob das Vorlesen ohne Internet funktioniert.',
      daten: ['Was passiert mit meinen Daten?', 'Ihre Sätze, Fotos, Zeichnungen und Ihre Aphasiekarte sind auf Ihrem Gerät gespeichert. Sie verlassen es, wenn Sie etwas teilen, sichern oder drucken. Zeichnungen sind nicht Teil der Datensicherung. Die Website zählt anonym, welche Funktionen genutzt werden. Ihre Texte werden dabei nicht erfasst.'],
      datenWort: '„Wort finden“ braucht Internet. Ihre Beschreibung geht an {anbieter} von {betreiber}. Geben Sie dort keine persönlichen Daten ein.',
      therapie: ['Ist Tap for Words eine Therapie?', 'Nein. Tap for Words hilft bei Gesprächen. Die App ersetzt keine Therapie und stellt keine Diagnose.'],
      hinter: ['Wie Tap for Words entstanden ist', 'Marc Schraepler von Gerlach hat Tap for Words entwickelt. Er lebt in Österreich und plant als Digital Architect digitale Lösungen. Er hatte selbst eine Hirnblutung.', 'Aus dieser Erfahrung entstand die Idee für eine einfache, frei zugängliche Kommunikationshilfe für Menschen mit Aphasie. Tap for Words ist ein unabhängiges, nicht kommerzielles Projekt.'],
      ausprobieren: 'Tap for Words ausprobieren',
      forschungLink: 'Forschung und wissenschaftliche Grundlagen',
      quellcode: 'Quellcode ansehen',
    },
    forschung: {
      ueberschrift: 'Forschung und Gestaltung',
      einleitung: 'Tap for Words ist eine App zur Unterstützten Kommunikation (UK, international AAC) für Erwachsene mit Aphasie. Die Gestaltung orientiert sich an Forschung zu Aphasie, Unterstützter Kommunikation und digitaler Barrierefreiheit.',
      quellen: 'Quellen',
      kurz: [
        ['Wenige große Bildkacheln pro Ansicht. Die Anzahl und Größe der Kacheln lassen sich individuell einstellen. Weitere Sätze sind durch Blättern erreichbar.'],
        ['Große Schaltflächen und eine einfache Navigation. Keine Wischgeste erforderlich.'],
        ['Bilder, geschriebene Texte, Sprachausgabe und Zeichnen ergänzen sich. Die persönliche Kommunikationstafel lässt sich auch ausdrucken.'],
        ['Eigene Sätze, persönliche Fotos und eine individuell anpassbare Kachelreihenfolge. Satzvorschläge helfen dabei, die persönliche Kommunikationstafel zusammenzustellen.'],
      ],
      austausch: ['Arbeiten Sie mit Erwachsenen mit Aphasie?', 'Wir freuen uns über Ihre Erfahrungen, Anregungen und Rückmeldungen zu Tap for Words als Kommunikationshilfe im Alltag.'],
    },
  },
  en: {
    ueber: {
      einleitung: 'Tap for Words is a free, ad-free communication aid for adults with aphasia. It helps with everyday conversations. Professionals call this augmentative and alternative communication (AAC).',
      machenTitel: 'What can I do with it?',
      eintraege: [
        ['Hear phrases read aloud', 'Tap a picture. The app shows the phrase and reads it aloud.'],
        ['Write your own text', 'Write what you want to say. Show it in large letters or have it read aloud.'],
        ['Draw or write by hand', 'Use your finger to draw pictures, numbers or words. Show your drawing directly to someone.'],
        ['Find missing words', 'Describe what you mean. {anbieter} then opens. This artificial intelligence (AI) tool suggests words.'],
        ['Show your aphasia card', 'The card tells others what helps you in a conversation.'],
        ['Make the app your own', 'Add your own phrases and photos. Change the size and order of the tiles. You can also print your communication board.'],
      ],
      brauchen: ['What do I need?', 'A phone, tablet or computer. No sign-up and nothing to install.'],
      sprachenOffline: 'There are 9 languages. Open the app once while you are online. After that, much of it works without the internet. Check beforehand that reading aloud works offline.',
      daten: ['What happens to my data?', 'Your phrases, photos, drawings and aphasia card are stored on your device. They leave it when you share, back up or print something. Drawings are not part of backups. The website counts anonymously which features are used. It does not record your texts.'],
      datenWort: '“Find a word” needs the internet. Your description goes to {anbieter} by {betreiber}. Do not enter personal details there.',
      therapie: ['Is Tap for Words a therapy?', 'No. Tap for Words helps you in conversations. It does not replace therapy and does not diagnose anything.'],
      hinter: ['The story behind Tap for Words', 'Tap for Words was created by Marc Schraepler von Gerlach. He lives in Austria and works as a digital architect, designing digital solutions. He has had a brain hemorrhage himself.', 'That experience led to the idea of a simple, freely available communication aid for people with aphasia. Tap for Words is an independent, non-commercial project.'],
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
        ['Pictures, written text, speech output and drawing complement each other. The personal communication board can also be printed.'],
        ['Own phrases, personal photos and an individually adjustable tile order. Phrase suggestions help to put together the personal communication board.'],
      ],
      austausch: ['Do you work with adults with aphasia?', 'We welcome your experiences, suggestions and feedback on Tap for Words as an everyday communication aid.'],
    },
  },
  fr: {
    ueber: {
      einleitung: 'Tap for Words est une aide à la communication gratuite et sans publicité, pour les adultes avec aphasie. L’application aide à converser au quotidien. On parle de communication alternative et améliorée (CAA).',
      machenTitel: 'Que puis-je faire avec l’application ?',
      eintraege: [
        ['Écouter des phrases', 'Touchez une image. L’application affiche la phrase et la lit à voix haute.'],
        ['Écrire votre texte', 'Écrivez ce que vous voulez dire. Affichez le texte en grand ou faites-le lire à voix haute.'],
        ['Dessiner et écrire à la main', 'Dessinez avec le doigt des images, des chiffres ou des mots. Vous pouvez montrer le dessin directement à quelqu’un.'],
        ['Trouver les mots qui manquent', 'Décrivez ce que vous voulez dire. {anbieter} s’ouvre alors. Cette intelligence artificielle (IA) propose des mots.'],
        ['Montrer votre carte d’aphasie', 'La carte explique aux autres ce qui vous aide dans la conversation.'],
        ['Adapter l’application', 'Ajoutez vos phrases et vos photos. Changez la taille et l’ordre des cases. Vous pouvez aussi imprimer votre tableau de communication.'],
      ],
      brauchen: ['De quoi ai-je besoin ?', 'D’un téléphone, d’une tablette ou d’un ordinateur. Sans inscription et sans rien installer.'],
      sprachenOffline: 'Il y a 9 langues. Ouvrez d’abord l’application avec Internet. Ensuite, beaucoup de choses fonctionnent sans connexion. Vérifiez avant que la lecture à voix haute marche sans Internet.',
      daten: ['Que deviennent mes données ?', 'Vos phrases, vos photos, vos dessins et votre carte d’aphasie sont enregistrés sur votre appareil. Elles le quittent si vous partagez, sauvegardez ou imprimez quelque chose. Les dessins ne font pas partie de la sauvegarde. Le site compte de façon anonyme les fonctions utilisées. Vos textes ne sont pas comptés.'],
      datenWort: '« Trouver un mot » a besoin d’Internet. Votre description est envoyée à {anbieter}, de {betreiber}. N’y saisissez pas de données personnelles.',
      therapie: ['Tap for Words est-il une thérapie ?', 'Non. Tap for Words aide à converser. L’application ne remplace pas une thérapie et ne pose aucun diagnostic.'],
      hinter: ['L’histoire de Tap for Words', 'Marc Schraepler von Gerlach a créé Tap for Words. Il vit en Autriche. Architecte numérique, il conçoit des solutions numériques. Il a lui-même eu une hémorragie cérébrale.', 'De cette expérience est née l’idée d’une aide à la communication simple et librement accessible pour les personnes avec aphasie. Tap for Words est un projet indépendant et non commercial.'],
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
        ['Images, texte écrit, voix et dessin se complètent. Le tableau de communication personnel peut aussi être imprimé.'],
        ['Vos propres phrases, vos photos personnelles et un ordre des cases réglable individuellement. Les suggestions de phrases aident à composer le tableau de communication personnel.'],
      ],
      austausch: ['Travaillez-vous avec des adultes aphasiques ?', 'Vos expériences, idées et avis sur Tap for Words comme aide à la communication au quotidien sont les bienvenus.'],
    },
  },
  it: {
    ueber: {
      einleitung: 'Tap for Words è un aiuto per comunicare, gratuito e senza pubblicità, per adulti con afasia. L’app aiuta nelle conversazioni di tutti i giorni. Si chiama Comunicazione Aumentativa Alternativa (CAA).',
      machenTitel: 'Che cosa posso fare con l’app?',
      eintraege: [
        ['Ascoltare delle frasi', 'Tocchi un’immagine. L’app mostra la frase e la legge ad alta voce.'],
        ['Scrivere un testo proprio', 'Scriva quello che vuole dire. Mostri il testo in grande o lo faccia leggere ad alta voce.'],
        ['Disegnare e scrivere a mano', 'Disegni con il dito immagini, numeri o parole. Può mostrare subito il disegno a qualcuno.'],
        ['Trovare le parole che mancano', 'Descriva quello che intende. Si apre {anbieter}. Questa intelligenza artificiale (IA) propone delle parole.'],
        ['Mostrare la scheda afasia', 'La scheda spiega agli altri che cosa La aiuta nella conversazione.'],
        ['Personalizzare l’app', 'Aggiunga le Sue frasi e foto. Cambi la dimensione e l’ordine delle caselle. Può anche stampare la Sua tavola di comunicazione.'],
      ],
      brauchen: ['Che cosa mi serve?', 'Un telefono, un tablet o un computer. Non serve registrarsi né installare niente.'],
      sprachenOffline: 'Ci sono 9 lingue. Apra prima l’app una volta con Internet. Poi molte cose funzionano anche senza. Controlli prima che la lettura ad alta voce funzioni senza Internet.',
      daten: ['Che cosa succede ai miei dati?', 'Le Sue frasi, le foto, i disegni e la scheda afasia sono salvati sul Suo dispositivo. Lo lasciano quando condivide, salva una copia o stampa qualcosa. I disegni non fanno parte della copia di sicurezza. Il sito conta in forma anonima quali funzioni vengono usate. I Suoi testi non vengono registrati.'],
      datenWort: '«Trovare una parola» richiede Internet. La Sua descrizione viene inviata a {anbieter} di {betreiber}. Non inserisca dati personali.',
      therapie: ['Tap for Words è una terapia?', 'No. Tap for Words aiuta a conversare. Non sostituisce una terapia e non fa diagnosi.'],
      hinter: ['Come è nato Tap for Words', 'Marc Schraepler von Gerlach ha creato Tap for Words. Vive in Austria ed è un architetto digitale: progetta soluzioni digitali. Ha avuto lui stesso un’emorragia cerebrale.', 'Da questa esperienza è nata l’idea di un aiuto per comunicare semplice e liberamente accessibile, per persone con afasia. Tap for Words è un progetto indipendente e non commerciale.'],
      ausprobieren: 'Prova Tap for Words',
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
        ['Immagini, testo scritto, voce e disegno si completano. La tavola di comunicazione personale si può anche stampare.'],
        ['Frasi proprie, foto personali e un ordine delle caselle regolabile individualmente. I suggerimenti di frasi aiutano a comporre la tavola di comunicazione personale.'],
      ],
      austausch: ['Lavora con adulti con afasia?', 'Accogliamo volentieri esperienze, suggerimenti e commenti su Tap for Words come ausilio per la comunicazione di tutti i giorni.'],
    },
  },
  sv: {
    ueber: {
      einleitung: 'Tap for Words är ett gratis och reklamfritt kommunikationsstöd för vuxna med afasi. Appen hjälper till i vardagens samtal. Det kallas alternativ och kompletterande kommunikation (AKK).',
      machenTitel: 'Vad kan jag göra med appen?',
      eintraege: [
        ['Få meningar upplästa', 'Tryck på en bild. Appen visar meningen och läser upp den.'],
        ['Skriva en egen text', 'Skriv det du vill säga. Visa texten stort eller få den uppläst.'],
        ['Rita och skriva för hand', 'Rita bilder, siffror eller ord med fingret. Du kan visa teckningen direkt för någon.'],
        ['Hitta ord som saknas', 'Beskriv vad du menar. Då öppnas {anbieter}. Det är en artificiell intelligens (AI) som föreslår ord.'],
        ['Visa ditt afasikort', 'Kortet förklarar för andra vad som hjälper dig i ett samtal.'],
        ['Anpassa appen', 'Lägg till egna meningar och foton. Ändra rutornas storlek och ordning. Du kan också skriva ut din kommunikationstavla.'],
      ],
      brauchen: ['Vad behöver jag?', 'En mobil, surfplatta eller dator. Du behöver inte skapa konto eller installera något.'],
      sprachenOffline: 'Det finns 9 språk. Öppna appen en gång med internet först. Sedan fungerar mycket även utan. Kontrollera i förväg att uppläsningen fungerar utan internet.',
      daten: ['Vad händer med mina uppgifter?', 'Dina meningar, foton, teckningar och ditt afasikort sparas på din enhet. De lämnar den när du delar, säkerhetskopierar eller skriver ut något. Teckningar ingår inte i säkerhetskopian. Webbplatsen räknar anonymt vilka funktioner som används. Dina texter registreras inte.'],
      datenWort: '”Hitta ett ord” kräver internet. Din beskrivning skickas till {anbieter} från {betreiber}. Skriv inga personuppgifter där.',
      therapie: ['Är Tap for Words en behandling?', 'Nej. Tap for Words är ett stöd i samtal. Appen ersätter inte behandling och ställer ingen diagnos.'],
      hinter: ['Så kom Tap for Words till', 'Marc Schraepler von Gerlach har skapat Tap for Words. Han bor i Österrike och är digital arkitekt och utformar digitala lösningar. Han har själv haft en hjärnblödning.', 'Ur den erfarenheten växte idén om ett enkelt och fritt tillgängligt kommunikationsstöd för personer med afasi. Tap for Words är ett oberoende, icke-kommersiellt projekt.'],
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
        ['Bild, skriven text, tal och teckning stöder varandra. Den personliga kommunikationstavlan kan också skrivas ut.'],
        ['Egna meningar, personliga foton och en individuellt anpassningsbar ordning på rutorna. Förslag på fraser hjälper till att sätta ihop den personliga kommunikationstavlan.'],
      ],
      austausch: ['Arbetar du med vuxna med afasi?', 'Vi tar gärna emot dina erfarenheter, förslag och synpunkter om Tap for Words som kommunikationsstöd i vardagen.'],
    },
  },
  es: {
    ueber: {
      einleitung: 'Tap for Words es una ayuda para comunicarse, gratuita y sin publicidad, para adultos con afasia. La aplicación ayuda en las conversaciones del día a día. Esto se llama comunicación aumentativa y alternativa (CAA).',
      machenTitel: '¿Qué puedo hacer con ella?',
      eintraege: [
        ['Escuchar frases', 'Toque una imagen. La aplicación muestra la frase y la lee en voz alta.'],
        ['Escribir su propio texto', 'Escriba lo que quiere decir. Muestre el texto en grande o haga que se lea en voz alta.'],
        ['Dibujar y escribir a mano', 'Dibuje con el dedo imágenes, números o palabras. Puede enseñar el dibujo directamente a alguien.'],
        ['Encontrar palabras que faltan', 'Describa lo que quiere decir. Entonces se abre {anbieter}. Esta inteligencia artificial (IA) propone palabras.'],
        ['Mostrar su tarjeta de afasia', 'La tarjeta explica a los demás qué le ayuda al conversar.'],
        ['Adaptar la aplicación', 'Añada sus frases y fotos. Cambie el tamaño y el orden de las casillas. También puede imprimir su tablero de comunicación.'],
      ],
      brauchen: ['¿Qué necesito?', 'Un teléfono, una tableta o un ordenador. No hay que registrarse ni instalar nada.'],
      sprachenOffline: 'Hay 9 idiomas. Abra la aplicación primero una vez con Internet. Después, muchas cosas funcionan sin conexión. Compruebe antes que la lectura en voz alta funciona sin Internet.',
      daten: ['¿Qué pasa con mis datos?', 'Sus frases, sus fotos, sus dibujos y su tarjeta de afasia se guardan en su dispositivo. Salen de él cuando usted comparte, guarda una copia o imprime algo. Los dibujos no forman parte de la copia de seguridad. El sitio web cuenta de forma anónima qué funciones se usan. No registra sus textos.'],
      datenWort: '«Encontrar una palabra» necesita Internet. Su descripción se envía a {anbieter}, de {betreiber}. No escriba allí datos personales.',
      therapie: ['¿Es Tap for Words una terapia?', 'No. Tap for Words ayuda a conversar. No sustituye una terapia ni hace diagnósticos.'],
      hinter: ['Cómo nació Tap for Words', 'Marc Schraepler von Gerlach creó Tap for Words. Vive en Austria y es arquitecto digital: diseña soluciones digitales. Él mismo tuvo una hemorragia cerebral.', 'De esa experiencia surgió la idea de una ayuda para comunicarse sencilla y de libre acceso para personas con afasia. Tap for Words es un proyecto independiente y sin fines comerciales.'],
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
        ['Imágenes, texto escrito, voz y dibujo se complementan. El tablero de comunicación personal también se puede imprimir.'],
        ['Frases propias, fotos personales y un orden de las casillas ajustable de forma individual. Las sugerencias de frases ayudan a componer el tablero de comunicación personal.'],
      ],
      austausch: ['¿Trabaja con adultos con afasia?', 'Agradecemos sus experiencias, sugerencias y comentarios sobre Tap for Words como ayuda para comunicarse en el día a día.'],
    },
  },
  pt: {
    ueber: {
      einleitung: 'O Tap for Words é um recurso de comunicação gratuito e sem anúncios para adultos com afasia. O aplicativo ajuda nas conversas do dia a dia. Isso se chama comunicação aumentativa e alternativa (CAA).',
      machenTitel: 'O que posso fazer com ele?',
      eintraege: [
        ['Ouvir frases', 'Toque em uma imagem. O aplicativo mostra a frase e a lê em voz alta.'],
        ['Escrever seu próprio texto', 'Escreva o que você quer dizer. Mostre o texto em letras grandes ou ouça a leitura em voz alta.'],
        ['Desenhar e escrever à mão', 'Desenhe com o dedo figuras, números ou palavras. Você pode mostrar o desenho direto a alguém.'],
        ['Encontrar palavras que faltam', 'Descreva o que você quer dizer. O {anbieter} será aberto. Essa inteligência artificial (IA) sugere palavras.'],
        ['Mostrar seu cartão de afasia', 'O cartão explica aos outros o que ajuda você na conversa.'],
        ['Adaptar o aplicativo', 'Adicione suas frases e fotos. Mude o tamanho e a ordem dos blocos. Você também pode imprimir sua prancha de comunicação.'],
      ],
      brauchen: ['Do que preciso?', 'De um celular, tablet ou computador. Não precisa fazer cadastro nem instalar nada.'],
      sprachenOffline: 'Há 9 idiomas. Primeiro, abra o aplicativo uma vez com internet. Depois, muita coisa funciona sem ela. Verifique antes se a leitura em voz alta funciona sem internet.',
      daten: ['O que acontece com meus dados?', 'Suas frases, fotos, desenhos e seu cartão de afasia ficam salvos no seu dispositivo. Eles saem dele quando você compartilha, faz uma cópia de segurança ou imprime algo. Os desenhos não fazem parte da cópia de segurança. O site conta, de forma anônima, quais funções são usadas. Seus textos não são registrados.'],
      datenWort: '“Encontrar uma palavra” precisa de internet. Sua descrição é enviada ao {anbieter}, da {betreiber}. Não digite dados pessoais lá.',
      therapie: ['O Tap for Words é uma terapia?', 'Não. O Tap for Words ajuda a conversar. Ele não substitui uma terapia nem faz diagnóstico.'],
      hinter: ['Como surgiu o Tap for Words', 'Marc Schraepler von Gerlach criou o Tap for Words. Ele mora na Áustria e é arquiteto digital: projeta soluções digitais. Ele próprio teve uma hemorragia cerebral.', 'Dessa experiência surgiu a ideia de um recurso de comunicação simples e de livre acesso para pessoas com afasia. O Tap for Words é um projeto independente e não comercial.'],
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
        ['Imagens, texto escrito, voz e desenho se complementam. A prancha de comunicação pessoal também pode ser impressa.'],
        ['Frases próprias, fotos pessoais e uma ordem dos blocos ajustável individualmente. As sugestões de frases ajudam a montar a prancha de comunicação pessoal.'],
      ],
      austausch: ['Você trabalha com adultos com afasia?', 'Agradecemos suas experiências, sugestões e comentários sobre o Tap for Words como recurso de comunicação no dia a dia.'],
    },
  },
  nl: {
    ueber: {
      einleitung: 'Tap for Words is een gratis communicatiehulp zonder reclame, voor volwassenen met afasie. De app helpt bij gesprekken in het dagelijks leven. Dit heet ondersteunde communicatie (OC).',
      machenTitel: 'Wat kan ik ermee doen?',
      eintraege: [
        ['Zinnen laten voorlezen', 'Tik op een afbeelding. De app toont de zin en leest hem voor.'],
        ['Zelf een tekst schrijven', 'Schrijf wat u wilt zeggen. Toon de tekst groot of laat hem voorlezen.'],
        ['Tekenen en met de hand schrijven', 'Teken met uw vinger plaatjes, cijfers of woorden. U kunt de tekening meteen aan iemand laten zien.'],
        ['Woorden vinden die u zoekt', 'Beschrijf wat u bedoelt. Dan gaat {anbieter} open. Deze kunstmatige intelligentie (AI) stelt woorden voor.'],
        ['Uw afasiekaart laten zien', 'De kaart legt anderen uit wat u helpt in een gesprek.'],
        ['De app aanpassen', 'Voeg eigen zinnen en foto’s toe. Verander de grootte en volgorde van de tegels. U kunt uw communicatiebord ook printen.'],
      ],
      brauchen: ['Wat heb ik nodig?', 'Een telefoon, tablet of computer. U hoeft zich niet aan te melden en niets te installeren.'],
      sprachenOffline: 'Er zijn 9 talen. Open de app eerst een keer met internet. Daarna werkt veel ook zonder. Controleer vooraf of voorlezen zonder internet werkt.',
      daten: ['Wat gebeurt er met mijn gegevens?', 'Uw zinnen, foto’s, tekeningen en afasiekaart staan op uw apparaat. Ze verlaten uw apparaat als u iets deelt, een back-up maakt of print. Tekeningen zitten niet in de back-up. De website telt anoniem welke functies worden gebruikt. Uw teksten tellen niet mee.'],
      datenWort: 'Voor ‘Woord zoeken’ is internet nodig. Uw beschrijving gaat naar {anbieter} van {betreiber}. Vul daar geen persoonlijke gegevens in.',
      therapie: ['Is Tap for Words een therapie?', 'Nee. Tap for Words helpt bij gesprekken. De app vervangt geen therapie en stelt geen diagnose.'],
      hinter: ['Hoe Tap for Words is ontstaan', 'Marc Schraepler von Gerlach heeft Tap for Words gemaakt. Hij woont in Oostenrijk en is digitaal architect: hij ontwerpt digitale oplossingen. Hij heeft zelf een hersenbloeding gehad.', 'Uit die ervaring ontstond het idee voor een eenvoudige, vrij toegankelijke communicatiehulp voor mensen met afasie. Tap for Words is een onafhankelijk, niet-commercieel project.'],
      ausprobieren: 'Tap for Words uitproberen',
      forschungLink: 'Onderzoek en wetenschappelijke basis',
      quellcode: 'Broncode bekijken',
    },
    forschung: {
      ueberschrift: 'Onderzoek en ontwerp',
      einleitung: 'Tap for Words is een app voor ondersteunde communicatie (OC), ontworpen voor volwassenen met afasie. Het ontwerp sluit aan bij onderzoek naar afasie, OC en digitale toegankelijkheid.',
      quellen: 'Bronnen',
      kurz: [
        ['Een paar grote tegels met afbeeldingen per scherm. Het aantal en de grootte van de tegels stelt u individueel in. Meer zinnen bereikt u door te bladeren.'],
        ['Grote knoppen en eenvoudige navigatie. Geen veeggebaar nodig.'],
        ['Beeld, geschreven tekst, spraak en tekenen vullen elkaar aan. Het persoonlijke communicatiebord kan ook worden geprint.'],
        ['Eigen zinnen, persoonlijke foto’s en een individueel aanpasbare volgorde van de tegels. Voorbeeldzinnen helpen bij het samenstellen van het persoonlijke communicatiebord.'],
      ],
      austausch: ['Werkt u met volwassenen met afasie?', 'Wij horen graag uw ervaringen, suggesties en reacties over Tap for Words als communicatiehulp in het dagelijks leven.'],
    },
  },
  pl: {
    ueber: {
      einleitung: 'Tap for Words to bezpłatna pomoc w komunikacji dla dorosłych z afazją. Nie ma w niej reklam. Aplikacja pomaga w codziennych rozmowach. Specjaliści nazywają to komunikacją wspomagającą i alternatywną (AAC).',
      machenTitel: 'Co można robić w aplikacji?',
      eintraege: [
        ['Słuchać zdań', 'Dotknij obrazka. Aplikacja pokaże zdanie i je przeczyta.'],
        ['Pisać własny tekst', 'Napisz, co chcesz powiedzieć. Pokaż tekst dużymi literami lub odsłuchaj go.'],
        ['Rysować i pisać ręcznie', 'Rysuj palcem obrazki, liczby lub słowa. Rysunek możesz od razu komuś pokazać.'],
        ['Znajdować brakujące słowa', 'Opisz, co masz na myśli. Otworzy się {anbieter}. To sztuczna inteligencja (AI), która proponuje słowa.'],
        ['Pokazać kartę afazji', 'Karta wyjaśnia innym, co pomaga Ci w rozmowie.'],
        ['Dopasować aplikację', 'Dodaj własne zdania i zdjęcia. Zmień wielkość i kolejność kafelków. Możesz też wydrukować swoją tablicę komunikacyjną.'],
      ],
      brauchen: ['Czego potrzebuję?', 'Telefonu, tabletu lub komputera. Nie trzeba się rejestrować ani niczego instalować.'],
      sprachenOffline: 'Dostępnych jest 9 języków. Najpierw otwórz aplikację z internetem. Potem wiele funkcji działa bez niego. Sprawdź wcześniej, czy czytanie na głos działa bez internetu.',
      daten: ['Co dzieje się z moimi danymi?', 'Twoje zdania, zdjęcia, rysunki i karta afazji są zapisane na Twoim urządzeniu. Opuszczają urządzenie, gdy coś udostępniasz, tworzysz kopię zapasową lub drukujesz. Rysunki nie są częścią kopii zapasowej. Strona anonimowo liczy, które funkcje są używane. Nie zapisuje przy tym Twoich tekstów.'],
      datenWort: 'Funkcja „Znajdź słowo” wymaga internetu. Twój opis trafia do {anbieter} (firma {betreiber}). Nie wpisuj tam danych osobowych.',
      therapie: ['Czy Tap for Words to terapia?', 'Nie. Tap for Words pomaga w rozmowie. Nie zastępuje terapii i nie stawia diagnozy.'],
      hinter: ['Jak powstało Tap for Words', 'Autorem Tap for Words jest Marc Schraepler von Gerlach. Mieszka w Austrii i jest architektem cyfrowym, czyli projektuje rozwiązania cyfrowe. Sam przeszedł krwotok mózgowy.', 'Z tego doświadczenia zrodził się pomysł na prostą, ogólnodostępną pomoc w komunikacji dla osób z afazją. Tap for Words to niezależny, niekomercyjny projekt.'],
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
        ['Obraz, tekst pisany, mowa i rysowanie się uzupełniają. Osobistą tablicę komunikacyjną można też wydrukować.'],
        ['Własne zdania, osobiste zdjęcia i indywidualnie ustawiana kolejność kafelków. Propozycje zdań pomagają zestawić osobistą tablicę komunikacyjną.'],
      ],
      austausch: ['Pracujesz z dorosłymi z afazją?', 'Chętnie poznamy Twoje doświadczenia, pomysły i opinie o Tap for Words jako pomocy w codziennej komunikacji.'],
    },
  },
};

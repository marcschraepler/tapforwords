/**
 * Short texts only for the website („Über die App“, „Forschung & Gestaltung“).
 * The app views keep their texts from about.ts.
 */
import type { Language } from './bases';

type Entry = [title: string, text: string];

export interface WebTexts {
  ueber: {
    intro: string;
    makeTitle: string;
    /** Phrases, writing, drawing, personalizing, aphasia card, find a word. */
    eintraege: [Entry, Entry, Entry, Entry, Entry, Entry];
    brauchen: Entry;
    languagesOffline: string;
    /** Only shown while the word search is active. */
    wordOffline: string;
    daten: [title: string, storage: string, backup: string, statistics: string];
    begleitung: [title: string, text: string, professionals: string, family: string];
    dataWord: string;
    therapie: Entry;
    behind: [title: string, who: string, why: string];
    tryOut: string;
    researchLink: string;
    sourceCode: string;
  };
  forschung: {
    heading: string;
    intro: string;
    sources: string;
    /** Shorter version of the first four design principles. */
    kurz: [string[], string[], string[], string[]];
    austausch: [string, string];
  };
}

export const WEB_TEXTS: Record<Language, WebTexts> = {
  de: {
    ueber: {
      intro: 'Tap for Words ist eine kostenlose und werbefreie Kommunikationshilfe für Erwachsene mit Aphasie. Die App hilft bei Gesprächen im Alltag. Fachlich heißt das Unterstützte Kommunikation (UK, international AAC).',
      makeTitle: 'Was kann ich damit machen?',
      eintraege: [
        ['Sätze vorlesen lassen', 'Tippen Sie auf ein Bild. Die App zeigt den Satz und liest ihn vor.'],
        ['Eigene Texte schreiben', 'Schreiben Sie, was Sie sagen möchten. Zeigen Sie den Text groß oder lassen Sie ihn vorlesen.'],
        ['Zeichnen und von Hand schreiben', 'Zeichnen Sie mit dem Finger Bilder, Zahlen oder Wörter. Sie können die Zeichnung direkt jemandem zeigen.'],
        ['Die App persönlich machen', 'Erstellen Sie Kacheln mit eigenen Wörtern, Sätzen und Fotos. Sie oder ein vertrauter Mensch können auch eine eigene Sprachaufnahme hinzufügen. Passen Sie Größe und Reihenfolge der Kacheln an. Ihre Kommunikationstafel können Sie auch ausdrucken.'],
        ['Die Aphasiekarte zeigen', 'Die Karte erklärt anderen, was Ihnen im Gespräch hilft.'],
        ['Fehlende Wörter finden', 'Beschreiben Sie, was Sie meinen. Dann öffnet sich {anbieter}. Das Programm nutzt künstliche Intelligenz (KI) und schlägt Wörter vor.'],
      ],
      brauchen: ['Was brauche ich dafür?', 'Sie können Tap for Words direkt im Browser auf einem Handy, Tablet oder Computer nutzen. Eine Anmeldung ist nicht nötig. Auf Ihrem Handy können Sie die App auch zum Startbildschirm hinzufügen.'],
      languagesOffline: 'Es gibt 13 Sprachen. Nach dem ersten Laden sind viele Funktionen auch ohne Internet nutzbar. Prüfen Sie vorher, ob die Sprachausgabe auf Ihrem Gerät offline funktioniert.',
      wordOffline: 'Die optionale Wortsuche mit {anbieter} benötigt Internet.',
      daten: ['Was passiert mit meinen Daten?', 'Ihre persönlichen Sätze, Fotos, Sprachaufnahmen, Zeichnungen und Ihre Aphasiekarte werden auf Ihrem Gerät gespeichert. Sie verlassen es, wenn Sie etwas teilen, sichern oder drucken.', 'Sichern Sie Ihre Daten regelmäßig, damit Sie Ihre persönlichen Inhalte bei einem Gerätewechsel wiederherstellen können. Zeichnungen sind nicht Teil der Datensicherung.', 'Die Website verwendet eine Nutzungsstatistik ohne Tracking-Cookies. Ihre persönlichen Texte, Fotos und Sprachaufnahmen werden dabei nicht erfasst.'],
      dataWord: 'Wenn Sie „Wort finden“ nutzen, geht Ihre Beschreibung an {anbieter} von {betreiber}. Geben Sie dort keine persönlichen Daten ein.',
      begleitung: ['Für Fachpersonen und Angehörige', 'Erfahren Sie, für wen Tap for Words geeignet sein kann, wie Sie die App gemeinsam einrichten und welche Grenzen zu beachten sind.', 'Hinweise für Fachpersonen', 'Hinweise für Angehörige'],
      therapie: ['Ist Tap for Words eine Therapie?', 'Nein. Tap for Words hilft bei Gesprächen. Die App ersetzt keine Therapie und stellt keine Diagnose.'],
      behind: ['Wie Tap for Words entstanden ist', 'Marc Schraepler von Gerlach hat Tap for Words entwickelt. Er lebt in Österreich und plant als Digital Architect digitale Lösungen. Er hatte selbst eine Hirnblutung.', 'Aus dieser Erfahrung entstand die Idee für eine einfache, frei zugängliche Kommunikationshilfe für Menschen mit Aphasie. Tap for Words ist ein unabhängiges, nicht kommerzielles Projekt.'],
      tryOut: 'Tap for Words ausprobieren',
      researchLink: 'Forschung und wissenschaftliche Grundlagen',
      sourceCode: 'Quellcode ansehen',
    },
    forschung: {
      heading: 'Forschung und Gestaltung',
      intro: 'Tap for Words ist eine App zur Unterstützten Kommunikation (UK, international AAC) für Erwachsene mit Aphasie. Die Gestaltung orientiert sich an Forschung zu Aphasie, Unterstützter Kommunikation und digitaler Barrierefreiheit.',
      sources: 'Quellen',
      kurz: [
        ['Wenige große Bildkacheln pro Ansicht. Die Anzahl und Größe der Kacheln lassen sich individuell einstellen. Weitere Sätze sind durch Blättern erreichbar.'],
        ['Große Schaltflächen und eine einfache Navigation. Keine Wischgeste erforderlich.'],
        ['Bilder, geschriebene Texte, Sprachausgabe und Zeichnen ergänzen sich. Die persönliche Kommunikationstafel lässt sich auch ausdrucken.'],
        ['Eigene Sätze, persönliche Fotos, Sprachaufnahmen und eine individuell anpassbare Reihenfolge der Kacheln ermöglichen eine persönliche Kommunikationstafel.'],
      ],
      austausch: ['Arbeiten Sie mit Erwachsenen mit Aphasie?', 'Wir freuen uns über Ihre Erfahrungen, Anregungen und Rückmeldungen zu Tap for Words als Kommunikationshilfe im Alltag.'],
    },
  },
  en: {
    ueber: {
      intro: 'Tap for Words is a free, ad-free communication aid for adults with aphasia. It helps with everyday conversations. Professionals call this augmentative and alternative communication (AAC).',
      makeTitle: 'What can I do with it?',
      eintraege: [
        ['Hear phrases read aloud', 'Tap a picture. The app shows the phrase and reads it aloud.'],
        ['Write your own text', 'Write what you want to say. Show it in large letters or have it read aloud.'],
        ['Draw or write by hand', 'Use your finger to draw pictures, numbers or words. Show your drawing directly to someone.'],
        ['Make the app your own', 'Create tiles with your own words, phrases and photos. You or someone close to you can also add a personal voice recording. Change the size and order of the tiles. You can also print your communication board.'],
        ['Show your aphasia card', 'The card tells others what helps you in a conversation.'],
        ['Find missing words', 'Describe what you mean. {anbieter} then opens. This artificial intelligence (AI) tool suggests words.'],
      ],
      brauchen: ['What do I need?', 'You can use Tap for Words right in the browser on a phone, tablet or computer. You do not need to sign up. On your phone, you can also add the app to your home screen.'],
      languagesOffline: 'There are 13 languages. After the first load, many features also work without the internet. Check beforehand that speech output works offline on your device.',
      wordOffline: 'The optional word search with {anbieter} needs the internet.',
      daten: ['What happens to my data?', 'Your personal phrases, photos, voice recordings, drawings and aphasia card are stored on your device. They leave it when you share, back up or print something.', 'Back up your data regularly so that you can restore your personal content when you change devices. Drawings are not part of the backup.', 'The website uses usage statistics without tracking cookies. Your personal texts, photos and voice recordings are not collected.'],
      dataWord: 'When you use “Find a word”, your description goes to {anbieter} by {betreiber}. Do not enter personal details there.',
      begleitung: ['For professionals and families', 'Find out who Tap for Words may suit, how to set it up together and which limits to keep in mind.', 'Information for professionals', 'Information for family and friends'],
      therapie: ['Is Tap for Words a therapy?', 'No. Tap for Words helps you in conversations. It does not replace therapy and does not diagnose anything.'],
      behind: ['The story behind Tap for Words', 'Tap for Words was created by Marc Schraepler von Gerlach. He lives in Austria and works as a digital architect, designing digital solutions. He has had a brain hemorrhage himself.', 'That experience led to the idea of a simple, freely available communication aid for people with aphasia. Tap for Words is an independent, non-commercial project.'],
      tryOut: 'Try Tap for Words',
      researchLink: 'Research and scientific background',
      sourceCode: 'View source code',
    },
    forschung: {
      heading: 'Research and design',
      intro: 'Tap for Words is an augmentative and alternative communication (AAC) app designed for adults with aphasia. Its design draws on research into aphasia, AAC and digital accessibility.',
      sources: 'Sources',
      kurz: [
        ['A few large picture tiles per view. The number and size of the tiles can be set individually. More phrases are reached by turning pages.'],
        ['Large buttons and simple navigation. No swipe gesture required.'],
        ['Pictures, written text, speech output and drawing complement each other. The personal communication board can also be printed.'],
        ['Own phrases, personal photos, voice recordings and an individually adjustable tile order make a personal communication board possible.'],
      ],
      austausch: ['Do you work with adults with aphasia?', 'We welcome your experiences, suggestions and feedback on Tap for Words as an everyday communication aid.'],
    },
  },
  fr: {
    ueber: {
      intro: 'Tap for Words est une aide à la communication gratuite et sans publicité, pour les adultes avec aphasie. L’application aide à converser au quotidien. On parle de communication alternative et améliorée (CAA).',
      makeTitle: 'Que puis-je faire avec l’application ?',
      eintraege: [
        ['Écouter des phrases', 'Touchez une image. L’application affiche la phrase et la lit à voix haute.'],
        ['Écrire votre texte', 'Écrivez ce que vous voulez dire. Affichez le texte en grand ou faites-le lire à voix haute.'],
        ['Dessiner et écrire à la main', 'Dessinez avec le doigt des images, des chiffres ou des mots. Vous pouvez montrer le dessin directement à quelqu’un.'],
        ['Personnaliser l’application', 'Créez des cases avec vos propres mots, phrases et photos. Vous ou un proche pouvez aussi ajouter un enregistrement de voix. Changez la taille et l’ordre des cases. Vous pouvez aussi imprimer votre tableau de communication.'],
        ['Montrer votre carte d’aphasie', 'La carte explique aux autres ce qui vous aide dans la conversation.'],
        ['Trouver les mots qui manquent', 'Décrivez ce que vous voulez dire. {anbieter} s’ouvre alors. Cette intelligence artificielle (IA) propose des mots.'],
      ],
      brauchen: ['De quoi ai-je besoin ?', 'Vous pouvez utiliser Tap for Words directement dans le navigateur, sur un téléphone, une tablette ou un ordinateur. Aucune inscription n’est nécessaire. Sur votre téléphone, vous pouvez aussi ajouter l’application à l’écran d’accueil.'],
      languagesOffline: 'Il y a 13 langues. Après le premier chargement, de nombreuses fonctions marchent aussi sans Internet. Vérifiez avant que la lecture à voix haute fonctionne hors ligne sur votre appareil.',
      wordOffline: 'La recherche de mots facultative avec {anbieter} nécessite Internet.',
      daten: ['Que deviennent mes données ?', 'Vos phrases, photos, enregistrements de voix, dessins et votre carte d’aphasie sont enregistrés sur votre appareil. Ils le quittent si vous partagez, sauvegardez ou imprimez quelque chose.', 'Sauvegardez régulièrement vos données pour pouvoir restaurer vos contenus personnels si vous changez d’appareil. Les dessins ne font pas partie de la sauvegarde.', 'Le site utilise une statistique d’utilisation sans cookies de suivi. Vos textes, photos et enregistrements de voix personnels ne sont pas collectés.'],
      dataWord: 'Si vous utilisez « Trouver un mot », votre description est envoyée à {anbieter}, de {betreiber}. N’y saisissez pas de données personnelles.',
      begleitung: ['Pour les professionnels et les proches', 'Découvrez à qui Tap for Words peut convenir, comment configurer l’application ensemble et quelles limites prendre en compte.', 'Informations pour les professionnels', 'Informations pour les proches'],
      therapie: ['Tap for Words est-il une thérapie ?', 'Non. Tap for Words aide à converser. L’application ne remplace pas une thérapie et ne pose aucun diagnostic.'],
      behind: ['L’histoire de Tap for Words', 'Marc Schraepler von Gerlach a créé Tap for Words. Il vit en Autriche. Architecte numérique, il conçoit des solutions numériques. Il a lui-même eu une hémorragie cérébrale.', 'De cette expérience est née l’idée d’une aide à la communication simple et librement accessible pour les personnes avec aphasie. Tap for Words est un projet indépendant et non commercial.'],
      tryOut: 'Essayer Tap for Words',
      researchLink: 'Recherche et fondements scientifiques',
      sourceCode: 'Voir le code source',
    },
    forschung: {
      heading: 'Recherche et conception',
      intro: 'Tap for Words est une application de communication alternative et améliorée (CAA) conçue pour les adultes aphasiques. Sa conception s’appuie sur la recherche sur l’aphasie, la CAA et l’accessibilité numérique.',
      sources: 'Sources ',
      kurz: [
        ['Quelques grandes cases illustrées par écran. Leur nombre et leur taille se règlent individuellement. Les autres phrases s’atteignent page par page.'],
        ['De grands boutons et une navigation simple. Aucun geste de balayage nécessaire.'],
        ['Images, texte écrit, voix et dessin se complètent. Le tableau de communication personnel peut aussi être imprimé.'],
        ['Vos propres phrases, vos photos, des enregistrements de voix et un ordre des cases réglable individuellement permettent de créer un tableau de communication personnel.'],
      ],
      austausch: ['Travaillez-vous avec des adultes aphasiques ?', 'Vos expériences, idées et avis sur Tap for Words comme aide à la communication au quotidien sont les bienvenus.'],
    },
  },
  it: {
    ueber: {
      intro: 'Tap for Words è un aiuto per comunicare, gratuito e senza pubblicità, per adulti con afasia. L’app aiuta nelle conversazioni di tutti i giorni. Si chiama Comunicazione Aumentativa Alternativa (CAA).',
      makeTitle: 'Che cosa posso fare con l’app?',
      eintraege: [
        ['Ascoltare delle frasi', 'Tocchi un’immagine. L’app mostra la frase e la legge ad alta voce.'],
        ['Scrivere un testo proprio', 'Scriva quello che vuole dire. Mostri il testo in grande o lo faccia leggere ad alta voce.'],
        ['Disegnare e scrivere a mano', 'Disegni con il dito immagini, numeri o parole. Può mostrare subito il disegno a qualcuno.'],
        ['Personalizzare l’app', 'Crei caselle con parole, frasi e foto Sue. Lei o una persona vicina può anche aggiungere una registrazione della voce. Cambi la dimensione e l’ordine delle caselle. Può anche stampare la Sua tavola di comunicazione.'],
        ['Mostrare la scheda afasia', 'La scheda spiega agli altri che cosa La aiuta nella conversazione.'],
        ['Trovare le parole che mancano', 'Descriva quello che intende. Si apre {anbieter}. Questa intelligenza artificiale (IA) propone delle parole.'],
      ],
      brauchen: ['Che cosa mi serve?', 'Può usare Tap for Words direttamente nel browser su un telefono, un tablet o un computer. Non serve registrarsi. Sul telefono può anche aggiungere l’app alla schermata Home.'],
      languagesOffline: 'Ci sono 13 lingue. Dopo il primo caricamento molte funzioni si possono usare anche senza Internet. Controlli prima che la lettura ad alta voce funzioni offline sul Suo dispositivo.',
      wordOffline: 'La ricerca facoltativa di parole con {anbieter} richiede Internet.',
      daten: ['Che cosa succede ai miei dati?', 'Le Sue frasi, le foto, le registrazioni della voce, i disegni e la scheda afasia sono salvati sul Suo dispositivo. Lo lasciano quando condivide, salva una copia o stampa qualcosa.', 'Salvi regolarmente i Suoi dati, così potrà recuperare i contenuti personali se cambia dispositivo. I disegni non fanno parte della copia di sicurezza.', 'Il sito usa una statistica di utilizzo senza cookie di tracciamento. I Suoi testi, le foto e le registrazioni personali non vengono raccolti.'],
      dataWord: 'Se usa «Trovare una parola», la Sua descrizione viene inviata a {anbieter} di {betreiber}. Non inserisca dati personali.',
      begleitung: ['Per professionisti e familiari', 'Scopra a chi può essere adatta Tap for Words, come configurare l’app insieme e quali limiti considerare.', 'Indicazioni per professionisti', 'Indicazioni per i familiari'],
      therapie: ['Tap for Words è una terapia?', 'No. Tap for Words aiuta a conversare. Non sostituisce una terapia e non fa diagnosi.'],
      behind: ['Come è nato Tap for Words', 'Marc Schraepler von Gerlach ha creato Tap for Words. Vive in Austria ed è un architetto digitale: progetta soluzioni digitali. Ha avuto lui stesso un’emorragia cerebrale.', 'Da questa esperienza è nata l’idea di un aiuto per comunicare semplice e liberamente accessibile, per persone con afasia. Tap for Words è un progetto indipendente e non commerciale.'],
      tryOut: 'Prova Tap for Words',
      researchLink: 'Ricerca e basi scientifiche',
      sourceCode: 'Vedi il codice sorgente',
    },
    forschung: {
      heading: 'Ricerca e design',
      intro: 'Tap for Words è un’app di Comunicazione Aumentativa Alternativa (CAA) pensata per adulti con afasia. Il design si basa sulla ricerca su afasia, CAA e accessibilità digitale.',
      sources: 'Fonti',
      kurz: [
        ['Poche grandi caselle con immagini per schermata. Numero e dimensione delle caselle si impostano individualmente. Le altre frasi si raggiungono pagina per pagina.'],
        ['Pulsanti grandi e navigazione semplice. Non serve alcun gesto di scorrimento.'],
        ['Immagini, testo scritto, voce e disegno si completano. La tavola di comunicazione personale si può anche stampare.'],
        ['Frasi proprie, foto personali, registrazioni della voce e un ordine delle caselle regolabile individualmente permettono di creare una tavola di comunicazione personale.'],
      ],
      austausch: ['Lavora con adulti con afasia?', 'Accogliamo volentieri esperienze, suggerimenti e commenti su Tap for Words come ausilio per la comunicazione di tutti i giorni.'],
    },
  },
  sv: {
    ueber: {
      intro: 'Tap for Words är ett gratis och reklamfritt kommunikationsstöd för vuxna med afasi. Appen hjälper till i vardagens samtal. Det kallas alternativ och kompletterande kommunikation (AKK).',
      makeTitle: 'Vad kan jag göra med appen?',
      eintraege: [
        ['Få meningar upplästa', 'Tryck på en bild. Appen visar meningen och läser upp den.'],
        ['Skriva en egen text', 'Skriv det du vill säga. Visa texten stort eller få den uppläst.'],
        ['Rita och skriva för hand', 'Rita bilder, siffror eller ord med fingret. Du kan visa teckningen direkt för någon.'],
        ['Gör appen personlig', 'Skapa rutor med egna ord, meningar och foton. Du eller någon som står dig nära kan också lägga till en egen röstinspelning. Ändra rutornas storlek och ordning. Du kan också skriva ut din kommunikationstavla.'],
        ['Visa ditt afasikort', 'Kortet förklarar för andra vad som hjälper dig i ett samtal.'],
        ['Hitta ord som saknas', 'Beskriv vad du menar. Då öppnas {anbieter}. Det är en artificiell intelligens (AI) som föreslår ord.'],
      ],
      brauchen: ['Vad behöver jag?', 'Du kan använda Tap for Words direkt i webbläsaren på en mobil, surfplatta eller dator. Du behöver inget konto. På mobilen kan du också lägga till appen på hemskärmen.'],
      languagesOffline: 'Det finns 13 språk. Efter första laddningen går många funktioner att använda även utan internet. Kontrollera i förväg att uppläsningen fungerar offline på din enhet.',
      wordOffline: 'Den valfria ordsökningen med {anbieter} kräver internet.',
      daten: ['Vad händer med mina uppgifter?', 'Dina personliga meningar, foton, röstinspelningar, teckningar och ditt afasikort sparas på din enhet. De lämnar den när du delar, säkerhetskopierar eller skriver ut något.', 'Säkerhetskopiera dina data regelbundet, så att du kan återskapa ditt personliga innehåll när du byter enhet. Teckningar ingår inte i säkerhetskopian.', 'Webbplatsen använder användningsstatistik utan spårningskakor. Dina personliga texter, foton och röstinspelningar samlas inte in.'],
      dataWord: 'När du använder ”Hitta ett ord” skickas din beskrivning till {anbieter} från {betreiber}. Skriv inga personuppgifter där.',
      begleitung: ['För yrkesverksamma och närstående', 'Läs om vem Tap for Words kan passa för, hur ni ställer in appen tillsammans och vilka gränser som finns.', 'Information för yrkesverksamma', 'Information för närstående'],
      therapie: ['Är Tap for Words en behandling?', 'Nej. Tap for Words är ett stöd i samtal. Appen ersätter inte behandling och ställer ingen diagnos.'],
      behind: ['Så kom Tap for Words till', 'Marc Schraepler von Gerlach har skapat Tap for Words. Han bor i Österrike och är digital arkitekt och utformar digitala lösningar. Han har själv haft en hjärnblödning.', 'Ur den erfarenheten växte idén om ett enkelt och fritt tillgängligt kommunikationsstöd för personer med afasi. Tap for Words är ett oberoende, icke-kommersiellt projekt.'],
      tryOut: 'Prova Tap for Words',
      researchLink: 'Forskning och vetenskaplig grund',
      sourceCode: 'Visa källkoden',
    },
    forschung: {
      heading: 'Forskning och design',
      intro: 'Tap for Words är en app för alternativ och kompletterande kommunikation (AKK), utformad för vuxna med afasi. Utformningen bygger på forskning om afasi, AKK och digital tillgänglighet.',
      sources: 'Källor',
      kurz: [
        ['Några få stora bildrutor per vy. Antalet och storleken på rutorna kan ställas in individuellt. Fler meningar når du genom att bläddra.'],
        ['Stora knappar och enkel navigering. Ingen svepgest behövs.'],
        ['Bild, skriven text, tal och teckning stöder varandra. Den personliga kommunikationstavlan kan också skrivas ut.'],
        ['Egna meningar, personliga foton, röstinspelningar och en individuellt anpassningsbar ordning på rutorna gör det möjligt att skapa en personlig kommunikationstavla.'],
      ],
      austausch: ['Arbetar du med vuxna med afasi?', 'Vi tar gärna emot dina erfarenheter, förslag och synpunkter om Tap for Words som kommunikationsstöd i vardagen.'],
    },
  },
  es: {
    ueber: {
      intro: 'Tap for Words es una ayuda para comunicarse, gratuita y sin publicidad, para adultos con afasia. La aplicación ayuda en las conversaciones del día a día. Esto se llama comunicación aumentativa y alternativa (CAA).',
      makeTitle: '¿Qué puedo hacer con ella?',
      eintraege: [
        ['Escuchar frases', 'Toque una imagen. La aplicación muestra la frase y la lee en voz alta.'],
        ['Escribir su propio texto', 'Escriba lo que quiere decir. Muestre el texto en grande o haga que se lea en voz alta.'],
        ['Dibujar y escribir a mano', 'Dibuje con el dedo imágenes, números o palabras. Puede enseñar el dibujo directamente a alguien.'],
        ['Hacer suya la aplicación', 'Cree casillas con sus propias palabras, frases y fotos. Usted o una persona cercana también puede añadir una grabación de voz. Cambie el tamaño y el orden de las casillas. También puede imprimir su tablero de comunicación.'],
        ['Mostrar su tarjeta de afasia', 'La tarjeta explica a los demás qué le ayuda al conversar.'],
        ['Encontrar palabras que faltan', 'Describa lo que quiere decir. Entonces se abre {anbieter}. Esta inteligencia artificial (IA) propone palabras.'],
      ],
      brauchen: ['¿Qué necesito?', 'Puede usar Tap for Words directamente en el navegador, en un móvil, una tableta o un ordenador. No hace falta registrarse. En el móvil también puede añadir la aplicación a la pantalla de inicio.'],
      languagesOffline: 'Hay 13 idiomas. Después de la primera carga, muchas funciones también se pueden usar sin Internet. Compruebe antes que la lectura en voz alta funciona sin conexión en su dispositivo.',
      wordOffline: 'La búsqueda opcional de palabras con {anbieter} necesita Internet.',
      daten: ['¿Qué pasa con mis datos?', 'Sus frases, fotos, grabaciones de voz, dibujos y su tarjeta de afasia se guardan en su dispositivo. Salen de él cuando usted comparte, guarda una copia o imprime algo.', 'Guarde sus datos con regularidad para poder restaurar sus contenidos personales si cambia de dispositivo. Los dibujos no forman parte de la copia de seguridad.', 'El sitio web utiliza una estadística de uso sin cookies de seguimiento. No se recogen sus textos, fotos ni grabaciones de voz personales.'],
      dataWord: 'Si usa «Encontrar una palabra», su descripción se envía a {anbieter}, de {betreiber}. No escriba allí datos personales.',
      begleitung: ['Para profesionales y familiares', 'Descubra para quién puede ser adecuada Tap for Words, cómo configurarla en compañía y qué límites hay que tener en cuenta.', 'Información para profesionales', 'Información para familiares'],
      therapie: ['¿Es Tap for Words una terapia?', 'No. Tap for Words ayuda a conversar. No sustituye una terapia ni hace diagnósticos.'],
      behind: ['Cómo nació Tap for Words', 'Marc Schraepler von Gerlach creó Tap for Words. Vive en Austria y es arquitecto digital: diseña soluciones digitales. Él mismo tuvo una hemorragia cerebral.', 'De esa experiencia surgió la idea de una ayuda para comunicarse sencilla y de libre acceso para personas con afasia. Tap for Words es un proyecto independiente y sin fines comerciales.'],
      tryOut: 'Probar Tap for Words',
      researchLink: 'Investigación y bases científicas',
      sourceCode: 'Ver el código fuente',
    },
    forschung: {
      heading: 'Investigación y diseño',
      intro: 'Tap for Words es una aplicación de comunicación aumentativa y alternativa (CAA) diseñada para adultos con afasia. Su diseño se basa en la investigación sobre la afasia, la CAA y la accesibilidad digital.',
      sources: 'Fuentes',
      kurz: [
        ['Pocas casillas grandes con imágenes en cada vista. El número y el tamaño de las casillas se pueden ajustar de forma individual. Las demás frases se alcanzan pasando página.'],
        ['Botones grandes y navegación sencilla. No hace falta deslizar.'],
        ['Imágenes, texto escrito, voz y dibujo se complementan. El tablero de comunicación personal también se puede imprimir.'],
        ['Las frases propias, las fotos personales, las grabaciones de voz y un orden de las casillas ajustable de forma individual permiten crear un tablero de comunicación personal.'],
      ],
      austausch: ['¿Trabaja con adultos con afasia?', 'Agradecemos sus experiencias, sugerencias y comentarios sobre Tap for Words como ayuda para comunicarse en el día a día.'],
    },
  },
  pt: {
    ueber: {
      intro: 'O Tap for Words é um recurso de comunicação gratuito e sem anúncios para adultos com afasia. O aplicativo ajuda nas conversas do dia a dia. Isso se chama comunicação aumentativa e alternativa (CAA).',
      makeTitle: 'O que posso fazer com ele?',
      eintraege: [
        ['Ouvir frases', 'Toque em uma imagem. O aplicativo mostra a frase e a lê em voz alta.'],
        ['Escrever seu próprio texto', 'Escreva o que você quer dizer. Mostre o texto em letras grandes ou ouça a leitura em voz alta.'],
        ['Desenhar e escrever à mão', 'Desenhe com o dedo figuras, números ou palavras. Você pode mostrar o desenho direto a alguém.'],
        ['Personalizar o aplicativo', 'Crie blocos com suas próprias palavras, frases e fotos. Você ou uma pessoa próxima também pode adicionar uma gravação de voz. Mude o tamanho e a ordem dos blocos. Você também pode imprimir sua prancha de comunicação.'],
        ['Mostrar seu cartão de afasia', 'O cartão explica aos outros o que ajuda você na conversa.'],
        ['Encontrar palavras que faltam', 'Descreva o que você quer dizer. O {anbieter} será aberto. Essa inteligência artificial (IA) sugere palavras.'],
      ],
      brauchen: ['Do que preciso?', 'Você pode usar o Tap for Words direto no navegador, em um celular, tablet ou computador. Não é preciso fazer cadastro. No celular, você também pode adicionar o aplicativo à tela inicial.'],
      languagesOffline: 'Há 13 idiomas. Depois do primeiro carregamento, muitas funções também podem ser usadas sem internet. Verifique antes se a leitura em voz alta funciona offline no seu dispositivo.',
      wordOffline: 'A busca opcional de palavras com o {anbieter} precisa de internet.',
      daten: ['O que acontece com meus dados?', 'Suas frases, fotos, gravações de voz, desenhos e seu cartão de afasia ficam salvos no seu dispositivo. Eles saem dele quando você compartilha, faz uma cópia de segurança ou imprime algo.', 'Faça backup dos seus dados regularmente para poder restaurar seus conteúdos pessoais se trocar de dispositivo. Os desenhos não fazem parte do backup.', 'O site usa uma estatística de uso sem cookies de rastreamento. Seus textos, fotos e gravações de voz pessoais não são coletados.'],
      dataWord: 'Quando você usa “Encontrar uma palavra”, sua descrição é enviada ao {anbieter}, da {betreiber}. Não digite dados pessoais lá.',
      begleitung: ['Para profissionais e familiares', 'Saiba para quem o Tap for Words pode ser adequado, como configurar o aplicativo em conjunto e quais limites considerar.', 'Informações para profissionais', 'Informações para familiares'],
      therapie: ['O Tap for Words é uma terapia?', 'Não. O Tap for Words ajuda a conversar. Ele não substitui uma terapia nem faz diagnóstico.'],
      behind: ['Como surgiu o Tap for Words', 'Marc Schraepler von Gerlach criou o Tap for Words. Ele mora na Áustria e é arquiteto digital: projeta soluções digitais. Ele próprio teve uma hemorragia cerebral.', 'Dessa experiência surgiu a ideia de um recurso de comunicação simples e de livre acesso para pessoas com afasia. O Tap for Words é um projeto independente e não comercial.'],
      tryOut: 'Experimentar o Tap for Words',
      researchLink: 'Pesquisa e bases científicas',
      sourceCode: 'Ver o código-fonte',
    },
    forschung: {
      heading: 'Pesquisa e design',
      intro: 'O Tap for Words é um aplicativo de comunicação aumentativa e alternativa (CAA) criado para adultos com afasia. Seu design se baseia em pesquisas sobre afasia, CAA e acessibilidade digital.',
      sources: 'Fontes',
      kurz: [
        ['Poucos blocos grandes com imagens em cada tela. O número e o tamanho dos blocos podem ser ajustados individualmente. Outras frases aparecem ao virar a página.'],
        ['Botões grandes e navegação simples. Nenhum gesto de deslizar é necessário.'],
        ['Imagens, texto escrito, voz e desenho se complementam. A prancha de comunicação pessoal também pode ser impressa.'],
        ['Frases próprias, fotos pessoais, gravações de voz e uma ordem dos blocos ajustável individualmente permitem criar uma prancha de comunicação pessoal.'],
      ],
      austausch: ['Você trabalha com adultos com afasia?', 'Agradecemos suas experiências, sugestões e comentários sobre o Tap for Words como recurso de comunicação no dia a dia.'],
    },
  },
  nl: {
    ueber: {
      intro: 'Tap for Words is een gratis communicatiehulp zonder reclame, voor volwassenen met afasie. De app helpt bij gesprekken in het dagelijks leven. Dit heet ondersteunde communicatie (OC).',
      makeTitle: 'Wat kan ik ermee doen?',
      eintraege: [
        ['Zinnen laten voorlezen', 'Tik op een afbeelding. De app toont de zin en leest hem voor.'],
        ['Zelf een tekst schrijven', 'Schrijf wat u wilt zeggen. Toon de tekst groot of laat hem voorlezen.'],
        ['Tekenen en met de hand schrijven', 'Teken met uw vinger plaatjes, cijfers of woorden. U kunt de tekening meteen aan iemand laten zien.'],
        ['De app persoonlijk maken', 'Maak tegels met uw eigen woorden, zinnen en foto’s. U of iemand die u vertrouwt kan ook een eigen stemopname toevoegen. Verander de grootte en volgorde van de tegels. U kunt uw communicatiebord ook printen.'],
        ['Uw afasiekaart laten zien', 'De kaart legt anderen uit wat u helpt in een gesprek.'],
        ['Woorden vinden die u zoekt', 'Beschrijf wat u bedoelt. Dan gaat {anbieter} open. Deze kunstmatige intelligentie (AI) stelt woorden voor.'],
      ],
      brauchen: ['Wat heb ik nodig?', 'U kunt Tap for Words direct in de browser gebruiken op een telefoon, tablet of computer. U hoeft zich niet aan te melden. Op uw telefoon kunt u de app ook aan het beginscherm toevoegen.'],
      languagesOffline: 'Er zijn 13 talen. Na de eerste keer laden zijn veel functies ook zonder internet te gebruiken. Controleer vooraf of voorlezen op uw apparaat offline werkt.',
      wordOffline: 'Voor het optionele zoeken naar woorden met {anbieter} is internet nodig.',
      daten: ['Wat gebeurt er met mijn gegevens?', 'Uw persoonlijke zinnen, foto’s, stemopnamen, tekeningen en afasiekaart worden op uw apparaat bewaard. Ze verlaten uw apparaat als u iets deelt, een back-up maakt of print.', 'Maak regelmatig een back-up van uw gegevens. Dan kunt u uw persoonlijke inhoud terugzetten als u een ander apparaat krijgt. Tekeningen zitten niet in de back-up.', 'De website gebruikt gebruiksstatistieken zonder trackingcookies. Uw persoonlijke teksten, foto’s en stemopnamen worden daarbij niet verzameld.'],
      dataWord: 'Als u ‘Woord zoeken’ gebruikt, gaat uw beschrijving naar {anbieter} van {betreiber}. Vul daar geen persoonlijke gegevens in.',
      begleitung: ['Voor professionals en naasten', 'Lees voor wie Tap for Words geschikt kan zijn, hoe u de app samen instelt en met welke grenzen u rekening houdt.', 'Informatie voor professionals', 'Informatie voor naasten'],
      therapie: ['Is Tap for Words een therapie?', 'Nee. Tap for Words helpt bij gesprekken. De app vervangt geen therapie en stelt geen diagnose.'],
      behind: ['Hoe Tap for Words is ontstaan', 'Marc Schraepler von Gerlach heeft Tap for Words gemaakt. Hij woont in Oostenrijk en is digitaal architect: hij ontwerpt digitale oplossingen. Hij heeft zelf een hersenbloeding gehad.', 'Uit die ervaring ontstond het idee voor een eenvoudige, vrij toegankelijke communicatiehulp voor mensen met afasie. Tap for Words is een onafhankelijk, niet-commercieel project.'],
      tryOut: 'Tap for Words uitproberen',
      researchLink: 'Onderzoek en wetenschappelijke basis',
      sourceCode: 'Broncode bekijken',
    },
    forschung: {
      heading: 'Onderzoek en ontwerp',
      intro: 'Tap for Words is een app voor ondersteunde communicatie (OC), ontworpen voor volwassenen met afasie. Het ontwerp sluit aan bij onderzoek naar afasie, OC en digitale toegankelijkheid.',
      sources: 'Bronnen',
      kurz: [
        ['Een paar grote tegels met afbeeldingen per scherm. Het aantal en de grootte van de tegels stelt u individueel in. Meer zinnen bereikt u door te bladeren.'],
        ['Grote knoppen en eenvoudige navigatie. Geen veeggebaar nodig.'],
        ['Beeld, geschreven tekst, spraak en tekenen vullen elkaar aan. Het persoonlijke communicatiebord kan ook worden geprint.'],
        ['Eigen zinnen, persoonlijke foto’s, stemopnamen en een individueel aanpasbare volgorde van de tegels maken een persoonlijk communicatiebord mogelijk.'],
      ],
      austausch: ['Werkt u met volwassenen met afasie?', 'Wij horen graag uw ervaringen, suggesties en reacties over Tap for Words als communicatiehulp in het dagelijks leven.'],
    },
  },
  pl: {
    ueber: {
      intro: 'Tap for Words to bezpłatna pomoc w komunikacji dla dorosłych z afazją. Nie ma w niej reklam. Aplikacja pomaga w codziennych rozmowach. Specjaliści nazywają to komunikacją wspomagającą i alternatywną (AAC).',
      makeTitle: 'Co można robić w aplikacji?',
      eintraege: [
        ['Słuchać zdań', 'Dotknij obrazka. Aplikacja pokaże zdanie i je przeczyta.'],
        ['Pisać własny tekst', 'Napisz, co chcesz powiedzieć. Pokaż tekst dużymi literami lub odsłuchaj go.'],
        ['Rysować i pisać ręcznie', 'Rysuj palcem obrazki, liczby lub słowa. Rysunek możesz od razu komuś pokazać.'],
        ['Dopasować aplikację do siebie', 'Twórz kafelki z własnymi słowami, zdaniami i zdjęciami. Ty lub bliska osoba możecie też dodać własne nagranie głosu. Zmień wielkość i kolejność kafelków. Możesz też wydrukować swoją tablicę komunikacyjną.'],
        ['Pokazać kartę afazji', 'Karta wyjaśnia innym, co pomaga Ci w rozmowie.'],
        ['Znajdować brakujące słowa', 'Opisz, co masz na myśli. Otworzy się {anbieter}. To sztuczna inteligencja (AI), która proponuje słowa.'],
      ],
      brauchen: ['Czego potrzebuję?', 'Z Tap for Words możesz korzystać bezpośrednio w przeglądarce na telefonie, tablecie lub komputerze. Rejestracja nie jest potrzebna. Na telefonie możesz też dodać aplikację do ekranu początkowego.'],
      languagesOffline: 'Dostępnych jest 13 języków. Po pierwszym wczytaniu wiele funkcji działa także bez internetu. Sprawdź wcześniej, czy czytanie na głos działa offline na Twoim urządzeniu.',
      wordOffline: 'Opcjonalne wyszukiwanie słów z {anbieter} wymaga internetu.',
      daten: ['Co dzieje się z moimi danymi?', 'Twoje zdania, zdjęcia, nagrania głosu, rysunki i karta afazji są zapisywane na Twoim urządzeniu. Opuszczają je, gdy coś udostępniasz, tworzysz kopię zapasową lub drukujesz.', 'Regularnie twórz kopię danych, aby po zmianie urządzenia móc przywrócić swoje treści. Rysunki nie są częścią kopii zapasowej.', 'Strona korzysta ze statystyk użycia bez śledzących plików cookie. Twoje osobiste teksty, zdjęcia i nagrania głosu nie są przy tym zbierane.'],
      dataWord: 'Gdy używasz funkcji „Znajdź słowo”, Twój opis trafia do {anbieter} (firma {betreiber}). Nie wpisuj tam danych osobowych.',
      begleitung: ['Dla specjalistów i bliskich', 'Dowiedz się, dla kogo Tap for Words może być odpowiednie, jak wspólnie przygotować aplikację i jakie ma ograniczenia.', 'Informacje dla specjalistów', 'Informacje dla bliskich'],
      therapie: ['Czy Tap for Words to terapia?', 'Nie. Tap for Words pomaga w rozmowie. Nie zastępuje terapii i nie stawia diagnozy.'],
      behind: ['Jak powstało Tap for Words', 'Autorem Tap for Words jest Marc Schraepler von Gerlach. Mieszka w Austrii i jest architektem cyfrowym, czyli projektuje rozwiązania cyfrowe. Sam przeszedł krwotok mózgowy.', 'Z tego doświadczenia zrodził się pomysł na prostą, ogólnodostępną pomoc w komunikacji dla osób z afazją. Tap for Words to niezależny, niekomercyjny projekt.'],
      tryOut: 'Wypróbuj Tap for Words',
      researchLink: 'Badania i podstawy naukowe',
      sourceCode: 'Zobacz kod źródłowy',
    },
    forschung: {
      heading: 'Badania i projekt',
      intro: 'Tap for Words to aplikacja do komunikacji wspomagającej i alternatywnej (AAC) dla dorosłych z afazją. Jej projekt opiera się na badaniach nad afazją, AAC i dostępnością cyfrową.',
      sources: 'Źródła',
      kurz: [
        ['Kilka dużych kafelków z obrazkami na ekranie. Liczbę i rozmiar kafelków można ustawić indywidualnie. Kolejne zdania są na następnych stronach.'],
        ['Duże przyciski i prosta nawigacja. Nie trzeba przesuwać palcem.'],
        ['Obraz, tekst pisany, mowa i rysowanie się uzupełniają. Osobistą tablicę komunikacyjną można też wydrukować.'],
        ['Własne zdania, osobiste zdjęcia, nagrania głosu i indywidualnie ustawiana kolejność kafelków pozwalają stworzyć osobistą tablicę komunikacyjną.'],
      ],
      austausch: ['Pracujesz z dorosłymi z afazją?', 'Chętnie poznamy Twoje doświadczenia, pomysły i opinie o Tap for Words jako pomocy w codziennej komunikacji.'],
    },
  },
  tr: {
    ueber: {
      intro: 'Tap for Words, afazili yetişkinler için ücretsiz ve reklamsız bir iletişim yardımcısıdır. Günlük konuşmalarda yardım eder. Uzmanlar buna alternatif ve destekleyici iletişim (ADİ) der.',
      makeTitle: 'Bununla ne yapabilirim?',
      eintraege: [
        ['Cümleleri sesli dinlemek', 'Bir resme dokunun. Uygulama cümleyi gösterir ve sesli okur.'],
        ['Kendi yazınızı yazmak', 'Söylemek istediğinizi yazın. Büyük harflerle gösterin ya da sesli okutun.'],
        ['Elle çizmek ya da yazmak', 'Parmağınızla resim, sayı ya da kelime çizin. Çiziminizi hemen birine gösterin.'],
        ['Uygulamayı kendinize göre düzenlemek', 'Kendi kelimeleriniz, cümleleriniz ve fotoğraflarınızla kutucuklar oluşturun. Siz ya da bir yakınınız ses kaydı da ekleyebilir. Kutucukların boyunu ve sırasını değiştirin. İletişim panonuzu yazdırabilirsiniz.'],
        ['Afazi kartınızı göstermek', 'Kart, konuşurken size neyin yardım ettiğini başkalarına anlatır.'],
        ['Eksik kelimeleri bulmak', 'Ne demek istediğinizi tarif edin. Sonra {anbieter} açılır. Bu yapay zekâ aracı kelimeler önerir.'],
      ],
      brauchen: ['Neye ihtiyacım var?', 'Tap for Words uygulamasını telefonda, tablette ya da bilgisayarda doğrudan tarayıcıda kullanabilirsiniz. Kayıt olmanız gerekmez. Telefonda uygulamayı ana ekrana da ekleyebilirsiniz.'],
      languagesOffline: '13 dil var. İlk yüklemeden sonra birçok özellik internetsiz de çalışır. Sesli okumanın cihazınızda internetsiz çalışıp çalışmadığını önceden kontrol edin.',
      wordOffline: 'İsteğe bağlı {anbieter} kelime araması için internet gerekir.',
      daten: ['Verilerime ne oluyor?', 'Kişisel cümleleriniz, fotoğraflarınız, ses kayıtlarınız, çizimleriniz ve afazi kartınız cihazınızda saklanır. Bir şey paylaştığınızda, yedeklediğinizde ya da yazdırdığınızda cihazdan çıkarlar.', 'Cihaz değiştirdiğinizde kişisel içeriklerinizi geri yükleyebilmek için verilerinizi düzenli olarak yedekleyin. Çizimler yedeğe girmez.', 'Web sitesi, izleme çerezleri olmadan kullanım istatistiği tutar. Kişisel yazılarınız, fotoğraflarınız ve ses kayıtlarınız toplanmaz.'],
      dataWord: '“Kelime bul” özelliğini kullandığınızda tarifiniz {betreiber} şirketinin {anbieter} hizmetine gider. Oraya kişisel bilgi yazmayın.',
      begleitung: ['Uzmanlar ve aileler için', 'Tap for Words kimler için uygun olabilir, birlikte nasıl hazırlanır ve sınırları nelerdir, öğrenin.', 'Uzmanlar için bilgi', 'Yakınlar için bilgi'],
      therapie: ['Tap for Words bir terapi mi?', 'Hayır. Tap for Words konuşmalarda size yardım eder. Terapinin yerini tutmaz ve tanı koymaz.'],
      behind: ['Tap for Words nasıl ortaya çıktı', 'Tap for Words, Marc Schraepler von Gerlach tarafından geliştirildi. Avusturya’da yaşıyor ve dijital mimar olarak dijital çözümler tasarlıyor. Kendisi de beyin kanaması geçirdi.', 'Afazili kişiler için basit ve herkese açık bir iletişim yardımcısı fikri bu deneyimden doğdu. Tap for Words bağımsız ve ticari olmayan bir projedir.'],
      tryOut: 'Tap for Words uygulamasını dene',
      researchLink: 'Araştırma ve bilimsel temel',
      sourceCode: 'Kaynak kodunu gör',
    },
    forschung: {
      heading: 'Araştırma ve tasarım',
      intro: 'Tap for Words, afazili yetişkinler için tasarlanmış bir alternatif ve destekleyici iletişim (ADİ) uygulamasıdır. Tasarımı afazi, ADİ ve dijital erişilebilirlik araştırmalarına dayanır.',
      sources: 'Kaynaklar',
      kurz: [
        ['Her görünümde az sayıda büyük resimli kutucuk. Kutucukların sayısı ve boyu kişiye göre ayarlanabilir. Diğer cümlelere sayfa çevirerek ulaşılır.'],
        ['Büyük düğmeler ve basit gezinme. Kaydırma hareketi gerekmez.'],
        ['Resimler, yazı, sesli okuma ve çizim birbirini tamamlar. Kişisel iletişim panosu yazdırılabilir.'],
        ['Kendi cümleleri, kişisel fotoğraflar, ses kayıtları ve ayarlanabilir kutucuk sırası kişisel bir iletişim panosu sağlar.'],
      ],
      austausch: ['Afazili yetişkinlerle mi çalışıyorsunuz?', 'Günlük bir iletişim yardımcısı olarak Tap for Words hakkındaki deneyimlerinizi, önerilerinizi ve geri bildiriminizi bekliyoruz.'],
    },
  },
  uk: {
    ueber: {
      intro: 'Tap for Words безкоштовно і без реклами допомагає спілкуватися дорослим з афазією. Застосунок підтримує у щоденних розмовах. Фахівці називають це альтернативною та додатковою комунікацією (АДК).',
      makeTitle: 'Що можна з ним робити?',
      eintraege: [
        ['Слухати фрази', 'Торкніться малюнка. Застосунок покаже фразу й озвучить її.'],
        ['Писати власний текст', 'Напишіть, що хочете сказати. Покажіть це великими літерами або озвучте.'],
        ['Малювати або писати рукою', 'Малюйте пальцем малюнки, числа або слова. Одразу покажіть це комусь.'],
        ['Пристосувати застосунок до себе', 'Створюйте плитки з власними словами, реченнями й фото. Ви або хтось із близьких можете додати запис голосу. Змінюйте розмір і порядок плиток. Дошку для спілкування можна надрукувати.'],
        ['Показати картку афазії', 'Картка пояснює іншим, що допомагає Вам у розмові.'],
        ['Знаходити слова, яких бракує', 'Опишіть, що Ви маєте на увазі. Тоді відкриється {anbieter}. Цей інструмент штучного інтелекту пропонує слова.'],
      ],
      brauchen: ['Що мені потрібно?', 'Tap for Words працює просто у браузері на телефоні, планшеті чи комп’ютері. Реєструватися не потрібно. На телефоні застосунок можна додати на початковий екран.'],
      languagesOffline: 'Доступно 13 мов. Після першого завантаження багато функцій працюють і без інтернету. Перевірте заздалегідь, чи озвучення працює на Вашому пристрої без інтернету.',
      wordOffline: 'Для необов’язкового пошуку слова з {anbieter} потрібен інтернет.',
      daten: ['Що відбувається з моїми даними?', 'Ваші фрази, фото, записи голосу, малюнки й картка афазії зберігаються на Вашому пристрої. Вони залишають його, коли Ви чимось ділитеся, зберігаєте копію або друкуєте.', 'Регулярно зберігайте копію даних, щоб відновити їх на іншому пристрої. Малюнки до копії не входять.', 'Сайт веде статистику відвідувань без відстежувальних файлів cookie. Ваші тексти, фото й записи голосу не збираються.'],
      dataWord: 'Коли Ви користуєтеся функцією «Знайти слово», Ваш опис надсилається до {anbieter} від {betreiber}. Не вводьте там особистих даних.',
      begleitung: ['Для фахівців і родин', 'Дізнайтеся, кому може підійти Tap for Words, як налаштувати його разом і які є обмеження.', 'Інформація для фахівців', 'Інформація для близьких'],
      therapie: ['Чи Tap for Words є терапією?', 'Ні. Tap for Words допомагає у розмовах. Він не замінює терапії та не ставить діагнозів.'],
      behind: ['Як з’явився Tap for Words', 'Tap for Words створив Marc Schraepler von Gerlach. Він живе в Австрії та працює цифровим архітектором, проєктує цифрові рішення. Він сам пережив крововилив у мозок.', 'Із цього досвіду виникла ідея простої, доступної всім допомоги у спілкуванні для людей з афазією. Tap for Words є незалежним некомерційним проєктом.'],
      tryOut: 'Спробувати Tap for Words',
      researchLink: 'Дослідження та наукові основи',
      sourceCode: 'Переглянути вихідний код',
    },
    forschung: {
      heading: 'Дослідження й дизайн',
      intro: 'Tap for Words є застосунком альтернативної та додаткової комунікації (АДК) для дорослих з афазією. Його дизайн спирається на дослідження афазії, АДК та цифрової доступності.',
      sources: 'Джерела',
      kurz: [
        ['Лише кілька великих плиток із малюнками на екрані. Їхню кількість і розмір можна змінити. Інші фрази є на наступних сторінках.'],
        ['Великі кнопки й проста навігація. Жести гортання не потрібні.'],
        ['Малюнки, текст, озвучення й малювання доповнюють одне одного. Власну дошку для спілкування можна надрукувати.'],
        ['Власні речення, особисті фото, записи голосу й порядок плиток, який можна змінити, роблять дошку особистою.'],
      ],
      austausch: ['Ви працюєте з дорослими з афазією?', 'Ми будемо раді Вашому досвіду, порадам і відгукам про Tap for Words як щоденну допомогу у спілкуванні.'],
    },
  },
  ru: {
    ueber: {
      intro: 'Tap for Words бесплатно и без рекламы помогает общаться взрослым с афазией. Приложение поддерживает в повседневных разговорах. Специалисты называют это альтернативной и дополнительной коммуникацией (АДК).',
      makeTitle: 'Что можно с ним делать?',
      eintraege: [
        ['Слушать фразы', 'Коснитесь картинки. Приложение покажет фразу и озвучит её.'],
        ['Писать свой текст', 'Напишите, что хотите сказать. Покажите это крупными буквами или озвучьте.'],
        ['Рисовать или писать рукой', 'Рисуйте пальцем картинки, числа или слова. Сразу покажите это кому-нибудь.'],
        ['Настроить приложение под себя', 'Создавайте плитки со своими словами, предложениями и фото. Вы или кто-то из близких можете добавить запись голоса. Меняйте размер и порядок плиток. Доску для общения можно распечатать.'],
        ['Показать карточку афазии', 'Карточка объясняет другим, что помогает вам в разговоре.'],
        ['Находить слова, которых не хватает', 'Опишите, что вы имеете в виду. Тогда откроется {anbieter}. Этот инструмент искусственного интеллекта предлагает слова.'],
      ],
      brauchen: ['Что мне нужно?', 'Tap for Words работает прямо в браузере на телефоне, планшете или компьютере. Регистрация не нужна. На телефоне приложение можно добавить на главный экран.'],
      languagesOffline: 'Доступно 13 языков. После первой загрузки многие функции работают и без интернета. Проверьте заранее, работает ли озвучивание на вашем устройстве без интернета.',
      wordOffline: 'Для необязательного поиска слова с {anbieter} нужен интернет.',
      daten: ['Что происходит с моими данными?', 'Ваши фразы, фото, записи голоса, рисунки и карточка афазии хранятся на вашем устройстве. Они покидают его, когда вы чем-то делитесь, сохраняете копию или печатаете.', 'Регулярно сохраняйте копию данных, чтобы восстановить их на другом устройстве. Рисунки в копию не входят.', 'Сайт ведёт статистику посещений без отслеживающих файлов cookie. Ваши тексты, фото и записи голоса не собираются.'],
      dataWord: 'Когда вы пользуетесь функцией «Найти слово», ваше описание отправляется в {anbieter} от {betreiber}. Не вводите там личных данных.',
      begleitung: ['Для специалистов и семей', 'Узнайте, кому может подойти Tap for Words, как настроить его вместе и какие есть ограничения.', 'Информация для специалистов', 'Информация для близких'],
      therapie: ['Является ли Tap for Words терапией?', 'Нет. Tap for Words помогает в разговорах. Приложение не заменяет терапию и не ставит диагнозов.'],
      behind: ['Как появился Tap for Words', 'Tap for Words создал Marc Schraepler von Gerlach. Он живёт в Австрии и работает цифровым архитектором, проектирует цифровые решения. Он сам пережил кровоизлияние в мозг.', 'Из этого опыта возникла идея простой, доступной всем помощи в общении для людей с афазией. Tap for Words является независимым некоммерческим проектом.'],
      tryOut: 'Попробовать Tap for Words',
      researchLink: 'Научные основы',
      sourceCode: 'Посмотреть исходный код',
    },
    forschung: {
      heading: 'Исследования и дизайн',
      intro: 'Tap for Words является приложением альтернативной и дополнительной коммуникации (АДК) для взрослых с афазией. Его дизайн опирается на исследования афазии, АДК и цифровой доступности.',
      sources: 'Источники',
      kurz: [
        ['Лишь несколько больших плиток с картинками на экране. Их количество и размер можно изменить. Другие фразы есть на следующих страницах.'],
        ['Большие кнопки и простая навигация. Жесты смахивания не нужны.'],
        ['Картинки, текст, озвучивание и рисование дополняют друг друга. Свою доску для общения можно распечатать.'],
        ['Свои предложения, личные фото, записи голоса и порядок плиток, который можно изменить, делают доску личной.'],
      ],
      austausch: ['Вы работаете со взрослыми с афазией?', 'Мы будем рады вашему опыту, советам и отзывам о Tap for Words как повседневной помощи в общении.'],
    },
  },
  zh: {
    ueber: {
      intro: 'Tap for Words 免费、没有广告，帮助成年失语症人士在日常谈话中沟通。专业上叫作辅助沟通（AAC）。',
      makeTitle: '可以用它做什么？',
      eintraege: [
        ['听句子', '点一张图。应用会显示句子并读出来。'],
        ['写自己的话', '写下您想说的话。用大字显示，或读出来。'],
        ['画画或手写', '用手指画图、写数字或写字，马上就能给别人看。'],
        ['按自己的需要调整', '用自己的词、句子和照片制作图卡。您或家人可以录音。可以改变图卡的大小和顺序。沟通板可以打印。'],
        ['出示失语症卡片', '卡片告诉别人，谈话时什么对您有帮助。'],
        ['找想不起来的词', '描述您的意思，然后会打开 {anbieter}。这个人工智能工具会给出一些词。'],
      ],
      brauchen: ['我需要什么？', 'Tap for Words 直接在手机、平板或电脑的浏览器里使用。不用注册。在手机上可以添加到主屏幕。'],
      languagesOffline: '有 13 种语言。第一次加载后，很多功能没有网络也能用。请提前试试，您的设备没有网络时能不能朗读。',
      wordOffline: '用 {anbieter} 找词是可选功能，需要网络。',
      daten: ['我的数据会怎样处理？', '您的句子、照片、录音、画和失语症卡片都保存在您的设备上。只有当您分享、备份或打印时，它们才会离开设备。', '请经常备份数据，这样换设备时可以恢复。备份不包括画。', '网站统计访问量，不使用跟踪 Cookie。我们不收集您的文字、照片和录音。'],
      dataWord: '使用“找词”时，您的描述会发送到 {betreiber} 的 {anbieter}。请不要在那里写个人信息。',
      begleitung: ['给专业人员和家人', '了解 Tap for Words 适合谁，怎样一起设置，有哪些限制。', '给专业人员的信息', '给家人的信息'],
      therapie: ['Tap for Words 是治疗吗？', '不是。Tap for Words 帮助谈话，不能代替治疗，也不做诊断。'],
      behind: ['Tap for Words 的由来', 'Tap for Words 由 Marc Schraepler von Gerlach 制作。他住在奥地利，是数字架构师，设计数字解决方案。他自己经历过脑出血。', '这段经历让他想到，要为失语症人士做一个简单、人人能用的沟通工具。Tap for Words 是独立的非商业项目。'],
      tryOut: '试用 Tap for Words',
      researchLink: '研究和科学依据',
      sourceCode: '查看源代码',
    },
    forschung: {
      heading: '研究和设计',
      intro: 'Tap for Words 是为成年失语症人士提供的辅助沟通（AAC）应用。它的设计参考了失语症、辅助沟通和数字无障碍方面的研究。',
      sources: '来源',
      kurz: [
        ['屏幕上只有几张大图卡。数量和大小可以改变。其他句子在后面的页面。'],
        ['大按钮，简单的操作。不需要滑动手势。'],
        ['图片、文字、朗读和画画互相补充。自己的沟通板可以打印。'],
        ['自己的句子、照片、录音和可以改变的图卡顺序，让沟通板更个人化。'],
      ],
      austausch: ['您的工作和成年失语症人士有关吗？', '欢迎告诉我们您使用 Tap for Words 的经验、建议和意见。'],
    },
  },
};

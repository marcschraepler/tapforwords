/**
 * Short copy of the public website: the column beside the phone frame, “About the app” and “For professionals”.
 * It says the facts of about.ts, story-texts.ts, professional-texts.ts and scope-texts.ts in fewer words; the details stay
 * there and are shown in the expandable sections. English is Marc's wording (27.12.2026).
 */
import type { Language } from './bases';

type Three<T> = [T, T, T];

export interface PublicTexts {
  /** The column on every screen of the app but the start page, and the labels of its rows. */
  tryIt: {
    subline: string;
    description: string;
    /** Without ads, without sign-up; the number of languages follows from `desktop.languages`. */
    benefits: [string, string];
    scan: string;
    draw: string;
    card: string;
    professionals: string;
  };
  /** What the column says beside the start page only, where most visitors arrive; the rest is that of `tryIt`. */
  home: {
    instruction: string;
    /** Write or draw; adapt it. */
    capabilities: [string, string];
    /** Takes the place of the first sentence where the build has “Lesen”. */
    withReading: string;
    qr: string;
    scan: string;
  };
  about: {
    helps: string;
    examples: string;
    /** Speak, express yourself, make it yours. */
    benefits: Three<[title: string, text: string]>;
    origin: string;
    features: string;
    families: string;
  };
  professionals: {
    intro: [what: string, role: string];
    use: [title: string, list: Three<string>];
    limits: [title: string, list: Three<string>];
    /** The five design decisions at a glance; `design.sections` in professional-texts.ts explains them in the same order. */
    principles: [string, string, string, string, string];
    research: string;
    design: string;
    guidelines: string;
    evaluation: string;
    resources: string;
    cardPdf: string;
    families: string;
    collaboration: string;
    exchange: string;
  };
}

export const PUBLIC_TEXTS: Record<Language, PublicTexts> = {
  de: {
    tryIt: {
      subline: 'Kostenlose Kommunikationshilfe für Erwachsene mit Aphasie.',
      description: 'Tippen Sie auf ein Bild. Die App spricht für Sie. Schreiben oder zeichnen Sie, was Sie mitteilen möchten.',
      benefits: ['Werbefrei', 'Ohne Anmeldung'],
      scan: 'Mit dem Handy scannen.',
      draw: 'Zeichnen',
      card: 'Aphasie-Ausweis',
      professionals: 'Für Fachpersonen und Forschende',
    },
    home: {
      instruction: '← Tippen Sie auf ein Bild. Die App zeigt den Satz und liest ihn vor.',
      capabilities: ['Schreiben oder zeichnen Sie.', 'Passen Sie Kacheln und Themen an Ihren Alltag an.'],
      withReading: 'Schreiben, zeichnen oder Texte vorlesen lassen.',
      qr: 'Auf dem Handy nutzen',
      scan: 'QR-Code scannen oder Link kopieren.',
    },
    about: {
      helps: 'Tap for Words hilft Erwachsenen mit Aphasie, sich im Alltag mitzuteilen.',
      examples: 'Ein Bedürfnis äußern. Eine Entscheidung treffen. An einem Gespräch teilnehmen.',
      benefits: [['Sprechen', 'Bilder antippen. Sätze zeigen und vorlesen lassen.'], ['Sich ausdrücken', 'Schreiben oder zeichnen, was Sie sagen möchten.'], ['Persönlich anpassen', 'Themen wählen und ordnen. Eigene Wörter, Sätze und Fotos nutzen.']],
      origin: 'Marc Schraepler von Gerlach entwickelte Tap for Words, nachdem er selbst einen Schlaganfall erlebt hatte. Das unabhängige Projekt verbindet persönliche Erfahrung mit Erkenntnissen aus der Forschung.',
      features: 'Alle Funktionen',
      families: 'Für Angehörige und Verbände',
    },
    professionals: {
      intro: ['Tap for Words ist eine kostenlose, browserbasierte App zur Unterstützten Kommunikation (UK) für Erwachsene mit Aphasie.', 'Sie ist als Ergänzung zu bestehenden Kommunikationsstrategien und zur Sprachtherapie gedacht.'],
      use: ['Einsatzbereich', ['Kommunikation im Alltag', 'Bedürfnisse und Wünsche ausdrücken', 'Unterstützte Gespräche']],
      limits: ['Grenzen', ['Kein Therapieangebot', 'Noch nicht klinisch untersucht', 'Nicht für Notrufe, medizinische Entscheidungen oder Einwilligungen']],
      principles: ['Individuell auswählbare Themen', 'Eigene Themen, Wörter, Fotos und Sätze', 'Bilder, Sprachausgabe, Schreiben und Zeichnen', 'Große, klar beschriftete Bedienelemente', 'Unterstützung für das Gegenüber'],
      research: 'Einzelne Gestaltungsentscheidungen stützen sich auf Forschung. Eine klinische Wirksamkeit von Tap for Words ist damit nicht belegt.',
      design: 'Gestaltungsentscheidungen und ihre Belege',
      guidelines: 'Fachliche Leitlinien',
      evaluation: 'Einsatz, Erprobung und offene Fragen',
      resources: 'Praktische Materialien',
      cardPdf: 'Fertiger Aphasie-Ausweis (PDF)',
      families: 'Informationen für Angehörige',
      collaboration: 'Forschung und Zusammenarbeit',
      exchange: 'Rückmeldungen aus Logopädie, Sprachtherapie, Rehabilitation und Forschung sind willkommen, ebenso unabhängige Untersuchungen.',
    },
  },
  en: {
    tryIt: {
      subline: 'Free communication aid for adults with aphasia.',
      description: 'Tap a picture. The app speaks for you. Write or draw what you want to say.',
      benefits: ['Ad-free', 'No sign-up'],
      scan: 'Scan with your phone.',
      draw: 'Draw what you mean',
      card: 'Aphasia card',
      professionals: 'For professionals and researchers',
    },
    home: {
      instruction: '← Tap a picture. The app shows the phrase and reads it aloud.',
      capabilities: ['Write or draw.', 'Adapt tiles and topics to your everyday life.'],
      withReading: 'Write, draw or have texts read aloud.',
      qr: 'Use it on your phone',
      scan: 'Scan the code or copy the link.',
    },
    about: {
      helps: 'Tap for Words helps adults with aphasia communicate in everyday life.',
      examples: 'Express a need. Make a choice. Take part in a conversation.',
      benefits: [['Speak', 'Tap pictures. Show phrases and hear them aloud.'], ['Express yourself', 'Write or draw what you want to say.'], ['Make it yours', 'Choose and arrange topics. Use your own words, phrases and photos.']],
      origin: 'Marc Schraepler von Gerlach created Tap for Words after experiencing a stroke himself. It is an independent project informed by lived experience and research.',
      features: 'All features',
      families: 'For families and associations',
    },
    professionals: {
      intro: ['Tap for Words is a free, browser-based augmentative and alternative communication (AAC) tool for adults with aphasia.', 'It is designed to complement existing communication strategies and speech-language pathology services.'],
      use: ['Intended use', ['Everyday communication', 'Expressing needs and preferences', 'Supported conversations']],
      limits: ['Limitations', ['Not a therapy tool', 'Not yet evaluated in a clinical study', 'Not for emergencies, medical decisions or consent']],
      principles: ['Individually selectable topics', 'Personal topics, words, photos and phrases', 'Pictures, speech, writing and drawing', 'Large, clearly labeled controls', 'Support for communication partners'],
      research: 'Research informs individual design decisions. This does not establish the clinical effectiveness of Tap for Words.',
      design: 'Design decisions and supporting evidence',
      guidelines: 'Professional guidelines',
      evaluation: 'Use, evaluation and open questions',
      resources: 'Practical resources',
      cardPdf: 'Ready-made aphasia card (PDF)',
      families: 'Information for families',
      collaboration: 'Research and collaboration',
      exchange: 'Feedback from speech-language pathologists, rehabilitation professionals and researchers is welcome, as is independent evaluation.',
    },
  },
  fr: {
    tryIt: {
      subline: 'Aide à la communication gratuite pour les adultes vivant avec une aphasie.',
      description: 'Touchez une image. L’application parle pour vous. Écrivez ou dessinez ce que vous voulez dire.',
      benefits: ['Sans publicité', 'Sans inscription'],
      scan: 'Scannez avec votre téléphone.',
      draw: 'Dessiner',
      card: 'Carte d’aphasie',
      professionals: 'Pour les professionnels et les chercheurs',
    },
    home: {
      instruction: '← Touchez une image. L’application affiche la phrase et la lit à voix haute.',
      capabilities: ['Écrivez ou dessinez.', 'Adaptez les cases et les thèmes à votre quotidien.'],
      withReading: 'Écrivez, dessinez ou faites-vous lire des textes.',
      qr: 'Utiliser sur votre téléphone',
      scan: 'Scannez le code ou copiez le lien.',
    },
    about: {
      helps: 'Tap for Words aide les adultes vivant avec une aphasie à communiquer au quotidien.',
      examples: 'Exprimer un besoin. Faire un choix. Participer à une conversation.',
      benefits: [['Parler', 'Toucher des images. Afficher et écouter des phrases.'], ['S’exprimer', 'Écrire ou dessiner ce que vous voulez dire.'], ['Personnaliser', 'Choisir et disposer les thèmes. Utiliser vos mots, vos phrases et vos photos.']],
      origin: 'Marc Schraepler von Gerlach a créé Tap for Words après avoir lui-même vécu un AVC. Ce projet indépendant s’appuie sur l’expérience vécue et les connaissances issues de la recherche.',
      features: 'Toutes les fonctions',
      families: 'Pour les proches et les associations',
    },
    professionals: {
      intro: ['Tap for Words est une application gratuite de communication alternative et améliorée (CAA) pour les adultes vivant avec une aphasie. Elle s’utilise dans le navigateur.', 'Elle est conçue pour compléter les stratégies de communication existantes et la prise en charge orthophonique ou logopédique.'],
      use: ['Usage prévu', ['Communication au quotidien', 'Expression des besoins et des préférences', 'Conversations accompagnées']],
      limits: ['Limites', ['Pas un outil de thérapie', 'Pas encore évaluée dans une étude clinique', 'Pas pour les urgences, les décisions médicales ou les consentements']],
      principles: ['Des thèmes à choisir individuellement', 'Thèmes, mots, photos et phrases personnels', 'Images, voix, écriture et dessin', 'Grandes commandes aux libellés clairs', 'Soutien pour les interlocuteurs'],
      research: 'La recherche éclaire certains choix de conception. Cela ne démontre pas l’efficacité clinique de Tap for Words.',
      design: 'Choix de conception et éléments à l’appui',
      guidelines: 'Recommandations professionnelles',
      evaluation: 'Usage, évaluation et questions ouvertes',
      resources: 'Ressources pratiques',
      cardPdf: 'Carte d’aphasie prête à imprimer (PDF)',
      families: 'Informations pour les proches',
      collaboration: 'Recherche et collaboration',
      exchange: 'Les retours des orthophonistes et logopédistes, des professionnels de la rééducation et des chercheurs sont les bienvenus, tout comme les évaluations indépendantes.',
    },
  },
  it: {
    tryIt: {
      subline: 'Aiuto gratuito per comunicare, per adulti con afasia.',
      description: 'Tocchi un’immagine. L’app parla per Lei. Scriva o disegni quello che vuole dire.',
      benefits: ['Senza pubblicità', 'Senza registrazione'],
      scan: 'Inquadri il codice con il telefono.',
      draw: 'Disegnare',
      card: 'Scheda afasia',
      professionals: 'Per professionisti e ricercatori',
    },
    home: {
      instruction: '← Tocchi un’immagine. L’app mostra la frase e la legge ad alta voce.',
      capabilities: ['Scriva o disegni.', 'Adatti caselle e temi alla Sua vita di ogni giorno.'],
      withReading: 'Scriva, disegni o si faccia leggere dei testi.',
      qr: 'Usare sul telefono',
      scan: 'Inquadri il codice o copi il link.',
    },
    about: {
      helps: 'Tap for Words aiuta gli adulti con afasia a comunicare nella vita di ogni giorno.',
      examples: 'Esprimere un bisogno. Fare una scelta. Partecipare a una conversazione.',
      benefits: [['Parlare', 'Toccare le immagini. Mostrare e ascoltare le frasi.'], ['Esprimersi', 'Scrivere o disegnare quello che vuole dire.'], ['Personalizzare', 'Scegliere e ordinare i temi. Usare parole, frasi e foto Sue.']],
      origin: 'Marc Schraepler von Gerlach ha creato Tap for Words dopo aver avuto lui stesso un ictus. È un progetto indipendente che unisce esperienza vissuta e conoscenze scientifiche.',
      features: 'Tutte le funzioni',
      families: 'Per familiari e associazioni',
    },
    professionals: {
      intro: ['Tap for Words è un’app gratuita di Comunicazione Aumentativa Alternativa (CAA) per adulti con afasia. Si usa nel browser.', 'È pensata per integrare le strategie di comunicazione già presenti e la logopedia.'],
      use: ['Uso previsto', ['Comunicazione quotidiana', 'Esprimere bisogni e preferenze', 'Conversazioni con un sostegno']],
      limits: ['Limiti', ['Non è uno strumento di terapia', 'Non ancora valutata in uno studio clinico', 'Non per emergenze, decisioni mediche o consensi']],
      principles: ['Temi da scegliere individualmente', 'Temi, parole, foto e frasi personali', 'Immagini, voce, scrittura e disegno', 'Comandi grandi con etichette chiare', 'Sostegno per chi partecipa alla conversazione'],
      research: 'La ricerca orienta singole scelte di progettazione. Questo non dimostra l’efficacia clinica di Tap for Words.',
      design: 'Scelte di progettazione e studi di riferimento',
      guidelines: 'Linee guida professionali',
      evaluation: 'Uso, valutazione e domande aperte',
      resources: 'Materiali pratici',
      cardPdf: 'Scheda afasia pronta (PDF)',
      families: 'Indicazioni per i familiari',
      collaboration: 'Ricerca e collaborazione',
      exchange: 'Sono benvenuti i commenti di logopedisti, professionisti della riabilitazione e ricercatori, così come le valutazioni indipendenti.',
    },
  },
  sv: {
    tryIt: {
      subline: 'Gratis kommunikationsstöd för vuxna med afasi.',
      description: 'Tryck på en bild. Appen talar åt dig. Skriv eller rita det du vill säga.',
      benefits: ['Utan reklam', 'Utan konto'],
      scan: 'Skanna med mobilen.',
      draw: 'Rita',
      card: 'Afasikort',
      professionals: 'För yrkesverksamma och forskare',
    },
    home: {
      instruction: '← Tryck på en bild. Appen visar meningen och läser upp den.',
      capabilities: ['Skriv eller rita.', 'Anpassa rutor och ämnen efter din vardag.'],
      withReading: 'Skriv, rita eller få texter upplästa.',
      qr: 'Använd i mobilen',
      scan: 'Skanna koden eller kopiera länken.',
    },
    about: {
      helps: 'Tap for Words hjälper vuxna med afasi att kommunicera i vardagen.',
      examples: 'Uttrycka ett behov. Göra ett val. Delta i ett samtal.',
      benefits: [['Tala', 'Tryck på bilder. Visa meningar och få dem upplästa.'], ['Uttryck dig', 'Skriv eller rita det du vill säga.'], ['Gör den till din', 'Välj och ordna ämnen. Använd egna ord, meningar och foton.']],
      origin: 'Marc Schraepler von Gerlach skapade Tap for Words efter att själv ha haft en stroke. Det är ett oberoende projekt som vägleds av egen erfarenhet och forskning.',
      features: 'Alla funktioner',
      families: 'För närstående och föreningar',
    },
    professionals: {
      intro: ['Tap for Words är en gratis, webbläsarbaserad app för alternativ och kompletterande kommunikation (AKK) för vuxna med afasi.', 'Den är avsedd att komplettera befintliga kommunikationsstrategier och logopediska insatser.'],
      use: ['Avsedd användning', ['Kommunikation i vardagen', 'Uttrycka behov och önskemål', 'Samtal med stöd']],
      limits: ['Begränsningar', ['Inget behandlingsverktyg', 'Ännu inte utvärderad i en klinisk studie', 'Inte för nödsituationer, medicinska beslut eller samtycke']],
      principles: ['Ämnen som väljs individuellt', 'Egna ämnen, ord, foton och meningar', 'Bilder, tal, skrift och teckning', 'Stora knappar med tydlig text', 'Stöd för samtalspartner'],
      research: 'Forskning vägleder enskilda designbeslut. Det innebär inte att Tap for Words har en bevisad klinisk effekt.',
      design: 'Designbeslut och underlag',
      guidelines: 'Professionella riktlinjer',
      evaluation: 'Användning, utvärdering och öppna frågor',
      resources: 'Praktiskt material',
      cardPdf: 'Färdigt afasikort (PDF)',
      families: 'Information för närstående',
      collaboration: 'Forskning och samarbete',
      exchange: 'Återkoppling från logopeder, rehabiliteringspersonal och forskare är välkommen, liksom oberoende utvärderingar.',
    },
  },
  es: {
    tryIt: {
      subline: 'Ayuda gratuita para comunicarse, para adultos con afasia.',
      description: 'Toque una imagen. La aplicación habla por usted. Escriba o dibuje lo que quiere decir.',
      benefits: ['Sin anuncios', 'Sin registro'],
      scan: 'Escanee el código con su móvil.',
      draw: 'Dibujar',
      card: 'Tarjeta de afasia',
      professionals: 'Para profesionales e investigadores',
    },
    home: {
      instruction: '← Toque una imagen. La aplicación muestra la frase y la lee en voz alta.',
      capabilities: ['Escriba o dibuje.', 'Adapte las casillas y los temas a su día a día.'],
      withReading: 'Escriba, dibuje o escuche textos leídos en voz alta.',
      qr: 'Usar en el móvil',
      scan: 'Escanee el código o copie el enlace.',
    },
    about: {
      helps: 'Tap for Words ayuda a los adultos con afasia a comunicarse en el día a día.',
      examples: 'Expresar una necesidad. Tomar una decisión. Participar en una conversación.',
      benefits: [['Hablar', 'Tocar imágenes. Mostrar y escuchar frases.'], ['Expresarse', 'Escribir o dibujar lo que quiere decir.'], ['Hacerla suya', 'Elegir y ordenar los temas. Usar sus propias palabras, frases y fotos.']],
      origin: 'Marc Schraepler von Gerlach creó Tap for Words después de sufrir él mismo un ictus. Es un proyecto independiente que une la experiencia vivida y los conocimientos de la investigación.',
      features: 'Todas las funciones',
      families: 'Para familiares y asociaciones',
    },
    professionals: {
      intro: ['Tap for Words es una aplicación gratuita de comunicación aumentativa y alternativa (CAA) para adultos con afasia. Se usa en el navegador.', 'Está pensada para complementar las estrategias de comunicación existentes y la logopedia.'],
      use: ['Uso previsto', ['Comunicación diaria', 'Expresar necesidades y preferencias', 'Conversaciones con apoyo']],
      limits: ['Límites', ['No es una herramienta de terapia', 'Todavía no evaluada en un estudio clínico', 'No apta para emergencias, decisiones médicas ni consentimientos']],
      principles: ['Temas que se eligen individualmente', 'Temas, palabras, fotos y frases propios', 'Imágenes, voz, escritura y dibujo', 'Controles grandes con textos claros', 'Apoyo para los interlocutores'],
      research: 'La investigación orienta decisiones de diseño concretas. Esto no demuestra la eficacia clínica de Tap for Words.',
      design: 'Decisiones de diseño y estudios que las respaldan',
      guidelines: 'Directrices profesionales',
      evaluation: 'Uso, evaluación y preguntas abiertas',
      resources: 'Materiales prácticos',
      cardPdf: 'Tarjeta de afasia lista (PDF)',
      families: 'Información para familiares',
      collaboration: 'Investigación y colaboración',
      exchange: 'Los comentarios de logopedas, profesionales de la rehabilitación e investigadores son bienvenidos, al igual que las evaluaciones independientes.',
    },
  },
  pt: {
    tryIt: {
      subline: 'Recurso de comunicação gratuito para adultos com afasia.',
      description: 'Toque em uma imagem. O aplicativo fala por você. Escreva ou desenhe o que você quer dizer.',
      benefits: ['Sem anúncios', 'Sem cadastro'],
      scan: 'Escaneie o código com seu celular.',
      draw: 'Desenhar',
      card: 'Cartão de afasia',
      professionals: 'Para profissionais e pesquisadores',
    },
    home: {
      instruction: '← Toque em uma imagem. O aplicativo mostra a frase e a lê em voz alta.',
      capabilities: ['Escreva ou desenhe.', 'Adapte os blocos e os temas ao seu dia a dia.'],
      withReading: 'Escreva, desenhe ou ouça textos em voz alta.',
      qr: 'Use no celular',
      scan: 'Escaneie o código ou copie o link.',
    },
    about: {
      helps: 'O Tap for Words ajuda adultos com afasia a se comunicar no dia a dia.',
      examples: 'Expressar uma necessidade. Fazer uma escolha. Participar de uma conversa.',
      benefits: [['Falar', 'Tocar em imagens. Mostrar e ouvir frases.'], ['Expressar-se', 'Escrever ou desenhar o que você quer dizer.'], ['Do seu jeito', 'Escolher e organizar os temas. Usar suas próprias palavras, frases e fotos.']],
      origin: 'Marc Schraepler von Gerlach criou o Tap for Words depois de ele mesmo ter tido um AVC. É um projeto independente que une a experiência vivida e o conhecimento da pesquisa.',
      features: 'Todas as funções',
      families: 'Para familiares e associações',
    },
    professionals: {
      intro: ['O Tap for Words é um aplicativo gratuito de comunicação aumentativa e alternativa (CAA) para adultos com afasia. Ele funciona no navegador.', 'Foi pensado para complementar as estratégias de comunicação existentes e a fonoaudiologia.'],
      use: ['Uso previsto', ['Comunicação no dia a dia', 'Expressar necessidades e preferências', 'Conversas com apoio']],
      limits: ['Limites', ['Não é uma ferramenta de terapia', 'Ainda não avaliado em um estudo clínico', 'Não serve para emergências, decisões médicas ou consentimentos']],
      principles: ['Temas escolhidos individualmente', 'Temas, palavras, fotos e frases próprios', 'Imagens, voz, escrita e desenho', 'Controles grandes com textos claros', 'Apoio para os interlocutores'],
      research: 'A pesquisa orienta decisões de design específicas. Isso não comprova a eficácia clínica do Tap for Words.',
      design: 'Decisões de design e estudos de apoio',
      guidelines: 'Diretrizes profissionais',
      evaluation: 'Uso, avaliação e questões em aberto',
      resources: 'Materiais práticos',
      cardPdf: 'Cartão de afasia pronto (PDF)',
      families: 'Informações para familiares',
      collaboration: 'Pesquisa e colaboração',
      exchange: 'Comentários de fonoaudiólogos, profissionais de reabilitação e pesquisadores são bem-vindos, assim como avaliações independentes.',
    },
  },
  nl: {
    tryIt: {
      subline: 'Gratis communicatiehulp voor volwassenen met afasie.',
      description: 'Tik op een afbeelding. De app spreekt voor u. Schrijf of teken wat u wilt zeggen.',
      benefits: ['Zonder reclame', 'Zonder account'],
      scan: 'Scan met uw telefoon.',
      draw: 'Tekenen',
      card: 'Afasiekaart',
      professionals: 'Voor professionals en onderzoekers',
    },
    home: {
      instruction: '← Tik op een afbeelding. De app toont de zin en leest hem voor.',
      capabilities: ['Schrijf of teken.', 'Pas tegels en onderwerpen aan uw dagelijks leven aan.'],
      withReading: 'Schrijf, teken of laat teksten voorlezen.',
      qr: 'Gebruiken op uw telefoon',
      scan: 'Scan de code of kopieer de link.',
    },
    about: {
      helps: 'Tap for Words helpt volwassenen met afasie om in het dagelijks leven te communiceren.',
      examples: 'Een behoefte uiten. Een keuze maken. Meedoen aan een gesprek.',
      benefits: [['Spreken', 'Op afbeeldingen tikken. Zinnen tonen en laten voorlezen.'], ['Uzelf uiten', 'Schrijven of tekenen wat u wilt zeggen.'], ['Persoonlijk maken', 'Onderwerpen kiezen en ordenen. Eigen woorden, zinnen en foto’s gebruiken.']],
      origin: 'Marc Schraepler von Gerlach maakte Tap for Words nadat hij zelf een beroerte had gehad. Het is een onafhankelijk project dat eigen ervaring en kennis uit onderzoek verbindt.',
      features: 'Alle functies',
      families: 'Voor naasten en verenigingen',
    },
    professionals: {
      intro: ['Tap for Words is een gratis app voor ondersteunde communicatie (OC) voor volwassenen met afasie. De app werkt in de browser.', 'De app is bedoeld als aanvulling op bestaande communicatiestrategieën en logopedie.'],
      use: ['Beoogd gebruik', ['Dagelijkse communicatie', 'Behoeften en wensen uitdrukken', 'Ondersteunde gesprekken']],
      limits: ['Beperkingen', ['Geen therapiemiddel', 'Nog niet geëvalueerd in een klinische studie', 'Niet voor noodgevallen, medische beslissingen of toestemming']],
      principles: ['Onderwerpen naar eigen keuze', 'Eigen onderwerpen, woorden, foto’s en zinnen', 'Afbeeldingen, spraak, schrijven en tekenen', 'Grote knoppen met duidelijke tekst', 'Ondersteuning voor gesprekspartners'],
      research: 'Afzonderlijke ontwerpkeuzes steunen op onderzoek. Daarmee is de klinische werkzaamheid van Tap for Words niet aangetoond.',
      design: 'Ontwerpkeuzes en onderbouwing',
      guidelines: 'Professionele richtlijnen',
      evaluation: 'Gebruik, evaluatie en open vragen',
      resources: 'Praktische materialen',
      cardPdf: 'Kant-en-klare afasiekaart (PDF)',
      families: 'Informatie voor naasten',
      collaboration: 'Onderzoek en samenwerking',
      exchange: 'Feedback van logopedisten, revalidatieprofessionals en onderzoekers is welkom, net als onafhankelijke evaluaties.',
    },
  },
  pl: {
    tryIt: {
      subline: 'Bezpłatna pomoc w komunikacji dla dorosłych z afazją.',
      description: 'Dotknij obrazka. Aplikacja mówi za Ciebie. Napisz lub narysuj, co chcesz powiedzieć.',
      benefits: ['Bez reklam', 'Bez rejestracji'],
      scan: 'Zeskanuj kod telefonem.',
      draw: 'Rysowanie',
      card: 'Karta afazji',
      professionals: 'Dla specjalistów i badaczy',
    },
    home: {
      instruction: '← Dotknij obrazka. Aplikacja pokaże zdanie i je przeczyta.',
      capabilities: ['Pisz lub rysuj.', 'Dopasuj kafelki i tematy do swojej codzienności.'],
      withReading: 'Pisz, rysuj lub słuchaj czytanych tekstów.',
      qr: 'Używaj na telefonie',
      scan: 'Zeskanuj kod lub skopiuj link.',
    },
    about: {
      helps: 'Tap for Words pomaga dorosłym z afazją porozumiewać się na co dzień.',
      examples: 'Wyrazić potrzebę. Dokonać wyboru. Wziąć udział w rozmowie.',
      benefits: [['Mów', 'Dotykaj obrazków. Pokazuj zdania i słuchaj ich.'], ['Wyrażaj siebie', 'Napisz lub narysuj, co chcesz powiedzieć.'], ['Dopasuj do siebie', 'Wybieraj i układaj tematy. Używaj własnych słów, zdań i zdjęć.']],
      origin: 'Marc Schraepler von Gerlach stworzył Tap for Words po tym, jak sam przeszedł udar. To niezależny projekt, który łączy osobiste doświadczenie i wiedzę z badań.',
      features: 'Wszystkie funkcje',
      families: 'Dla bliskich i stowarzyszeń',
    },
    professionals: {
      intro: ['Tap for Words to bezpłatna aplikacja do komunikacji wspomagającej i alternatywnej (AAC) dla dorosłych z afazją. Działa w przeglądarce.', 'Ma uzupełniać dotychczasowe strategie komunikacji i terapię logopedyczną.'],
      use: ['Przeznaczenie', ['Codzienna komunikacja', 'Wyrażanie potrzeb i preferencji', 'Rozmowy ze wsparciem']],
      limits: ['Ograniczenia', ['To nie jest narzędzie terapii', 'Jeszcze nieoceniona w badaniu klinicznym', 'Nie do nagłych wypadków, decyzji medycznych ani udzielania zgody']],
      principles: ['Tematy wybierane indywidualnie', 'Własne tematy, słowa, zdjęcia i zdania', 'Obrazki, mowa, pisanie i rysowanie', 'Duże, wyraźnie opisane przyciski', 'Wsparcie dla rozmówców'],
      research: 'Poszczególne decyzje projektowe opierają się na badaniach. Nie potwierdza to skuteczności klinicznej Tap for Words.',
      design: 'Decyzje projektowe i ich podstawy',
      guidelines: 'Wytyczne specjalistyczne',
      evaluation: 'Zastosowanie, ocena i otwarte pytania',
      resources: 'Praktyczne materiały',
      cardPdf: 'Gotowa karta afazji (PDF)',
      families: 'Informacje dla bliskich',
      collaboration: 'Badania i współpraca',
      exchange: 'Mile widziane są opinie logopedów, specjalistów rehabilitacji i badaczy, a także niezależne badania.',
    },
  },
  tr: {
    tryIt: {
      subline: 'Afazili yetişkinler için ücretsiz iletişim yardımcısı.',
      description: 'Bir resme dokunun. Uygulama sizin yerinize konuşur. Söylemek istediğinizi yazın ya da çizin.',
      benefits: ['Reklamsız', 'Kayıt yok'],
      scan: 'Telefonunuzla tarayın.',
      draw: 'Çizim',
      card: 'Afazi kartı',
      professionals: 'Uzmanlar ve araştırmacılar için',
    },
    home: {
      instruction: '← Bir resme dokunun. Uygulama cümleyi gösterir ve sesli okur.',
      capabilities: ['Yazın ya da çizin.', 'Kutucukları ve konuları günlük hayatınıza uyarlayın.'],
      withReading: 'Yazın, çizin ya da metinleri sesli dinleyin.',
      qr: 'Telefonunuzda kullanın',
      scan: 'Kodu tarayın ya da bağlantıyı kopyalayın.',
    },
    about: {
      helps: 'Tap for Words, afazili yetişkinlerin günlük hayatta iletişim kurmasına yardım eder.',
      examples: 'Bir ihtiyacı dile getirmek. Bir seçim yapmak. Bir sohbete katılmak.',
      benefits: [['Konuşun', 'Resimlere dokunun. Cümleleri gösterin ve dinleyin.'], ['Kendinizi ifade edin', 'Söylemek istediğinizi yazın ya da çizin.'], ['Kendinize göre düzenleyin', 'Konuları seçin ve sıralayın. Kendi kelimelerinizi, cümlelerinizi ve fotoğraflarınızı kullanın.']],
      origin: 'Marc Schraepler von Gerlach, Tap for Words’ü kendisi inme geçirdikten sonra geliştirdi. Bu bağımsız proje, kişisel deneyimi ve araştırma bulgularını bir araya getirir.',
      features: 'Tüm özellikler',
      families: 'Yakınlar ve dernekler için',
    },
    professionals: {
      intro: ['Tap for Words, afazili yetişkinler için ücretsiz, tarayıcıda çalışan bir alternatif ve destekleyici iletişim (ADİ) uygulamasıdır.', 'Var olan iletişim stratejilerini ve dil ve konuşma terapisini tamamlamak için tasarlanmıştır.'],
      use: ['Kullanım amacı', ['Günlük iletişim', 'İhtiyaçları ve tercihleri ifade etmek', 'Destekli konuşmalar']],
      limits: ['Sınırlar', ['Terapi aracı değildir', 'Henüz klinik bir çalışmada değerlendirilmedi', 'Acil durumlar, tıbbi kararlar ya da onay vermek için değildir']],
      principles: ['Kişiye göre seçilebilen konular', 'Kişisel konular, kelimeler, fotoğraflar ve cümleler', 'Resimler, sesli okuma, yazma ve çizim', 'Büyük ve açıkça adlandırılmış düğmeler', 'İletişim kurulan kişiler için destek'],
      research: 'Araştırmalar tek tek tasarım kararlarına yön verir. Bu, Tap for Words’ün klinik etkinliğini kanıtlamaz.',
      design: 'Tasarım kararları ve dayanakları',
      guidelines: 'Mesleki kılavuzlar',
      evaluation: 'Kullanım, değerlendirme ve açık sorular',
      resources: 'Pratik materyaller',
      cardPdf: 'Hazır afazi kartı (PDF)',
      families: 'Yakınlar için bilgi',
      collaboration: 'Araştırma ve iş birliği',
      exchange: 'Dil ve konuşma terapistlerinin, rehabilitasyon uzmanlarının ve araştırmacıların geri bildirimleri ile bağımsız değerlendirmeler memnuniyetle karşılanır.',
    },
  },
  uk: {
    tryIt: {
      subline: 'Безкоштовна допомога у спілкуванні для дорослих з афазією.',
      description: 'Торкніться малюнка. Застосунок говорить за Вас. Напишіть або намалюйте, що хочете сказати.',
      benefits: ['Без реклами', 'Без реєстрації'],
      scan: 'Скануйте телефоном.',
      draw: 'Малювання',
      card: 'Картка афазії',
      professionals: 'Для фахівців і дослідників',
    },
    home: {
      instruction: '← Торкніться малюнка. Застосунок покаже фразу й озвучить її.',
      capabilities: ['Пишіть або малюйте.', 'Пристосуйте плитки й теми до свого щоденного життя.'],
      withReading: 'Пишіть, малюйте або слухайте озвучені тексти.',
      qr: 'Користуйтеся на телефоні',
      scan: 'Скануйте код або скопіюйте посилання.',
    },
    about: {
      helps: 'Tap for Words допомагає дорослим з афазією спілкуватися у щоденному житті.',
      examples: 'Висловити потребу. Зробити вибір. Взяти участь у розмові.',
      benefits: [['Говорити', 'Торкайтеся малюнків. Показуйте й слухайте фрази.'], ['Висловитися', 'Напишіть або намалюйте, що хочете сказати.'], ['Налаштувати для себе', 'Вибирайте й упорядковуйте теми. Використовуйте власні слова, фрази та фото.']],
      origin: 'Marc Schraepler von Gerlach створив Tap for Words після того, як сам пережив інсульт. Це незалежний проєкт, що поєднує особистий досвід і знання з досліджень.',
      features: 'Усі функції',
      families: 'Для близьких і спільнот',
    },
    professionals: {
      intro: ['Tap for Words є безкоштовним застосунком альтернативної та додаткової комунікації (АДК) для дорослих з афазією. Він працює у браузері.', 'Він має доповнювати наявні стратегії спілкування та логопедичну терапію.'],
      use: ['Призначення', ['Щоденне спілкування', 'Висловлення потреб і побажань', 'Розмови з підтримкою']],
      limits: ['Обмеження', ['Не є засобом терапії', 'Ще не оцінювався в клінічному дослідженні', 'Не для екстрених випадків, медичних рішень чи надання згоди']],
      principles: ['Теми на індивідуальний вибір', 'Власні теми, слова, фото та фрази', 'Малюнки, озвучення, письмо й малювання', 'Великі кнопки з чіткими підписами', 'Підтримка для співрозмовників'],
      research: 'Окремі рішення щодо дизайну спираються на дослідження. Це не доводить клінічної ефективності Tap for Words.',
      design: 'Рішення щодо дизайну та їх обґрунтування',
      guidelines: 'Професійні настанови',
      evaluation: 'Використання, оцінювання та відкриті питання',
      resources: 'Практичні матеріали',
      cardPdf: 'Готова картка афазії (PDF)',
      families: 'Інформація для близьких',
      collaboration: 'Дослідження та співпраця',
      exchange: 'Відгуки логопедів, фахівців з реабілітації та дослідників вітаються, як і незалежне оцінювання.',
    },
  },
  ru: {
    tryIt: {
      subline: 'Бесплатная помощь в общении для взрослых с афазией.',
      description: 'Коснитесь картинки. Приложение говорит за вас. Напишите или нарисуйте, что хотите сказать.',
      benefits: ['Без рекламы', 'Без регистрации'],
      scan: 'Отсканируйте телефоном.',
      draw: 'Рисование',
      card: 'Карточка афазии',
      professionals: 'Для специалистов и исследователей',
    },
    home: {
      instruction: '← Коснитесь картинки. Приложение покажет фразу и озвучит её.',
      capabilities: ['Пишите или рисуйте.', 'Приспособьте плитки и темы к своей повседневной жизни.'],
      withReading: 'Пишите, рисуйте или слушайте озвученные тексты.',
      qr: 'Пользуйтесь на телефоне',
      scan: 'Отсканируйте код или скопируйте ссылку.',
    },
    about: {
      helps: 'Tap for Words помогает взрослым с афазией общаться в повседневной жизни.',
      examples: 'Выразить потребность. Сделать выбор. Принять участие в разговоре.',
      benefits: [['Говорить', 'Касайтесь картинок. Показывайте и слушайте фразы.'], ['Выразить себя', 'Напишите или нарисуйте, что хотите сказать.'], ['Настроить под себя', 'Выбирайте и упорядочивайте темы. Используйте свои слова, фразы и фото.']],
      origin: 'Marc Schraepler von Gerlach создал Tap for Words после того, как сам перенёс инсульт. Это независимый проект, который соединяет личный опыт и знания из исследований.',
      features: 'Все функции',
      families: 'Для близких и объединений',
    },
    professionals: {
      intro: ['Tap for Words является бесплатным приложением альтернативной и дополнительной коммуникации (АДК) для взрослых с афазией. Оно работает в браузере.', 'Оно призвано дополнять имеющиеся стратегии общения и занятия с логопедом.'],
      use: ['Назначение', ['Повседневное общение', 'Выражение потребностей и предпочтений', 'Разговоры с поддержкой']],
      limits: ['Ограничения', ['Не является средством терапии', 'Ещё не оценивалось в клиническом исследовании', 'Не для экстренных случаев, медицинских решений и выражения согласия']],
      principles: ['Темы на индивидуальный выбор', 'Свои темы, слова, фото и фразы', 'Картинки, озвучивание, письмо и рисование', 'Крупные кнопки с понятными подписями', 'Поддержка для собеседников'],
      research: 'Отдельные решения в дизайне опираются на исследования. Это не доказывает клиническую эффективность Tap for Words.',
      design: 'Решения в дизайне и их обоснование',
      guidelines: 'Профессиональные рекомендации',
      evaluation: 'Использование, оценка и открытые вопросы',
      resources: 'Практические материалы',
      cardPdf: 'Готовая карточка афазии (PDF)',
      families: 'Информация для близких',
      collaboration: 'Исследования и сотрудничество',
      exchange: 'Отзывы логопедов, специалистов по реабилитации и исследователей приветствуются, как и независимая оценка.',
    },
  },
  zh: {
    tryIt: {
      subline: '为成年失语症人士提供的免费沟通工具。',
      description: '点一张图片。应用替您说出来。也可以把想说的写出来或画出来。',
      benefits: ['没有广告', '无需注册'],
      scan: '用手机扫描。',
      draw: '画画',
      card: '失语症卡片',
      professionals: '给专业人员和研究人员',
    },
    home: {
      instruction: '← 点一张图。应用会显示句子并读出来。',
      capabilities: ['写一写，或画一画。', '按您的日常生活调整图卡和主题。'],
      withReading: '写一写、画一画，或让应用朗读文字。',
      qr: '在手机上使用',
      scan: '扫描二维码，或复制链接。',
    },
    about: {
      helps: 'Tap for Words 帮助成年失语症人士在日常生活中沟通。',
      examples: '表达需要。做出选择。参与谈话。',
      benefits: [['说话', '点图片，显示句子并朗读。'], ['表达自己', '写下或画出想说的话。'], ['个人化', '选择和排列主题，使用自己的词语、句子和照片。']],
      origin: 'Marc Schraepler von Gerlach 自己经历中风之后，开发了 Tap for Words。这是一个独立项目，结合了亲身经历和科学研究。',
      features: '所有功能',
      families: '给家人和协会',
    },
    professionals: {
      intro: ['Tap for Words 是为成年失语症人士设计的免费辅助沟通（AAC）工具，在浏览器中使用。', '它用来补充现有的沟通策略和言语治疗。'],
      use: ['用途', ['日常沟通', '表达需要和愿望', '有人支持的谈话']],
      limits: ['局限', ['不是治疗工具', '尚未在临床研究中接受评估', '不用于紧急情况、医疗决定或签字同意']],
      principles: ['可以按个人需要选择主题', '自己的主题、词语、照片和句子', '图片、朗读、书写和画画', '按钮大，文字清楚', '支持沟通伙伴'],
      research: '科学研究为具体的设计决定提供参考。这并不证明 Tap for Words 具有临床效果。',
      design: '设计决定及其依据',
      guidelines: '专业指南',
      evaluation: '使用、评估和未解决的问题',
      resources: '实用资料',
      cardPdf: '现成的失语症卡片（PDF）',
      families: '给家人的信息',
      collaboration: '研究与合作',
      exchange: '欢迎言语治疗师、康复专业人员和研究人员提出意见，也欢迎独立评估。',
    },
  },
};

/** What the column beside the start page says one can do; `reading` is the flag of the navigation (reading-flag.ts). */
export const homeCapabilities = (language: Language, reading: boolean): [string, string] => {
  const { capabilities, withReading } = PUBLIC_TEXTS[language].home;
  return reading ? [withReading, capabilities[1]] : capabilities;
};

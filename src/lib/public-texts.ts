/**
 * Short copy of the public website: the column beside the phone frame, “About the app” and “For professionals”.
 * It says the facts of about.ts, story-texts.ts, professional-texts.ts and scope-texts.ts in fewer words; the details stay
 * there and are shown in the expandable sections. English, German and French are Marc's wording (27.12.2026).
 */
import type { Language } from './bases';

type Three<T> = [T, T, T];

export interface PublicTexts {
  tryIt: {
    subline: string;
    description: string;
    /** Without ads, without sign-up; the number of languages follows from `desktop.languages`. */
    benefits: [string, string];
    scan: string;
    boards: string;
    draw: string;
    card: string;
    professionals: string;
  };
  about: {
    /** Only where Marc's wording for the website differs from the story in the app (story-texts.ts). */
    examples?: string;
    helps: string;
    /** Simple, personal, accessible. */
    principles: Three<[title: string, text: string]>;
    origin: string;
    families: string;
  };
  professionals: {
    intro: string;
    use: [title: string, list: Three<string>];
    limits: [title: string, list: Three<string>];
    research: string;
    design: string;
    guidelines: string;
    evaluation: string;
    resources: string;
    printable: string;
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
      boards: 'Kommunikationstafeln',
      draw: 'Zeichnen',
      card: 'Aphasie-Ausweis',
      professionals: 'Für Fachpersonen und Forschende',
    },
    about: {
      examples: 'Eine Entscheidung treffen. Um Hilfe bitten. Einen Gedanken teilen. An einem Gespräch teilnehmen.',
      helps: 'Tap for Words hilft Erwachsenen mit Aphasie, sich im Alltag mitzuteilen.',
      principles: [['Einfach', 'Große Schaltflächen. Klare Bilder.'], ['Persönlich', 'Ihre Worte. Ihre Fotos.'], ['Leicht zugänglich', 'Kostenlos. Ohne Werbung. Ohne Anmeldung.']],
      origin: 'Marc Schraepler von Gerlach entwickelte Tap for Words, nachdem er selbst einen Schlaganfall erlebt hatte. Das unabhängige Projekt verbindet persönliche Erfahrung mit Erkenntnissen aus der Forschung.',
      families: 'Für Angehörige und Verbände',
    },
    professionals: {
      intro: 'Tap for Words ist eine Kommunikationshilfe für Erwachsene mit Aphasie. Die App ergänzt bestehende Kommunikationsstrategien und die fachliche Begleitung.',
      use: ['Einsatzbereich', ['Kommunikation im Alltag', 'Bedürfnisse und Wünsche ausdrücken', 'Unterstützte Gespräche']],
      limits: ['Grenzen', ['Kein Therapieangebot', 'Noch nicht klinisch untersucht', 'Nicht für Notrufe, medizinische Entscheidungen oder Einwilligungen']],
      research: 'Wissenschaftliche Erkenntnisse fließen in die Gestaltung von Tap for Words ein. Die App selbst wurde noch nicht klinisch untersucht.',
      design: 'Gestaltungsentscheidungen und ihre Belege',
      guidelines: 'Fachliche Leitlinien',
      evaluation: 'Einsatz, Erprobung und offene Fragen',
      resources: 'Praktische Materialien',
      printable: 'Tafeln zum Ausdrucken',
      families: 'Informationen für Angehörige',
      collaboration: 'Forschung und Zusammenarbeit',
      exchange: 'Rückmeldungen und unabhängige wissenschaftliche Untersuchungen sind willkommen.',
    },
  },
  en: {
    tryIt: {
      subline: 'Free communication aid for adults with aphasia.',
      description: 'Tap a picture. The app speaks for you. Write or draw what you want to say.',
      benefits: ['Ad-free', 'No sign-up'],
      scan: 'Scan with your phone.',
      boards: 'Communication boards',
      draw: 'Draw what you mean',
      card: 'Aphasia card',
      professionals: 'For professionals and researchers',
    },
    about: {
      helps: 'Tap for Words helps adults with aphasia communicate in everyday life.',
      principles: [['Simple', 'Large buttons. Clear pictures.'], ['Personal', 'Your words. Your photos.'], ['Accessible', 'Free. No ads. No sign-up.']],
      origin: 'Marc Schraepler von Gerlach created Tap for Words after experiencing a stroke himself. It is an independent project informed by lived experience and research.',
      families: 'For families and associations',
    },
    professionals: {
      intro: 'Tap for Words is a communication aid for adults with aphasia. It is designed to complement existing communication strategies and professional support.',
      use: ['Intended use', ['Everyday communication', 'Expressing needs and preferences', 'Supported conversations']],
      limits: ['Limitations', ['Not a therapy tool', 'Not yet evaluated in a clinical study', 'Not for emergencies, medical decisions or consent']],
      research: 'Research informs the design of Tap for Words. The app itself has not yet been evaluated in a clinical study.',
      design: 'Design decisions and supporting evidence',
      guidelines: 'Professional guidelines',
      evaluation: 'Use, evaluation and open questions',
      resources: 'Practical resources',
      printable: 'Printable boards',
      families: 'Information for families',
      collaboration: 'Research and collaboration',
      exchange: 'Feedback and independent evaluation are welcome.',
    },
  },
  fr: {
    tryIt: {
      subline: 'Aide à la communication gratuite pour les adultes vivant avec une aphasie.',
      description: 'Touchez une image. L’application parle pour vous. Écrivez ou dessinez ce que vous voulez dire.',
      benefits: ['Sans publicité', 'Sans inscription'],
      scan: 'Scannez avec votre téléphone.',
      boards: 'Tableaux de communication',
      draw: 'Dessiner',
      card: 'Carte d’aphasie',
      professionals: 'Pour les professionnels et les chercheurs',
    },
    about: {
      helps: 'Tap for Words aide les adultes vivant avec une aphasie à communiquer au quotidien.',
      principles: [['Simple', 'De grands boutons. Des images claires.'], ['Personnalisable', 'Vos mots. Vos photos.'], ['Accessible', 'Gratuite. Sans publicité. Sans inscription.']],
      origin: 'Marc Schraepler von Gerlach a créé Tap for Words après avoir lui-même vécu un AVC. Ce projet indépendant s’appuie sur l’expérience vécue et les connaissances issues de la recherche.',
      families: 'Pour les proches et les associations',
    },
    professionals: {
      intro: 'Tap for Words est une aide à la communication pour les adultes vivant avec une aphasie. Elle complète les stratégies de communication existantes et l’accompagnement professionnel.',
      use: ['Usage prévu', ['Communication au quotidien', 'Expression des besoins et des préférences', 'Conversations accompagnées']],
      limits: ['Limites', ['Pas un outil de thérapie', 'Pas encore évaluée dans une étude clinique', 'Pas pour les urgences, les décisions médicales ou les consentements']],
      research: 'La conception de Tap for Words s’appuie sur la recherche. L’application elle-même n’a pas encore fait l’objet d’une étude clinique.',
      design: 'Choix de conception et éléments à l’appui',
      guidelines: 'Recommandations professionnelles',
      evaluation: 'Usage, évaluation et questions ouvertes',
      resources: 'Ressources pratiques',
      printable: 'Tableaux à imprimer',
      families: 'Informations pour les proches',
      collaboration: 'Recherche et collaboration',
      exchange: 'Les retours d’expérience et les évaluations indépendantes sont les bienvenus.',
    },
  },
  it: {
    tryIt: {
      subline: 'Aiuto gratuito per comunicare, per adulti con afasia.',
      description: 'Tocchi un’immagine. L’app parla per Lei. Scriva o disegni quello che vuole dire.',
      benefits: ['Senza pubblicità', 'Senza registrazione'],
      scan: 'Inquadri il codice con il telefono.',
      boards: 'Tavole di comunicazione',
      draw: 'Disegnare',
      card: 'Scheda afasia',
      professionals: 'Per professionisti e ricercatori',
    },
    about: {
      helps: 'Tap for Words aiuta gli adulti con afasia a comunicare nella vita di ogni giorno.',
      principles: [['Semplice', 'Pulsanti grandi. Immagini chiare.'], ['Personale', 'Le Sue parole. Le Sue foto.'], ['Accessibile', 'Gratuita. Senza pubblicità. Senza registrazione.']],
      origin: 'Marc Schraepler von Gerlach ha creato Tap for Words dopo aver avuto lui stesso un ictus. È un progetto indipendente che unisce esperienza vissuta e conoscenze scientifiche.',
      families: 'Per familiari e associazioni',
    },
    professionals: {
      intro: 'Tap for Words è un aiuto per la comunicazione di adulti con afasia. Integra le strategie di comunicazione già presenti e il sostegno professionale.',
      use: ['Uso previsto', ['Comunicazione quotidiana', 'Esprimere bisogni e preferenze', 'Conversazioni con un sostegno']],
      limits: ['Limiti', ['Non è uno strumento di terapia', 'Non ancora valutata in uno studio clinico', 'Non per emergenze, decisioni mediche o consensi']],
      research: 'La progettazione di Tap for Words tiene conto della ricerca. L’app stessa non è ancora stata valutata in uno studio clinico.',
      design: 'Scelte di progettazione e studi di riferimento',
      guidelines: 'Linee guida professionali',
      evaluation: 'Uso, valutazione e domande aperte',
      resources: 'Materiali pratici',
      printable: 'Tavole da stampare',
      families: 'Indicazioni per i familiari',
      collaboration: 'Ricerca e collaborazione',
      exchange: 'Commenti e valutazioni indipendenti sono benvenuti.',
    },
  },
  sv: {
    tryIt: {
      subline: 'Gratis kommunikationsstöd för vuxna med afasi.',
      description: 'Tryck på en bild. Appen talar åt dig. Skriv eller rita det du vill säga.',
      benefits: ['Utan reklam', 'Utan konto'],
      scan: 'Skanna med mobilen.',
      boards: 'Kommunikationstavlor',
      draw: 'Rita',
      card: 'Afasikort',
      professionals: 'För yrkesverksamma och forskare',
    },
    about: {
      helps: 'Tap for Words hjälper vuxna med afasi att kommunicera i vardagen.',
      principles: [['Enkel', 'Stora knappar. Tydliga bilder.'], ['Personlig', 'Dina ord. Dina foton.'], ['Tillgänglig', 'Gratis. Utan reklam. Utan konto.']],
      origin: 'Marc Schraepler von Gerlach skapade Tap for Words efter att själv ha haft en stroke. Det är ett oberoende projekt som vägleds av egen erfarenhet och forskning.',
      families: 'För närstående och föreningar',
    },
    professionals: {
      intro: 'Tap for Words är ett kommunikationsstöd för vuxna med afasi. Det kompletterar befintliga kommunikationsstrategier och professionellt stöd.',
      use: ['Avsedd användning', ['Kommunikation i vardagen', 'Uttrycka behov och önskemål', 'Samtal med stöd']],
      limits: ['Begränsningar', ['Inget behandlingsverktyg', 'Ännu inte utvärderad i en klinisk studie', 'Inte för nödsituationer, medicinska beslut eller samtycke']],
      research: 'Forskning vägleder utformningen av Tap for Words. Själva appen har ännu inte utvärderats i en klinisk studie.',
      design: 'Designbeslut och underlag',
      guidelines: 'Professionella riktlinjer',
      evaluation: 'Användning, utvärdering och öppna frågor',
      resources: 'Praktiskt material',
      printable: 'Tavlor att skriva ut',
      families: 'Information för närstående',
      collaboration: 'Forskning och samarbete',
      exchange: 'Återkoppling och oberoende utvärderingar är välkomna.',
    },
  },
  es: {
    tryIt: {
      subline: 'Ayuda gratuita para comunicarse, para adultos con afasia.',
      description: 'Toque una imagen. La aplicación habla por usted. Escriba o dibuje lo que quiere decir.',
      benefits: ['Sin anuncios', 'Sin registro'],
      scan: 'Escanee el código con su móvil.',
      boards: 'Tableros de comunicación',
      draw: 'Dibujar',
      card: 'Tarjeta de afasia',
      professionals: 'Para profesionales e investigadores',
    },
    about: {
      helps: 'Tap for Words ayuda a los adultos con afasia a comunicarse en el día a día.',
      principles: [['Sencilla', 'Botones grandes. Imágenes claras.'], ['Personal', 'Sus palabras. Sus fotos.'], ['Accesible', 'Gratis. Sin publicidad. Sin registro.']],
      origin: 'Marc Schraepler von Gerlach creó Tap for Words después de sufrir él mismo un ictus. Es un proyecto independiente que une la experiencia vivida y los conocimientos de la investigación.',
      families: 'Para familiares y asociaciones',
    },
    professionals: {
      intro: 'Tap for Words es una ayuda para la comunicación de adultos con afasia. Complementa las estrategias de comunicación existentes y el apoyo profesional.',
      use: ['Uso previsto', ['Comunicación diaria', 'Expresar necesidades y preferencias', 'Conversaciones con apoyo']],
      limits: ['Límites', ['No es una herramienta de terapia', 'Todavía no evaluada en un estudio clínico', 'No apta para emergencias, decisiones médicas ni consentimientos']],
      research: 'La investigación orienta el diseño de Tap for Words. La aplicación en sí todavía no se ha evaluado en un estudio clínico.',
      design: 'Decisiones de diseño y estudios que las respaldan',
      guidelines: 'Directrices profesionales',
      evaluation: 'Uso, evaluación y preguntas abiertas',
      resources: 'Materiales prácticos',
      printable: 'Tableros para imprimir',
      families: 'Información para familiares',
      collaboration: 'Investigación y colaboración',
      exchange: 'Los comentarios y las evaluaciones independientes son bienvenidos.',
    },
  },
  pt: {
    tryIt: {
      subline: 'Recurso de comunicação gratuito para adultos com afasia.',
      description: 'Toque em uma imagem. O aplicativo fala por você. Escreva ou desenhe o que você quer dizer.',
      benefits: ['Sem anúncios', 'Sem cadastro'],
      scan: 'Escaneie o código com seu celular.',
      boards: 'Pranchas de comunicação',
      draw: 'Desenhar',
      card: 'Cartão de afasia',
      professionals: 'Para profissionais e pesquisadores',
    },
    about: {
      helps: 'O Tap for Words ajuda adultos com afasia a se comunicar no dia a dia.',
      principles: [['Simples', 'Botões grandes. Imagens claras.'], ['Pessoal', 'Suas palavras. Suas fotos.'], ['Acessível', 'Grátis. Sem anúncios. Sem cadastro.']],
      origin: 'Marc Schraepler von Gerlach criou o Tap for Words depois de ele mesmo ter tido um AVC. É um projeto independente que une a experiência vivida e o conhecimento da pesquisa.',
      families: 'Para familiares e associações',
    },
    professionals: {
      intro: 'O Tap for Words é um recurso de comunicação para adultos com afasia. Ele complementa as estratégias de comunicação existentes e o apoio profissional.',
      use: ['Uso previsto', ['Comunicação no dia a dia', 'Expressar necessidades e preferências', 'Conversas com apoio']],
      limits: ['Limites', ['Não é uma ferramenta de terapia', 'Ainda não avaliado em um estudo clínico', 'Não serve para emergências, decisões médicas ou consentimentos']],
      research: 'A pesquisa orienta o design do Tap for Words. O aplicativo em si ainda não foi avaliado em um estudo clínico.',
      design: 'Decisões de design e estudos de apoio',
      guidelines: 'Diretrizes profissionais',
      evaluation: 'Uso, avaliação e questões em aberto',
      resources: 'Materiais práticos',
      printable: 'Pranchas para imprimir',
      families: 'Informações para familiares',
      collaboration: 'Pesquisa e colaboração',
      exchange: 'Comentários e avaliações independentes são bem-vindos.',
    },
  },
  nl: {
    tryIt: {
      subline: 'Gratis communicatiehulp voor volwassenen met afasie.',
      description: 'Tik op een afbeelding. De app spreekt voor u. Schrijf of teken wat u wilt zeggen.',
      benefits: ['Zonder reclame', 'Zonder account'],
      scan: 'Scan met uw telefoon.',
      boards: 'Communicatieborden',
      draw: 'Tekenen',
      card: 'Afasiekaart',
      professionals: 'Voor professionals en onderzoekers',
    },
    about: {
      helps: 'Tap for Words helpt volwassenen met afasie om in het dagelijks leven te communiceren.',
      principles: [['Eenvoudig', 'Grote knoppen. Duidelijke afbeeldingen.'], ['Persoonlijk', 'Uw woorden. Uw foto’s.'], ['Toegankelijk', 'Gratis. Zonder reclame. Zonder account.']],
      origin: 'Marc Schraepler von Gerlach maakte Tap for Words nadat hij zelf een beroerte had gehad. Het is een onafhankelijk project dat eigen ervaring en kennis uit onderzoek verbindt.',
      families: 'Voor naasten en verenigingen',
    },
    professionals: {
      intro: 'Tap for Words is een communicatiehulpmiddel voor volwassenen met afasie. Het is een aanvulling op bestaande communicatiestrategieën en professionele ondersteuning.',
      use: ['Beoogd gebruik', ['Dagelijkse communicatie', 'Behoeften en wensen uitdrukken', 'Ondersteunde gesprekken']],
      limits: ['Beperkingen', ['Geen therapiemiddel', 'Nog niet geëvalueerd in een klinische studie', 'Niet voor noodgevallen, medische beslissingen of toestemming']],
      research: 'Kennis uit onderzoek helpt bij het ontwerp van Tap for Words. De app zelf is nog niet geëvalueerd in een klinische studie.',
      design: 'Ontwerpkeuzes en onderbouwing',
      guidelines: 'Professionele richtlijnen',
      evaluation: 'Gebruik, evaluatie en open vragen',
      resources: 'Praktische materialen',
      printable: 'Borden om te printen',
      families: 'Informatie voor naasten',
      collaboration: 'Onderzoek en samenwerking',
      exchange: 'Feedback en onafhankelijke evaluaties zijn welkom.',
    },
  },
  pl: {
    tryIt: {
      subline: 'Bezpłatna pomoc w komunikacji dla dorosłych z afazją.',
      description: 'Dotknij obrazka. Aplikacja mówi za Ciebie. Napisz lub narysuj, co chcesz powiedzieć.',
      benefits: ['Bez reklam', 'Bez rejestracji'],
      scan: 'Zeskanuj kod telefonem.',
      boards: 'Tablice komunikacyjne',
      draw: 'Rysowanie',
      card: 'Karta afazji',
      professionals: 'Dla specjalistów i badaczy',
    },
    about: {
      helps: 'Tap for Words pomaga dorosłym z afazją porozumiewać się na co dzień.',
      principles: [['Prosta', 'Duże przyciski. Wyraźne obrazki.'], ['Osobista', 'Twoje słowa. Twoje zdjęcia.'], ['Dostępna', 'Bezpłatnie. Bez reklam. Bez rejestracji.']],
      origin: 'Marc Schraepler von Gerlach stworzył Tap for Words po tym, jak sam przeszedł udar. To niezależny projekt, który łączy osobiste doświadczenie i wiedzę z badań.',
      families: 'Dla bliskich i stowarzyszeń',
    },
    professionals: {
      intro: 'Tap for Words to pomoc w komunikacji dla dorosłych z afazją. Uzupełnia dotychczasowe strategie komunikacji i wsparcie specjalistów.',
      use: ['Przeznaczenie', ['Codzienna komunikacja', 'Wyrażanie potrzeb i preferencji', 'Rozmowy ze wsparciem']],
      limits: ['Ograniczenia', ['To nie jest narzędzie terapii', 'Jeszcze nieoceniona w badaniu klinicznym', 'Nie do nagłych wypadków, decyzji medycznych ani udzielania zgody']],
      research: 'Projekt Tap for Words czerpie z badań naukowych. Sama aplikacja nie została jeszcze oceniona w badaniu klinicznym.',
      design: 'Decyzje projektowe i ich podstawy',
      guidelines: 'Wytyczne specjalistyczne',
      evaluation: 'Zastosowanie, ocena i otwarte pytania',
      resources: 'Praktyczne materiały',
      printable: 'Tablice do druku',
      families: 'Informacje dla bliskich',
      collaboration: 'Badania i współpraca',
      exchange: 'Opinie i niezależne badania są mile widziane.',
    },
  },
  tr: {
    tryIt: {
      subline: 'Afazili yetişkinler için ücretsiz iletişim yardımcısı.',
      description: 'Bir resme dokunun. Uygulama sizin yerinize konuşur. Söylemek istediğinizi yazın ya da çizin.',
      benefits: ['Reklamsız', 'Kayıt yok'],
      scan: 'Telefonunuzla tarayın.',
      boards: 'İletişim panoları',
      draw: 'Çizim',
      card: 'Afazi kartı',
      professionals: 'Uzmanlar ve araştırmacılar için',
    },
    about: {
      helps: 'Tap for Words, afazili yetişkinlerin günlük hayatta iletişim kurmasına yardım eder.',
      principles: [['Basit', 'Büyük düğmeler. Anlaşılır resimler.'], ['Kişisel', 'Sizin kelimeleriniz. Sizin fotoğraflarınız.'], ['Erişilebilir', 'Ücretsiz. Reklamsız. Kayıt gerekmez.']],
      origin: 'Marc Schraepler von Gerlach, Tap for Words’ü kendisi inme geçirdikten sonra geliştirdi. Bu bağımsız proje, kişisel deneyimi ve araştırma bulgularını bir araya getirir.',
      families: 'Yakınlar ve dernekler için',
    },
    professionals: {
      intro: 'Tap for Words, afazili yetişkinler için bir iletişim yardımcısıdır. Var olan iletişim stratejilerini ve uzman desteğini tamamlar.',
      use: ['Kullanım amacı', ['Günlük iletişim', 'İhtiyaçları ve tercihleri ifade etmek', 'Destekli konuşmalar']],
      limits: ['Sınırlar', ['Terapi aracı değildir', 'Henüz klinik bir çalışmada değerlendirilmedi', 'Acil durumlar, tıbbi kararlar ya da onay vermek için değildir']],
      research: 'Tap for Words’ün tasarımı araştırmalardan yararlanır. Uygulamanın kendisi henüz klinik bir çalışmada değerlendirilmedi.',
      design: 'Tasarım kararları ve dayanakları',
      guidelines: 'Mesleki kılavuzlar',
      evaluation: 'Kullanım, değerlendirme ve açık sorular',
      resources: 'Pratik materyaller',
      printable: 'Yazdırılabilir panolar',
      families: 'Yakınlar için bilgi',
      collaboration: 'Araştırma ve iş birliği',
      exchange: 'Geri bildirimler ve bağımsız değerlendirmeler memnuniyetle karşılanır.',
    },
  },
  uk: {
    tryIt: {
      subline: 'Безкоштовна допомога у спілкуванні для дорослих з афазією.',
      description: 'Торкніться малюнка. Застосунок говорить за Вас. Напишіть або намалюйте, що хочете сказати.',
      benefits: ['Без реклами', 'Без реєстрації'],
      scan: 'Скануйте телефоном.',
      boards: 'Комунікативні дошки',
      draw: 'Малювання',
      card: 'Картка афазії',
      professionals: 'Для фахівців і дослідників',
    },
    about: {
      helps: 'Tap for Words допомагає дорослим з афазією спілкуватися у щоденному житті.',
      principles: [['Просто', 'Великі кнопки. Зрозумілі малюнки.'], ['Особисто', 'Ваші слова. Ваші фото.'], ['Доступно', 'Безкоштовно. Без реклами. Без реєстрації.']],
      origin: 'Marc Schraepler von Gerlach створив Tap for Words після того, як сам пережив інсульт. Це незалежний проєкт, що поєднує особистий досвід і знання з досліджень.',
      families: 'Для близьких і спільнот',
    },
    professionals: {
      intro: 'Tap for Words є засобом спілкування для дорослих з афазією. Він доповнює наявні стратегії спілкування та підтримку фахівців.',
      use: ['Призначення', ['Щоденне спілкування', 'Висловлення потреб і побажань', 'Розмови з підтримкою']],
      limits: ['Обмеження', ['Не є засобом терапії', 'Ще не оцінювався в клінічному дослідженні', 'Не для екстрених випадків, медичних рішень чи надання згоди']],
      research: 'Дизайн Tap for Words спирається на дослідження. Сам застосунок ще не оцінювався в клінічному дослідженні.',
      design: 'Рішення щодо дизайну та їх обґрунтування',
      guidelines: 'Професійні настанови',
      evaluation: 'Використання, оцінювання та відкриті питання',
      resources: 'Практичні матеріали',
      printable: 'Дошки для друку',
      families: 'Інформація для близьких',
      collaboration: 'Дослідження та співпраця',
      exchange: 'Відгуки та незалежні дослідження вітаються.',
    },
  },
  ru: {
    tryIt: {
      subline: 'Бесплатная помощь в общении для взрослых с афазией.',
      description: 'Коснитесь картинки. Приложение говорит за вас. Напишите или нарисуйте, что хотите сказать.',
      benefits: ['Без рекламы', 'Без регистрации'],
      scan: 'Отсканируйте телефоном.',
      boards: 'Коммуникативные доски',
      draw: 'Рисование',
      card: 'Карточка афазии',
      professionals: 'Для специалистов и исследователей',
    },
    about: {
      helps: 'Tap for Words помогает взрослым с афазией общаться в повседневной жизни.',
      principles: [['Просто', 'Крупные кнопки. Понятные картинки.'], ['Лично', 'Ваши слова. Ваши фото.'], ['Доступно', 'Бесплатно. Без рекламы. Без регистрации.']],
      origin: 'Marc Schraepler von Gerlach создал Tap for Words после того, как сам перенёс инсульт. Это независимый проект, который соединяет личный опыт и знания из исследований.',
      families: 'Для близких и объединений',
    },
    professionals: {
      intro: 'Tap for Words является средством общения для взрослых с афазией. Оно дополняет имеющиеся стратегии общения и поддержку специалистов.',
      use: ['Назначение', ['Повседневное общение', 'Выражение потребностей и предпочтений', 'Разговоры с поддержкой']],
      limits: ['Ограничения', ['Не является средством терапии', 'Ещё не оценивалось в клиническом исследовании', 'Не для экстренных случаев, медицинских решений и выражения согласия']],
      research: 'Дизайн Tap for Words опирается на исследования. Само приложение ещё не оценивалось в клиническом исследовании.',
      design: 'Решения в дизайне и их обоснование',
      guidelines: 'Профессиональные рекомендации',
      evaluation: 'Использование, оценка и открытые вопросы',
      resources: 'Практические материалы',
      printable: 'Доски для печати',
      families: 'Информация для близких',
      collaboration: 'Исследования и сотрудничество',
      exchange: 'Отзывы и независимые исследования приветствуются.',
    },
  },
  zh: {
    tryIt: {
      subline: '为成年失语症人士提供的免费沟通工具。',
      description: '点一张图片。应用替您说出来。也可以把想说的写出来或画出来。',
      benefits: ['没有广告', '无需注册'],
      scan: '用手机扫描。',
      boards: '沟通板',
      draw: '画画',
      card: '失语症卡片',
      professionals: '给专业人员和研究人员',
    },
    about: {
      helps: 'Tap for Words 帮助成年失语症人士在日常生活中沟通。',
      principles: [['简单', '大按钮。清楚的图片。'], ['个人化', '您的话。您的照片。'], ['方便使用', '免费。没有广告。不用注册。']],
      origin: 'Marc Schraepler von Gerlach 自己经历中风之后，开发了 Tap for Words。这是一个独立项目，结合了亲身经历和科学研究。',
      families: '给家人和协会',
    },
    professionals: {
      intro: 'Tap for Words 是为成年失语症人士设计的沟通工具。它补充现有的沟通策略和专业支持。',
      use: ['用途', ['日常沟通', '表达需要和愿望', '有人支持的谈话']],
      limits: ['局限', ['不是治疗工具', '尚未在临床研究中接受评估', '不用于紧急情况、医疗决定或签字同意']],
      research: 'Tap for Words 的设计参考了科学研究。应用本身尚未在临床研究中接受评估。',
      design: '设计决定及其依据',
      guidelines: '专业指南',
      evaluation: '使用、评估和未解决的问题',
      resources: '实用资料',
      printable: '可打印的沟通板',
      families: '给家人的信息',
      collaboration: '研究与合作',
      exchange: '欢迎提出意见，也欢迎独立评估。',
    },
  },
};

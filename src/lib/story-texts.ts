/**
 * Why Tap for Words exists and who made it, in the app and on the website (“Unsere Geschichte und unser Anliegen”).
 * German, English and French are Marc's wording (26.12.2026). He had a stroke, but no aphasia: no text may suggest otherwise.
 */
import type { Language } from './bases';

export const MAKER = 'Marc Schraepler von Gerlach';
/** Marc's own title, the same in every language. */
export const MAKER_ROLE = 'Digital Architect | Technology & Care';

/** The profile exists in German, English and French; everybody else gets the English page. */
export const makerLink = (language: Language) => {
  const target = language === 'de' || language === 'fr' ? language : 'en';
  return { href: `https://marcschraepler.com/${target === 'de' ? '' : `${target}/`}`, hreflang: target === language ? undefined : target };
};

type Section = [title: string, first: string, second: string];

export interface StoryTexts {
  title: string;
  /** Everyday life, the maker (contains MAKER exactly once), simplicity, feedback. */
  sections: [Section, Section, Section, Section];
  share: string;
  creator: string;
  /** Stands directly before MAKER, with the space where the language has one. */
  developedBy: string;
}

export const STORY_TEXTS: Record<Language, StoryTexts> = {
  de: {
    title: 'Unsere Geschichte und unser Anliegen',
    sections: [
      [
        'Kommunikation gehört zum Alltag.',
        'Eine Entscheidung treffen. Um Hilfe bitten. Einen Gedanken mitteilen. An einem Gespräch teilnehmen.',
        'Tap for Words wurde entwickelt, um Menschen mit Aphasie dabei zu unterstützen, diese Dinge möglichst selbstständig zu tun.',
      ],
      [
        'Ein persönlicher Anfang',
        'Tap for Words wurde von Marc Schraepler von Gerlach entwickelt, einem Digital Architect aus Österreich.',
        'Nachdem er selbst einen Schlaganfall erlebt hatte, begann er, digitale Hilfsmittel für Menschen mit Schlaganfallfolgen zu entwickeln.',
      ],
      [
        'Bewusst einfach',
        'Technik soll die Kommunikation erleichtern und keine zusätzliche Hürde sein.',
        'Große Schaltflächen, verständliche Bilder und vertraute Bedienmuster sind bewusste Gestaltungsentscheidungen. Die App ist kostenlos und ohne Anmeldung nutzbar.',
      ],
      [
        'Lernen und verbessern',
        'Tap for Words ist ein unabhängiges Projekt, das persönliche Erfahrungen und wissenschaftliche Erkenntnisse miteinander verbindet.',
        'Rückmeldungen von Menschen mit Aphasie, Angehörigen und Fachpersonen helfen dabei, die App weiterzuentwickeln.',
      ],
    ],
    share: 'Rückmeldung geben',
    creator: 'Über den Entwickler',
    developedBy: 'Entwickelt von ',
  },
  en: {
    title: 'Our story and purpose',
    sections: [
      [
        'Communication is part of everyday life.',
        'Making a choice. Asking for help. Sharing a thought. Taking part in a conversation.',
        'Tap for Words was created to help people with aphasia do these things as independently as possible.',
      ],
      [
        'A personal beginning',
        'Tap for Words was created by Marc Schraepler von Gerlach, a digital architect from Austria.',
        'After experiencing a stroke himself, he began developing digital tools to support people living with the consequences of stroke.',
      ],
      [
        'Simple by design',
        'Technology should make communication easier, not add another challenge.',
        'Large buttons, clear pictures and familiar interactions are deliberate design choices. No account is needed, and the app is free to use.',
      ],
      [
        'Learning and improving',
        'Tap for Words is an independent project informed by research and lived experience.',
        'Feedback from people with aphasia, families and professionals helps guide its development.',
      ],
    ],
    share: 'Share your feedback',
    creator: 'About the creator',
    developedBy: 'Developed by ',
  },
  fr: {
    title: 'Notre histoire et notre démarche',
    sections: [
      [
        'Communiquer fait partie de la vie quotidienne.',
        'Faire un choix. Demander de l’aide. Partager une idée. Participer à une conversation.',
        'Tap for Words a été créée pour aider les personnes vivant avec une aphasie à faire ces choses de la manière la plus autonome possible.',
      ],
      [
        'Une démarche personnelle',
        'Tap for Words a été créée par Marc Schraepler von Gerlach, architecte numérique en Autriche.',
        'Après avoir lui-même vécu un accident vasculaire cérébral (AVC), il a commencé à développer des outils numériques pour accompagner les personnes vivant avec les séquelles d’un AVC.',
      ],
      [
        'La simplicité comme principe',
        'La technologie doit faciliter la communication, et non constituer un obstacle supplémentaire.',
        'De grands boutons, des images claires et des interactions familières sont des choix de conception délibérés. L’application est gratuite et ne nécessite aucune inscription.',
      ],
      [
        'Apprendre et améliorer',
        'Tap for Words est un projet indépendant qui s’appuie sur l’expérience vécue et les connaissances issues de la recherche.',
        'Les retours des personnes vivant avec une aphasie, de leurs proches et des professionnels contribuent à son évolution.',
      ],
    ],
    share: 'Donner son avis',
    creator: 'À propos du créateur',
    developedBy: 'Développée par ',
  },
  it: {
    title: 'La nostra storia e il nostro impegno',
    sections: [
      [
        'Comunicare fa parte della vita di ogni giorno.',
        'Fare una scelta. Chiedere aiuto. Condividere un pensiero. Partecipare a una conversazione.',
        'Tap for Words è nata per aiutare le persone con afasia a fare queste cose nel modo più autonomo possibile.',
      ],
      [
        'Un inizio personale',
        'Tap for Words è stata creata da Marc Schraepler von Gerlach, un architetto digitale austriaco.',
        'Dopo aver avuto lui stesso un ictus, ha iniziato a sviluppare strumenti digitali per le persone che vivono con le conseguenze di un ictus.',
      ],
      [
        'Semplice per scelta',
        'La tecnologia deve facilitare la comunicazione, non aggiungere un altro ostacolo.',
        'Pulsanti grandi, immagini chiare e modi d’uso familiari sono scelte precise. L’app è gratuita e non serve registrarsi.',
      ],
      [
        'Imparare e migliorare',
        'Tap for Words è un progetto indipendente che unisce esperienza vissuta e conoscenze scientifiche.',
        'I commenti di persone con afasia, familiari e professionisti aiutano a svilupparla.',
      ],
    ],
    share: 'Invia un feedback',
    creator: 'Chi ha creato l’app',
    developedBy: 'Sviluppata da ',
  },
  sv: {
    title: 'Vår historia och vårt syfte',
    sections: [
      [
        'Kommunikation är en del av vardagen.',
        'Göra ett val. Be om hjälp. Dela en tanke. Delta i ett samtal.',
        'Tap for Words har skapats för att hjälpa personer med afasi att göra detta så självständigt som möjligt.',
      ],
      [
        'En personlig början',
        'Tap for Words har skapats av Marc Schraepler von Gerlach, en digital arkitekt från Österrike.',
        'Efter att själv ha haft en stroke började han utveckla digitala hjälpmedel för personer som lever med följderna av stroke.',
      ],
      [
        'Medvetet enkel',
        'Tekniken ska göra det lättare att kommunicera, inte bli ännu ett hinder.',
        'Stora knappar, tydliga bilder och välbekanta sätt att använda appen är medvetna val. Appen är gratis och kräver inget konto.',
      ],
      [
        'Lära och förbättra',
        'Tap for Words är ett oberoende projekt som vägleds av forskning och egen erfarenhet.',
        'Återkoppling från personer med afasi, närstående och yrkesverksamma hjälper till att utveckla appen.',
      ],
    ],
    share: 'Lämna återkoppling',
    creator: 'Om skaparen',
    developedBy: 'Utvecklad av ',
  },
  es: {
    title: 'Nuestra historia y nuestro propósito',
    sections: [
      [
        'Comunicarse forma parte de la vida diaria.',
        'Tomar una decisión. Pedir ayuda. Compartir una idea. Participar en una conversación.',
        'Tap for Words se creó para ayudar a las personas con afasia a hacer estas cosas con la mayor autonomía posible.',
      ],
      [
        'Un comienzo personal',
        'Tap for Words fue creada por Marc Schraepler von Gerlach, un arquitecto digital de Austria.',
        'Después de sufrir él mismo un ictus, empezó a desarrollar herramientas digitales para las personas que viven con las secuelas de un ictus.',
      ],
      [
        'Sencilla a propósito',
        'La tecnología debe facilitar la comunicación, no añadir otra dificultad.',
        'Los botones grandes, las imágenes claras y un manejo conocido son decisiones de diseño conscientes. La aplicación es gratuita y no hace falta registrarse.',
      ],
      [
        'Aprender y mejorar',
        'Tap for Words es un proyecto independiente que une la experiencia vivida y los conocimientos de la investigación.',
        'Los comentarios de personas con afasia, familiares y profesionales ayudan a orientar su desarrollo.',
      ],
    ],
    share: 'Enviar comentarios',
    creator: 'Sobre el creador',
    developedBy: 'Desarrollada por ',
  },
  pt: {
    title: 'Nossa história e nosso propósito',
    sections: [
      [
        'A comunicação faz parte do dia a dia.',
        'Fazer uma escolha. Pedir ajuda. Compartilhar uma ideia. Participar de uma conversa.',
        'O Tap for Words foi criado para ajudar pessoas com afasia a fazer essas coisas com a maior autonomia possível.',
      ],
      [
        'Um começo pessoal',
        'O Tap for Words foi criado por Marc Schraepler von Gerlach, um arquiteto digital da Áustria.',
        'Depois de ele mesmo ter tido um AVC, começou a desenvolver ferramentas digitais para pessoas que vivem com as sequelas de um AVC.',
      ],
      [
        'Simples de propósito',
        'A tecnologia deve facilitar a comunicação, e não acrescentar outra dificuldade.',
        'Botões grandes, imagens claras e formas de uso conhecidas são escolhas conscientes de design. O aplicativo é gratuito e não exige cadastro.',
      ],
      [
        'Aprender e melhorar',
        'O Tap for Words é um projeto independente que une a experiência vivida e o conhecimento da pesquisa.',
        'Comentários de pessoas com afasia, familiares e profissionais ajudam a orientar seu desenvolvimento.',
      ],
    ],
    share: 'Enviar comentários',
    creator: 'Sobre o criador',
    developedBy: 'Desenvolvido por ',
  },
  nl: {
    title: 'Ons verhaal en ons doel',
    sections: [
      [
        'Communicatie hoort bij het dagelijks leven.',
        'Een keuze maken. Om hulp vragen. Een gedachte delen. Meedoen aan een gesprek.',
        'Tap for Words is gemaakt om mensen met afasie te helpen deze dingen zo zelfstandig mogelijk te doen.',
      ],
      [
        'Een persoonlijk begin',
        'Tap for Words is gemaakt door Marc Schraepler von Gerlach, een digitaal architect uit Oostenrijk.',
        'Nadat hij zelf een beroerte had gehad, begon hij digitale hulpmiddelen te ontwikkelen voor mensen die leven met de gevolgen van een beroerte.',
      ],
      [
        'Bewust eenvoudig',
        'Techniek moet communiceren makkelijker maken en geen extra drempel zijn.',
        'Grote knoppen, duidelijke afbeeldingen en een vertrouwde bediening zijn bewuste ontwerpkeuzes. De app is gratis en u hebt geen account nodig.',
      ],
      [
        'Leren en verbeteren',
        'Tap for Words is een onafhankelijk project dat eigen ervaring en kennis uit onderzoek verbindt.',
        'Feedback van mensen met afasie, naasten en professionals helpt om de app verder te ontwikkelen.',
      ],
    ],
    share: 'Feedback geven',
    creator: 'Over de maker',
    developedBy: 'Ontwikkeld door ',
  },
  pl: {
    title: 'Nasza historia i nasz cel',
    sections: [
      [
        'Komunikacja jest częścią codzienności.',
        'Dokonać wyboru. Poprosić o pomoc. Podzielić się myślą. Wziąć udział w rozmowie.',
        'Tap for Words powstała, aby pomagać osobom z afazją robić to jak najbardziej samodzielnie.',
      ],
      [
        'Osobisty początek',
        'Twórcą Tap for Words jest Marc Schraepler von Gerlach, projektant rozwiązań cyfrowych z Austrii.',
        'Po tym, jak sam przeszedł udar, zaczął tworzyć narzędzia cyfrowe dla osób żyjących ze skutkami udaru.',
      ],
      [
        'Prosta z założenia',
        'Technika powinna ułatwiać komunikację, a nie być kolejną przeszkodą.',
        'Duże przyciski, wyraźne obrazki i znajomy sposób obsługi to świadome decyzje projektowe. Aplikacja jest bezpłatna i nie wymaga rejestracji.',
      ],
      [
        'Uczyć się i ulepszać',
        'Tap for Words to niezależny projekt, który łączy osobiste doświadczenie i wiedzę z badań.',
        'Opinie osób z afazją, ich bliskich i specjalistów pomagają rozwijać aplikację.',
      ],
    ],
    share: 'Prześlij opinię',
    creator: 'O twórcy',
    developedBy: 'Twórca: ',
  },
  tr: {
    title: 'Hikâyemiz ve amacımız',
    sections: [
      [
        'İletişim günlük hayatın bir parçasıdır.',
        'Bir seçim yapmak. Yardım istemek. Bir düşünceyi paylaşmak. Bir sohbete katılmak.',
        'Tap for Words, afazili kişilerin bunları olabildiğince bağımsız yapmasına yardım etmek için geliştirildi.',
      ],
      [
        'Kişisel bir başlangıç',
        'Tap for Words, Avusturyalı dijital mimar Marc Schraepler von Gerlach tarafından geliştirildi.',
        'Kendisi inme geçirdikten sonra, inmenin sonuçlarıyla yaşayan kişiler için dijital araçlar geliştirmeye başladı.',
      ],
      [
        'Bilinçli olarak basit',
        'Teknoloji iletişimi kolaylaştırmalı, yeni bir zorluk eklememelidir.',
        'Büyük düğmeler, anlaşılır resimler ve tanıdık bir kullanım, bilinçli tasarım kararlarıdır. Uygulama ücretsizdir ve kayıt gerektirmez.',
      ],
      [
        'Öğrenmek ve geliştirmek',
        'Tap for Words, kişisel deneyimi ve araştırma bulgularını bir araya getiren bağımsız bir projedir.',
        'Afazili kişilerin, yakınlarının ve uzmanların geri bildirimleri uygulamanın gelişmesine yardım eder.',
      ],
    ],
    share: 'Geri bildirim ver',
    creator: 'Geliştiren kişi hakkında',
    developedBy: 'Geliştiren: ',
  },
  uk: {
    title: 'Наша історія та мета',
    sections: [
      [
        'Спілкування є частиною щоденного життя.',
        'Зробити вибір. Попросити про допомогу. Поділитися думкою. Взяти участь у розмові.',
        'Tap for Words створено, щоб допомагати людям з афазією робити це якомога самостійніше.',
      ],
      [
        'Особиста історія',
        'Tap for Words створив Marc Schraepler von Gerlach, проєктувальник цифрових рішень з Австрії.',
        'Після того як він сам пережив інсульт, він почав розробляти цифрові засоби для людей, які живуть з наслідками інсульту.',
      ],
      [
        'Свідомо просто',
        'Техніка має полегшувати спілкування, а не ставати ще однією перешкодою.',
        'Великі кнопки, зрозумілі малюнки та звичне користування є свідомими рішеннями. Застосунок безкоштовний і не потребує реєстрації.',
      ],
      [
        'Навчатися і вдосконалювати',
        'Tap for Words є незалежним проєктом, що поєднує особистий досвід і знання з досліджень.',
        'Відгуки людей з афазією, їхніх близьких і фахівців допомагають розвивати застосунок.',
      ],
    ],
    share: 'Залишити відгук',
    creator: 'Про автора',
    developedBy: 'Розробник: ',
  },
  ru: {
    title: 'Наша история и цель',
    sections: [
      [
        'Общение является частью повседневной жизни.',
        'Сделать выбор. Попросить о помощи. Поделиться мыслью. Принять участие в разговоре.',
        'Tap for Words создано, чтобы помогать людям с афазией делать это как можно более самостоятельно.',
      ],
      [
        'Личная история',
        'Tap for Words создал Marc Schraepler von Gerlach, проектировщик цифровых решений из Австрии.',
        'После того как он сам перенёс инсульт, он начал разрабатывать цифровые средства для людей, живущих с последствиями инсульта.',
      ],
      [
        'Намеренно просто',
        'Техника должна облегчать общение, а не становиться ещё одним препятствием.',
        'Крупные кнопки, понятные картинки и привычное управление выбраны намеренно. Приложение бесплатное и не требует регистрации.',
      ],
      [
        'Учиться и улучшать',
        'Tap for Words является независимым проектом, который соединяет личный опыт и знания из исследований.',
        'Отзывы людей с афазией, их близких и специалистов помогают развивать приложение.',
      ],
    ],
    share: 'Оставить отзыв',
    creator: 'Об авторе',
    developedBy: 'Разработчик: ',
  },
  zh: {
    title: '我们的故事和目标',
    sections: [
      ['沟通是日常生活的一部分。', '做一个选择。请人帮忙。说出一个想法。参与一次谈话。', '开发 Tap for Words，是为了帮助失语症人士尽可能独立地做到这些事。'],
      ['源于个人经历', 'Tap for Words 由来自奥地利的数字架构师 Marc Schraepler von Gerlach 开发。', '他自己经历中风之后，开始为受中风后遗症影响的人开发数字工具。'],
      ['有意做得简单', '技术应该让沟通更容易，而不是增加新的困难。', '大按钮、清楚的图片和熟悉的操作方式，都是有意的设计选择。应用免费，不用注册。'],
      ['学习和改进', 'Tap for Words 是一个独立项目，结合了亲身经历和科学研究。', '失语症人士、家属和专业人员的意见，帮助它不断改进。'],
    ],
    share: '提出意见',
    creator: '关于开发者',
    developedBy: '开发者：',
  },
};

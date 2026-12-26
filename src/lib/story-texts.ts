/**
 * Why Tap for Words exists and who made it. The app shows it as “Idee und Motivation”; the website page takes `maker`, `idea` and `project` from here.
 * German, English and French are Marc's wording (26.12.2026).
 */
import type { Language } from './bases';

export const MAKER = 'Marc Schraepler von Gerlach';
export const NAVIGATOR = 'Schlaganfall-Navigator';

/** Both sites exist in German, English and French; everybody else gets the English pages. */
export const storyLinks = (language: Language) => {
  const target = language === 'de' || language === 'fr' ? language : 'en';
  const path = target === 'de' ? '' : `${target}/`;
  return { maker: `https://marcschraepler.com/${path}`, navigator: `https://schlaganfall-navigator.de/${path}`, hreflang: target === language ? undefined : target };
};

export interface StoryTexts {
  title: string;
  lead: string;
  /** Contains MAKER exactly once. */
  maker: string;
  idea: string;
  project: string;
  feedback: string;
  more: string;
  makerNote: string;
  navigatorNote: string;
}

export const STORY_TEXTS: Record<Language, StoryTexts> = {
  de: {
    title: 'Idee und Motivation',
    lead: 'Kommunikation bedeutet Selbstbestimmung, Teilhabe und Verbindung mit anderen Menschen.',
    maker: 'Tap for Words wurde von Marc Schraepler von Gerlach entwickelt, einem Digital Architect, der selbst einen Schlaganfall erlebt hat. Aus dieser Erfahrung entstand der Wunsch, digitale Hilfsmittel zu entwickeln, die sich an den Bedürfnissen der Betroffenen orientieren.',
    idea: 'Die Idee hinter Tap for Words ist einfach: Menschen mit Aphasie sollen sich im Alltag möglichst selbstständig verständigen können. Ohne technische Hürden und unabhängig von ihren finanziellen Möglichkeiten.',
    project: 'Das Projekt verbindet persönliche Erfahrung, digitale Gestaltung und wissenschaftliche Erkenntnisse. Es wird unabhängig entwickelt und steht Menschen weltweit zur Verfügung.',
    feedback: 'Rückmeldungen von Betroffenen, Angehörigen und Fachpersonen sind ausdrücklich willkommen.',
    more: 'Weitere Informationen',
    makerNote: 'Über den Entwickler',
    navigatorNote: 'Informationsangebot für Menschen nach einem Schlaganfall',
  },
  en: {
    title: 'Story and purpose',
    lead: 'Communication is about independence, participation and human connection.',
    maker: 'Tap for Words was created by Marc Schraepler von Gerlach, a digital architect who has experienced a stroke himself. This experience inspired him to develop digital tools centred on the needs of the people who use them.',
    idea: 'The idea behind Tap for Words is simple: to help people with aphasia communicate as independently as possible in everyday life, without technical or financial barriers.',
    project: 'The project brings together lived experience, digital design and scientific knowledge. It is independently developed and available to people worldwide.',
    feedback: 'Feedback from people with aphasia, families and professionals is warmly welcomed.',
    more: 'Learn more',
    makerNote: 'About the creator',
    navigatorNote: 'An information resource for people affected by stroke',
  },
  fr: {
    title: 'Origine et mission',
    lead: 'Communiquer, c’est préserver son autonomie, participer à la vie quotidienne et maintenir le lien avec les autres.',
    maker: 'Tap for Words a été créé par Marc Schraepler von Gerlach, architecte numérique ayant lui-même vécu un AVC. Cette expérience lui a donné envie de concevoir des outils numériques adaptés aux besoins des personnes concernées.',
    idea: 'L’idée de Tap for Words est simple : permettre aux personnes aphasiques de communiquer au quotidien avec le plus d’autonomie possible, sans obstacles techniques ni financiers.',
    project: 'Le projet associe expérience personnelle, conception numérique et connaissances scientifiques. Développé de manière indépendante, il est accessible dans le monde entier.',
    feedback: 'Les retours des personnes aphasiques, de leurs proches et des professionnels sont les bienvenus.',
    more: 'En savoir plus',
    makerNote: 'À propos du créateur',
    navigatorNote: 'Une plateforme d’information pour les personnes touchées par un AVC',
  },
  it: {
    title: 'Idea e motivazione',
    lead: 'Comunicare significa autonomia, partecipazione e legame con gli altri.',
    maker: 'Tap for Words è stato creato da Marc Schraepler von Gerlach, un architetto digitale che ha avuto lui stesso un ictus. Da questa esperienza è nato il desiderio di sviluppare strumenti digitali che partano dai bisogni delle persone che li usano.',
    idea: 'L’idea di Tap for Words è semplice: le persone con afasia devono poter comunicare ogni giorno nel modo più autonomo possibile. Senza ostacoli tecnici e indipendentemente dalle loro possibilità economiche.',
    project: 'Il progetto unisce esperienza personale, design digitale e conoscenze scientifiche. È sviluppato in modo indipendente ed è a disposizione delle persone in tutto il mondo.',
    feedback: 'I commenti di persone con afasia, familiari e professionisti sono benvenuti.',
    more: 'Per saperne di più',
    makerNote: 'Chi ha creato l’app',
    navigatorNote: 'Informazioni per le persone colpite da ictus',
  },
  sv: {
    title: 'Idé och syfte',
    lead: 'Att kunna kommunicera betyder självbestämmande, delaktighet och kontakt med andra människor.',
    maker: 'Tap for Words har skapats av Marc Schraepler von Gerlach, en digital arkitekt som själv har haft en stroke. Ur den erfarenheten växte en önskan att utveckla digitala hjälpmedel som utgår från behoven hos dem som använder dem.',
    idea: 'Idén bakom Tap for Words är enkel: personer med afasi ska kunna kommunicera så självständigt som möjligt i vardagen. Utan tekniska hinder och oberoende av ekonomi.',
    project: 'Projektet förenar egen erfarenhet, digital design och vetenskaplig kunskap. Det utvecklas oberoende och är tillgängligt för människor i hela världen.',
    feedback: 'Synpunkter från personer med afasi, närstående och yrkesverksamma är varmt välkomna.',
    more: 'Läs mer',
    makerNote: 'Om skaparen',
    navigatorNote: 'Information för personer som har haft en stroke',
  },
  es: {
    title: 'Idea y propósito',
    lead: 'Comunicarse significa autonomía, participación y conexión con otras personas.',
    maker: 'Tap for Words fue creado por Marc Schraepler von Gerlach, un arquitecto digital que también ha sufrido un ictus. De esa experiencia nació el deseo de desarrollar herramientas digitales centradas en las necesidades de quienes las usan.',
    idea: 'La idea de Tap for Words es sencilla: que las personas con afasia puedan comunicarse en el día a día con la mayor autonomía posible. Sin barreras técnicas y sin que importen sus recursos económicos.',
    project: 'El proyecto une experiencia personal, diseño digital y conocimientos científicos. Se desarrolla de forma independiente y está disponible para personas de todo el mundo.',
    feedback: 'Los comentarios de personas con afasia, familiares y profesionales son muy bienvenidos.',
    more: 'Más información',
    makerNote: 'Sobre el creador',
    navigatorNote: 'Información para personas que han sufrido un ictus',
  },
  pt: {
    title: 'Ideia e propósito',
    lead: 'Comunicar-se significa autonomia, participação e conexão com outras pessoas.',
    maker: 'O Tap for Words foi criado por Marc Schraepler von Gerlach, um arquiteto digital que também teve um AVC. Dessa experiência nasceu o desejo de desenvolver ferramentas digitais centradas nas necessidades de quem as usa.',
    idea: 'A ideia do Tap for Words é simples: que pessoas com afasia possam se comunicar no dia a dia com a maior autonomia possível. Sem barreiras técnicas e independentemente de sua condição financeira.',
    project: 'O projeto une experiência pessoal, design digital e conhecimento científico. É desenvolvido de forma independente e está disponível para pessoas do mundo todo.',
    feedback: 'Comentários de pessoas com afasia, familiares e profissionais são muito bem-vindos.',
    more: 'Saiba mais',
    makerNote: 'Sobre o criador',
    navigatorNote: 'Informações para pessoas que tiveram um AVC',
  },
  nl: {
    title: 'Idee en motivatie',
    lead: 'Communiceren betekent zelf kunnen beslissen, meedoen en verbonden zijn met anderen.',
    maker: 'Tap for Words is gemaakt door Marc Schraepler von Gerlach, een digitaal architect die zelf een beroerte heeft gehad. Uit die ervaring ontstond de wens om digitale hulpmiddelen te ontwikkelen die uitgaan van de behoeften van de mensen die ze gebruiken.',
    idea: 'Het idee achter Tap for Words is eenvoudig: mensen met afasie moeten zich in het dagelijks leven zo zelfstandig mogelijk kunnen uiten. Zonder technische drempels en ongeacht hun financiële mogelijkheden.',
    project: 'Het project verbindt persoonlijke ervaring, digitaal ontwerp en wetenschappelijke kennis. Het wordt onafhankelijk ontwikkeld en is wereldwijd beschikbaar.',
    feedback: 'Reacties van mensen met afasie, naasten en professionals zijn van harte welkom.',
    more: 'Meer informatie',
    makerNote: 'Over de maker',
    navigatorNote: 'Informatie voor mensen na een beroerte',
  },
  pl: {
    title: 'Idea i cel',
    lead: 'Komunikacja to samodzielność, udział w życiu i więź z innymi ludźmi.',
    maker: 'Twórcą Tap for Words jest Marc Schraepler von Gerlach, projektant rozwiązań cyfrowych, który sam przeszedł udar. Z tego doświadczenia zrodziła się chęć tworzenia narzędzi cyfrowych, które odpowiadają na potrzeby korzystających z nich osób.',
    idea: 'Idea Tap for Words jest prosta: osoby z afazją powinny móc porozumiewać się na co dzień jak najbardziej samodzielnie. Bez barier technicznych i niezależnie od możliwości finansowych.',
    project: 'Projekt łączy osobiste doświadczenie, projektowanie cyfrowe i wiedzę naukową. Jest rozwijany niezależnie i dostępny dla ludzi na całym świecie.',
    feedback: 'Opinie osób z afazją, ich bliskich i specjalistów są bardzo mile widziane.',
    more: 'Więcej informacji',
    makerNote: 'O twórcy',
    navigatorNote: 'Informacje dla osób po udarze',
  },
  tr: {
    title: 'Fikir ve amaç',
    lead: 'İletişim kurmak; kendi kararlarını verebilmek, hayata katılmak ve başkalarıyla bağ kurmak demektir.',
    maker: 'Tap for Words, kendisi de inme geçirmiş bir dijital mimar olan Marc Schraepler von Gerlach tarafından geliştirildi. Bu deneyim, kullanan kişilerin ihtiyaçlarını merkeze alan dijital araçlar geliştirme isteğini doğurdu.',
    idea: 'Tap for Words’ün arkasındaki fikir basit: Afazili kişiler günlük hayatta olabildiğince bağımsız iletişim kurabilmeli. Teknik engeller olmadan ve maddi olanaklarından bağımsız olarak.',
    project: 'Proje; kişisel deneyimi, dijital tasarımı ve bilimsel bilgiyi bir araya getirir. Bağımsız olarak geliştirilir ve dünyanın her yerindeki insanlara açıktır.',
    feedback: 'Afazili kişilerin, yakınlarının ve uzmanların geri bildirimlerini memnuniyetle bekliyoruz.',
    more: 'Daha fazla bilgi',
    makerNote: 'Geliştiren kişi hakkında',
    navigatorNote: 'İnme geçirmiş kişiler için bilgiler',
  },
  uk: {
    title: 'Ідея та мета',
    lead: 'Спілкування означає самостійність, участь у житті та зв’язок з іншими людьми.',
    maker: 'Tap for Words створив Marc Schraepler von Gerlach, проєктувальник цифрових рішень, який сам пережив інсульт. Із цього досвіду виникло бажання розробляти цифрові засоби, що відповідають потребам людей, які ними користуються.',
    idea: 'Ідея Tap for Words проста: люди з афазією повинні мати змогу спілкуватися у щоденному житті якомога самостійніше. Без технічних перешкод і незалежно від фінансових можливостей.',
    project: 'Проєкт поєднує особистий досвід, цифровий дизайн і наукові знання. Він розробляється незалежно й доступний людям у всьому світі.',
    feedback: 'Ми щиро раді відгукам людей з афазією, їхніх близьких і фахівців.',
    more: 'Докладніше',
    makerNote: 'Про автора',
    navigatorNote: 'Інформація для людей після інсульту',
  },
  ru: {
    title: 'Идея и цель',
    lead: 'Общение означает самостоятельность, участие в жизни и связь с другими людьми.',
    maker: 'Tap for Words создал Marc Schraepler von Gerlach, проектировщик цифровых решений, который сам перенёс инсульт. Из этого опыта возникло желание разрабатывать цифровые средства, которые отвечают потребностям тех, кто ими пользуется.',
    idea: 'Идея Tap for Words проста: люди с афазией должны иметь возможность общаться в повседневной жизни как можно самостоятельнее. Без технических препятствий и независимо от финансовых возможностей.',
    project: 'Проект объединяет личный опыт, цифровой дизайн и научные знания. Он развивается независимо и доступен людям во всём мире.',
    feedback: 'Мы искренне рады отзывам людей с афазией, их близких и специалистов.',
    more: 'Подробнее',
    makerNote: 'Об авторе',
    navigatorNote: 'Информация для людей после инсульта',
  },
  zh: {
    title: '初衷与目标',
    lead: '沟通意味着自主、参与，以及与他人的联系。',
    maker: 'Tap for Words 由 Marc Schraepler von Gerlach 开发。他是一名数字架构师，设计数字产品，自己也经历过中风。这段经历让他希望开发真正从使用者需要出发的数字工具。',
    idea: 'Tap for Words 的想法很简单：让失语症人士在日常生活中尽可能自主地沟通。没有技术障碍，也不受经济条件限制。',
    project: '这个项目结合了亲身经历、数字设计和科学知识。它独立开发，供世界各地的人使用。',
    feedback: '欢迎失语症人士、家属和专业人员提出意见。',
    more: '更多信息',
    makerNote: '关于开发者',
    navigatorNote: '为中风后人士提供的信息网站',
  },
};

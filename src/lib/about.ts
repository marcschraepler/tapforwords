/**
 * Content for “Über Tap for Words” and “Forschung & Gestaltung”, shared by website and app.
 * Contributors are only named once they have consented.
 */
import type { Language } from './bases';
import { WORD_FIND_ACTIVE } from './word-provider';
import { fillProvider } from './find-word';
import { WORD_PAGES } from './word-pages';
import { SETTINGS_TEXTS } from './settings-texts';

/** Entry in the bibliography: citation in the original language, only the identifier at the end is a link. */
export interface Literature { id?: string; kurz?: string; quote: string; quelle?: string; uid: string; href: string }

export interface AboutPageTexts {
  title: string;
  description: string;
  accessText: string;
  accessShort: string;
  voiceNotice: string;
}

export interface BackgroundTexts {
  path: string;
  title: string;
  description: string;
  guidelines: [string, string, string, string];
  studiesNotice: string;
  contactLink: string;
  sourcesTitle: string;
  sourcesStudies: string;
  sourcesPractice: string;
  stand: string;
}

const PUBMED = (id: string) => `https://pubmed.ncbi.nlm.nih.gov/${id}/`;
const DOI = (doi: string) => `https://doi.org/${doi}`;
const CANADA = 'https://www.strokebestpractices.ca/recommendations/stroke-rehabilitation-delivery/7-language-and-communication';
const NAA_ID = 'https://aphasia.org/aphasia-id-card-and-other-identification/';
const ASA_ID = 'https://www.stroke.org/en/about-stroke/effects-of-stroke/cognitive-and-communication-effects-of-stroke/aphasia';
const AAA_ID = 'https://aphasia.org.au/get-a-free-printable-aphasia-id-card/';
const ASHA_APHASIA = 'https://www.asha.org/practice-portal/clinical-topics/aphasia/';
const ASHA_AAC = 'https://www.asha.org/practice-portal/professional-issues/augmentative-and-alternative-communication/';

/** Bibliography for all languages, alphabetical; short citations in the running text refer to it. */
export const STUDIES: Literature[] = [
  { id: 'adikari2025', kurz: 'Adikari et al. 2025', quote: 'Adikari A. et al. (2025). Reconstructing impaired language using generative AI for people with aphasia.', quelle: 'Sci Rep', uid: 'DOI', href: DOI('10.1038/s41598-025-24725-x') },
  { id: 'altamimi2026', kurz: 'R-SPEAK, Al-Tamimi et al. 2026', quote: 'Al-Tamimi et al. (2026). R-SPEAK, an AI-based smartphone app to enhance communication in people with expressive aphasia: qualitative acceptability and usability study.', quelle: 'J Med Internet Res', uid: 'DOI', href: DOI('10.2196/93518') },
  { id: 'allen2025', kurz: 'Allen et al. 2025', quote: 'Allen A. K. et al. (2025). Harnessing AI for aphasia: a case report on ChatGPT’s role in supporting written expression.', quelle: 'Front Rehabil Sci', uid: 'DOI', href: DOI('10.3389/fresc.2025.1600145') },
  { id: 'azevedo2023', kurz: 'Azevedo et al. 2023', quote: 'Azevedo N. et al. (2023). Understanding the experience of users of communication aids and applications through focus group discussions with people with aphasia and family members.', quelle: 'Front Commun 8', uid: 'DOI', href: DOI('10.3389/fcomm.2023.1219331') },
  { id: 'brown2019', kurz: 'Brown et al. 2019', quote: 'Brown J. A. et al. (2019). Comprehension of single versus combined modality information by people with aphasia.', quelle: 'Am J Speech Lang Pathol', uid: 'PubMed', href: PUBMED('30054630') },
  { id: 'dietz2020', kurz: 'Dietz et al. 2020', quote: 'Dietz A., Wallace S. E., Weissling K. (2020). Revisiting the role of augmentative and alternative communication in aphasia rehabilitation.', quelle: 'Am J Speech Lang Pathol', uid: 'DOI', href: DOI('10.1044/2019_AJSLP-19-00041') },
  { id: 'gomez2023', kurz: 'Gomez-Hernandez et al. 2023', quote: 'Gomez-Hernandez M. et al. (2023). Design guidelines of mobile apps for older adults: systematic review and thematic analysis.', quelle: 'JMIR Mhealth Uhealth', uid: 'DOI', href: DOI('10.2196/43186') },
  { id: 'griffith2014', kurz: 'Griffith et al. 2014', quote: 'Griffith J., Dietz A., Weissling K. (2014). Supporting narrative retells for people with aphasia using augmentative and alternative communication: photographs or line drawings? Text or no text?', quelle: 'Am J Speech Lang Pathol 23(2), S213–S224', uid: 'DOI', href: DOI('10.1044/2014_AJSLP-13-0089') },
  { id: 'hux2020', kurz: 'Hux et al. 2020', quote: 'Hux K. et al. (2020). Effect of text-to-speech rate on reading comprehension by adults with aphasia.', quelle: 'Am J Speech Lang Pathol', uid: 'PubMed', href: PUBMED('31689376') },
  { id: 'ireadmore2022', kurz: 'Langford et al. 2022', quote: 'Langford T. et al. (2022). Design innovation for engaging and accessible digital aphasia therapies: framework analysis of the iReadMore app co-design process.', quelle: 'JMIR Neurotech', uid: 'DOI', href: DOI('10.2196/39855') },
  { id: 'kagan2001', kurz: 'Kagan et al. 2001', quote: 'Kagan A. et al. (2001). Training volunteers as conversation partners using “Supported Conversation for Adults with Aphasia” (SCA): a controlled trial.', quelle: 'J Speech Lang Hear Res', uid: 'PubMed', href: PUBMED('11407567') },
  { id: 'knollman2022', kurz: 'Knollman-Porter et al. 2022', quote: 'Knollman-Porter K. et al. (2022). Reading comprehension and processing time when people with aphasia use text-to-speech technology with personalized supports and features.', quelle: 'Am J Speech Lang Pathol', uid: 'PubMed', href: PUBMED('34941376') },
  { id: 'koul1998', kurz: 'Koul & Lloyd 1998', quote: 'Koul R. K., Lloyd L. L. (1998). Comparison of graphic symbol learning in individuals with aphasia and right hemisphere brain damage.', quelle: 'Brain Lang 62(3), 398–421', uid: 'DOI', href: DOI('10.1006/brln.1997.1908') },
  { id: 'leung2011', kurz: 'Leung et al. 2011', quote: 'Leung R., McGrenere J., Graf P. (2011). Age-related differences in the initial usability of mobile device icons.', quelle: 'Behav Inf Technol 30(5), 629–642', uid: 'DOI', href: DOI('10.1080/01449290903171308') },
  { id: 'light2019', kurz: 'Light et al. 2019', quote: 'Light J. et al. (2019). Designing effective AAC displays for individuals with developmental or acquired disabilities: state of the science and future research directions.', quelle: 'Augment Altern Commun', uid: 'PMC', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6436972/' },
  { id: 'liu2021', kurz: 'Liu et al. 2021', quote: 'Liu N. et al. (2021). Mobile health applications for older adults: a systematic review of interface and persuasive feature design.', quelle: 'J Am Med Inform Assoc', uid: 'DOI', href: DOI('10.1093/jamia/ocab151') },
  { id: 'mcdougall2000', kurz: 'McDougall et al. 2000', quote: 'McDougall S. J. P., de Bruijn O., Curry M. B. (2000). Exploring the effects of icon characteristics on user performance: the role of icon concreteness, complexity, and distinctiveness.', quelle: 'J Exp Psychol Appl 6(4), 291–306', uid: 'DOI', href: DOI('10.1037/1076-898X.6.4.291') },
  { id: 'mckelvey2010', kurz: 'McKelvey et al. 2010', quote: 'McKelvey M. L., Hux K., Dietz A., Beukelman D. R. (2010). Impact of personal relevance and contextualization on word-picture matching by people with aphasia.', quelle: 'Am J Speech Lang Pathol 19(1), 22–33', uid: 'DOI', href: DOI('10.1044/1058-0360(2009/08-0021)') },
  { id: 'petroi2014', kurz: 'Petroi et al. 2014', quote: 'Petroi D., Koul R. K., Corwin M. (2014). Effect of number of graphic symbols, levels, and listening conditions on symbol identification and latency in persons with aphasia.', quelle: 'Augment Altern Commun', uid: 'PubMed', href: PUBMED('24575783') },
  { id: 'reymond2022', kurz: 'Reymond et al. 2022', quote: 'Reymond C. et al. (2022). Naming images in aphasia: effects of graphic representations and photographs on naming performance in persons with and without aphasia.', quelle: 'Aphasiology', uid: 'DOI', href: DOI('10.1080/02687038.2022.2064421') },
  { id: 'rose2011', kurz: 'Rose & Worrall 2011', quote: 'Rose T. A., Worrall L. (2011). Aphasia friendly written health information: content and design characteristics.', quelle: 'Int J Speech Lang Pathol', uid: 'PubMed', href: PUBMED('21682542') },
  { id: 'russo2017', kurz: 'Russo et al. 2017', quote: 'Russo M. J. et al. (2017). High-technology augmentative communication for adults with post-stroke aphasia: a systematic review.', quelle: 'Expert Rev Med Devices', uid: 'PubMed', href: PUBMED('28446056') },
  { id: 'sacchett1999', kurz: 'Sacchett et al. 1999', quote: 'Sacchett C. et al. (1999). Drawing together: evaluation of a therapy programme for severe aphasia.', quelle: 'Int J Lang Commun Disord', uid: 'PubMed', href: PUBMED('10884902') },
  { id: 'simmons2010', kurz: 'Simmons-Mackie et al. 2010', quote: 'Simmons-Mackie N. et al. (2010). Communication partner training in aphasia: a systematic review.', quelle: 'Arch Phys Med Rehabil', uid: 'PubMed', href: PUBMED('21112422') },
  { id: 'simmons2016', kurz: 'Simmons-Mackie et al. 2016', quote: 'Simmons-Mackie N. et al. (2016). Communication partner training in aphasia: an updated systematic review.', quelle: 'Arch Phys Med Rehabil', uid: 'PubMed', href: PUBMED('27117383') },
  { id: 'thiessen2022', kurz: 'Thiessen et al. 2022', quote: 'Thiessen A., Brown J., Basinger M. (2022). Examining the visual attention patterns and identification accuracy of adults with aphasia for grids and visual scene displays.', quelle: 'Am J Speech Lang Pathol 31(5), 1979–1991', uid: 'DOI', href: DOI('10.1044/2022_AJSLP-21-00248') },
  { id: 'tilton2023', kurz: 'Tilton-Bolowsky et al. 2023', quote: 'Tilton-Bolowsky V. E. et al. (2023). Incorporating metacognitive strategy training into semantic treatment promotes restitutive and substitutive gains in naming: a single-subject investigation.', quelle: 'Am J Speech Lang Pathol', uid: 'PubMed', href: PUBMED('37433115') },
  { id: 'wildenbos2018', kurz: 'Wildenbos et al. 2018', quote: 'Wildenbos G. A. et al. (2018). Aging barriers influencing mobile health usability for older adults (MOLD-US).', quelle: 'Int J Med Inform', uid: 'DOI', href: DOI('10.1016/j.ijmedinf.2018.03.012') },
  { id: 'worrall2011', kurz: 'Worrall et al. 2011', quote: 'Worrall L. et al. (2011). What people with aphasia want: their goals according to the ICF.', quelle: 'Aphasiology 25(3), 309–322', uid: 'DOI', href: DOI('10.1080/02687038.2010.508530') },
];

/** Splits a citation into author (with year) and title for the bibliography; joined with a space it is the citation again, word for word. */
export const citationParts = (quote: string): [author: string, title: string] => {
  const [, author, title] = /^(.+?\(\d{4}\)\.) (.+)$/.exec(quote) ?? /^(.+?\.) (.+)$/.exec(quote)!;
  return [author!, title!];
};

export const sourceById = (id: string): Literature | undefined => [...STUDIES, ...PRACTICE].find((s) => s.id === id);

export const PRACTICE: Literature[] = [
  { quote: 'American Speech-Language-Hearing Association (ASHA). Aphasia: Practice Portal.', uid: 'asha.org', href: ASHA_APHASIA },
  { id: 'ashaAac', kurz: 'ASHA (AAC)', quote: 'American Speech-Language-Hearing Association (ASHA). Augmentative and Alternative Communication (AAC): Practice Portal.', uid: 'asha.org', href: ASHA_AAC },
  { quote: 'American Stroke Association. Aphasia.', uid: 'stroke.org', href: ASA_ID },
  { id: 'sca', kurz: 'Aphasia Institute (SCA)', quote: 'Aphasia Institute. Supported Conversation for Adults with Aphasia (SCA).', uid: 'aphasia.ca', href: 'https://www.aphasia.ca/communication-tools-communicative-access-sca/' },
  { quote: 'Apple. Human Interface Guidelines: Accessibility.', uid: 'developer.apple.com', href: 'https://developer.apple.com/design/human-interface-guidelines/accessibility' },
  { id: 'appleOnboarding', kurz: 'Apple HIG (Onboarding)', quote: 'Apple. Human Interface Guidelines: Onboarding.', uid: 'developer.apple.com', href: 'https://developer.apple.com/design/human-interface-guidelines/onboarding' },
  { quote: 'Australian Aphasia Association. Printable aphasia ID card.', uid: 'aphasia.org.au', href: AAA_ID },
  { quote: 'Canadian Stroke Best Practice Recommendations. Section 7: Language and communication.', uid: 'strokebestpractices.ca', href: CANADA },
  { quote: 'National Aphasia Association. Aphasia ID card and other identification.', uid: 'aphasia.org', href: NAA_ID },
  { quote: 'NHS England. NHS App Design System.', uid: 'nhsapp.service.nhs.uk', href: 'https://design-system.nhsapp.service.nhs.uk/' },
  { id: 'coga', kurz: 'W3C COGA', quote: 'W3C. Making Content Usable for People with Cognitive and Learning Disabilities. Working Group Note, 2021.', uid: 'w3.org', href: 'https://www.w3.org/TR/coga-usable/' },
  { quote: 'W3C. Web Content Accessibility Guidelines (WCAG) 2.2, target level AA.', uid: 'w3.org', href: 'https://www.w3.org/TR/WCAG22/' },
];

const de: BackgroundTexts = {
  path: '/de/background/',
  title: 'UK und Aphasie: die Forschung hinter Tap for Words',
  description: 'Forschung zu Aphasie, Unterstützter Kommunikation (UK) und digitaler Barrierefreiheit, an der sich Tap for Words orientiert. Mit Quellen.',
  guidelines: ['Bei der Gestaltung orientieren wir uns außerdem an den ', ', den ', ' und dem ', '.'],
  studiesNotice: 'Die genannten Studien beschreiben allgemeine Forschungsbefunde. Die Umsetzung in Tap for Words ist unsere Gestaltungsentscheidung.',
  contactLink: 'Kontakt aufnehmen',
  sourcesTitle: 'Wissenschaftliche Quellen und Referenzen',
  sourcesStudies: 'Studien',
  sourcesPractice: 'Praxis und Leitlinien',
  stand: 'Stand: Dezember 2026',
};

const fr: BackgroundTexts = {
  path: '/fr/background/',
  title: 'CAA et aphasie : la recherche derrière Tap for Words',
  description: 'Recherches sur l’aphasie, la communication alternative et améliorée (CAA) et l’accessibilité numérique sur lesquelles s’appuie Tap for Words.',
  guidelines: ['Pour la conception, nous nous appuyons également sur les ', ', les ', ' et le ', '.'],
  studiesNotice: 'Les études citées décrivent des résultats de recherche généraux. Leur mise en œuvre dans Tap for Words relève de nos choix de conception.',
  contactLink: 'Nous contacter',
  sourcesTitle: 'Sources et références scientifiques',
  sourcesStudies: 'Études',
  sourcesPractice: 'Pratique et recommandations',
  stand: 'État : décembre 2026',
};

const en: BackgroundTexts = {
  path: '/background/',
  title: 'AAC and aphasia: the research behind Tap for Words',
  description: 'Research on aphasia, augmentative and alternative communication (AAC) and digital accessibility that Tap for Words draws on, with sources.',
  guidelines: ['In our design we also follow ', ', the ', ' and the ', '.'],
  studiesNotice: 'The studies cited describe general research findings. How they are applied in Tap for Words is our own design decision.',
  contactLink: 'Get in touch',
  sourcesTitle: 'Scientific sources and references',
  sourcesStudies: 'Studies',
  sourcesPractice: 'Practice and guidelines',
  stand: 'As of December 2026',
};

/** Languages with their own landing page and background page. */
type OriginalLanguage = 'de' | 'fr' | 'en';

const BACKGROUND_MORE: Record<Exclude<Language, OriginalLanguage>, BackgroundTexts> = {
  it: {
    path: '/it/background/',
    title: 'CAA e afasia: la ricerca dietro Tap for Words',
    description: 'Ricerche su afasia, Comunicazione Aumentativa Alternativa (CAA) e accessibilità digitale a cui si ispira Tap for Words, con fonti.',
    guidelines: ["Nel design ci orientiamo inoltre alle ", ", alle ", " e al ", "."] as [string, string, string, string],
    studiesNotice: 'Gli studi citati descrivono risultati generali della ricerca. La loro applicazione in Tap for Words è una nostra scelta di design.',
    contactLink: "Contattaci",
    sourcesTitle: "Fonti e riferimenti scientifici",
    sourcesStudies: "Studi",
    sourcesPractice: "Pratica e linee guida",
    stand: "Aggiornato a dicembre 2026",
  },
  sv: {
    path: '/sv/background/',
    title: 'AKK och afasi: forskningen bakom Tap for Words',
    description: 'Forskning om afasi, alternativ och kompletterande kommunikation (AKK) och digital tillgänglighet som Tap for Words bygger på, med källor.',
    guidelines: ["I utformningen utgår vi dessutom från ", ", ", " och ", "."] as [string, string, string, string],
    studiesNotice: 'De nämnda studierna beskriver allmänna forskningsresultat. Hur de tillämpas i Tap for Words är vårt eget designbeslut.',
    contactLink: "Kontakta oss",
    sourcesTitle: "Vetenskapliga källor och referenser",
    sourcesStudies: "Studier",
    sourcesPractice: "Praxis och riktlinjer",
    stand: "Uppdaterad december 2026",
  },
  es: {
    path: '/es/background/',
    title: 'CAA y afasia: la investigación detrás de Tap for Words',
    description: 'Investigación sobre afasia, comunicación aumentativa y alternativa (CAA) y accesibilidad digital en la que se basa Tap for Words, con fuentes.',
    guidelines: ["En el diseño nos orientamos además por las ", ", las ", " y el ", "."] as [string, string, string, string],
    studiesNotice: 'Los estudios citados describen resultados generales de la investigación. Su aplicación en Tap for Words es una decisión de diseño nuestra.',
    contactLink: "Contactar",
    sourcesTitle: "Fuentes y referencias científicas",
    sourcesStudies: "Estudios",
    sourcesPractice: "Práctica y guías",
    stand: "Actualizado en diciembre de 2026",
  },
  pt: {
    path: '/pt/background/',
    title: 'CAA e afasia: a pesquisa por trás do Tap for Words',
    description: 'Pesquisas sobre afasia, comunicação aumentativa e alternativa (CAA) e acessibilidade digital que embasam o design do Tap for Words, com fontes.',
    guidelines: ["No design, também nos orientamos pelas ", ", pelas ", " e pelo ", "."] as [string, string, string, string],
    studiesNotice: 'Os estudos citados descrevem resultados gerais de pesquisa. A aplicação deles no Tap for Words é uma decisão de design nossa.',
    contactLink: "Entrar em contato",
    sourcesTitle: "Fontes e referências científicas",
    sourcesStudies: "Estudos",
    sourcesPractice: "Prática e diretrizes",
    stand: "Atualizado em dezembro de 2026",
  },
  nl: {
    path: '/nl/background/',
    title: 'OC en afasie: het onderzoek achter Tap for Words',
    description: 'Onderzoek naar afasie, ondersteunde communicatie (OC) en digitale toegankelijkheid waarop Tap for Words voortbouwt, met bronnen.',
    guidelines: ["Bij het ontwerp richten we ons daarnaast op de ", ", de ", " en het ", "."] as [string, string, string, string],
    studiesNotice: 'De genoemde studies beschrijven algemene onderzoeksresultaten. De toepassing ervan in Tap for Words is onze eigen ontwerpkeuze.',
    contactLink: "Contact opnemen",
    sourcesTitle: "Wetenschappelijke bronnen en referenties",
    sourcesStudies: "Studies",
    sourcesPractice: "Praktijk en richtlijnen",
    stand: "Bijgewerkt in december 2026",
  },
  pl: {
    path: '/pl/background/',
    title: 'AAC i afazja: badania stojące za Tap for Words',
    description: 'Badania nad afazją, komunikacją wspomagającą i alternatywną (AAC) oraz dostępnością cyfrową, z których czerpie Tap for Words. Ze źródłami.',
    guidelines: ["Przy projektowaniu kierujemy się ponadto wytycznymi ", ", ", " oraz ", "."] as [string, string, string, string],
    studiesNotice: 'Przytoczone badania opisują ogólne wyniki naukowe. Ich zastosowanie w Tap for Words to nasza decyzja projektowa.',
    contactLink: "Skontaktuj się",
    sourcesTitle: "Źródła i literatura naukowa",
    sourcesStudies: "Badania",
    sourcesPractice: "Praktyka i wytyczne",
    stand: "Stan: grudzień 2026",
  },
  tr: {
    path: '/tr/background/',
    title: 'ADİ ve afazi: Tap for Words ardındaki araştırmalar',
    description: 'Tap for Words uygulamasının dayandığı afazi, alternatif ve destekleyici iletişim (ADİ) ve dijital erişilebilirlik araştırmaları, kaynaklarıyla.',
    guidelines: ['Tasarımda ayrıca şunları temel alıyoruz: ', ', ', ' ve ', '.'],
    studiesNotice: 'Adı geçen çalışmalar genel araştırma bulgularını anlatır. Bunların Tap for Words içinde uygulanması bizim tasarım kararımızdır.',
    contactLink: 'Bize yazın',
    sourcesTitle: 'Bilimsel kaynaklar',
    sourcesStudies: 'Çalışmalar',
    sourcesPractice: 'Uygulama ve kılavuzlar',
    stand: 'Aralık 2026 itibarıyla',
  },
  uk: {
    path: '/uk/background/',
    title: 'АДК та афазія: дослідження, на які спирається Tap for Words',
    description: 'Дослідження афазії, альтернативної та додаткової комунікації (АДК) і цифрової доступності, на які спирається Tap for Words. Із джерелами.',
    guidelines: ['У дизайні ми також орієнтуємося на такі джерела: ', ', ', ' та ', '.'],
    studiesNotice: 'Наведені дослідження описують загальні наукові висновки. Те, як їх застосовано в Tap for Words, є нашим дизайнерським рішенням.',
    contactLink: 'Написати нам',
    sourcesTitle: 'Наукові джерела',
    sourcesStudies: 'Дослідження',
    sourcesPractice: 'Практика й рекомендації',
    stand: 'Станом на грудень 2026',
  },
  ru: {
    path: '/ru/background/',
    title: 'АДК и афазия: исследования, на которые опирается Tap for Words',
    description: 'Исследования афазии, альтернативной и дополнительной коммуникации (АДК) и цифровой доступности, на которые опирается Tap for Words. С источниками.',
    guidelines: ['В дизайне мы также ориентируемся на такие источники: ', ', ', ' и ', '.'],
    studiesNotice: 'Приведённые исследования описывают общие научные выводы. То, как они применены в Tap for Words, является нашим дизайнерским решением.',
    contactLink: 'Написать нам',
    sourcesTitle: 'Научные источники',
    sourcesStudies: 'Исследования',
    sourcesPractice: 'Практика и рекомендации',
    stand: 'По состоянию на декабрь 2026',
  },
  zh: {
    path: '/zh/background/',
    title: '辅助沟通（AAC）和失语症：Tap for Words 参考的研究',
    description: 'Tap for Words 参考的失语症、辅助沟通（AAC）和数字无障碍研究，附来源。',
    guidelines: ['设计时我们还参考了：', '、', '和', '。'],
    studiesNotice: '上面的研究说明的是一般的科学发现。怎样用在 Tap for Words 里，是我们自己的设计决定。',
    contactLink: '联系我们',
    sourcesTitle: '科学来源',
    sourcesStudies: '研究论文',
    sourcesPractice: '实践和建议',
    stand: '更新于 2026 年 12 月',
  },
};

const BACKGROUND: Record<Language, BackgroundTexts> = { de, fr, en, ...BACKGROUND_MORE };

export const backgroundTexts = (language: Language): BackgroundTexts => BACKGROUND[language];

/** Studies behind the five design decisions of `PROFESSIONAL_TEXTS.design.sections`, in their order; what each one supports is in docs/research-evidence.md. */
export const DESIGN_EVIDENCE = [
  ['petroi2014', 'gomez2023', 'rose2011', 'appleOnboarding', 'coga', 'sca'],
  ['mckelvey2010', 'light2019', 'azevedo2023', 'worrall2011', 'ireadmore2022', 'ashaAac'],
  ['ashaAac', 'sacchett1999', 'brown2019', 'hux2020', 'knollman2022'],
  ['liu2021', 'wildenbos2018', 'altamimi2026'],
  ['kagan2001', 'simmons2010', 'simmons2016'],
] as const;

/** Only on the website: the optional word search with its sources. */
export const wordSearchNote = (language: Language) => {
  const { titel: title, text } = WORD_PAGES[language].forschung;
  return { title, text: text.map((s) => fillProvider(s)), evidence: ['tilton2023', 'allen2025', 'adikari2025'] };
};

const ABOUT_PAGE: Record<Language, AboutPageTexts> = {
  de: {
    title: 'Über Tap for Words: UK-App bei Aphasie',
    description: 'Kostenlose und werbefreie Kommunikationshilfe für Erwachsene mit Aphasie: Funktionen, Datenschutz und Nutzung ohne Internet.',
    accessText: 'Kostenlos, werbefrei, ohne Anmeldung. Läuft im Browser. Nach dem ersten Laden sind viele Funktionen auch ohne Internet nutzbar. Ihre Sätze, Fotos, Sprachaufnahmen und Ihre Karte werden auf Ihrem Gerät gespeichert.',
    accessShort: 'Nach dem ersten Laden sind viele Funktionen auch ohne Internet nutzbar. Prüfen Sie vorher, ob die Sprachausgabe auf Ihrem Gerät offline funktioniert. Ihre Sätze, Fotos, Sprachaufnahmen und Ihre Karte werden auf Ihrem Gerät gespeichert.',
    voiceNotice: 'Die Standardsätze sind als Aufnahmen dabei. Eigene Sätze liest eine Stimme Ihres Geräts vor oder eine Stimme von Tap for Words, die Sie geladen haben.',
  },
  en: {
    title: 'About Tap for Words: an AAC app for aphasia',
    description: 'A free, ad-free communication aid for adults with aphasia: features, privacy and offline use.',
    accessText: 'Free, ad-free, no sign-up. Runs in the browser. After the first load, many features also work without the internet. Your phrases, photos, voice recordings and card are stored on your device.',
    accessShort: 'After the first load, many features also work without the internet. Check beforehand that speech output works offline on your device. Your phrases, photos, voice recordings and card are stored on your device.',
    voiceNotice: 'The standard phrases come as recordings. Your own sentences are read aloud by a voice on your device or by a Tap for Words voice you have downloaded.',
  },
  fr: {
    title: 'À propos de Tap for Words : application de CAA pour l’aphasie',
    description: 'Aide à la communication gratuite et sans publicité pour les adultes avec aphasie : fonctions, données et usage hors ligne.',
    accessText: 'Gratuit, sans publicité, sans inscription. Fonctionne dans le navigateur. Après le premier chargement, de nombreuses fonctions marchent aussi sans Internet. Vos phrases, photos, enregistrements de voix et votre carte sont enregistrés sur votre appareil.',
    accessShort: 'Après le premier chargement, de nombreuses fonctions marchent aussi sans Internet. Vérifiez avant que la lecture à voix haute fonctionne hors ligne sur votre appareil. Vos phrases, photos, enregistrements de voix et votre carte sont enregistrés sur votre appareil.',
    voiceNotice: 'Les phrases standard sont fournies en enregistrement. Vos propres phrases sont lues par une voix de votre appareil ou par une voix de Tap for Words que vous avez téléchargée.',
  },
  it: {
    title: 'Informazioni su Tap for Words: app di CAA per l’afasia',
    description: 'Aiuto per comunicare gratuito e senza pubblicità per adulti con afasia: funzioni, privacy e uso senza Internet.',
    accessText: 'Gratis, senza pubblicità, senza registrazione. Funziona nel browser. Dopo il primo caricamento molte funzioni si possono usare anche senza Internet. Le Sue frasi, le foto, le registrazioni della voce e la scheda sono salvate sul Suo dispositivo.',
    accessShort: 'Dopo il primo caricamento molte funzioni si possono usare anche senza Internet. Controlli prima che la lettura ad alta voce funzioni offline sul Suo dispositivo. Le Sue frasi, le foto, le registrazioni della voce e la scheda sono salvate sul Suo dispositivo.',
    voiceNotice: 'Per le frasi standard sono incluse registrazioni audio. Le Sue frasi vengono lette da una voce del dispositivo o da una voce di Tap for Words che ha scaricato.',
  },
  sv: {
    title: 'Om Tap for Words: AKK-app vid afasi',
    description: 'Gratis och reklamfritt kommunikationsstöd för vuxna med afasi: funktioner, integritet och användning utan internet.',
    accessText: 'Gratis, utan reklam, utan konto. Fungerar i webbläsaren. Efter första laddningen går många funktioner att använda även utan internet. Dina meningar, foton, röstinspelningar och ditt kort sparas på din enhet.',
    accessShort: 'Efter första laddningen går många funktioner att använda även utan internet. Kontrollera i förväg att uppläsningen fungerar offline på din enhet. Dina meningar, foton, röstinspelningar och ditt kort sparas på din enhet.',
    voiceNotice: 'Uppläsningen beror på tillgängliga röster på enheten; inspelningar ingår för standardmeningar.',
  },
  es: {
    title: 'Acerca de Tap for Words: app de CAA para la afasia',
    description: 'Ayuda para comunicarse, gratuita y sin publicidad, para adultos con afasia: funciones, privacidad y uso sin conexión.',
    accessText: 'Gratuita, sin anuncios ni registro. Funciona en el navegador. Después de la primera carga, muchas funciones también se pueden usar sin Internet. Sus frases, fotos, grabaciones de voz y su tarjeta se guardan en su dispositivo.',
    accessShort: 'Después de la primera carga, muchas funciones también se pueden usar sin Internet. Compruebe antes que la lectura en voz alta funciona sin conexión en su dispositivo. Sus frases, fotos, grabaciones de voz y su tarjeta se guardan en su dispositivo.',
    voiceNotice: 'La lectura utiliza las voces de su dispositivo; las frases estándar también incluyen una grabación.',
  },
  pt: {
    title: 'Sobre o Tap for Words: app de CAA para afasia',
    description: 'Recurso de comunicação gratuito e sem anúncios para adultos com afasia: funções, privacidade e uso sem internet.',
    accessText: 'Gratuito, sem anúncios e sem cadastro. Funciona no navegador. Depois do primeiro carregamento, muitas funções também podem ser usadas sem internet. Suas frases, fotos, gravações de voz e seu cartão ficam salvos no seu dispositivo.',
    accessShort: 'Depois do primeiro carregamento, muitas funções também podem ser usadas sem internet. Verifique antes se a leitura em voz alta funciona offline no seu dispositivo. Suas frases, fotos, gravações de voz e seu cartão ficam salvos no seu dispositivo.',
    voiceNotice: 'A leitura usa as vozes do seu dispositivo; as frases padrão também vêm com gravação.',
  },
  nl: {
    title: 'Over Tap for Words: OC-app bij afasie',
    description: 'Gratis communicatiehulp zonder reclame voor volwassenen met afasie: functies, privacy en gebruik zonder internet.',
    accessText: 'Gratis, zonder reclame en zonder registratie. Werkt in de browser. Na de eerste keer laden zijn veel functies ook zonder internet te gebruiken. Uw zinnen, foto’s, stemopnamen en kaart worden op uw apparaat bewaard.',
    accessShort: 'Na de eerste keer laden zijn veel functies ook zonder internet te gebruiken. Controleer vooraf of voorlezen op uw apparaat offline werkt. Uw zinnen, foto’s, stemopnamen en kaart worden op uw apparaat bewaard.',
    voiceNotice: 'Voorlezen gebeurt met de stemmen van uw apparaat; de standaardzinnen zijn ook als opname aanwezig.',
  },
  pl: {
    title: 'O Tap for Words: aplikacja AAC przy afazji',
    description: 'Bezpłatna pomoc w komunikacji bez reklam dla dorosłych z afazją: funkcje, prywatność i działanie bez internetu.',
    accessText: 'Bezpłatnie, bez reklam i bez rejestracji. Działa w przeglądarce. Po pierwszym wczytaniu wiele funkcji działa także bez internetu. Twoje zdania, zdjęcia, nagrania głosu i karta są zapisywane na Twoim urządzeniu.',
    accessShort: 'Po pierwszym wczytaniu wiele funkcji działa także bez internetu. Sprawdź wcześniej, czy czytanie na głos działa offline na Twoim urządzeniu. Twoje zdania, zdjęcia, nagrania głosu i karta są zapisywane na Twoim urządzeniu.',
    voiceNotice: 'Do czytania służą głosy Twojego urządzenia; standardowe zdania mają też nagrania.',
  },
  tr: {
    title: 'Tap for Words hakkında: afazi için ADİ uygulaması',
    description: 'Afazili yetişkinler için ücretsiz ve reklamsız iletişim yardımcısı: özellikler, gizlilik ve internetsiz kullanım.',
    accessText: 'Ücretsiz, reklamsız, kayıt gerekmez. Tarayıcıda çalışır. İlk yüklemeden sonra birçok özellik internetsiz de çalışır. Cümleleriniz, fotoğraflarınız, ses kayıtlarınız ve kartınız cihazınızda saklanır.',
    accessShort: 'İlk yüklemeden sonra birçok özellik internetsiz de çalışır. Sesli okumanın cihazınızda internetsiz çalışıp çalışmadığını önceden kontrol edin. Cümleleriniz, fotoğraflarınız, ses kayıtlarınız ve kartınız cihazınızda saklanır.',
    voiceNotice: 'Cümleler cihazınızda kurulu olan Türkçe sesle okunur.',
  },
  uk: {
    title: 'Про Tap for Words: застосунок АДК при афазії',
    description: 'Безкоштовна допомога у спілкуванні без реклами для дорослих з афазією: функції, конфіденційність і робота без інтернету.',
    accessText: 'Безкоштовно, без реклами й реєстрації. Працює у браузері. Після першого завантаження багато функцій працюють і без інтернету. Ваші фрази, фото, записи голосу й картка зберігаються на Вашому пристрої.',
    accessShort: 'Після першого завантаження багато функцій працюють і без інтернету. Перевірте заздалегідь, чи озвучення працює на Вашому пристрої без інтернету. Ваші фрази, фото, записи голосу й картка зберігаються на Вашому пристрої.',
    voiceNotice: 'Фрази озвучують голоси Вашого пристрою; для стандартних фраз є також записи.',
  },
  ru: {
    title: 'О Tap for Words: приложение АДК при афазии',
    description: 'Бесплатная помощь в общении без рекламы для взрослых с афазией: функции, конфиденциальность и работа без интернета.',
    accessText: 'Бесплатно, без рекламы и регистрации. Работает в браузере. После первой загрузки многие функции работают и без интернета. Ваши фразы, фото, записи голоса и карточка хранятся на вашем устройстве.',
    accessShort: 'После первой загрузки многие функции работают и без интернета. Проверьте заранее, работает ли озвучивание на вашем устройстве без интернета. Ваши фразы, фото, записи голоса и карточка хранятся на вашем устройстве.',
    voiceNotice: 'Фразы озвучивают голоса вашего устройства; для стандартных фраз есть и записи.',
  },
  zh: {
    title: '关于 Tap for Words：失语症 AAC 应用',
    description: '为成年失语症人士提供的免费沟通工具，没有广告：功能、隐私和离线使用。',
    accessText: '免费，没有广告，不用注册。在浏览器里使用。第一次加载后，很多功能没有网络也能用。您的句子、照片、录音和卡片都保存在您的设备上。',
    accessShort: '第一次加载后，很多功能没有网络也能用。请提前试试，您的设备没有网络时能不能朗读。您的句子、照片、录音和卡片都保存在您的设备上。',
    voiceNotice: '句子由您设备上安装的普通话声音朗读。',
  },
};

export const aboutSiteTexts = (language: Language): AboutPageTexts => {
  const u = ABOUT_PAGE[language];
  if (!WORD_FIND_ACTIVE) return u;
  const access = fillProvider(WORD_PAGES[language].ueber.access);
  return { ...u, accessText: `${u.accessText} ${access}`, accessShort: `${u.accessShort} ${access}` };
};

/** Offline use, storage on the device and, with the word search, the external service: the same three paragraphs in the app and on the website. */
export const technologyTexts = (language: Language) => {
  const s = SETTINGS_TEXTS[language];
  const sentences = aboutSiteTexts(language).accessShort.split(/(?<=\.)\s+|(?<=。)/);
  const join = (part: string[]) => part.join(language === 'zh' ? '' : ' ');
  return { offline: [s.offline, join(sentences.slice(0, 2))], onDevice: [s.onDevice, sentences[2]!], external: [s.external, join(sentences.slice(3))] } as const;
};

/** “Über die App” and the labels below it. The website uses the same words for its pages, navigation and the column beside the phone frame. */
export interface AboutAppTexts {
  paragraph1: string;
  paragraph2: string;
  /** Labels of the rows and page titles in the “Für Fachpersonen” area as well as the short title of the feedback. */
  nav: Record<'fachkraefte' | 'design' | 'technik' | 'austausch' | 'rueckmeldung' | 'datenschutzerklaerung', string>;
}

const ABOUT_APP: Record<Language, AboutAppTexts> = {
  de: {
    paragraph1: 'Tap for Words hilft Erwachsenen mit Aphasie, sich im Alltag zu verständigen. Mit Bildern, Sprachausgabe, Schreiben und Zeichnen.',
    paragraph2: 'Kostenlos. Werbefrei. Ohne Anmeldung.',
    nav: {
      fachkraefte: 'Für Fachpersonen',
      design: 'Design und Evidenz',
      technik: 'Technik und Datenschutz',
      austausch: 'Forschung und Austausch',
      rueckmeldung: 'Feedback geben',
      datenschutzerklaerung: 'Datenschutzerklärung',
    },
  },
  en: {
    paragraph1: 'Tap for Words helps adults with aphasia communicate in everyday life using pictures, speech, writing and drawing.',
    paragraph2: 'Free. No ads. No sign-up.',
    nav: {
      fachkraefte: 'For professionals',
      design: 'Design and evidence',
      technik: 'Technology and privacy',
      austausch: 'Research and collaboration',
      rueckmeldung: 'Give feedback',
      datenschutzerklaerung: 'Privacy policy',
    },
  },
  fr: {
    paragraph1: 'Tap for Words aide les adultes aphasiques à communiquer au quotidien grâce aux images, à la synthèse vocale, à l’écriture et au dessin.',
    paragraph2: 'Gratuit. Sans publicité. Sans inscription.',
    nav: {
      fachkraefte: 'Pour les professionnels',
      design: 'Conception et données probantes',
      technik: 'Technique et confidentialité',
      austausch: 'Recherche et échanges',
      rueckmeldung: 'Donner son avis',
      datenschutzerklaerung: 'Politique de confidentialité',
    },
  },
  it: {
    paragraph1: 'Tap for Words aiuta gli adulti con afasia a comunicare nella vita di ogni giorno. Con immagini, lettura ad alta voce, scrittura e disegno.',
    paragraph2: 'Gratuito. Senza pubblicità. Senza registrazione.',
    nav: {
      fachkraefte: 'Per i professionisti',
      design: 'Design ed evidenze',
      technik: 'Tecnica e privacy',
      austausch: 'Ricerca e confronto',
      rueckmeldung: 'Invia un feedback',
      datenschutzerklaerung: 'Informativa sulla privacy',
    },
  },
  sv: {
    paragraph1: 'Tap for Words hjälper vuxna med afasi att kommunicera i vardagen. Med bilder, uppläsning, skrivande och ritande.',
    paragraph2: 'Gratis. Utan reklam. Utan registrering.',
    nav: {
      fachkraefte: 'För yrkesverksamma',
      design: 'Design och evidens',
      technik: 'Teknik och integritet',
      austausch: 'Forskning och utbyte',
      rueckmeldung: 'Lämna återkoppling',
      datenschutzerklaerung: 'Integritetspolicy',
    },
  },
  es: {
    paragraph1: 'Tap for Words ayuda a los adultos con afasia a comunicarse en el día a día. Con imágenes, lectura en voz alta, escritura y dibujo.',
    paragraph2: 'Gratis. Sin publicidad. Sin registro.',
    nav: {
      fachkraefte: 'Para profesionales',
      design: 'Diseño y evidencia',
      technik: 'Técnica y privacidad',
      austausch: 'Investigación e intercambio',
      rueckmeldung: 'Enviar comentarios',
      datenschutzerklaerung: 'Política de privacidad',
    },
  },
  pt: {
    paragraph1: 'O Tap for Words ajuda adultos com afasia a se comunicar no dia a dia. Com imagens, leitura em voz alta, escrita e desenho.',
    paragraph2: 'Grátis. Sem anúncios. Sem cadastro.',
    nav: {
      fachkraefte: 'Para profissionais',
      design: 'Design e evidências',
      technik: 'Técnica e privacidade',
      austausch: 'Pesquisa e colaboração',
      rueckmeldung: 'Enviar comentários',
      datenschutzerklaerung: 'Política de privacidade',
    },
  },
  nl: {
    paragraph1: 'Tap for Words helpt volwassenen met afasie om zich in het dagelijks leven uit te drukken. Met afbeeldingen, voorlezen, schrijven en tekenen.',
    paragraph2: 'Gratis. Zonder advertenties. Zonder account.',
    nav: {
      fachkraefte: 'Voor professionals',
      design: 'Ontwerp en onderbouwing',
      technik: 'Techniek en privacy',
      austausch: 'Onderzoek en uitwisseling',
      rueckmeldung: 'Feedback geven',
      datenschutzerklaerung: 'Privacyverklaring',
    },
  },
  pl: {
    paragraph1: 'Tap for Words pomaga dorosłym z afazją porozumiewać się na co dzień. Z obrazkami, czytaniem na głos, pisaniem i rysowaniem.',
    paragraph2: 'Bezpłatnie. Bez reklam. Bez rejestracji.',
    nav: {
      fachkraefte: 'Dla specjalistów',
      design: 'Projekt i podstawy naukowe',
      technik: 'Technika i prywatność',
      austausch: 'Badania i współpraca',
      rueckmeldung: 'Prześlij opinię',
      datenschutzerklaerung: 'Polityka prywatności',
    },
  },
  tr: {
    paragraph1: 'Tap for Words, afazili yetişkinlerin günlük hayatta iletişim kurmasına yardım eder. Resimler, sesli okuma, yazma ve çizmeyle.',
    paragraph2: 'Ücretsiz. Reklamsız. Kayıt yok.',
    nav: {
      fachkraefte: 'Uzmanlar için',
      design: 'Tasarım ve bilimsel dayanak',
      technik: 'Teknik ve gizlilik',
      austausch: 'Araştırma ve iş birliği',
      rueckmeldung: 'Geri bildirim ver',
      datenschutzerklaerung: 'Gizlilik bildirimi',
    },
  },
  uk: {
    paragraph1: 'Tap for Words допомагає дорослим з афазією спілкуватися у щоденному житті. За допомогою малюнків, озвучення, письма й малювання.',
    paragraph2: 'Безкоштовно. Без реклами. Без реєстрації.',
    nav: {
      fachkraefte: 'Для фахівців',
      design: 'Дизайн і наукові дані',
      technik: 'Техніка й конфіденційність',
      austausch: 'Дослідження та обмін',
      rueckmeldung: 'Залишити відгук',
      datenschutzerklaerung: 'Політика конфіденційності',
    },
  },
  ru: {
    paragraph1: 'Tap for Words помогает взрослым с афазией общаться в повседневной жизни. С помощью картинок, озвучивания, письма и рисования.',
    paragraph2: 'Бесплатно. Без рекламы. Без регистрации.',
    nav: {
      fachkraefte: 'Для специалистов',
      design: 'Дизайн и научные данные',
      technik: 'Техника и конфиденциальность',
      austausch: 'Исследования и обмен',
      rueckmeldung: 'Оставить отзыв',
      datenschutzerklaerung: 'Политика конфиденциальности',
    },
  },
  zh: {
    paragraph1: 'Tap for Words 帮助成年失语症人士在日常生活中沟通：用图片、朗读、写字和画画。',
    paragraph2: '免费。没有广告。不用注册。',
    nav: {
      fachkraefte: '给专业人员',
      design: '设计与依据',
      technik: '技术和隐私',
      austausch: '研究与交流',
      rueckmeldung: '提出意见',
      datenschutzerklaerung: '隐私政策',
    },
  },
};

export const aboutAppTexts = (language: Language): AboutAppTexts => ABOUT_APP[language];

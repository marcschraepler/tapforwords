/**
 * Content for “Über Tap for Words” and “Forschung & Gestaltung”, shared by website and app.
 * Contributors are only named once they have consented.
 */
import type { Language } from './bases';
import { WORD_FIND_ACTIVE } from './word-provider';
import { fillProvider } from './find-word';
import { WORD_PAGES } from './word-pages';


/** Entry in the bibliography: citation in the original language, only the identifier at the end is a link. */
export interface Literature { id?: string; kurz?: string; quote: string; quelle?: string; uid: string; href: string }

export interface AboutPageTexts {
  title: string;
  description: string;
  heading: string;
  intro: string;
  /** Short versions for the app; the website shows the long texts. */
  introShort: string;
  functionsTitle: string;
  functions: { titel: string; text: string; kurz: string }[];
  toApplication: string;
  accessTitle: string;
  accessText: string;
  /** App: without the features that are listed directly above there. */
  accessShort: string;
  voiceNotice: string;
  purposeTitle: string;
  researchLink: string;
  technologyTitle: string;
}


export interface BackgroundTexts {
  path: string;
  title: string;
  description: string;
  heading: string;
  intro: string;
  evaluationNotice: string;
  ziel: string;
  principlesTitle: string;
  prinzipien: { area: string; titel: string; text: string[]; evidence: string[]; id?: string }[];
    evidenceLabel: string;
    imageAlt: string;
    guidelines: [string, string, string, string];
  exchangeTitle: string;
  austausch: string[];
  /** First part of austausch[0], for the sources in the app. */
  studiesNotice: string;
  exchangeShort: string;
  guidelinesTitle: string;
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
  heading: 'Wissenschaftliche Grundlagen',
  intro: 'Tap for Words wurde für Menschen mit Aphasie entwickelt. Erkenntnisse aus der Aphasie-Forschung, der unterstützten Kommunikation und der Forschung zur Bedienbarkeit digitaler Anwendungen sind in die Gestaltung eingeflossen.',
  evaluationNotice: 'Tap for Words selbst wurde noch nicht systematisch mit Menschen mit Aphasie untersucht.',
  ziel: 'Unser Ziel ist eine zeitgemäße Kommunikationshilfe, die verständlich, einfach bedienbar und persönlich anpassbar ist.',
  principlesTitle: 'Unsere Gestaltungsprinzipien',
  prinzipien: [
    { area: 'Kognitive Entlastung', titel: 'Wenige Möglichkeiten auf einmal', text: ['Der Startbildschirm zeigt standardmäßig sechs Kacheln mit Bild und kurzem Satz. Anzahl und Größe der Kacheln lassen sich in den Einstellungen unter „Meine Kacheln“ ändern. Weitere Sätze folgen seitenweise.', 'Ja, Nein und Weiß nicht stehen dort immer unter den Kacheln bereit.'], evidence: ['petroi2014', 'gomez2023', 'rose2011'] },
    { area: 'Motorische Zugänglichkeit', titel: 'Für die Bedienung mit einer Hand gestaltet', text: ['Große Tippflächen und die Leiste unten im Daumenbereich. Keine Funktion setzt eine Wischgeste voraus.', 'Beim Antippen einer Schaltfläche erscheint eine sichtbare Rückmeldung.'], evidence: ['liu2021', 'wildenbos2018'] },
    { area: 'Multimodale Kommunikation', titel: 'Mehrere Wege, sich mitzuteilen', text: ['Bilder, geschriebene Nachrichten, Sprachausgabe und freies Zeichnen bieten unterschiedliche Möglichkeiten, sich mitzuteilen. Welche davon hilfreich ist, hängt von der Person und der Situation ab.', 'Ein Tipp auf eine Kachel zeigt den Satz groß und liest ihn vor. Eigene Texte lassen sich schreiben, groß zeigen und vorlesen, Zeichnungen direkt zeigen. Stimme und Sprechtempo sind einstellbar, die Kommunikationstafel lässt sich auch ausdrucken.'], evidence: ['ashaAac', 'sacchett1999', 'brown2019', 'hux2020', 'knollman2022'] },
    { area: 'Selbstbestimmung', titel: 'Individuell anpassbare Kommunikation', text: ['Eigene Sätze, Fotos und Sprachaufnahmen ergänzen die vorbereiteten Inhalte. Die Reihenfolge der Kacheln lässt sich ändern.', 'Jede Kachel lässt sich dort bearbeiten, wo sie groß erscheint.'], evidence: ['mckelvey2010', 'light2019', 'azevedo2023', 'worrall2011', 'ireadmore2022', 'ashaAac'] },
    { area: 'Gesprächspartner einbeziehen', titel: 'Gemeinsam im Gespräch', text: ['Die persönliche Aphasiekarte erklärt, was Aphasie ist und was im Gespräch hilft. Sie lässt sich zeigen, vorlesen oder ausdrucken.', 'Sätze wie „Bitte sprechen Sie in meinem Tempo“ helfen, das Gespräch zu lenken.'], evidence: ['kagan2001', 'simmons2010', 'simmons2016'], id: 'uh-aphasia-card' },
    { area: 'Zeitgemäße Ästhetik', titel: 'Gestaltung auf Augenhöhe', text: ['Tap for Words folgt den Konventionen aktueller Smartphone-Apps: ruhige Farben, klare Schrift, vertraute Bedienelemente. Eine helle oder dunkle Darstellung lässt sich individuell auswählen.', 'Ziel ist eine zeitgemäße Kommunikationshilfe ohne stigmatisierende Gestaltung.'], evidence: ['altamimi2026'] },
    { area: 'Erste Nutzung', titel: 'Verständlich von der ersten Nutzung an', text: ['Tap for Words beginnt ohne Einführungsbildschirme, Rundgang oder Anmeldung.', 'Alles bleibt sofort bedienbar. Ob das Menschen mit Aphasie hilft, wurde noch nicht mit ihnen untersucht.'], evidence: ['appleOnboarding', 'coga', 'sca', 'rose2011'], id: 'uh-first-use' },
  ],
  evidenceLabel: 'Forschungsgrundlage',
  guidelines: ['Bei der Gestaltung orientieren wir uns außerdem an den ', ', den ', ' und dem ', '.'],
  imageAlt: 'Startbildschirm von Tap for Words: Aphasiekarte und Einstellungen oben, sechs Kacheln mit Bild und Wort, darunter Ja, Nein und Weiß nicht sowie Schreiben und Zeichnen.',
  exchangeTitle: 'Für Logopädie und Fachkräfte der Unterstützten Kommunikation',
  austausch: ['Die genannten Studien beschreiben allgemeine Forschungsbefunde. Die Umsetzung in Tap for Words ist unsere Gestaltungsentscheidung; die Anwendung selbst wurde noch nicht wissenschaftlich evaluiert.', 'Wir freuen uns über fachliche Rückmeldungen und den Austausch mit Menschen aus Forschung, Logopädie und unterstützter Kommunikation.'],
  studiesNotice: 'Die genannten Studien beschreiben allgemeine Forschungsbefunde. Die Umsetzung in Tap for Words ist unsere Gestaltungsentscheidung.',
  exchangeShort: 'Wir freuen uns über Rückmeldungen aus Forschung, Therapie und Einrichtungen.',
  guidelinesTitle: 'Gestaltungsrichtlinien',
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
  heading: 'Fondements scientifiques',
  intro: 'Tap for Words a été conçu pour les personnes aphasiques. Des connaissances issues de la recherche sur l’aphasie, de la communication alternative et améliorée et de la recherche sur l’ergonomie des applications numériques ont guidé sa conception.',
  evaluationNotice: 'Tap for Words n’a pas encore été étudié de façon systématique avec des personnes aphasiques.',
  ziel: 'Notre objectif : une aide à la communication actuelle, compréhensible, simple à utiliser et personnalisable.',
  principlesTitle: 'Nos principes de conception',
  prinzipien: [
    { area: 'Allègement cognitif', titel: 'Peu de choix à la fois', text: ['L’écran d’accueil montre par défaut six cases avec une image et une phrase courte. Le nombre et la taille des cases se règlent dans les réglages, sous « Mes cases ». Les autres phrases suivent page par page.', 'Oui, Non et Je ne sais pas sont toujours prêts sous les cases.'], evidence: ['petroi2014', 'gomez2023', 'rose2011'] },
    { area: 'Accessibilité motrice', titel: 'Conçu pour une utilisation à une main', text: ['De grandes zones tactiles et une barre de commandes en bas, à portée du pouce. Aucune fonction ne dépend d’un geste de balayage.', 'Toucher un bouton déclenche un retour visuel.'], evidence: ['liu2021', 'wildenbos2018'] },
    { area: 'Communication multimodale', titel: 'Plusieurs façons de communiquer', text: ['Les images, les messages écrits, la voix et le dessin libre offrent différentes façons de communiquer. La méthode utile dépend de la personne et de la situation.', 'Un toucher sur une case affiche la phrase en grand et la lit. Vos textes peuvent être écrits, affichés en grand et lus à voix haute, vos dessins montrés directement. La voix et le débit sont réglables, le tableau de communication peut aussi être imprimé.'], evidence: ['ashaAac', 'sacchett1999', 'brown2019', 'hux2020', 'knollman2022'] },
    { area: 'Autodétermination', titel: 'Une communication adaptable à vos besoins', text: ['Phrases, photos et enregistrements de voix personnels complètent les contenus préparés. L’ordre des cases peut être modifié.', 'Chaque case se modifie là où elle s’affiche en grand.'], evidence: ['mckelvey2010', 'light2019', 'azevedo2023', 'worrall2011', 'ireadmore2022', 'ashaAac'] },
    { area: 'Partenaires de conversation', titel: 'Communiquer ensemble', text: ['La carte d’aphasie personnelle explique ce qu’est l’aphasie et ce qui aide dans la conversation. Elle peut être montrée, lue à voix haute ou imprimée.', 'Des phrases comme « S’il vous plaît, parlez à mon rythme » aident à orienter l’échange.'], evidence: ['kagan2001', 'simmons2010', 'simmons2016'], id: 'uh-aphasia-card' },
    { area: 'Esthétique actuelle', titel: 'Une conception qui respecte l’adulte', text: ['Tap for Words suit les conventions des applications actuelles : couleurs calmes, typographie claire, commandes familières. Chaque personne peut choisir une apparence claire ou sombre.', 'L’objectif est une aide à la communication actuelle, sans design stigmatisant.'], evidence: ['altamimi2026'] },
    { area: 'Première utilisation', titel: 'Compréhensible dès la première utilisation', text: ['Tap for Words démarre sans écrans d’accueil, visite guidée ni inscription.', 'Tout reste utilisable immédiatement. Son utilité pour les personnes aphasiques n’a pas encore été testée avec elles.'], evidence: ['appleOnboarding', 'coga', 'sca', 'rose2011'], id: 'uh-first-use' },
  ],
  evidenceLabel: 'Appui scientifique',
  guidelines: ['Pour la conception, nous nous appuyons également sur les ', ', les ', ' et le ', '.'],
  imageAlt: 'Écran d’accueil de Tap for Words : carte d’aphasie et réglages en haut, six cases avec image et mot, puis Oui, Non et Je ne sais pas, Écrire et Dessiner.',
  exchangeTitle: 'Pour les orthophonistes et les professionnels de la CAA',
  austausch: ['Les études citées décrivent des résultats de recherche généraux. Leur mise en œuvre dans Tap for Words relève de nos choix de conception ; l’application elle-même n’a pas encore fait l’objet d’une évaluation scientifique.', 'Nous accueillons volontiers les retours et les échanges avec des personnes de la recherche, de l’orthophonie et de la communication alternative et améliorée.'],
  studiesNotice: 'Les études citées décrivent des résultats de recherche généraux. Leur mise en œuvre dans Tap for Words relève de nos choix de conception.',
  exchangeShort: 'Les retours de la recherche, des thérapeutes et des établissements sont les bienvenus.',
  guidelinesTitle: 'Recommandations de conception',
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
  heading: 'Scientific background',
  intro: 'Tap for Words was developed for people with aphasia. Findings from aphasia research, augmentative and alternative communication and research on the usability of digital applications have shaped its design.',
  evaluationNotice: 'Tap for Words itself has not yet been systematically studied with people with aphasia.',
  ziel: 'Our aim is a contemporary communication aid that is easy to understand, simple to use and personally adaptable.',
  principlesTitle: 'Our design principles',
  prinzipien: [
    { area: 'Cognitive load', titel: 'Few choices at a time', text: ['The home screen shows six tiles by default, each with a picture and a short phrase. The number and size of the tiles can be changed in the settings under “My tiles”. More phrases follow page by page.', 'Yes, No and Don’t know are always ready below the tiles.'], evidence: ['petroi2014', 'gomez2023', 'rose2011'] },
    { area: 'Motor access', titel: 'Designed for one-handed use', text: ['Large touch targets and a toolbar at the bottom, within thumb reach. No function depends on a swipe gesture.', 'Tapping a button gives visible feedback.'], evidence: ['liu2021', 'wildenbos2018'] },
    { area: 'Multimodal communication', titel: 'Different ways to communicate', text: ['Pictures, written messages, speech output and freehand drawing offer different ways to communicate. Which method is helpful depends on the person and the situation.', 'Tapping a tile shows the phrase in large type and reads it aloud. Own texts can be written, shown large and read aloud; drawings can be shown directly. Voice and speaking rate can be adjusted, and the communication board can also be printed.'], evidence: ['ashaAac', 'sacchett1999', 'brown2019', 'hux2020', 'knollman2022'] },
    { area: 'Self-determination', titel: 'Personalized communication', text: ['Own phrases, photos and voice recordings complement the prepared content. The order of the tiles can be changed.', 'Each tile can be edited where it is shown large.'], evidence: ['mckelvey2010', 'light2019', 'azevedo2023', 'worrall2011', 'ireadmore2022', 'ashaAac'] },
    { area: 'Conversation partners', titel: 'Communicating together', text: ['The personal aphasia card explains what aphasia is and what helps in conversation. It can be shown, read aloud or printed.', 'Phrases such as “Please speak at my pace” help steer the conversation.'], evidence: ['kagan2001', 'simmons2010', 'simmons2016'], id: 'uh-aphasia-card' },
    { area: 'Contemporary aesthetics', titel: 'Design that respects adults', text: ['Tap for Words follows the conventions of current smartphone apps: calm colors, clear type, familiar controls. Users can choose between light and dark appearance.', 'The aim is a contemporary communication aid without stigmatizing design.'], evidence: ['altamimi2026'] },
    { area: 'First use', titel: 'Accessible from the first interaction', text: ['Tap for Words starts without welcome screens, a tour or sign-up.', 'Everything can be used at once. Whether this helps people with aphasia has not yet been tested with them.'], evidence: ['appleOnboarding', 'coga', 'sca', 'rose2011'], id: 'uh-first-use' },
  ],
  evidenceLabel: 'Research basis',
  guidelines: ['In our design we also follow ', ', the ', ' and the ', '.'],
  imageAlt: 'Tap for Words home screen: aphasia card and settings at the top, six picture tiles with a word, then Yes, No and Don’t know, Write and Draw.',
  exchangeTitle: 'For speech and language therapists and AAC professionals',
  austausch: ['The studies cited describe general research findings. How they are applied in Tap for Words is our own design decision; the app itself has not yet been scientifically evaluated.', 'We welcome professional feedback and exchange with people from research, speech-language pathology and augmentative and alternative communication.'],
  studiesNotice: 'The studies cited describe general research findings. How they are applied in Tap for Words is our own design decision.',
  exchangeShort: 'We welcome feedback from researchers, clinicians and organizations.',
  guidelinesTitle: 'Design guidelines',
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
    heading: "Fondamenti scientifici",
    intro: "Tap for Words è stato sviluppato per le persone con afasia. Il design si basa su conoscenze tratte dalla ricerca sull’afasia, dalla comunicazione aumentativa e alternativa e dalla ricerca sull’usabilità delle applicazioni digitali.",
    evaluationNotice: 'Tap for Words non è ancora stata studiata in modo sistematico con persone con afasia.',
    ziel: "Il nostro obiettivo è un ausilio per la comunicazione attuale, comprensibile, semplice da usare e personalizzabile.",
    principlesTitle: 'I nostri principi di design',
    prinzipien: [
      { area: "Alleggerimento cognitivo", titel: "Poche scelte alla volta", text: ["La schermata iniziale mostra per impostazione predefinita sei caselle, ciascuna con un’immagine e una frase breve. Il numero e la dimensione delle caselle si possono cambiare nelle impostazioni, in «Le mie caselle». Le altre frasi seguono pagina per pagina.", "Sì, No e Non so sono sempre pronti sotto le caselle."], evidence: ["petroi2014", "gomez2023", "rose2011"] },
      { area: "Accessibilità motoria", titel: "Progettato per l’uso con una mano", text: ["Grandi aree di tocco e una barra dei comandi in basso, a portata di pollice. Nessuna funzione richiede un gesto di scorrimento.", "Toccando un pulsante compare un riscontro visibile."], evidence: ["liu2021", "wildenbos2018"] },
      { area: "Comunicazione multimodale", titel: "Più modi per comunicare", text: ["Immagini, messaggi scritti, voce e disegno libero offrono modi diversi per comunicare. Quale sia utile dipende dalla persona e dalla situazione.", "Un tocco su una casella mostra la frase in grande e la legge. I testi propri si possono scrivere, mostrare in grande e far leggere, i disegni si mostrano direttamente. Voce e velocità sono regolabili e la tavola di comunicazione si può anche stampare."], evidence: ["ashaAac", "sacchett1999", "brown2019", "hux2020", "knollman2022"] },
      { area: "Autodeterminazione", titel: "Comunicazione personalizzabile", text: ["Frasi, foto e registrazioni della voce personali completano i contenuti già pronti. L’ordine delle caselle si può cambiare.", "Ogni casella si modifica dove appare in grande."], evidence: ['mckelvey2010', 'light2019', 'azevedo2023', 'worrall2011', 'ireadmore2022', 'ashaAac'] },
      { area: "Partner di conversazione", titel: "Comunicare insieme", text: ["La scheda afasia personale spiega che cos’è l’afasia e che cosa aiuta nella conversazione. Si può mostrare, far leggere ad alta voce o stampare.", "Frasi come «Per favore, parli al mio ritmo» aiutano a guidare la conversazione."], evidence: ["kagan2001", "simmons2010", "simmons2016"], id: 'uh-aphasia-card' },
      { area: "Estetica attuale", titel: "Un design che rispetta gli adulti", text: ["Tap for Words segue le convenzioni delle app attuali per smartphone: colori tranquilli, caratteri chiari, comandi familiari. Ogni persona può scegliere tra aspetto chiaro e scuro.", "L’obiettivo è un ausilio per la comunicazione attuale, senza un design stigmatizzante."], evidence: ["altamimi2026"] },
      { area: 'Primo utilizzo', titel: 'Comprensibile dal primo utilizzo', text: ['Tap for Words si apre senza schermate di benvenuto, tour guidato o registrazione.', 'Tutto resta subito utilizzabile. Se aiuti le persone con afasia non è ancora stato verificato con loro.'], evidence: ['appleOnboarding', 'coga', 'sca', 'rose2011'], id: 'uh-first-use' },
    ],
    evidenceLabel: "Base scientifica",
    guidelines: ["Nel design ci orientiamo inoltre alle ", ", alle ", " e al ", "."] as [string, string, string, string],
    imageAlt: "Schermata iniziale di Tap for Words: scheda afasia e impostazioni in alto, sei caselle con immagine e parola, poi Sì, No e Non so, Scrivere e Disegnare.",
    exchangeTitle: 'Per logopedisti e specialisti di CAA',
    austausch: ["Gli studi citati descrivono risultati generali della ricerca. La loro applicazione in Tap for Words è una nostra scelta di design; l’applicazione stessa non è ancora stata valutata scientificamente.", "Accogliamo volentieri riscontri e scambi con persone che lavorano nella ricerca, nella logopedia e nella comunicazione aumentativa e alternativa."],
    studiesNotice: 'Gli studi citati descrivono risultati generali della ricerca. La loro applicazione in Tap for Words è una nostra scelta di design.',
    exchangeShort: 'Sono benvenuti i riscontri di ricercatori, terapisti e strutture.',
    guidelinesTitle: 'Linee guida di design',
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
    heading: "Vetenskaplig grund",
    intro: "Tap for Words har utvecklats för personer med afasi. Utformningen bygger på kunskap från afasiforskning, alternativ och kompletterande kommunikation och forskning om digitala tjänsters användbarhet.",
    evaluationNotice: 'Tap for Words har ännu inte undersökts systematiskt tillsammans med personer med afasi.',
    ziel: "Vårt mål är ett modernt kommunikationshjälpmedel som är lätt att förstå, enkelt att använda och går att anpassa personligt.",
    principlesTitle: 'Våra designprinciper',
    prinzipien: [
      { area: "Kognitiv avlastning", titel: "Få val åt gången", text: ["Startskärmen visar som standard sex rutor, var och en med bild och en kort fras. Antalet och storleken på rutorna kan ändras i inställningarna under ”Mina rutor”. Fler fraser följer sida för sida.", "Ja, Nej och Vet inte finns alltid redo nedanför rutorna."], evidence: ["petroi2014", "gomez2023", "rose2011"] },
      { area: "Motorisk tillgänglighet", titel: "Utformad för användning med en hand", text: ["Stora tryckytor och ett verktygsfält längst ner, inom räckhåll för tummen. Ingen funktion kräver en svepgest.", "När man trycker på en knapp syns en tydlig återkoppling."], evidence: ["liu2021", "wildenbos2018"] },
      { area: "Multimodal kommunikation", titel: "Flera sätt att kommunicera", text: ["Bilder, skrivna meddelanden, tal och fritt tecknande ger olika sätt att kommunicera. Vad som hjälper beror på personen och situationen.", "Ett tryck på en ruta visar frasen stort och läser upp den. Egna texter kan skrivas, visas stort och läsas upp, teckningar visas direkt. Röst och taltempo går att ställa in, och kommunikationstavlan kan också skrivas ut."], evidence: ["ashaAac", "sacchett1999", "brown2019", "hux2020", "knollman2022"] },
      { area: "Självbestämmande", titel: "Personligt anpassningsbar kommunikation", text: ["Egna fraser, foton och röstinspelningar kompletterar det färdiga innehållet. Ordningen på rutorna kan ändras.", "Varje ruta kan redigeras där den visas stort."], evidence: ['mckelvey2010', 'light2019', 'azevedo2023', 'worrall2011', 'ireadmore2022', 'ashaAac'] },
      { area: "Samtalspartner", titel: "Kommunicera tillsammans", text: ["Det personliga afasikortet förklarar vad afasi är och vad som hjälper i samtalet. Det kan visas, läsas upp eller skrivas ut.", "Fraser som ”Prata i min takt, tack” hjälper till att styra samtalet."], evidence: ["kagan2001", "simmons2010", "simmons2016"], id: 'uh-aphasia-card' },
      { area: "Modern estetik", titel: "Utformning som respekterar vuxna", text: ["Tap for Words följer konventionerna i dagens mobilappar: lugna färger, tydlig text och välbekanta reglage. Var och en kan välja ljust eller mörkt utseende.", "Målet är ett modernt kommunikationshjälpmedel utan stigmatiserande utformning."], evidence: ["altamimi2026"] },
      { area: 'Första användningen', titel: 'Begriplig från första användningen', text: ['Tap for Words börjar utan välkomstskärmar, rundtur eller inloggning.', 'Allt går att använda direkt. Om det hjälper personer med afasi har ännu inte undersökts tillsammans med dem.'], evidence: ['appleOnboarding', 'coga', 'sca', 'rose2011'], id: 'uh-first-use' },
    ],
    evidenceLabel: "Forskningsgrund",
    guidelines: ["I utformningen utgår vi dessutom från ", ", ", " och ", "."] as [string, string, string, string],
    imageAlt: "Startskärmen i Tap for Words: afasikort och inställningar överst, sex rutor med bild och ord, därefter Ja, Nej och Vet inte samt Skriva och Rita.",
    exchangeTitle: 'För logopeder och AKK-kunniga',
    austausch: ["De nämnda studierna beskriver allmänna forskningsresultat. Hur de tillämpas i Tap for Words är vårt eget designbeslut; själva appen har ännu inte utvärderats vetenskapligt.", "Vi välkomnar synpunkter och utbyte med personer inom forskning, logopedi och alternativ och kompletterande kommunikation."],
    studiesNotice: 'De nämnda studierna beskriver allmänna forskningsresultat. Hur de tillämpas i Tap for Words är vårt eget designbeslut.',
    exchangeShort: 'Vi välkomnar synpunkter från forskare, kliniker och organisationer.',
    guidelinesTitle: 'Riktlinjer för design',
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
    heading: "Fundamentos científicos",
    intro: "Tap for Words se ha desarrollado para personas con afasia. Su diseño se basa en conocimientos de la investigación sobre la afasia, de la comunicación aumentativa y alternativa y de la investigación sobre la usabilidad de las aplicaciones digitales.",
    evaluationNotice: 'Tap for Words todavía no se ha estudiado de forma sistemática con personas con afasia.',
    ziel: "Nuestro objetivo es una ayuda para la comunicación actual, comprensible, fácil de usar y adaptable a cada persona.",
    principlesTitle: 'Nuestros principios de diseño',
    prinzipien: [
      { area: "Alivio cognitivo", titel: "Pocas opciones a la vez", text: ["La pantalla de inicio muestra por defecto seis casillas, cada una con una imagen y una frase corta. El número y el tamaño de las casillas se pueden cambiar en los ajustes, en «Mis casillas». Las demás frases siguen página a página.", "Sí, No y No sé están siempre disponibles debajo de las casillas."], evidence: ["petroi2014", "gomez2023", "rose2011"] },
      { area: "Accesibilidad motora", titel: "Diseñado para usarse con una mano", text: ["Grandes áreas táctiles y una barra de herramientas en la parte inferior, al alcance del pulgar. Ninguna función depende de un gesto de deslizamiento.", "Al tocar un botón aparece una respuesta visible."], evidence: ["liu2021", "wildenbos2018"] },
      { area: "Comunicación multimodal", titel: "Varias formas de comunicarse", text: ["Las imágenes, los mensajes escritos, la voz y el dibujo libre ofrecen distintas formas de comunicarse. Cuál ayuda depende de la persona y de la situación.", "Un toque en una casilla muestra la frase en grande y la lee. Los textos propios se pueden escribir, mostrar en grande y leer en voz alta, y los dibujos se enseñan directamente. La voz y la velocidad se pueden ajustar y el tablero de comunicación también se puede imprimir."], evidence: ["ashaAac", "sacchett1999", "brown2019", "hux2020", "knollman2022"] },
      { area: "Autodeterminación", titel: "Comunicación personalizable", text: ["Las frases, fotos y grabaciones de voz propias completan el contenido preparado. El orden de las casillas se puede cambiar.", "Cada casilla se edita donde aparece en grande."], evidence: ['mckelvey2010', 'light2019', 'azevedo2023', 'worrall2011', 'ireadmore2022', 'ashaAac'] },
      { area: "Interlocutores", titel: "Comunicarse juntos", text: ["La tarjeta de afasia personal explica qué es la afasia y qué ayuda en la conversación. Se puede mostrar, leer en voz alta o imprimir.", "Frases como «Por favor, hable a mi ritmo» ayudan a guiar la conversación."], evidence: ["kagan2001", "simmons2010", "simmons2016"], id: 'uh-aphasia-card' },
      { area: "Estética actual", titel: "Un diseño que respeta a las personas adultas", text: ["Tap for Words sigue las convenciones de las aplicaciones móviles actuales: colores tranquilos, tipografía clara y controles familiares. Cada persona puede elegir una apariencia clara u oscura.", "El objetivo es una ayuda para la comunicación actual, sin un diseño estigmatizante."], evidence: ["altamimi2026"] },
      { area: 'Primer uso', titel: 'Comprensible desde el primer uso', text: ['Tap for Words empieza sin pantallas de bienvenida, recorridos ni registro.', 'Todo se puede usar enseguida. Aún no se ha comprobado con personas con afasia si les ayuda.'], evidence: ['appleOnboarding', 'coga', 'sca', 'rose2011'], id: 'uh-first-use' },
    ],
    evidenceLabel: "Base científica",
    guidelines: ["En el diseño nos orientamos además por las ", ", las ", " y el ", "."] as [string, string, string, string],
    imageAlt: "Pantalla de inicio de Tap for Words: tarjeta de afasia y ajustes arriba, seis casillas con imagen y palabra, después Sí, No y No sé, Escribir y Dibujar.",
    exchangeTitle: 'Para logopedas y profesionales de CAA',
    austausch: ["Los estudios citados describen resultados generales de la investigación. Su aplicación en Tap for Words es una decisión de diseño nuestra; la aplicación en sí todavía no se ha evaluado científicamente.", "Agradecemos los comentarios y el intercambio con personas de la investigación, la logopedia y la comunicación aumentativa y alternativa."],
    studiesNotice: 'Los estudios citados describen resultados generales de la investigación. Su aplicación en Tap for Words es una decisión de diseño nuestra.',
    exchangeShort: 'Agradecemos las opiniones de investigadores, terapeutas y entidades.',
    guidelinesTitle: 'Pautas de diseño',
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
    heading: "Fundamentos científicos",
    intro: "O Tap for Words foi desenvolvido para pessoas com afasia. O design se baseia em conhecimentos da pesquisa sobre afasia, da comunicação aumentativa e alternativa e da pesquisa sobre a usabilidade de aplicativos digitais.",
    evaluationNotice: 'O Tap for Words ainda não foi estudado de forma sistemática com pessoas com afasia.',
    ziel: "Nosso objetivo é um recurso de comunicação atual, compreensível, simples de usar e adaptável a cada pessoa.",
    principlesTitle: 'Os nossos princípios de design',
    prinzipien: [
      { area: "Alívio cognitivo", titel: "Poucas opções de cada vez", text: ["A tela inicial mostra por padrão seis blocos, cada um com uma imagem e uma frase curta. O número e o tamanho dos blocos podem ser alterados nos ajustes, em «Meus blocos». As outras frases seguem página a página.", "Sim, Não e Não sei ficam sempre disponíveis abaixo dos blocos."], evidence: ["petroi2014", "gomez2023", "rose2011"] },
      { area: "Acessibilidade motora", titel: "Projetado para uso com uma mão", text: ["Grandes áreas de toque e uma barra de ferramentas na parte inferior, ao alcance do polegar. Nenhuma função depende de um gesto de deslizar.", "Ao tocar em um botão, aparece uma resposta visível."], evidence: ["liu2021", "wildenbos2018"] },
      { area: "Comunicação multimodal", titel: "Várias formas de se comunicar", text: ["Imagens, mensagens escritas, voz e desenho livre oferecem formas diferentes de se comunicar. Qual delas ajuda depende da pessoa e da situação.", "Um toque em um bloco mostra a frase em tamanho grande e a lê. Textos próprios podem ser escritos, mostrados em tamanho grande e lidos em voz alta, e os desenhos podem ser mostrados direto. A voz e a velocidade podem ser ajustadas, e a prancha de comunicação também pode ser impressa."], evidence: ["ashaAac", "sacchett1999", "brown2019", "hux2020", "knollman2022"] },
      { area: "Autodeterminação", titel: "Comunicação personalizável", text: ["Frases, fotos e gravações de voz próprias complementam o conteúdo preparado. A ordem dos blocos pode ser alterada.", "Cada bloco pode ser editado onde aparece em tamanho grande."], evidence: ['mckelvey2010', 'light2019', 'azevedo2023', 'worrall2011', 'ireadmore2022', 'ashaAac'] },
      { area: "Parceiros de conversa", titel: "Comunicar juntos", text: ["O cartão de afasia pessoal explica o que é a afasia e o que ajuda na conversa. Pode ser mostrado, lido em voz alta ou impresso.", "Frases como “Por favor, fale no meu ritmo” ajudam a conduzir a conversa."], evidence: ["kagan2001", "simmons2010", "simmons2016"], id: 'uh-aphasia-card' },
      { area: "Estética atual", titel: "Um design que respeita adultos", text: ["O Tap for Words segue as convenções dos aplicativos atuais para smartphone: cores calmas, tipografia clara e controles familiares. Cada pessoa pode escolher uma aparência clara ou escura.", "O objetivo é um recurso de comunicação atual, sem design estigmatizante."], evidence: ["altamimi2026"] },
      { area: 'Primeiro uso', titel: 'Compreensível desde o primeiro uso', text: ['O Tap for Words começa sem telas de boas-vindas, tour ou cadastro.', 'Tudo pode ser usado na hora. Ainda não foi testado com pessoas com afasia se isso as ajuda.'], evidence: ['appleOnboarding', 'coga', 'sca', 'rose2011'], id: 'uh-first-use' },
    ],
    evidenceLabel: "Base científica",
    guidelines: ["No design, também nos orientamos pelas ", ", pelas ", " e pelo ", "."] as [string, string, string, string],
    imageAlt: "Tela inicial do Tap for Words: cartão de afasia e ajustes em cima, seis blocos com imagem e palavra, depois Sim, Não e Não sei, Escrever e Desenhar.",
    exchangeTitle: 'Para fonoaudiólogos e profissionais de CAA',
    austausch: ["Os estudos citados descrevem resultados gerais de pesquisa. A aplicação deles no Tap for Words é uma decisão de design nossa; o aplicativo em si ainda não foi avaliado cientificamente.", "Agradecemos comentários e o intercâmbio com pessoas da pesquisa, da fonoaudiologia e da comunicação aumentativa e alternativa."],
    studiesNotice: 'Os estudos citados descrevem resultados gerais de pesquisa. A aplicação deles no Tap for Words é uma decisão de design nossa.',
    exchangeShort: 'Comentários de pesquisadores, terapeutas e instituições são bem-vindos.',
    guidelinesTitle: 'Diretrizes de design',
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
    heading: "Wetenschappelijke basis",
    intro: "Tap for Words is ontwikkeld voor mensen met afasie. Het ontwerp bouwt voort op inzichten uit afasieonderzoek, ondersteunde communicatie en onderzoek naar de bruikbaarheid van digitale toepassingen.",
    evaluationNotice: 'Tap for Words zelf is nog niet systematisch onderzocht met mensen met afasie.',
    ziel: "Ons doel is een eigentijds communicatiehulpmiddel dat begrijpelijk, eenvoudig te bedienen en persoonlijk aan te passen is.",
    principlesTitle: 'Onze ontwerpprincipes',
    prinzipien: [
      { area: "Cognitieve ontlasting", titel: "Weinig keuzes tegelijk", text: ["Het startscherm toont standaard zes tegels, elk met een afbeelding en een korte zin. Het aantal en de grootte van de tegels zijn in de instellingen te wijzigen bij ‘Mijn tegels’. Meer zinnen volgen pagina voor pagina.", "Ja, Nee en Weet ik niet staan altijd klaar onder de tegels."], evidence: ["petroi2014", "gomez2023", "rose2011"] },
      { area: "Motorische toegankelijkheid", titel: "Ontworpen voor bediening met één hand", text: ["Grote tikvlakken en een knoppenbalk onderaan, binnen bereik van de duim. Geen enkele functie vraagt om een veegbeweging.", "Bij het tikken op een knop verschijnt zichtbare feedback."], evidence: ["liu2021", "wildenbos2018"] },
      { area: "Multimodale communicatie", titel: "Meerdere manieren om te communiceren", text: ["Beeld, geschreven berichten, spraak en vrij tekenen bieden verschillende manieren om te communiceren. Wat helpt, hangt af van de persoon en de situatie.", "Een tik op een tegel toont de zin groot en leest hem voor. Eigen teksten zijn te schrijven, groot te tonen en voor te laten lezen; tekeningen kunt u direct laten zien. Stem en spreektempo zijn instelbaar en het communicatiebord kan ook worden geprint."], evidence: ["ashaAac", "sacchett1999", "brown2019", "hux2020", "knollman2022"] },
      { area: "Zelfbeschikking", titel: "Persoonlijk aanpasbare communicatie", text: ["Eigen zinnen, foto’s en stemopnamen vullen de kant-en-klare inhoud aan. De volgorde van de tegels is te wijzigen.", "Elke tegel is te bewerken waar hij groot verschijnt."], evidence: ['mckelvey2010', 'light2019', 'azevedo2023', 'worrall2011', 'ireadmore2022', 'ashaAac'] },
      { area: "Gesprekspartners", titel: "Samen communiceren", text: ["De persoonlijke afasiekaart legt uit wat afasie is en wat in het gesprek helpt. De kaart kan worden getoond, voorgelezen of afgedrukt.", "Zinnen als ‘Praat alstublieft in mijn tempo’ helpen het gesprek te sturen."], evidence: ["kagan2001", "simmons2010", "simmons2016"], id: 'uh-aphasia-card' },
      { area: "Eigentijdse vormgeving", titel: "Ontwerp dat volwassenen respecteert", text: ["Tap for Words volgt de conventies van hedendaagse smartphone-apps: rustige kleuren, een heldere letter en vertrouwde bedieningselementen. Iedereen kan zelf een lichte of donkere weergave kiezen.", "Het doel is een eigentijds communicatiehulpmiddel zonder stigmatiserende vormgeving."], evidence: ["altamimi2026"] },
      { area: 'Eerste gebruik', titel: 'Begrijpelijk vanaf het eerste gebruik', text: ['Tap for Words begint zonder welkomstschermen, rondleiding of aanmelding.', 'Alles is meteen te gebruiken. Of dit mensen met afasie helpt, is nog niet met hen onderzocht.'], evidence: ['appleOnboarding', 'coga', 'sca', 'rose2011'], id: 'uh-first-use' },
    ],
    evidenceLabel: "Wetenschappelijke basis",
    guidelines: ["Bij het ontwerp richten we ons daarnaast op de ", ", de ", " en het ", "."] as [string, string, string, string],
    imageAlt: "Startscherm van Tap for Words: afasiekaart en instellingen bovenaan, zes tegels met afbeelding en woord, daaronder Ja, Nee en Weet ik niet, Schrijven en Tekenen.",
    exchangeTitle: 'Voor logopedisten en OC-professionals',
    austausch: ["De genoemde studies beschrijven algemene onderzoeksresultaten. De toepassing ervan in Tap for Words is onze eigen ontwerpkeuze; de app zelf is nog niet wetenschappelijk geëvalueerd.", "We stellen feedback en uitwisseling met mensen uit onderzoek, logopedie en ondersteunde communicatie zeer op prijs."],
    studiesNotice: 'De genoemde studies beschrijven algemene onderzoeksresultaten. De toepassing ervan in Tap for Words is onze eigen ontwerpkeuze.',
    exchangeShort: 'Reacties van onderzoekers, therapeuten en organisaties zijn welkom.',
    guidelinesTitle: 'Ontwerprichtlijnen',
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
    heading: "Podstawy naukowe",
    intro: "Aplikacja Tap for Words powstała dla osób z afazją. Jej projekt opiera się na wiedzy z badań nad afazją, komunikacji wspomagającej i alternatywnej oraz badań nad użytecznością aplikacji cyfrowych.",
    evaluationNotice: 'Tap for Words nie było jeszcze systematycznie badane z udziałem osób z afazją.',
    ziel: "Naszym celem jest nowoczesna pomoc w komunikacji: zrozumiała, prosta w obsłudze i dająca się dopasować do własnych potrzeb.",
    principlesTitle: 'Nasze zasady projektowania',
    prinzipien: [
      { area: "Odciążenie poznawcze", titel: "Niewiele możliwości naraz", text: ["Ekran startowy domyślnie pokazuje sześć kafelków z obrazkiem i krótkim zdaniem. Liczbę i rozmiar kafelków można zmienić w ustawieniach, w „Moje kafelki”. Kolejne zdania są na następnych stronach.", "Tak, Nie i Nie wiem są zawsze dostępne pod kafelkami."], evidence: ["petroi2014", "gomez2023", "rose2011"] },
      { area: "Dostępność ruchowa", titel: "Zaprojektowana do obsługi jedną ręką", text: ["Duże pola dotyku i pasek narzędzi na dole, w zasięgu kciuka. Żadna funkcja nie wymaga gestu przesunięcia.", "Po dotknięciu przycisku pojawia się widoczna reakcja."], evidence: ["liu2021", "wildenbos2018"] },
      { area: "Komunikacja multimodalna", titel: "Różne sposoby porozumiewania się", text: ["Obrazki, pisane wiadomości, mowa i swobodne rysowanie to różne sposoby porozumiewania się. Który z nich pomaga, zależy od osoby i sytuacji.", "Dotknięcie kafelka wyświetla zdanie dużą czcionką i je odczytuje. Własne teksty można pisać, pokazywać dużą czcionką i odczytywać, a rysunki pokazać od razu. Głos i tempo mowy można ustawić, a tablicę komunikacyjną można też wydrukować."], evidence: ["ashaAac", "sacchett1999", "brown2019", "hux2020", "knollman2022"] },
      { area: "Samostanowienie", titel: "Komunikacja dopasowana do Ciebie", text: ["Własne zdania, zdjęcia i nagrania głosu uzupełniają gotowe treści. Kolejność kafelków można zmienić.", "Każdy kafelek można edytować tam, gdzie wyświetla się w powiększeniu."], evidence: ['mckelvey2010', 'light2019', 'azevedo2023', 'worrall2011', 'ireadmore2022', 'ashaAac'] },
      { area: "Rozmówcy", titel: "Wspólna komunikacja", text: ["Osobista karta afazji wyjaśnia, czym jest afazja i co pomaga w rozmowie. Można ją pokazać, odczytać na głos lub wydrukować.", "Zdania takie jak „Proszę mówić w moim tempie” pomagają kierować rozmową."], evidence: ["kagan2001", "simmons2010", "simmons2016"], id: 'uh-aphasia-card' },
      { area: "Współczesna estetyka", titel: "Projekt, który szanuje dorosłych", text: ["Tap for Words stosuje konwencje współczesnych aplikacji na smartfony: spokojne kolory, czytelną czcionkę i znane elementy obsługi. Każdy może wybrać jasny lub ciemny wygląd.", "Celem jest nowoczesna pomoc w komunikacji bez stygmatyzującego wyglądu."], evidence: ["altamimi2026"] },
      { area: 'Pierwsze użycie', titel: 'Zrozumiała od pierwszego użycia', text: ['Tap for Words zaczyna bez ekranów powitalnych, samouczka i rejestracji.', 'Wszystko działa od razu. Czy to pomaga osobom z afazją, nie zostało jeszcze sprawdzone z ich udziałem.'], evidence: ['appleOnboarding', 'coga', 'sca', 'rose2011'], id: 'uh-first-use' },
    ],
    evidenceLabel: "Podstawa naukowa",
    guidelines: ["Przy projektowaniu kierujemy się ponadto wytycznymi ", ", ", " oraz ", "."] as [string, string, string, string],
    imageAlt: "Ekran startowy Tap for Words: karta afazji i ustawienia u góry, sześć kafelków z obrazkiem i słowem, niżej Tak, Nie i Nie wiem oraz Pisanie i Rysowanie.",
    exchangeTitle: 'Dla logopedów i specjalistów AAC',
    austausch: ["Przytoczone badania opisują ogólne wyniki naukowe. Ich zastosowanie w Tap for Words to nasza decyzja projektowa; sama aplikacja nie została jeszcze oceniona naukowo.", "Chętnie przyjmiemy uwagi i nawiążemy kontakt z osobami zajmującymi się badaniami, logopedią oraz komunikacją wspomagającą i alternatywną."],
    studiesNotice: 'Przytoczone badania opisują ogólne wyniki naukowe. Ich zastosowanie w Tap for Words to nasza decyzja projektowa.',
    exchangeShort: 'Zapraszamy do uwag badaczy, terapeutów i instytucji.',
    guidelinesTitle: 'Wytyczne projektowe',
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
    heading: 'Bilimsel temel',
    intro: 'Tap for Words afazili kişiler için geliştirildi. Tasarımında afazi araştırmalarından, alternatif ve destekleyici iletişimden ve dijital uygulamaların kullanılabilirliği üzerine araştırmalardan yararlanıldı.',
    evaluationNotice: 'Tap for Words afazili kişilerle henüz sistemli olarak incelenmedi.',
    ziel: 'Amacımız anlaşılır, kolay kullanılan ve kişiye göre uyarlanabilen çağdaş bir iletişim yardımcısı sunmak.',
    principlesTitle: 'Tasarım ilkelerimiz',
    prinzipien: [
      { area: 'Zihinsel yükü azaltmak', titel: 'Aynı anda az seçenek', text: ['Başlangıç ekranı normalde resimli ve kısa cümleli altı kutucuk gösterir. Kutucukların sayısı ve boyu ayarlarda “Kutucuklarım” bölümünde değiştirilebilir. Diğer cümleler sayfa sayfa gelir.', 'Evet, Hayır ve Bilmiyorum her zaman kutucukların altında hazırdır.'], evidence: ['petroi2014', 'gomez2023', 'rose2011'] },
      { area: 'Kolay dokunma', titel: 'Tek elle kullanım için tasarlandı', text: ['Büyük dokunma alanları ve altta, başparmağın ulaşabildiği bir çubuk. Hiçbir işlev kaydırma hareketi gerektirmez.', 'Bir düğmeye dokununca görünür bir tepki verir.'], evidence: ['liu2021', 'wildenbos2018'] },
      { area: 'Çok yollu iletişim', titel: 'Kendini anlatmanın farklı yolları', text: ['Resimler, yazılı mesajlar, sesli okuma ve serbest çizim, kendini anlatmak için farklı yollar sunar. Hangisinin yardımcı olduğu kişiye ve duruma bağlıdır.', 'Bir kutucuğa dokununca cümle büyük görünür ve sesli okunur. Kendi yazılarınızı yazabilir, büyük gösterebilir ve okutabilirsiniz; çizimleri doğrudan gösterebilirsiniz. Ses ve konuşma hızı ayarlanabilir, iletişim panosu yazdırılabilir.'], evidence: ['ashaAac', 'sacchett1999', 'brown2019', 'hux2020', 'knollman2022'] },
      { area: 'Kendi kararını vermek', titel: 'Kişiye göre uyarlanan iletişim', text: ['Kendi cümleleri, fotoğraflar ve ses kayıtları hazır içerikleri tamamlar. Kutucukların sırası değiştirilebilir.', 'Her kutucuk büyük göründüğü yerde düzenlenebilir.'], evidence: ['mckelvey2010', 'light2019', 'azevedo2023', 'worrall2011', 'ireadmore2022', 'ashaAac'] },
      { area: 'Karşıdaki kişiyi dahil etmek', titel: 'Birlikte iletişim kurmak', text: ['Kişisel afazi kartı, afazinin ne olduğunu ve konuşurken neyin yardım ettiğini açıklar. Gösterilebilir, sesli okutulabilir ya da yazdırılabilir.', '“Lütfen benim hızımda konuşun” gibi cümleler konuşmayı yönlendirmeye yardım eder.'], evidence: ['kagan2001', 'simmons2010', 'simmons2016'], id: 'uh-aphasia-card' },
      { area: 'Çağdaş görünüm', titel: 'Yetişkinlere saygılı tasarım', text: ['Tap for Words güncel telefon uygulamalarının alışılmış kurallarını izler: sakin renkler, net yazı, tanıdık düğmeler. Herkes açık ya da koyu görünümü seçebilir.', 'Amaç, damgalamayan çağdaş bir iletişim yardımcısıdır.'], evidence: ['altamimi2026'] },
      { area: 'İlk kullanım', titel: 'İlk andan itibaren anlaşılır', text: ['Tap for Words karşılama ekranı, tanıtım turu ya da kayıt olmadan başlar.', 'Her şey hemen kullanılabilir. Bunun afazili kişilere yardım edip etmediği onlarla henüz denenmedi.'], evidence: ['appleOnboarding', 'coga', 'sca', 'rose2011'], id: 'uh-first-use' },
    ],
    evidenceLabel: 'Araştırma dayanağı',
    guidelines: ['Tasarımda ayrıca şunları temel alıyoruz: ', ', ', ' ve ', '.'],
    imageAlt: 'Tap for Words başlangıç ekranı: üstte afazi kartı ve ayarlar, resimli ve kelimeli altı kutucuk, altında Evet, Hayır ve Bilmiyorum, yazma ve çizme.',
    exchangeTitle: 'Dil ve konuşma terapistleri ve ADİ uzmanları için',
    austausch: ['Adı geçen çalışmalar genel araştırma bulgularını anlatır. Bunların Tap for Words içinde uygulanması bizim tasarım kararımızdır; uygulamanın kendisi henüz bilimsel olarak değerlendirilmedi.', 'Araştırma, dil ve konuşma terapisi ve alternatif ve destekleyici iletişim alanlarından uzman görüşlerini ve fikir alışverişini memnuniyetle karşılıyoruz.'],
    studiesNotice: 'Adı geçen çalışmalar genel araştırma bulgularını anlatır. Bunların Tap for Words içinde uygulanması bizim tasarım kararımızdır.',
    exchangeShort: 'Araştırmacıların, terapistlerin ve kurumların geri bildirimini bekliyoruz.',
    guidelinesTitle: 'Tasarım kuralları',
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
    heading: 'Наукові основи',
    intro: 'Tap for Words створено для людей з афазією. Його дизайн спирається на дослідження афазії, альтернативної та додаткової комунікації, а також зручності цифрових застосунків.',
    evaluationNotice: 'Tap for Words іще не вивчали систематично за участю людей з афазією.',
    ziel: 'Наша мета: сучасна допомога у спілкуванні, зрозуміла, проста й така, яку можна пристосувати до себе.',
    principlesTitle: 'Наші принципи дизайну',
    prinzipien: [
      { area: 'Менше навантаження на увагу', titel: 'Небагато варіантів одночасно', text: ['Початковий екран зазвичай показує шість плиток із малюнком і коротким реченням. Кількість і розмір плиток можна змінити в налаштуваннях, у розділі «Мої плитки». Інші фрази є на наступних сторінках.', 'Так, Ні та Не знаю завжди є під плитками.'], evidence: ['petroi2014', 'gomez2023', 'rose2011'] },
      { area: 'Легко торкатися', titel: 'Створено для користування однією рукою', text: ['Великі зони дотику й панель унизу, до якої дістає великий палець. Жодна функція не потребує жесту гортання.', 'Кожен дотик до кнопки видно на екрані.'], evidence: ['liu2021', 'wildenbos2018'] },
      { area: 'Різні способи комунікації', titel: 'Кілька шляхів, щоб порозумітися', text: ['Малюнки, письмові повідомлення, озвучення й вільне малювання дають різні способи порозумітися. Який із них допомагає, залежить від людини та ситуації.', 'Дотик до плитки показує фразу великими літерами й озвучує її. Власні тексти можна писати, показувати великими й озвучувати, а малюнки показувати одразу. Голос і швидкість можна змінити, дошку для спілкування можна надрукувати.'], evidence: ['ashaAac', 'sacchett1999', 'brown2019', 'hux2020', 'knollman2022'] },
      { area: 'Самостійність', titel: 'Спілкування, пристосоване до людини', text: ['Власні речення, фото й записи голосу доповнюють готовий зміст. Порядок плиток можна змінити.', 'Кожну плитку можна редагувати там, де вона показана великою.'], evidence: ['mckelvey2010', 'light2019', 'azevedo2023', 'worrall2011', 'ireadmore2022', 'ashaAac'] },
      { area: 'Співрозмовники', titel: 'Спілкуватися разом', text: ['Особиста картка афазії пояснює, що таке афазія і що допомагає в розмові. Її можна показати, озвучити або надрукувати.', 'Фрази на зразок «Будь ласка, говоріть у моєму темпі» допомагають керувати розмовою.'], evidence: ['kagan2001', 'simmons2010', 'simmons2016'], id: 'uh-aphasia-card' },
      { area: 'Сучасний вигляд', titel: 'Дизайн із повагою до дорослих', text: ['Tap for Words виглядає як сучасні застосунки для смартфонів: спокійні кольори, чіткий шрифт, знайомі кнопки. Кожен може вибрати світлий або темний вигляд.', 'Мета: сучасна допомога у спілкуванні, яка не таврує людину.'], evidence: ['altamimi2026'] },
      { area: 'Перше користування', titel: 'Зрозуміло з першого дотику', text: ['Tap for Words починається без вітальних екранів, ознайомлення чи реєстрації.', 'Усім можна користуватися одразу. Чи допомагає це людям з афазією, ще не перевіряли разом із ними.'], evidence: ['appleOnboarding', 'coga', 'sca', 'rose2011'], id: 'uh-first-use' },
    ],
    evidenceLabel: 'Наукова основа',
    guidelines: ['У дизайні ми також орієнтуємося на такі джерела: ', ', ', ' та ', '.'],
    imageAlt: 'Початковий екран Tap for Words: угорі картка афазії та налаштування, шість плиток із малюнком і словом, нижче Так, Ні та Не знаю, письмо й малювання.',
    exchangeTitle: 'Для логопедів і фахівців з АДК',
    austausch: ['Наведені дослідження описують загальні наукові висновки. Те, як їх застосовано в Tap for Words, є нашим дизайнерським рішенням; сам застосунок іще не оцінювали науково.', 'Ми будемо раді порадам та обміну досвідом із фахівцями з досліджень, логопедії та альтернативної і додаткової комунікації.'],
    studiesNotice: 'Наведені дослідження описують загальні наукові висновки. Те, як їх застосовано в Tap for Words, є нашим дизайнерським рішенням.',
    exchangeShort: 'Ми будемо раді відгукам дослідників, терапевтів та установ.',
    guidelinesTitle: 'Правила дизайну',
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
    heading: 'Научные основы',
    intro: 'Tap for Words создано для людей с афазией. Его дизайн опирается на исследования афазии, альтернативной и дополнительной коммуникации, а также удобства цифровых приложений.',
    evaluationNotice: 'Tap for Words ещё не изучали систематически с участием людей с афазией.',
    ziel: 'Наша цель: современная помощь в общении, понятная, простая и такая, которую можно настроить под себя.',
    principlesTitle: 'Наши принципы дизайна',
    prinzipien: [
      { area: 'Меньше нагрузки на внимание', titel: 'Немного вариантов одновременно', text: ['Главный экран обычно показывает шесть плиток с картинкой и коротким предложением. Количество и размер плиток можно изменить в настройках, в разделе «Мои плитки». Другие фразы есть на следующих страницах.', '«Да», «Нет» и «Не знаю» всегда есть под плитками.'], evidence: ['petroi2014', 'gomez2023', 'rose2011'] },
      { area: 'Легко касаться', titel: 'Создано для использования одной рукой', text: ['Большие зоны касания и панель внизу, до которой достаёт большой палец. Ни одна функция не требует жеста смахивания.', 'Каждое касание кнопки видно на экране.'], evidence: ['liu2021', 'wildenbos2018'] },
      { area: 'Разные способы общения', titel: 'Несколько путей, чтобы понять друг друга', text: ['Картинки, письменные сообщения, озвучивание и свободное рисование дают разные способы понять друг друга. Какой из них помогает, зависит от человека и ситуации.', 'Касание плитки показывает фразу крупными буквами и озвучивает её. Свои тексты можно писать, показывать крупно и озвучивать, а рисунки показывать сразу. Голос и скорость можно изменить, доску для общения можно распечатать.'], evidence: ['ashaAac', 'sacchett1999', 'brown2019', 'hux2020', 'knollman2022'] },
      { area: 'Самостоятельность', titel: 'Общение, настроенное под человека', text: ['Свои предложения, фото и записи голоса дополняют готовое содержание. Порядок плиток можно изменить.', 'Каждую плитку можно редактировать там, где она показана крупно.'], evidence: ['mckelvey2010', 'light2019', 'azevedo2023', 'worrall2011', 'ireadmore2022', 'ashaAac'] },
      { area: 'Собеседники', titel: 'Общаться вместе', text: ['Личная карточка афазии объясняет, что такое афазия и что помогает в разговоре. Её можно показать, озвучить или распечатать.', 'Фразы вроде «Пожалуйста, говорите в моём темпе» помогают управлять разговором.'], evidence: ['kagan2001', 'simmons2010', 'simmons2016'], id: 'uh-aphasia-card' },
      { area: 'Современный вид', titel: 'Дизайн с уважением к взрослым', text: ['Tap for Words выглядит как современные приложения для смартфонов: спокойные цвета, чёткий шрифт, знакомые кнопки. Каждый может выбрать светлый или тёмный вид.', 'Цель: современная помощь в общении, которая не клеймит человека.'], evidence: ['altamimi2026'] },
      { area: 'Первое использование', titel: 'Понятно с первого касания', text: ['Tap for Words начинается без приветственных экранов, ознакомления или регистрации.', 'Всем можно пользоваться сразу. Помогает ли это людям с афазией, ещё не проверяли вместе с ними.'], evidence: ['appleOnboarding', 'coga', 'sca', 'rose2011'], id: 'uh-first-use' },
    ],
    evidenceLabel: 'Научная основа',
    guidelines: ['В дизайне мы также ориентируемся на такие источники: ', ', ', ' и ', '.'],
    imageAlt: 'Главный экран Tap for Words: вверху карточка афазии и настройки, шесть плиток с картинкой и словом, ниже «Да», «Нет» и «Не знаю», письмо и рисование.',
    exchangeTitle: 'Для логопедов и специалистов по АДК',
    austausch: ['Приведённые исследования описывают общие научные выводы. То, как они применены в Tap for Words, является нашим дизайнерским решением; само приложение ещё не оценивали научно.', 'Мы будем рады советам и обмену опытом со специалистами по исследованиям, логопедии и альтернативной и дополнительной коммуникации.'],
    studiesNotice: 'Приведённые исследования описывают общие научные выводы. То, как они применены в Tap for Words, является нашим дизайнерским решением.',
    exchangeShort: 'Мы будем рады отзывам исследователей, терапевтов и учреждений.',
    guidelinesTitle: 'Правила дизайна',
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
    heading: '科学依据',
    intro: 'Tap for Words 是为失语症人士制作的。它的设计参考了失语症、辅助沟通以及数字应用易用性方面的研究。',
    evaluationNotice: 'Tap for Words 还没有和失语症人士一起做过系统研究。',
    ziel: '我们的目标：一个现代的沟通工具，容易懂，简单，可以按个人需要调整。',
    principlesTitle: '我们的设计原则',
    prinzipien: [
      { area: '减轻注意力负担', titel: '一次只有少量选择', text: ['主屏幕通常显示六张图卡，每张有图片和一句短话。图卡的数量和大小可以在设置的“我的图卡”里改变。其他句子在后面的页面。', '“是”、“不是”和“不知道”一直在图卡下面。'], evidence: ['petroi2014', 'gomez2023', 'rose2011'] },
      { area: '容易点到', titel: '方便单手使用', text: ['点击区域很大，操作栏在下方，拇指就能碰到。没有任何功能需要滑动手势。', '每次点按钮，屏幕上都能看到反应。'], evidence: ['liu2021', 'wildenbos2018'] },
      { area: '多种沟通方式', titel: '用不同方法互相理解', text: ['图片、文字、朗读和自由画画，提供了不同的沟通方法。哪种有帮助，要看人和场合。', '点一张图卡，句子会大字显示并读出来。可以写自己的话，大字显示并朗读；画可以马上给人看。声音和语速可以改变，沟通板可以打印。'], evidence: ['ashaAac', 'sacchett1999', 'brown2019', 'hux2020', 'knollman2022'] },
      { area: '自己做主', titel: '适合个人的沟通', text: ['自己的句子、照片和录音可以补充已有内容。图卡的顺序可以改变。', '每张图卡都可以在大字显示的地方修改。'], evidence: ['mckelvey2010', 'light2019', 'azevedo2023', 'worrall2011', 'ireadmore2022', 'ashaAac'] },
      { area: '交谈对象', titel: '一起沟通', text: ['个人失语症卡片说明什么是失语症，谈话时什么有帮助。可以显示、朗读或打印。', '“请按我的速度说话”这样的句子，帮助本人掌握谈话。'], evidence: ['kagan2001', 'simmons2010', 'simmons2016'], id: 'uh-aphasia-card' },
      { area: '现代的外观', titel: '尊重成年人的设计', text: ['Tap for Words 看起来像现代手机应用：安静的颜色，清楚的文字，熟悉的按钮。每个人都可以选择浅色或深色外观。', '目标是做一个现代的沟通工具，不给人贴标签。'], evidence: ['altamimi2026'] },
      { area: '第一次使用', titel: '第一次点就能明白', text: ['Tap for Words 没有欢迎页面，没有教程，也不用注册。', '所有功能马上就能用。这对失语症人士有没有帮助，还没有和他们一起检验过。'], evidence: ['appleOnboarding', 'coga', 'sca', 'rose2011'], id: 'uh-first-use' },
    ],
    evidenceLabel: '科学依据',
    guidelines: ['设计时我们还参考了：', '、', '和', '。'],
    imageAlt: 'Tap for Words 的主屏幕：上面是失语症卡片和设置，中间是六张带图片和文字的图卡，下面是“是”、“不是”和“不知道”，以及写字和画画。',
    exchangeTitle: '给言语治疗师和辅助沟通专业人员',
    austausch: ['上面的研究说明的是一般的科学发现。怎样用在 Tap for Words 里，是我们自己的设计决定；应用本身还没有经过科学评估。', '欢迎研究、言语治疗和辅助沟通方面的专业人员提出建议、交流经验。'],
    studiesNotice: '上面的研究说明的是一般的科学发现。怎样用在 Tap for Words 里，是我们自己的设计决定。',
    exchangeShort: '欢迎研究人员、治疗师和机构提出意见。',
    guidelinesTitle: '设计规范',
    contactLink: '联系我们',
    sourcesTitle: '科学来源',
    sourcesStudies: '研究论文',
    sourcesPractice: '实践和建议',
    stand: '更新于 2026 年 12 月',
  },
};

const BACKGROUND: Record<Language, BackgroundTexts> = { de, fr, en, ...BACKGROUND_MORE };

export const backgroundTexts = (language: Language): BackgroundTexts => {
  const h = BACKGROUND[language];
  if (!WORD_FIND_ACTIVE) return h;
  const { area, titel: title, text } = WORD_PAGES[language].forschung;
  return { ...h, prinzipien: [...h.prinzipien, { area, titel: title, text: text.map((s) => fillProvider(s)), evidence: ['tilton2023', 'allen2025', 'adikari2025'], id: 'uh-word-finding' }] };
};

const ABOUT_PAGE: Record<Language, AboutPageTexts> = {
  de: {
    title: 'Über Tap for Words: UK-App bei Aphasie',
    description: 'Kostenlose und werbefreie Kommunikationshilfe für Erwachsene mit Aphasie: Funktionen, Datenschutz und Nutzung ohne Internet.',
    heading: 'Über Tap for Words',
    intro: 'Wenn die Worte fehlen: Tap for Words zeigt fertige Sätze groß an und liest sie vor. Für Gespräche zu Hause, beim Arzt und unterwegs.',
    introShort: 'Eine Sprechhilfe für Menschen mit Aphasie.',
    functionsTitle: 'Was Tap for Words kann',
    functions: [
      { titel: 'Antippen und vorlesen', text: 'Bild antippen: Der passende Satz erscheint groß und wird vorgelesen.', kurz: 'Bild antippen, Satz sehen und hören.' },
      { titel: 'Antippen und schreiben', text: 'Gespeicherte Sätze antippen oder eine eigene Nachricht schreiben und vorlesen lassen.', kurz: 'Sätze antippen oder selbst schreiben.' },
      { titel: 'Persönlich anpassen', text: 'Eigene Sätze und Fotos ergänzen. Stimme, Tempo und Darstellung einstellen.', kurz: 'Eigene Sätze und Fotos ergänzen.' },
      { titel: 'Aphasiekarte', text: 'Zeigt anderen, wie sie Ihnen im Gespräch helfen können. Zum Vorzeigen, Vorlesen, für das Portemonnaie oder den Sperrbildschirm.', kurz: 'Anderen zeigen, wie sie helfen können.' },
    ],
    toApplication: 'Tap for Words öffnen',
    accessTitle: 'Zugang und Datenschutz',
    accessText: 'Kostenlos, werbefrei, ohne Anmeldung. Läuft im Browser. Nach dem ersten Laden sind viele Funktionen auch ohne Internet nutzbar. Ihre Sätze, Fotos, Sprachaufnahmen und Ihre Karte werden auf Ihrem Gerät gespeichert.',
    accessShort: 'Nach dem ersten Laden sind viele Funktionen auch ohne Internet nutzbar. Prüfen Sie vorher, ob die Sprachausgabe auf Ihrem Gerät offline funktioniert. Ihre Sätze, Fotos, Sprachaufnahmen und Ihre Karte werden auf Ihrem Gerät gespeichert.',
    voiceNotice: 'Die Standardsätze sind als Aufnahmen dabei. Eigene Sätze liest eine Stimme Ihres Geräts vor oder eine Stimme von Tap for Words, die Sie geladen haben.',
    purposeTitle: 'Zweck und Grenzen',
    researchLink: 'Forschung & Gestaltung',
    technologyTitle: 'Technik und Rechtliches',
  },
  en: {
    title: 'About Tap for Words: an AAC app for aphasia',
    description: 'A free, ad-free communication aid for adults with aphasia: features, privacy and offline use.',
    heading: 'About Tap for Words',
    intro: 'When words are hard to find, Tap for Words shows ready-made phrases in large print and reads them aloud. For conversations at home, at the doctor’s and out and about.',
    introShort: 'A communication aid for people with aphasia.',
    functionsTitle: 'What Tap for Words can do',
    functions: [
      { titel: 'Tap and speak', text: 'Tap a picture: the matching phrase appears large and is read aloud.', kurz: 'Tap a picture to see and hear the phrase.' },
      { titel: 'Phrases and writing', text: 'Tap a saved phrase or write your own message and have it read aloud.', kurz: 'Tap a phrase or write your own.' },
      { titel: 'Make it personal', text: 'Add your own phrases and photos. Adjust voice, speed and display.', kurz: 'Add your own phrases and photos.' },
      { titel: 'Aphasia card', text: 'Shows others how they can help you in conversation. To show, read aloud, carry in your wallet or use as a lock screen.', kurz: 'Show others how they can help.' },
    ],
    toApplication: 'Open Tap for Words',
    accessTitle: 'Access and privacy',
    accessText: 'Free, ad-free, no sign-up. Runs in the browser. After the first load, many features also work without the internet. Your phrases, photos, voice recordings and card are stored on your device.',
    accessShort: 'After the first load, many features also work without the internet. Check beforehand that speech output works offline on your device. Your phrases, photos, voice recordings and card are stored on your device.',
    voiceNotice: 'The standard phrases come as recordings. Your own sentences are read aloud by a voice on your device or by a Tap for Words voice you have downloaded.',
    purposeTitle: 'Purpose and limits',
    researchLink: 'Research & design',
    technologyTitle: 'Technical and legal',
  },
  fr: {
    title: 'À propos de Tap for Words : application de CAA pour l’aphasie',
    description: 'Aide à la communication gratuite et sans publicité pour les adultes avec aphasie : fonctions, données et usage hors ligne.',
    heading: 'À propos de Tap for Words',
    intro: 'Quand les mots manquent, Tap for Words affiche des phrases toutes prêtes en grand et les lit à voix haute. Pour échanger à la maison, chez le médecin et en déplacement.',
    introShort: 'Une aide à la communication pour les personnes aphasiques.',
    functionsTitle: 'Ce que permet Tap for Words',
    functions: [
      { titel: 'Toucher et écouter', text: 'Touchez une image : la phrase correspondante s’affiche en grand et est lue à voix haute.', kurz: 'Touchez une image pour voir et entendre la phrase.' },
      { titel: 'Phrases et écriture', text: 'Touchez une phrase enregistrée ou écrivez votre propre message et faites-le lire.', kurz: 'Toucher une phrase ou l’écrire soi-même.' },
      { titel: 'Personnaliser', text: 'Ajoutez vos phrases et photos. Réglez la voix, le débit et l’affichage.', kurz: 'Ajouter ses phrases et ses photos.' },
      { titel: 'Carte d’aphasie', text: 'Montre aux autres comment vous aider dans l’échange. À montrer, faire lire, garder dans le portefeuille ou sur l’écran verrouillé.', kurz: 'Montrer aux autres comment aider.' },
    ],
    toApplication: 'Ouvrir Tap for Words',
    accessTitle: 'Accès et confidentialité',
    accessText: 'Gratuit, sans publicité, sans inscription. Fonctionne dans le navigateur. Après le premier chargement, de nombreuses fonctions marchent aussi sans Internet. Vos phrases, photos, enregistrements de voix et votre carte sont enregistrés sur votre appareil.',
    accessShort: 'Après le premier chargement, de nombreuses fonctions marchent aussi sans Internet. Vérifiez avant que la lecture à voix haute fonctionne hors ligne sur votre appareil. Vos phrases, photos, enregistrements de voix et votre carte sont enregistrés sur votre appareil.',
    voiceNotice: 'Les phrases standard sont fournies en enregistrement. Vos propres phrases sont lues par une voix de votre appareil ou par une voix de Tap for Words que vous avez téléchargée.',
    purposeTitle: 'Objectif et limites',
    researchLink: 'Recherche et conception',
    technologyTitle: 'Technique et mentions légales',
  },
  it: {
    title: 'Informazioni su Tap for Words: app di CAA per l’afasia',
    description: 'Aiuto per comunicare gratuito e senza pubblicità per adulti con afasia: funzioni, privacy e uso senza Internet.',
    heading: 'Informazioni su Tap for Words',
    intro: 'Quando mancano le parole, Tap for Words mostra frasi pronte in grande e le legge ad alta voce. Per conversare a casa, dal medico e fuori.',
    introShort: 'Un aiuto alla comunicazione per le persone con afasia.',
    functionsTitle: 'Cosa offre Tap for Words',
    functions: [
      { titel: 'Mostrare e leggere frasi', text: 'Scegliere con le immagini frasi pronte per le situazioni quotidiane e mostrarle in grande.', kurz: 'Tocca un’immagine per vedere e sentire la frase.' },
      { titel: 'Frasi e scrittura', text: 'Tocchi una frase salvata o scriva un messaggio proprio e lo faccia leggere.', kurz: 'Toccare una frase o scriverne una.' },
      { titel: 'Contenuti personali', text: 'Aggiungere frasi e foto personali. Regolare voce, velocità e visualizzazione.', kurz: 'Aggiungi frasi e foto tue.' },
      { titel: 'Scheda afasia', text: 'Mostrare una scheda afasia personale con le proprie preferenze di comunicazione, farla leggere ad alta voce, stamparla o salvarla per la schermata di blocco.', kurz: 'Mostra agli altri come aiutarti.' },
    ],
    toApplication: 'Apri Tap for Words',
    accessTitle: 'Accesso e privacy',
    accessText: 'Gratis, senza pubblicità, senza registrazione. Funziona nel browser. Dopo il primo caricamento molte funzioni si possono usare anche senza Internet. Le Sue frasi, le foto, le registrazioni della voce e la scheda sono salvate sul Suo dispositivo.',
    accessShort: 'Dopo il primo caricamento molte funzioni si possono usare anche senza Internet. Controlli prima che la lettura ad alta voce funzioni offline sul Suo dispositivo. Le Sue frasi, le foto, le registrazioni della voce e la scheda sono salvate sul Suo dispositivo.',
    voiceNotice: 'Per le frasi standard sono incluse registrazioni audio. Le Sue frasi vengono lette da una voce del dispositivo o da una voce di Tap for Words che ha scaricato.',
    purposeTitle: 'Scopo e limiti',
    researchLink: 'Ricerca e design',
    technologyTitle: 'Tecnica e note legali',
  },
  sv: {
    title: 'Om Tap for Words: AKK-app vid afasi',
    description: 'Gratis och reklamfritt kommunikationsstöd för vuxna med afasi: funktioner, integritet och användning utan internet.',
    heading: 'Om Tap for Words',
    intro: 'När orden saknas visar Tap for Words färdiga meningar stort och läser upp dem. För samtal hemma, hos läkaren och på språng.',
    introShort: 'Ett samtalsstöd för personer med afasi.',
    functionsTitle: 'Vad Tap for Words kan',
    functions: [
      { titel: 'Visa och läsa upp meningar', text: 'Välj färdiga meningar med bilder för vardagssituationer och visa dem stort.', kurz: 'Tryck på en bild för att se och höra meningen.' },
      { titel: 'Meningar och skrivande', text: 'Tryck på en sparad mening eller skriv ett eget meddelande och få det uppläst.', kurz: 'Tryck på en mening eller skriv själv.' },
      { titel: 'Egna fraser och bilder', text: 'Lägg till egna meningar och foton. Anpassa röst, tempo och visning.', kurz: 'Lägg till egna meningar och foton.' },
      { titel: 'Afasikort', text: 'Visa ett personligt afasikort med dina kommunikationsönskemål, få det uppläst, skriv ut det eller spara det för låsskärmen.', kurz: 'Visa andra hur de kan hjälpa.' },
    ],
    toApplication: 'Öppna Tap for Words',
    accessTitle: 'Tillgång och integritet',
    accessText: 'Gratis, utan reklam, utan konto. Fungerar i webbläsaren. Efter första laddningen går många funktioner att använda även utan internet. Dina meningar, foton, röstinspelningar och ditt kort sparas på din enhet.',
    accessShort: 'Efter första laddningen går många funktioner att använda även utan internet. Kontrollera i förväg att uppläsningen fungerar offline på din enhet. Dina meningar, foton, röstinspelningar och ditt kort sparas på din enhet.',
    voiceNotice: 'Uppläsningen beror på tillgängliga röster på enheten; inspelningar ingår för standardmeningar.',
    purposeTitle: 'Syfte och gränser',
    researchLink: 'Forskning och design',
    technologyTitle: 'Teknik och juridik',
  },
  es: {
    title: 'Acerca de Tap for Words: app de CAA para la afasia',
    description: 'Ayuda para comunicarse, gratuita y sin publicidad, para adultos con afasia: funciones, privacidad y uso sin conexión.',
    heading: 'Acerca de Tap for Words',
    intro: 'Cuando faltan las palabras, Tap for Words muestra frases preparadas en tamaño grande y las lee en voz alta. Para conversar en casa, en el médico y fuera.',
    introShort: 'Una ayuda para la comunicación de personas con afasia.',
    functionsTitle: 'Qué puede hacer Tap for Words',
    functions: [
      { titel: 'Mostrar y escuchar frases', text: 'Elegir frases con imágenes para situaciones diarias y mostrarlas en tamaño grande.', kurz: 'Toque una imagen para ver y oír la frase.' },
      { titel: 'Frases y escritura', text: 'Toque una frase guardada o escriba su propio mensaje y haga que se lea en voz alta.', kurz: 'Tocar una frase o escribirla usted.' },
      { titel: 'Contenidos propios', text: 'Añadir frases y fotos propias. Ajustar voz, velocidad y tamaño de pantalla.', kurz: 'Añada sus propias frases y fotos.' },
      { titel: 'Tarjeta de afasia', text: 'Mostrar una tarjeta de afasia personal con sus preferencias de comunicación, escucharla en voz alta, imprimirla o guardarla para la pantalla de bloqueo.', kurz: 'Muestre a otros cómo pueden ayudar.' },
    ],
    toApplication: 'Abrir Tap for Words',
    accessTitle: 'Acceso y privacidad',
    accessText: 'Gratuita, sin anuncios ni registro. Funciona en el navegador. Después de la primera carga, muchas funciones también se pueden usar sin Internet. Sus frases, fotos, grabaciones de voz y su tarjeta se guardan en su dispositivo.',
    accessShort: 'Después de la primera carga, muchas funciones también se pueden usar sin Internet. Compruebe antes que la lectura en voz alta funciona sin conexión en su dispositivo. Sus frases, fotos, grabaciones de voz y su tarjeta se guardan en su dispositivo.',
    voiceNotice: 'La lectura utiliza las voces de su dispositivo; las frases estándar también incluyen una grabación.',
    purposeTitle: 'Finalidad y límites',
    researchLink: 'Investigación y diseño',
    technologyTitle: 'Información técnica y legal',
  },
  pt: {
    title: 'Sobre o Tap for Words: app de CAA para afasia',
    description: 'Recurso de comunicação gratuito e sem anúncios para adultos com afasia: funções, privacidade e uso sem internet.',
    heading: 'Sobre o Tap for Words',
    intro: 'Quando faltam as palavras, o Tap for Words mostra frases prontas em tamanho grande e as lê em voz alta. Para conversar em casa, no médico e fora.',
    introShort: 'Um recurso de comunicação para pessoas com afasia.',
    functionsTitle: 'O que o Tap for Words faz',
    functions: [
      { titel: 'Mostrar e ouvir frases', text: 'Escolher frases prontas com imagens para situações cotidianas e exibi-las em tamanho grande.', kurz: 'Toque numa imagem para ver e ouvir a frase.' },
      { titel: 'Frases e escrita', text: 'Toque em uma frase salva ou escreva sua própria mensagem para ouvi-la.', kurz: 'Tocar em uma frase ou escrever uma.' },
      { titel: 'Frases e imagens próprias', text: 'Adicionar frases e fotos próprias. Ajustar voz, velocidade e visualização.', kurz: 'Adicione suas frases e fotos.' },
      { titel: 'Cartão de afasia', text: 'Mostrar um cartão de afasia pessoal com suas preferências de comunicação, ouvir em voz alta, imprimir ou salvar para a tela de bloqueio.', kurz: 'Mostre aos outros como podem ajudar.' },
    ],
    toApplication: 'Abrir Tap for Words',
    accessTitle: 'Acesso e privacidade',
    accessText: 'Gratuito, sem anúncios e sem cadastro. Funciona no navegador. Depois do primeiro carregamento, muitas funções também podem ser usadas sem internet. Suas frases, fotos, gravações de voz e seu cartão ficam salvos no seu dispositivo.',
    accessShort: 'Depois do primeiro carregamento, muitas funções também podem ser usadas sem internet. Verifique antes se a leitura em voz alta funciona offline no seu dispositivo. Suas frases, fotos, gravações de voz e seu cartão ficam salvos no seu dispositivo.',
    voiceNotice: 'A leitura usa as vozes do seu dispositivo; as frases padrão também vêm com gravação.',
    purposeTitle: 'Finalidade e limites',
    researchLink: 'Pesquisa e design',
    technologyTitle: 'Informações técnicas e legais',
  },
  nl: {
    title: 'Over Tap for Words: OC-app bij afasie',
    description: 'Gratis communicatiehulp zonder reclame voor volwassenen met afasie: functies, privacy en gebruik zonder internet.',
    heading: 'Over Tap for Words',
    intro: 'Als woorden ontbreken, toont Tap for Words kant-en-klare zinnen groot en leest ze voor. Voor gesprekken thuis, bij de dokter en onderweg.',
    introShort: 'Een praathulp voor mensen met afasie.',
    functionsTitle: 'Wat Tap for Words kan',
    functions: [
      { titel: 'Zinnen tonen en voorlezen', text: 'Kies kant-en-klare zinnen met afbeeldingen voor alledaagse situaties en toon ze groot.', kurz: 'Tik op een plaatje om de zin te zien en te horen.' },
      { titel: 'Zinnen en schrijven', text: 'Tik op een opgeslagen zin of schrijf een eigen bericht en laat het voorlezen.', kurz: 'Tik op een zin of schrijf zelf.' },
      { titel: 'Eigen zinnen en afbeeldingen', text: 'Voeg eigen zinnen en foto’s toe. Pas stem, tempo en weergave aan.', kurz: 'Voeg eigen zinnen en foto’s toe.' },
      { titel: 'Afasiekaart', text: 'Een persoonlijke afasiekaart met uw communicatievoorkeuren tonen, laten voorlezen, printen of opslaan voor het toegangsscherm.', kurz: 'Laat anderen zien hoe ze kunnen helpen.' },
    ],
    toApplication: 'Tap for Words openen',
    accessTitle: 'Toegang en privacy',
    accessText: 'Gratis, zonder reclame en zonder registratie. Werkt in de browser. Na de eerste keer laden zijn veel functies ook zonder internet te gebruiken. Uw zinnen, foto’s, stemopnamen en kaart worden op uw apparaat bewaard.',
    accessShort: 'Na de eerste keer laden zijn veel functies ook zonder internet te gebruiken. Controleer vooraf of voorlezen op uw apparaat offline werkt. Uw zinnen, foto’s, stemopnamen en kaart worden op uw apparaat bewaard.',
    voiceNotice: 'Voorlezen gebeurt met de stemmen van uw apparaat; de standaardzinnen zijn ook als opname aanwezig.',
    purposeTitle: 'Doel en grenzen',
    researchLink: 'Onderzoek en ontwerp',
    technologyTitle: 'Techniek en juridisch',
  },
  pl: {
    title: 'O Tap for Words: aplikacja AAC przy afazji',
    description: 'Bezpłatna pomoc w komunikacji bez reklam dla dorosłych z afazją: funkcje, prywatność i działanie bez internetu.',
    heading: 'O Tap for Words',
    intro: 'Gdy brakuje słów, Tap for Words pokazuje gotowe zdania w dużym rozmiarze i odczytuje je na głos. Do rozmów w domu, u lekarza i poza domem.',
    introShort: 'Pomoc w komunikacji dla osób z afazją.',
    functionsTitle: 'Co potrafi Tap for Words',
    functions: [
      { titel: 'Pokazywanie i odczytywanie zdań', text: 'Wybieranie gotowych zdań z obrazkami do codziennych sytuacji i wyświetlanie ich w dużym rozmiarze.', kurz: 'Dotknij obrazka, aby zobaczyć i usłyszeć zdanie.' },
      { titel: 'Zdania i pisanie', text: 'Dotknij zapisanego zdania albo napisz własną wiadomość i odsłuchaj ją.', kurz: 'Dotknąć zdania albo napisać własne.' },
      { titel: 'Własne zdania i obrazki', text: 'Dodawanie własnych zdań i zdjęć. Regulacja głosu, tempa oraz wyglądu.', kurz: 'Dodaj własne zdania i zdjęcia.' },
      { titel: 'Karta afazji', text: 'Pokazać osobistą kartę afazji z własnymi preferencjami komunikacji, odczytać ją na głos, wydrukować lub zapisać na ekran blokady.', kurz: 'Pokaż innym, jak mogą pomóc.' },
    ],
    toApplication: 'Otwórz Tap for Words',
    accessTitle: 'Dostęp i prywatność',
    accessText: 'Bezpłatnie, bez reklam i bez rejestracji. Działa w przeglądarce. Po pierwszym wczytaniu wiele funkcji działa także bez internetu. Twoje zdania, zdjęcia, nagrania głosu i karta są zapisywane na Twoim urządzeniu.',
    accessShort: 'Po pierwszym wczytaniu wiele funkcji działa także bez internetu. Sprawdź wcześniej, czy czytanie na głos działa offline na Twoim urządzeniu. Twoje zdania, zdjęcia, nagrania głosu i karta są zapisywane na Twoim urządzeniu.',
    voiceNotice: 'Do czytania służą głosy Twojego urządzenia; standardowe zdania mają też nagrania.',
    purposeTitle: 'Przeznaczenie i granice',
    researchLink: 'Badania i projekt',
    technologyTitle: 'Technika i informacje prawne',
  },
  tr: {
    title: 'Tap for Words hakkında: afazi için ADİ uygulaması',
    description: 'Afazili yetişkinler için ücretsiz ve reklamsız iletişim yardımcısı: özellikler, gizlilik ve internetsiz kullanım.',
    heading: 'Tap for Words hakkında',
    intro: 'Kelimeler zor bulunduğunda Tap for Words hazır cümleleri büyük gösterir ve sesli okur. Evde, doktorda ve dışarıda yapılan konuşmalar için.',
    introShort: 'Afazili kişiler için bir iletişim yardımcısı.',
    functionsTitle: 'Tap for Words neler yapabilir',
    functions: [
      { titel: 'Dokun ve konuştur', text: 'Bir resme dokunun: Uygun cümle büyük görünür ve sesli okunur.', kurz: 'Cümleyi görmek ve duymak için bir resme dokunun.' },
      { titel: 'Cümleler ve yazma', text: 'Kayıtlı bir cümleye dokunun ya da kendi mesajınızı yazıp sesli okutun.', kurz: 'Bir cümleye dokunun ya da kendiniz yazın.' },
      { titel: 'Kendi cümleleriniz ve resimleriniz', text: 'Kendi cümlelerinizi ve fotoğraflarınızı ekleyin. Sesi, hızı ve görünümü ayarlayın.', kurz: 'Kendi cümlelerinizi ve fotoğraflarınızı ekleyin.' },
      { titel: 'Afazi kartı', text: 'Başkalarına konuşurken size nasıl yardım edebileceklerini gösterir. Göstermek, sesli okutmak, cüzdanda taşımak ya da kilit ekranında kullanmak için.', kurz: 'Başkalarına nasıl yardım edebileceklerini gösterin.' },
    ],
    toApplication: 'Tap for Words uygulamasını aç',
    accessTitle: 'Erişim ve gizlilik',
    accessText: 'Ücretsiz, reklamsız, kayıt gerekmez. Tarayıcıda çalışır. İlk yüklemeden sonra birçok özellik internetsiz de çalışır. Cümleleriniz, fotoğraflarınız, ses kayıtlarınız ve kartınız cihazınızda saklanır.',
    accessShort: 'İlk yüklemeden sonra birçok özellik internetsiz de çalışır. Sesli okumanın cihazınızda internetsiz çalışıp çalışmadığını önceden kontrol edin. Cümleleriniz, fotoğraflarınız, ses kayıtlarınız ve kartınız cihazınızda saklanır.',
    voiceNotice: 'Cümleler cihazınızda kurulu olan Türkçe sesle okunur.',
    purposeTitle: 'Amaç ve sınırlar',
    researchLink: 'Araştırma ve tasarım',
    technologyTitle: 'Teknik ve yasal bilgiler',
  },
  uk: {
    title: 'Про Tap for Words: застосунок АДК при афазії',
    description: 'Безкоштовна допомога у спілкуванні без реклами для дорослих з афазією: функції, конфіденційність і робота без інтернету.',
    heading: 'Про Tap for Words',
    intro: 'Коли важко знайти слова, Tap for Words показує готові фрази великими літерами й озвучує їх. Для розмов удома, у лікаря та поза домом.',
    introShort: 'Допомога у спілкуванні для людей з афазією.',
    functionsTitle: 'Що вміє Tap for Words',
    functions: [
      { titel: 'Торкнутися й озвучити', text: 'Торкніться малюнка: фраза з’явиться великими літерами й прозвучить.', kurz: 'Торкніться малюнка, щоб побачити й почути фразу.' },
      { titel: 'Фрази й письмо', text: 'Торкніться збереженої фрази або напишіть власне повідомлення й озвучте його.', kurz: 'Торкніться фрази або напишіть власну.' },
      { titel: 'Власні фрази й малюнки', text: 'Додавайте власні фрази й фото. Змінюйте голос, швидкість і вигляд.', kurz: 'Додайте власні фрази й фото.' },
      { titel: 'Картка афазії', text: 'Показує іншим, як вони можуть допомогти Вам у розмові. Її можна показати, озвучити, носити в гаманці або мати на екрані блокування.', kurz: 'Покажіть іншим, як вони можуть допомогти.' },
    ],
    toApplication: 'Відкрити Tap for Words',
    accessTitle: 'Доступ і конфіденційність',
    accessText: 'Безкоштовно, без реклами й реєстрації. Працює у браузері. Після першого завантаження багато функцій працюють і без інтернету. Ваші фрази, фото, записи голосу й картка зберігаються на Вашому пристрої.',
    accessShort: 'Після першого завантаження багато функцій працюють і без інтернету. Перевірте заздалегідь, чи озвучення працює на Вашому пристрої без інтернету. Ваші фрази, фото, записи голосу й картка зберігаються на Вашому пристрої.',
    voiceNotice: 'Фрази озвучують голоси Вашого пристрою; для стандартних фраз є також записи.',
    purposeTitle: 'Призначення й межі',
    researchLink: 'Дослідження й дизайн',
    technologyTitle: 'Технічна та правова інформація',
  },
  ru: {
    title: 'О Tap for Words: приложение АДК при афазии',
    description: 'Бесплатная помощь в общении без рекламы для взрослых с афазией: функции, конфиденциальность и работа без интернета.',
    heading: 'О Tap for Words',
    intro: 'Когда трудно найти слова, Tap for Words показывает готовые фразы крупными буквами и озвучивает их. Для разговоров дома, у врача и в пути.',
    introShort: 'Помощь в общении для людей с афазией.',
    functionsTitle: 'Что умеет Tap for Words',
    functions: [
      { titel: 'Коснуться и озвучить', text: 'Коснитесь картинки: фраза появится крупными буквами и прозвучит.', kurz: 'Коснитесь картинки, чтобы увидеть и услышать фразу.' },
      { titel: 'Фразы и письмо', text: 'Коснитесь сохранённой фразы или напишите своё сообщение и озвучьте его.', kurz: 'Коснитесь фразы или напишите свою.' },
      { titel: 'Свои фразы и картинки', text: 'Добавляйте свои фразы и фото. Меняйте голос, скорость и вид.', kurz: 'Добавьте свои фразы и фото.' },
      { titel: 'Карточка афазии', text: 'Показывает другим, как они могут помочь вам в разговоре. Её можно показать, озвучить, носить в кошельке или держать на экране блокировки.', kurz: 'Покажите другим, как они могут помочь.' },
    ],
    toApplication: 'Открыть Tap for Words',
    accessTitle: 'Доступ и конфиденциальность',
    accessText: 'Бесплатно, без рекламы и регистрации. Работает в браузере. После первой загрузки многие функции работают и без интернета. Ваши фразы, фото, записи голоса и карточка хранятся на вашем устройстве.',
    accessShort: 'После первой загрузки многие функции работают и без интернета. Проверьте заранее, работает ли озвучивание на вашем устройстве без интернета. Ваши фразы, фото, записи голоса и карточка хранятся на вашем устройстве.',
    voiceNotice: 'Фразы озвучивают голоса вашего устройства; для стандартных фраз есть и записи.',
    purposeTitle: 'Назначение и границы',
    researchLink: 'Исследования и дизайн',
    technologyTitle: 'Техническая и правовая информация',
  },
  zh: {
    title: '关于 Tap for Words：失语症 AAC 应用',
    description: '为成年失语症人士提供的免费沟通工具，没有广告：功能、隐私和离线使用。',
    heading: '关于 Tap for Words',
    intro: '找不到词的时候，Tap for Words 用大字显示现成的句子，并读出来。在家里、看医生和出门时都能用。',
    introShort: '失语症人士的沟通工具。',
    functionsTitle: 'Tap for Words 能做什么',
    functions: [
      { titel: '点一下，读出来', text: '点一张图：句子会大字显示，并读出来。', kurz: '点一张图，就能看到并听到句子。' },
      { titel: '句子和写字', text: '点一句保存好的话，或自己写一句，再读出来。', kurz: '点一句话，或自己写。' },
      { titel: '自己的句子和图片', text: '添加自己的句子和照片。改变声音、语速和外观。', kurz: '添加自己的句子和照片。' },
      { titel: '失语症卡片', text: '告诉别人谈话时怎样帮助您。可以显示、朗读，放进钱包，或放在锁屏上。', kurz: '告诉别人怎样帮助您。' },
    ],
    toApplication: '打开 Tap for Words',
    accessTitle: '使用和隐私',
    accessText: '免费，没有广告，不用注册。在浏览器里使用。第一次加载后，很多功能没有网络也能用。您的句子、照片、录音和卡片都保存在您的设备上。',
    accessShort: '第一次加载后，很多功能没有网络也能用。请提前试试，您的设备没有网络时能不能朗读。您的句子、照片、录音和卡片都保存在您的设备上。',
    voiceNotice: '句子由您设备上安装的普通话声音朗读。',
    purposeTitle: '用途和限制',
    researchLink: '研究和设计',
    technologyTitle: '技术和法律信息',
  },
};

export const aboutSiteTexts = (language: Language): AboutPageTexts => {
  const u = ABOUT_PAGE[language];
  if (!WORD_FIND_ACTIVE) return u;
  const w = WORD_PAGES[language].ueber;
  const access = fillProvider(w.access);
  return {
    ...u,
    functions: [...u.functions.slice(0, 2), { titel: w.titel, text: fillProvider(w.text), kurz: w.kurz }, ...u.functions.slice(2)],
    accessText: `${u.accessText} ${access}`,
    accessShort: `${u.accessShort} ${access}`,
  };
};

/** Compact texts of the app views “Über die App” and “Für Fachpersonen”; the website does not use them. */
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

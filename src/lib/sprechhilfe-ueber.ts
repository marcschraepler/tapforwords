/**
 * Landingpage und konsolidierte Hintergrund-/Fachseite der Sprechhilfe (DE, FR, EN).
 * Italienisch und Schwedisch gibt es nur im Werkzeug, ohne eigene Website-Seiten.
 * Mitwirkende werden erst mit Namen genannt, wenn sie zugestimmt haben.
 */
import type { Sprache } from './sprechhilfe-basen';


/** Eintrag im Literaturverzeichnis: Zitat in Originalsprache, nur die Kennung am Ende ist Link. */
export interface Literatur { id?: string; kurz?: string; zitat: string; quelle?: string; kennung: string; href: string }

export interface UeberSeiteTexte {
  title: string;
  description: string;
  ueberschrift: string;
  einleitung: string;
  funktionenTitel: string;
  funktionen: { titel: string; text: string }[];
  zurAnwendung: string;
  zugangTitel: string;
  zugangText: string;
  stimmeHinweis: string;
  zweckTitel: string;
  zweckText: string;
  entstehungTitel: string;
  entstehungText: string;
  navigatorPfad: string;
  forschungLink: string;
}


export interface HintergrundTexte {
  pfad: string;
  title: string;
  description: string;
  ueberschrift: string;
  einleitung: string;
  ziel: string;
  prinzipien: { icon: string; titel: string; text: string[]; belege: string[]; id?: string }[];
  austauschTitel: string;
  austausch: string[];
  kontaktLink: string;
  quellenTitel: string;
  quellenStudien: string;
  quellenPraxis: string;
  stand: string;
}

export interface UeberTexte {
  title: string;
  description: string;
  ueberschrift: string;
  unterzeile: string;
  einleitung: string;
  oeffnen: string;
  neuerTab: string;
  vertrauen: string;
  bildAlt: string;
  moeglichkeiten: string[];
  abgrenzung: string;
  hintergrundLink: string;
  hintergrund: HintergrundTexte;
}

const PUBMED = (id: string) => `https://pubmed.ncbi.nlm.nih.gov/${id}/`;
const DOI = (doi: string) => `https://doi.org/${doi}`;
const CANADA = 'https://www.strokebestpractices.ca/recommendations/stroke-rehabilitation-delivery/7-language-and-communication';
const NAA_ID = 'https://aphasia.org/aphasia-id-card-and-other-identification/';
const ASA_ID = 'https://www.stroke.org/en/about-stroke/effects-of-stroke/cognitive-and-communication-effects-of-stroke/aphasia';
const AAA_ID = 'https://aphasia.org.au/get-a-free-printable-aphasia-id-card/';
const APHASIA_INSTITUTE = 'https://www.aphasia.ca/';
const ASHA_APHASIA = 'https://www.asha.org/practice-portal/clinical-topics/aphasia/';

/** Literaturverzeichnis für alle Sprachen, alphabetisch; Kurzzitate im Fließtext verweisen hierauf. */
export const STUDIEN: Literatur[] = [
  { id: 'altamimi2026', kurz: 'R-SPEAK, Al-Tamimi et al. 2026', zitat: 'Al-Tamimi et al. (2026). R-SPEAK, an AI-based smartphone app to enhance communication in people with expressive aphasia: qualitative acceptability and usability study.', quelle: 'J Med Internet Res', kennung: 'DOI', href: DOI('10.2196/93518') },
  { id: 'brown2019', kurz: 'Brown et al. 2019', zitat: 'Brown J. A. et al. (2019). Comprehension of single versus combined modality information by people with aphasia.', quelle: 'Am J Speech Lang Pathol', kennung: 'PubMed', href: PUBMED('30054630') },
  { id: 'gomez2023', kurz: 'Gomez-Hernandez et al. 2023', zitat: 'Gomez-Hernandez M. et al. (2023). Design guidelines of mobile apps for older adults.', kennung: 'DOI', href: DOI('10.2196/43186') },
  { id: 'hux2020', kurz: 'Hux et al. 2020', zitat: 'Hux K. et al. (2020). Effect of text-to-speech rate on reading comprehension by adults with aphasia.', quelle: 'Am J Speech Lang Pathol', kennung: 'PubMed', href: PUBMED('31689376') },
  { id: 'ireadmore2022', kurz: 'iReadMore 2022', zitat: 'iReadMore (2022). Co-designing with people with aphasia.', kennung: 'DOI', href: DOI('10.2196/39855') },
  { id: 'kagan2001', kurz: 'Kagan et al. 2001', zitat: 'Kagan A. et al. (2001). Training volunteers as conversation partners using “Supported Conversation for Adults with Aphasia” (SCA): a controlled trial.', quelle: 'J Speech Lang Hear Res', kennung: 'PubMed', href: PUBMED('11407567') },
  { id: 'knollman2022', kurz: 'Knollman-Porter et al. 2022', zitat: 'Knollman-Porter K. et al. (2022). Reading comprehension and processing time when people with aphasia use text-to-speech technology with personalized supports and features.', quelle: 'Am J Speech Lang Pathol', kennung: 'PubMed', href: PUBMED('34941376') },
  { id: 'light2019', kurz: 'Light et al. 2019', zitat: 'Light J. et al. (2019). Designing effective AAC displays for individuals with developmental or acquired disabilities.', kennung: 'PMC', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6436972/' },
  { id: 'liu2021', kurz: 'Liu et al. 2021', zitat: 'Liu N. et al. (2021). Mobile health applications for older adults: a systematic review of interface and persuasive feature design.', quelle: 'J Am Med Inform Assoc', kennung: 'DOI', href: DOI('10.1093/jamia/ocab151') },
  { id: 'palmer2019', kurz: 'Palmer et al. 2019', zitat: 'Palmer R. et al. (2019). Self-managed, computerised speech and language therapy for patients with chronic aphasia post-stroke compared with usual care or attention control (Big CACTUS): a multicentre, single-blinded, randomised controlled trial.', quelle: 'Lancet Neurol', kennung: 'PubMed', href: PUBMED('31397288') },
  { id: 'rose2011', kurz: 'Rose & Worrall 2011', zitat: 'Rose T. A., Worrall L. (2011). Aphasia friendly written health information: content and design characteristics.', quelle: 'Int J Speech Lang Pathol', kennung: 'PubMed', href: PUBMED('21682542') },
  { id: 'simmons2010', kurz: 'Simmons-Mackie et al. 2010', zitat: 'Simmons-Mackie N. et al. (2010). Communication partner training in aphasia: a systematic review.', quelle: 'Arch Phys Med Rehabil', kennung: 'PubMed', href: PUBMED('21112422') },
  { id: 'simmons2016', kurz: 'Simmons-Mackie et al. 2016', zitat: 'Simmons-Mackie N. et al. (2016). Communication partner training in aphasia: an updated systematic review.', quelle: 'Arch Phys Med Rehabil', kennung: 'PubMed', href: PUBMED('27117383') },
  { id: 'urbano2020', kurz: 'Urbano et al. 2020', zitat: 'Urbano I. C. V. P. et al. (2020). From skeuomorphism to flat design: age-related differences in performance and aesthetic perceptions.', quelle: 'Behav Inf Technol', kennung: 'DOI', href: DOI('10.1080/0144929X.2020.1814867') },
  { id: 'wildenbos2018', kurz: 'Wildenbos et al. 2018', zitat: 'Wildenbos G. A. et al. (2018). Aging barriers influencing mobile health usability for older adults (MOLD-US).', quelle: 'Int J Med Inform', kennung: 'DOI', href: DOI('10.1016/j.ijmedinf.2018.03.012') },
];


export const quelleNachId = (id: string): Literatur | undefined => STUDIEN.find((s) => s.id === id);

export const PRAXIS: Literatur[] = [
  { zitat: 'American Speech-Language-Hearing Association (ASHA). Aphasia: Practice Portal.', kennung: 'asha.org', href: ASHA_APHASIA },
  { zitat: 'American Stroke Association. Aphasia.', kennung: 'stroke.org', href: ASA_ID },
  { zitat: 'Aphasia Institute. Supported Conversation for Adults with Aphasia (SCA).', kennung: 'aphasia.ca', href: APHASIA_INSTITUTE },
  { zitat: 'Apple. Human Interface Guidelines: Accessibility.', kennung: 'developer.apple.com', href: 'https://developer.apple.com/design/human-interface-guidelines/accessibility' },
  { zitat: 'Australian Aphasia Association. Printable aphasia ID card.', kennung: 'aphasia.org.au', href: AAA_ID },
  { zitat: 'Canadian Stroke Best Practice Recommendations. Section 7: Language and communication.', kennung: 'strokebestpractices.ca', href: CANADA },
  { zitat: 'National Aphasia Association. Aphasia ID card and other identification.', kennung: 'aphasia.org', href: NAA_ID },
  { zitat: 'NHS England. NHS App Design System.', kennung: 'nhsapp.service.nhs.uk', href: 'https://design-system.nhsapp.service.nhs.uk/' },
  { zitat: 'W3C. Web Content Accessibility Guidelines (WCAG) 2.2, target level AA.', kennung: 'w3.org', href: 'https://www.w3.org/TR/WCAG22/' },
];

const de: UeberTexte = {
  title: 'Tap for Words: kostenlose Sprechhilfe fürs Handy',
  description: 'Tap for Words, die kostenlose Sprechhilfe bei Aphasie: Bild oder Satz antippen, der Satz wird groß angezeigt und vorgelesen. Ohne Anmeldung, auch offline.',
  ueberschrift: 'Tap for Words',
  unterzeile: 'Sich verständigen, wenn Worte fehlen.',
  einleitung: 'Tippen Sie auf ein Bild. Tap for Words zeigt den passenden Satz und liest ihn vor.',
  oeffnen: 'Tap for Words öffnen',
  neuerTab: '(öffnet in neuem Tab)',
  vertrauen: 'Kostenlos, werbefrei, ohne Anmeldung und Installation.',
  bildAlt: 'Startseite von Tap for Words: oben die persönliche Aphasiekarte, darunter Ja, Nein und Weiß nicht sowie sechs große Kacheln für Hilfe, Toilette, Durst, Schmerzen, Verstehe nicht und Noch einmal',
  moeglichkeiten: [
    'Wünsche und Bedürfnisse ausdrücken',
    'Sätze zeigen und vorlesen lassen',
    'Eigene Sätze und Fotos hinzufügen',
  ],
  abgrenzung: 'Eine Alltagshilfe zur Verständigung. Kein Therapieangebot.',
  hintergrundLink: 'Wissenschaftliche Grundlagen',
  hintergrund: {
    pfad: '/de/background/',
    title: 'Tap for Words: Wissenschaftliche Grundlagen der Gestaltung',
    description: 'Welche Forschung in die Gestaltung von Tap for Words eingeflossen ist: Aphasie-Forschung, unterstützte Kommunikation und Bedienbarkeit digitaler Anwendungen, mit Quellen.',
    ueberschrift: 'Wissenschaftliche Grundlagen',
    einleitung: 'Tap for Words wurde für Menschen mit Aphasie entwickelt. Erkenntnisse aus der Aphasie-Forschung, der unterstützten Kommunikation und der Forschung zur Bedienbarkeit digitaler Anwendungen sind in die Gestaltung eingeflossen.',
    ziel: 'Unser Ziel ist eine zeitgemäße Kommunikationshilfe, die verständlich, einfach bedienbar und persönlich anpassbar ist.',
    prinzipien: [
      { icon: 'ph:squares-four', titel: 'Verständlich auf den ersten Blick', text: ['Große Bilder, kurze Texte und eine übersichtliche Anordnung helfen dabei, passende Aussagen schnell zu finden.', 'Die Oberfläche reduziert die Anzahl gleichzeitiger Entscheidungen.'], belege: ['gomez2023', 'rose2011'] },
      { icon: 'ph:hand-pointing', titel: 'Einfach und vorhersehbar bedienbar', text: ['Große Schaltflächen, vertraute Bedienelemente und eine gleichbleibende Navigation erleichtern die Orientierung.', 'Wichtige Funktionen sind ohne komplexe Gesten erreichbar.'], belege: ['liu2021', 'wildenbos2018'] },
      { icon: 'ph:speaker-high', titel: 'Sehen, hören und zeigen', text: ['Bilder, Texte und Sprachausgabe ergänzen sich.', 'Menschen mit Aphasie können unterschiedliche Wege nutzen, um sich verständlich zu machen.'], belege: ['brown2019', 'knollman2022', 'hux2020'] },
      { icon: 'ph:user-circle', titel: 'Persönlich und selbstbestimmt', text: ['Eigene Sätze, persönliche Fotos und individuelle Einstellungen ermöglichen die Anpassung an den eigenen Alltag.', 'Die Kommunikation steht dabei vor der Verwaltung der Inhalte.'], belege: ['ireadmore2022', 'light2019'] },
      { icon: 'ph:chats-circle', titel: 'Gemeinsam besser kommunizieren', text: ['Die persönliche Aphasiekarte hilft dabei, dem Gegenüber die Sprachbeeinträchtigung und individuelle Kommunikationsbedürfnisse zu erklären.'], belege: ['kagan2001', 'simmons2010', 'simmons2016'], id: 'uh-aphasia-card' },
      { icon: 'ph:device-mobile', titel: 'Zeitgemäß und respektvoll gestaltet', text: ['Eine moderne, erwachsene Benutzeroberfläche verbindet ästhetische Qualität mit guter Lesbarkeit und klar erkennbaren Bedienelementen.', 'Barrierearme Gestaltung und zeitgemäßes Design sind keine Gegensätze.'], belege: ['urbano2020', 'altamimi2026'] },
    ],
    austauschTitel: 'Fachlicher Austausch',
    austausch: ['Tap for Words wurde auf Grundlage wissenschaftlicher Erkenntnisse gestaltet. Die Anwendung selbst wurde noch nicht wissenschaftlich evaluiert.', 'Wir freuen uns über fachliche Rückmeldungen und den Austausch mit Menschen aus Forschung, Logopädie und unterstützter Kommunikation.'],
    kontaktLink: 'Kontakt aufnehmen',
    quellenTitel: 'Wissenschaftliche Quellen und Referenzen',
    quellenStudien: 'Studien',
    quellenPraxis: 'Praxis und Leitlinien',
    stand: 'Stand: Dezember 2026',
  },
};

const fr: UeberTexte = {
  title: 'Tap for Words : aide à la communication gratuite pour l’aphasie',
  description: 'Aide à la communication gratuite pour les personnes avec une aphasie : choisir une image ou une phrase, l’aide affiche la phrase en grand et la lit à voix haute. Sans inscription, sans installation, même hors ligne.',
  ueberschrift: 'Tap for Words',
  unterzeile: 'Se faire comprendre quand les mots manquent.',
  einleitung: 'Touchez une image. L’aide affiche la phrase correspondante et la lit à voix haute.',
  oeffnen: 'Ouvrir Tap for Words',
  neuerTab: '(s’ouvre dans un nouvel onglet)',
  vertrauen: 'Gratuite, sans publicité, sans inscription et sans installation.',
  bildAlt: 'Accueil de Tap for Words : en haut la carte d’aphasie, en dessous Oui, Non et Je ne sais pas puis six grandes cases pour Aide, Toilettes, Soif, Douleur, Pas compris et Répéter',
  moeglichkeiten: [
    'Exprimer vos envies et vos besoins',
    'Montrer des phrases et les faire lire',
    'Ajouter vos phrases et vos photos',
  ],
  abgrenzung: 'Une aide à la communication au quotidien. Pas un outil de thérapie.',
  hintergrundLink: 'Fondements scientifiques',
  hintergrund: {
    pfad: '/fr/background/',
    title: 'Tap for Words : fondements scientifiques de la conception',
    description: 'Les recherches qui ont guidé la conception de Tap for Words : aphasie, communication alternative et améliorée et ergonomie des applications numériques, avec sources.',
    ueberschrift: 'Fondements scientifiques',
    einleitung: 'Tap for Words a été conçu pour les personnes aphasiques. Des connaissances issues de la recherche sur l’aphasie, de la communication alternative et améliorée et de la recherche sur l’ergonomie des applications numériques ont guidé sa conception.',
    ziel: 'Notre objectif : une aide à la communication actuelle, compréhensible, simple à utiliser et personnalisable.',
    prinzipien: [
      { icon: 'ph:squares-four', titel: 'Compréhensible au premier regard', text: ['De grandes images, des textes courts et une disposition claire aident à trouver rapidement la bonne phrase.', 'L’interface limite le nombre de décisions simultanées.'], belege: ['gomez2023', 'rose2011'] },
      { icon: 'ph:hand-pointing', titel: 'Simple et prévisible', text: ['De grands boutons, des commandes familières et une navigation constante facilitent l’orientation.', 'Les fonctions importantes sont accessibles sans gestes complexes.'], belege: ['liu2021', 'wildenbos2018'] },
      { icon: 'ph:speaker-high', titel: 'Voir, entendre et montrer', text: ['Images, textes et lecture vocale se complètent.', 'Les personnes aphasiques peuvent utiliser différents moyens pour se faire comprendre.'], belege: ['brown2019', 'knollman2022', 'hux2020'] },
      { icon: 'ph:user-circle', titel: 'Personnel et autonome', text: ['Phrases personnelles, photos et réglages individuels permettent d’adapter l’application au quotidien.', 'La communication passe avant la gestion des contenus.'], belege: ['ireadmore2022', 'light2019'] },
      { icon: 'ph:chats-circle', titel: 'Mieux communiquer ensemble', text: ['La carte d’aphasie personnelle aide à expliquer à l’interlocuteur le trouble du langage et les besoins de communication individuels.'], belege: ['kagan2001', 'simmons2010', 'simmons2016'], id: 'uh-aphasia-card' },
      { icon: 'ph:device-mobile', titel: 'Actuel et respectueux', text: ['Une interface moderne et adulte allie qualité esthétique, bonne lisibilité et commandes bien reconnaissables.', 'Accessibilité et design actuel ne s’opposent pas.'], belege: ['urbano2020', 'altamimi2026'] },
    ],
    austauschTitel: 'Échange professionnel',
    austausch: ['Tap for Words a été conçu sur la base de connaissances scientifiques. L’application elle-même n’a pas encore fait l’objet d’une évaluation scientifique.', 'Nous accueillons volontiers les retours et les échanges avec des personnes de la recherche, de l’orthophonie et de la communication alternative et améliorée.'],
    kontaktLink: 'Nous contacter',
    quellenTitel: 'Sources et références scientifiques',
    quellenStudien: 'Études',
    quellenPraxis: 'Pratique et recommandations',
    stand: 'État : décembre 2026',
  },
};

const en: UeberTexte = {
  title: 'Tap for Words: free communication aid for aphasia',
  description: 'Free communication aid for people with aphasia: choose a picture or a phrase, and the phrase is shown large and read aloud. No sign-up, no installation, works offline.',
  ueberschrift: 'Tap for Words',
  unterzeile: 'Making yourself understood when words are missing.',
  einleitung: 'Tap a picture. Tap for Words shows the matching phrase and reads it aloud.',
  oeffnen: 'Open Tap for Words',
  neuerTab: '(opens in a new tab)',
  vertrauen: 'Free, no adverts, no sign-up and nothing to install.',
  bildAlt: 'Start page of Tap for Words: My aphasia card at the top, below it Yes, No and Don’t know, then six large tiles for Help, Toilet, Thirst, Pain, Don’t understand and Say again',
  moeglichkeiten: [
    'Express what you want and need',
    'Show phrases and have them read aloud',
    'Add your own phrases and photos',
  ],
  abgrenzung: 'An everyday communication aid. Not a therapy tool.',
  hintergrundLink: 'Scientific background',
  hintergrund: {
    pfad: '/background/',
    title: 'Tap for Words: the scientific background of the design',
    description: 'The research that shaped the design of Tap for Words: aphasia research, augmentative and alternative communication and the usability of digital applications, with sources.',
    ueberschrift: 'Scientific background',
    einleitung: 'Tap for Words was developed for people with aphasia. Findings from aphasia research, augmentative and alternative communication and research on the usability of digital applications have shaped its design.',
    ziel: 'Our aim is a contemporary communication aid that is easy to understand, simple to use and personally adaptable.',
    prinzipien: [
      { icon: 'ph:squares-four', titel: 'Clear at first glance', text: ['Large pictures, short texts and a clear layout help people find the right phrase quickly.', 'The interface reduces the number of decisions at any one time.'], belege: ['gomez2023', 'rose2011'] },
      { icon: 'ph:hand-pointing', titel: 'Simple and predictable', text: ['Large buttons, familiar controls and consistent navigation make orientation easier.', 'Important functions can be reached without complex gestures.'], belege: ['liu2021', 'wildenbos2018'] },
      { icon: 'ph:speaker-high', titel: 'See, hear and show', text: ['Pictures, text and speech output complement each other.', 'People with aphasia can use different ways to make themselves understood.'], belege: ['brown2019', 'knollman2022', 'hux2020'] },
      { icon: 'ph:user-circle', titel: 'Personal and self-determined', text: ['Own phrases, personal photos and individual settings adapt the app to everyday life.', 'Communication comes before managing content.'], belege: ['ireadmore2022', 'light2019'] },
      { icon: 'ph:chats-circle', titel: 'Communicating better together', text: ['The personal aphasia card helps explain the language impairment and individual communication needs to the other person.'], belege: ['kagan2001', 'simmons2010', 'simmons2016'], id: 'uh-aphasia-card' },
      { icon: 'ph:device-mobile', titel: 'Contemporary and respectful', text: ['A modern, adult interface combines aesthetic quality with good readability and clearly recognisable controls.', 'Accessible design and contemporary design are not opposites.'], belege: ['urbano2020', 'altamimi2026'] },
    ],
    austauschTitel: 'Professional exchange',
    austausch: ['Tap for Words was designed on the basis of scientific findings. The app itself has not yet been scientifically evaluated.', 'We welcome professional feedback and exchange with people from research, speech and language therapy and augmentative and alternative communication.'],
    kontaktLink: 'Get in touch',
    quellenTitel: 'Scientific sources and references',
    quellenStudien: 'Studies',
    quellenPraxis: 'Practice and guidelines',
    stand: 'As of December 2026',
  },
};

/** Sprachen mit eigener Landingpage und Hintergrundseite. */
export type UeberSprache = 'de' | 'fr' | 'en';

const TEXTE: Record<UeberSprache, UeberTexte> = { de, fr, en };

export const ueberTexte = (sprache: UeberSprache): UeberTexte => TEXTE[sprache];

const UEBER_SEITE: Record<Sprache, UeberSeiteTexte> = {
  de: {
    title: 'Über Tap for Words: Alltagshilfe bei Aphasie',
    description: 'Funktionsumfang, Alltagssituationen, Datenschutz, Offline-Nutzung und Entstehung von Tap for Words, der kostenlosen Sprechhilfe bei Aphasie.',
    ueberschrift: 'Über Tap for Words',
    einleitung: 'Wenn die Worte fehlen: Tap for Words zeigt fertige Sätze groß an und liest sie vor. Für Gespräche zu Hause, beim Arzt und unterwegs.',
    funktionenTitel: 'Was Tap for Words kann',
    funktionen: [
      { titel: 'Antippen und vorlesen', text: 'Bild antippen: Der passende Satz erscheint groß und wird vorgelesen.' },
      { titel: 'Suchen und schreiben', text: 'Alle Sätze durchsuchen oder eine eigene Nachricht schreiben und vorlesen lassen.' },
      { titel: 'Persönlich anpassen', text: 'Eigene Sätze und Fotos ergänzen. Stimme, Tempo und Darstellung einstellen.' },
      { titel: 'Aphasiekarte', text: 'Zeigt anderen, wie sie Ihnen im Gespräch helfen können. Zum Vorzeigen, Vorlesen, für das Portemonnaie oder den Sperrbildschirm.' },
    ],
    zurAnwendung: 'Tap for Words öffnen',
    zugangTitel: 'Zugang und Datenschutz',
    zugangText: 'Kostenlos, werbefrei, ohne Anmeldung. Läuft im Browser und nach dem ersten Laden auch offline. Ihre Sätze, Fotos und Ihre Karte bleiben auf Ihrem Gerät.',
    stimmeHinweis: 'Vorgelesen wird mit den Stimmen Ihres Geräts; die Standardsätze sind zusätzlich als Aufnahme dabei.',
    zweckTitel: 'Zweck und Grenzen',
    zweckText: 'Eine Alltagshilfe zur Verständigung. Kein Sprachtraining, keine Therapie und keine Diagnostik.',
    entstehungTitel: 'Entstehung',
    entstehungText: 'Tap for Words ist aus dem Projekt Schlaganfall Navigator und persönlicher Erfahrung mit einem Schlaganfall entstanden.',
    navigatorPfad: 'https://schlaganfall-navigator.de/',
    forschungLink: 'Forschung & Gestaltung',
  },
  en: {
    title: 'About Tap for Words: communication aid for aphasia',
    description: 'Features, everyday situations, privacy, offline use and background of Tap for Words, the free communication aid for aphasia.',
    ueberschrift: 'About Tap for Words',
    einleitung: 'When words are hard to find, Tap for Words shows ready-made phrases in large print and reads them aloud. For conversations at home, at the doctor’s and out and about.',
    funktionenTitel: 'What Tap for Words can do',
    funktionen: [
      { titel: 'Tap and speak', text: 'Tap a picture: the matching phrase appears large and is read aloud.' },
      { titel: 'Search and write', text: 'Search all phrases or write your own message and have it read aloud.' },
      { titel: 'Make it personal', text: 'Add your own phrases and photos. Adjust voice, speed and display.' },
      { titel: 'Aphasia card', text: 'Shows others how they can help you in conversation. To show, read aloud, carry in your wallet or use as a lock screen.' },
    ],
    zurAnwendung: 'Open Tap for Words',
    zugangTitel: 'Access and privacy',
    zugangText: 'Free, ad-free, no sign-up. Runs in the browser and, after the first load, offline too. Your phrases, photos and card stay on your device.',
    stimmeHinweis: 'Phrases are read aloud with your device’s voices; the standard phrases also come as recordings.',
    zweckTitel: 'Purpose and limits',
    zweckText: 'An everyday communication aid. Not language training, therapy or diagnostics.',
    entstehungTitel: 'Origin',
    entstehungText: 'Tap for Words grew out of the Schlaganfall Navigator project and personal experience of stroke.',
    navigatorPfad: 'https://schlaganfall-navigator.de/en/',
    forschungLink: 'Research & design',
  },
  fr: {
    title: 'À propos de Tap for Words : aide à la communication pour l’aphasie',
    description: 'Fonctions, situations du quotidien, confidentialité, usage hors ligne et genèse de Tap for Words, l’aide à la communication pour l’aphasie.',
    ueberschrift: 'À propos de Tap for Words',
    einleitung: 'Quand les mots manquent, Tap for Words affiche des phrases toutes prêtes en grand et les lit à voix haute. Pour échanger à la maison, chez le médecin et en déplacement.',
    funktionenTitel: 'Ce que permet Tap for Words',
    funktionen: [
      { titel: 'Toucher et écouter', text: 'Touchez une image : la phrase correspondante s’affiche en grand et est lue à voix haute.' },
      { titel: 'Chercher et écrire', text: 'Cherchez parmi toutes les phrases ou écrivez votre propre message et faites-le lire.' },
      { titel: 'Personnaliser', text: 'Ajoutez vos phrases et photos. Réglez la voix, le débit et l’affichage.' },
      { titel: 'Carte d’aphasie', text: 'Montre aux autres comment vous aider dans l’échange. À montrer, faire lire, garder dans le portefeuille ou sur l’écran verrouillé.' },
    ],
    zurAnwendung: 'Ouvrir Tap for Words',
    zugangTitel: 'Accès et confidentialité',
    zugangText: 'Gratuit, sans publicité, sans inscription. Fonctionne dans le navigateur et, après le premier chargement, hors ligne. Vos phrases, photos et votre carte restent sur votre appareil.',
    stimmeHinweis: 'La lecture utilise les voix de votre appareil ; les phrases standard sont aussi fournies en enregistrement.',
    zweckTitel: 'Objectif et limites',
    zweckText: 'Une aide à la communication au quotidien. Ni entraînement linguistique, ni thérapie, ni diagnostic.',
    entstehungTitel: 'Genèse',
    entstehungText: 'Tap for Words est né du projet Schlaganfall Navigator et d’une expérience personnelle d’AVC.',
    navigatorPfad: 'https://schlaganfall-navigator.de/fr/',
    forschungLink: 'Recherche et conception',
  },
  it: {
    title: 'Informazioni su Tap for Words: aiuto per l’afasia',
    description: 'Funzioni, situazioni quotidiane, privacy, uso offline e origine di Tap for Words, l’aiuto alla comunicazione per l’afasia.',
    ueberschrift: 'Informazioni su Tap for Words',
    einleitung: 'Quando mancano le parole, Tap for Words mostra frasi pronte in grande e le legge ad alta voce. Per conversare a casa, dal medico e fuori.',
    funktionenTitel: 'Cosa offre Tap for Words',
    funktionen: [
      { titel: 'Mostrare e leggere frasi', text: 'Scegliere con le immagini frasi pronte per le situazioni quotidiane e mostrarle in grande.' },
      { titel: 'Dire di più', text: 'Esprimere i propri pensieri con inizi di frase, testo libero o tasti grandi ABC e 123.' },
      { titel: 'Contenuti personali', text: 'Aggiungere frasi e foto personali. Regolare voce, velocità e visualizzazione.' },
      { titel: 'Scheda afasia', text: 'Mostrare una scheda afasia personale con le proprie preferenze di comunicazione, farla leggere ad alta voce, stamparla o salvarla per la schermata di blocco.' },
    ],
    zurAnwendung: 'Apri Tap for Words',
    zugangTitel: 'Accesso e privacy',
    zugangText: 'Gratis, senza pubblicità, senza registrazione nel browser; utilizzabile offline dopo il primo caricamento. Frasi, foto e dati della scheda restano sul dispositivo.',
    stimmeHinweis: 'La lettura vocale dipende dalle voci disponibili sul dispositivo; per le frasi standard sono incluse registrazioni audio.',
    zweckTitel: 'Scopo e limiti',
    zweckText: 'Un aiuto alla comunicazione quotidiana. Non è terapia, allenamento linguistico né diagnostica.',
    entstehungTitel: 'Origine',
    entstehungText: 'Tap for Words è nato dal progetto Schlaganfall Navigator e da un’esperienza personale di ictus.',
    navigatorPfad: 'https://schlaganfall-navigator.de/en/',
    forschungLink: 'Ricerca e design',
  },
  sv: {
    title: 'Om Tap for Words: samtalsstöd vid afasi',
    description: 'Funktioner, vardagssituationer, integritet, offlineanvändning och bakgrund till Tap for Words, det kostnadsfria samtalsstödet vid afasi.',
    ueberschrift: 'Om Tap for Words',
    einleitung: 'När orden saknas visar Tap for Words färdiga meningar stort och läser upp dem. För samtal hemma, hos läkaren och på språng.',
    funktionenTitel: 'Vad Tap for Words kan',
    funktionen: [
      { titel: 'Visa och läsa upp meningar', text: 'Välj färdiga meningar med bilder för vardagssituationer och visa dem stort.' },
      { titel: 'Säg mer', text: 'Uttryck egna tankar med meningsbörjan, fri text eller stora ABC- och 123-knappar.' },
      { titel: 'Eget innehåll', text: 'Lägg till egna meningar och foton. Anpassa röst, tempo och visning.' },
      { titel: 'Afasikort', text: 'Visa ett personligt afasikort med dina kommunikationsönskemål, få det uppläst, skriv ut det eller spara det för låsskärmen.' },
    ],
    zurAnwendung: 'Öppna Tap for Words',
    zugangTitel: 'Tillgång och integritet',
    zugangText: 'Gratis, utan reklam, utan konto direkt i webbläsaren; fungerar offline efter första laddningen. Egna meningar, foton och kortuppgifter sparas lokalt på enheten.',
    stimmeHinweis: 'Uppläsningen beror på tillgängliga röster på enheten; inspelningar ingår för standardmeningar.',
    zweckTitel: 'Syfte och gränser',
    zweckText: 'Ett vardagsstöd för kommunikation. Inte språkträning, terapi eller diagnostik.',
    entstehungTitel: 'Bakgrund',
    entstehungText: 'Tap for Words har vuxit fram ur projektet Schlaganfall Navigator och egen erfarenhet av stroke.',
    navigatorPfad: 'https://schlaganfall-navigator.de/en/',
    forschungLink: 'Forskning och design',
  },
  es: {
    title: 'Acerca de Tap for Words: ayuda para hablar en afasia',
    description: 'Funciones, situaciones cotidianas, privacidad, uso sin conexión y origen de Tap for Words, la ayuda para hablar en afasia.',
    ueberschrift: 'Acerca de Tap for Words',
    einleitung: 'Cuando faltan las palabras, Tap for Words muestra frases preparadas en tamaño grande y las lee en voz alta. Para conversar en casa, en el médico y fuera.',
    funktionenTitel: 'Qué puede hacer Tap for Words',
    funktionen: [
      { titel: 'Mostrar y escuchar frases', text: 'Elegir frases con imágenes para situaciones diarias y mostrarlas en tamaño grande.' },
      { titel: 'Decir más', text: 'Expresar ideas propias mediante inicios de frase, texto libre o teclas grandes ABC y 123.' },
      { titel: 'Contenidos propios', text: 'Añadir frases y fotos propias. Ajustar voz, velocidad y tamaño de pantalla.' },
      { titel: 'Tarjeta de afasia', text: 'Mostrar una tarjeta de afasia personal con sus preferencias de comunicación, escucharla en voz alta, imprimirla o guardarla para la pantalla de bloqueo.' },
    ],
    zurAnwendung: 'Abrir Tap for Words',
    zugangTitel: 'Acceso y privacidad',
    zugangText: 'Gratuita, sin anuncios ni registro directamente en el navegador; funciona sin conexión tras la primera carga. Las frases, fotos y datos de la tarjeta permanecen en el dispositivo.',
    stimmeHinweis: 'La lectura en voz alta depende de las voces disponibles en el dispositivo.',
    zweckTitel: 'Finalidad y límites',
    zweckText: 'Una ayuda de comunicación para el día a día. No es entrenamiento lingüístico, terapia ni diagnóstico.',
    entstehungTitel: 'Origen y estado',
    entstehungText: 'Tap for Words surgió del proyecto Schlaganfall Navigator y de la experiencia personal con un ictus. Esta versión en español es nueva; agradecemos sugerencias de mejora lingüística o clínica.',
    navigatorPfad: 'https://schlaganfall-navigator.de/en/',
    forschungLink: 'Investigación y diseño',
  },
  pt: {
    title: 'Sobre o Tap for Words: ajuda para falar na afasia',
    description: 'Funções, situações do dia a dia, privacidade, uso offline e origem do Tap for Words, a ajuda para falar na afasia.',
    ueberschrift: 'Sobre o Tap for Words',
    einleitung: 'Quando faltam as palavras, o Tap for Words mostra frases prontas em tamanho grande e as lê em voz alta. Para conversar em casa, no médico e fora.',
    funktionenTitel: 'O que o Tap for Words faz',
    funktionen: [
      { titel: 'Mostrar e ouvir frases', text: 'Escolher frases prontas com imagens para situações cotidianas e exibi-las em tamanho grande.' },
      { titel: 'Dizer mais', text: 'Expressar ideias próprias com inícios de frase, texto livre ou teclas grandes ABC e 123.' },
      { titel: 'Conteúdo próprio', text: 'Adicionar frases e fotos próprias. Ajustar voz, velocidade e visualização.' },
      { titel: 'Cartão de afasia', text: 'Mostrar um cartão de afasia pessoal com suas preferências de comunicação, ouvir em voz alta, imprimir ou salvar para a tela de bloqueio.' },
    ],
    zurAnwendung: 'Abrir Tap for Words',
    zugangTitel: 'Acesso e privacidade',
    zugangText: 'Gratuita, sem anúncios e sem cadastro diretamente no navegador; funciona offline após o primeiro carregamento. Frases, fotos e dados do cartão permanecem no dispositivo.',
    stimmeHinweis: 'A leitura em voz alta depende das vozes disponíveis no dispositivo.',
    zweckTitel: 'Finalidade e limites',
    zweckText: 'Uma ajuda de comunicação para o cotidiano. Não é treinamento de fala, terapia nem diagnóstico.',
    entstehungTitel: 'Origem e estado da tradução',
    entstehungText: 'O Tap for Words nasceu do projeto Schlaganfall Navigator e da experiência pessoal com um AVC. Esta versão em português é nova e adota o português do Brasil (pt-BR) como base; sugestões de revisão linguística (inclusive pt-PT) são bem-vindas.',
    navigatorPfad: 'https://schlaganfall-navigator.de/en/',
    forschungLink: 'Pesquisa e design',
  },
  nl: {
    title: 'Over Tap for Words: praathulp bij afasie',
    description: 'Functies, alledaagse situaties, privacy, offline gebruik en achtergrond van Tap for Words, de gratis praathulp bij afasie.',
    ueberschrift: 'Over Tap for Words',
    einleitung: 'Als woorden ontbreken, toont Tap for Words kant-en-klare zinnen groot en leest ze voor. Voor gesprekken thuis, bij de dokter en onderweg.',
    funktionenTitel: 'Wat Tap for Words kan',
    funktionen: [
      { titel: 'Zinnen tonen en voorlezen', text: 'Kies kant-en-klare zinnen met afbeeldingen voor alledaagse situaties en toon ze groot.' },
      { titel: 'Meer zeggen', text: 'Breng eigen gedachten over via zinsbegin, vrije tekst of grote ABC- en 123-toetsen.' },
      { titel: 'Eigen inhoud', text: 'Voeg eigen zinnen en foto’s toe. Pas stem, tempo en weergave aan.' },
      { titel: 'Afasiekaart', text: 'Een persoonlijke afasiekaart met uw communicatievoorkeuren tonen, laten voorlezen, printen of opslaan voor het toegangsscherm.' },
    ],
    zurAnwendung: 'Tap for Words openen',
    zugangTitel: 'Toegang en privacy',
    zugangText: 'Gratis, zonder reclame en zonder registratie direct in de browser; offline bruikbaar na het eerste laden. Eigen zinnen, foto’s en kaartgegevens blijven lokaal op het apparaat.',
    stimmeHinweis: 'Het voorlezen hangt af van de beschikbare stemmen op het apparaat.',
    zweckTitel: 'Doel en grenzen',
    zweckText: 'Een hulpmiddel voor alledaagse communicatie. Geen taaltraining, therapie of diagnostiek.',
    entstehungTitel: 'Achtergrond en status',
    entstehungText: 'Tap for Words is ontstaan uit het project Schlaganfall Navigator en persoonlijke ervaring met een beroerte. Deze Nederlandse versie is nieuw; opmerkingen ter verbetering zijn welkom.',
    navigatorPfad: 'https://schlaganfall-navigator.de/en/',
    forschungLink: 'Onderzoek en ontwerp',
  },
  pl: {
    title: 'O Tap for Words: pomoc w mówieniu przy afazji',
    description: 'Funkcje, codzienne sytuacje, prywatność, działanie offline i historia Tap for Words, pomocy w mówieniu przy afazji.',
    ueberschrift: 'O Tap for Words',
    einleitung: 'Gdy brakuje słów, Tap for Words pokazuje gotowe zdania w dużym rozmiarze i odczytuje je na głos. Do rozmów w domu, u lekarza i poza domem.',
    funktionenTitel: 'Co potrafi Tap for Words',
    funktionen: [
      { titel: 'Pokazywanie i odczytywanie zdań', text: 'Wybieranie gotowych zdań z obrazkami do codziennych sytuacji i wyświetlanie ich w dużym rozmiarze.' },
      { titel: 'Więcej słów', text: 'Wyrażanie własnych myśli za pomocą początków zdań, tekstu lub dużych przycisków ABC i 123.' },
      { titel: 'Własne treści', text: 'Dodawanie własnych zdań i zdjęć. Regulacja głosu, tempa oraz wyglądu.' },
      { titel: 'Karta afazji', text: 'Pokazać osobistą kartę afazji z własnymi preferencjami komunikacji, odczytać ją na głos, wydrukować lub zapisać na ekran blokady.' },
    ],
    zurAnwendung: 'Otwórz Tap for Words',
    zugangTitel: 'Dostęp i prywatność',
    zugangText: 'Bezpłatnie, bez reklam i bez rejestracji w przeglądarce; działa offline po pierwszym wczytaniu. Własne zdania, zdjęcia i dane karty pozostają lokalnie na urządzeniu.',
    stimmeHinweis: 'Odczytywanie na głos zależy od dostępnych głosów na urządzeniu.',
    zweckTitel: 'Przeznaczenie i granice',
    zweckText: 'Codzienne wsparcie w komunikacji. Nie jest to trening mowy, terapia ani diagnostyka.',
    entstehungTitel: 'Pochodzenie i status',
    entstehungText: 'Tap for Words wyrosło z projektu Schlaganfall Navigator i osobistych doświadczeń po udarze. Ta polska wersja językowa jest nowa; uwagi dotyczące języka i treści są mile widziane.',
    navigatorPfad: 'https://schlaganfall-navigator.de/en/',
    forschungLink: 'Badania i projekt',
  },
};

export const ueberWeltTexte = (sprache: Sprache): UeberSeiteTexte => UEBER_SEITE[sprache];

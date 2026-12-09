/**
 * Landingpage und Hintergrundseite der Sprechhilfe. Seit 07.12.2026 beantwortet die Landingpage nur drei Fragen
 * (Was ist sie, wie hilft sie, wie öffne ich sie, Marc); Begründung, Grenzen, Datenschutz und Quellen stehen auf
 * genau einer Hintergrundseite je Sprache. Italienisch und Schwedisch gibt es nur im Werkzeug, ohne Website-Seiten. Mitwirkende werden erst mit Namen genannt, wenn sie zugestimmt haben.
 */
import type { Sprache } from './sprechhilfe-basen';

interface Quelle { text: string; href: string }

export interface HintergrundTexte {
  pfad: string;
  title: string;
  description: string;
  ueberschrift: string;
  uebersicht: string;
  tabHinweis: string;
  warumTitel: string;
  warum: string;
  grundlagenTitel: string;
  grundlagenHinweis: string;
  grundlagen: { titel: string; text: string }[];
  grenzenTitel: string;
  grenzen: string[];
  datenschutzTitel: string;
  datenschutz: string[];
  datenschutzLink: string;
  werTitel: string;
  wer: string;
  kontakt: string;
  kontaktLink: string;
  quellenTitel: string;
  quellen: Quelle[];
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
const CANADA = 'https://www.strokebestpractices.ca/recommendations/stroke-rehabilitation-delivery/7-language-and-communication';
const APHASIA_INT = 'https://www.aphasia-international.com';

const de: UeberTexte = {
  title: 'Sprechhilfe bei Aphasie: kostenlose Kommunikationshilfe fürs Handy',
  description: 'Kostenlose Sprechhilfe für Menschen mit Aphasie: Bild oder Satz antippen, die Sprechhilfe zeigt den Satz groß an und liest ihn vor. Ohne Anmeldung, ohne Installation, auch ohne Netz.',
  ueberschrift: 'Sprech\u00adhilfe bei Aphasie',
  unterzeile: 'Sich verständigen, wenn Worte fehlen.',
  einleitung: 'Tippen Sie auf ein Bild. Die Sprechhilfe zeigt den passenden Satz und liest ihn vor.',
  oeffnen: 'Sprechhilfe öffnen',
  neuerTab: '(öffnet in neuem Tab)',
  vertrauen: 'Kostenlos, werbefrei, ohne Anmeldung und Installation.',
  bildAlt: 'Startseite der Sprechhilfe: oben Ja, Nein und Weiß nicht, darunter große Bilder für Hilfe, Toilette, Durst, Schmerzen, Verstehe nicht und Gespräch',
  moeglichkeiten: [
    'Wünsche und Bedürfnisse ausdrücken',
    'Sätze zeigen und vorlesen lassen',
    'Eigene Sätze und Fotos hinzufügen',
  ],
  abgrenzung: 'Die Sprechhilfe ersetzt keine Sprachtherapie.',
  hintergrundLink: 'Hintergrund, Datenschutz und Quellen',
  hintergrund: {
    pfad: '/sprechhilfe-hintergrund/',
    title: 'Sprechhilfe bei Aphasie: Hintergrund, Datenschutz und Quellen',
    description: 'Worauf die Sprechhilfe für Menschen mit Aphasie beruht, wo ihre Grenzen liegen, wie sie mit Daten umgeht und wer sie baut. Mit wissenschaftlichen Quellen.',
    ueberschrift: 'Hinter\u00adgrund zur Sprech\u00adhilfe',
    uebersicht: 'Zur Übersicht der Sprechhilfe',
    tabHinweis: 'Die Sprechhilfe bleibt im bisherigen Tab geöffnet.',
    warumTitel: 'Warum es die Sprechhilfe gibt',
    warum: 'Wenn nach einem Schlaganfall die Worte fehlen, kann es schwer sein, im Gespräch zu sagen, was man gerade braucht. Dafür haben wir die Sprechhilfe entwickelt. Mit einem Tipp auf ein Bild lässt sich ein fertiger Satz zeigen und vorlesen.',
    grundlagenTitel: 'Worauf sie beruht',
    grundlagenHinweis: 'Die Quellen stützen einzelne Gestaltungsentscheidungen. Die Wirkung der Sprechhilfe selbst ist damit noch nicht belegt.',
    grundlagen: [
      { titel: 'Verständigung vor Übung.', text: 'Übungssoftware verbessert geübte Wörter, aber in einer großen Studie nicht das Gespräch (Big CACTUS 2019). Deshalb setzt die Sprechhilfe dort an, wo das Gespräch stattfindet.' },
      { titel: 'Das Gegenüber ist Teil der Lösung.', text: 'Am besten belegt ist, dass geschulte Gesprächspartner die Verständigung verbessern. Deshalb gibt es den Aphasie-Ausweis mit Bitten an das Gegenüber.' },
      { titel: 'Text und Stimme zusammen.', text: 'Text mit gleichzeitiger Sprachausgabe wird meist bevorzugt. Das Tempo lässt sich einstellen.' },
      { titel: 'Wenige Entscheidungen.', text: 'Kein Satzbau aus Einzelsymbolen, keine tiefen Menüs. Ein Tipp zeigt und spricht einen fertigen Satz.' },
    ],
    grenzenTitel: 'Grenzen der Sprechhilfe',
    grenzen: [
      'Sie ersetzt keine Logopädie und kein professionelles Kommunikationsgerät bei sehr schwerer Aphasie.',
      'Ein „Ja“ in der Sprechhilfe ist keine belastbare Zustimmung, etwa zu medizinischen Entscheidungen.',
    ],
    datenschutzTitel: 'Datenschutz',
    datenschutz: [
      'Eigene Sätze, Fotos und Einstellungen liegen nur im Browser des Handys. Kein Server speichert sie.',
      'Die Sprachausgabe läuft auf Ihrem Gerät. Für vorgegebene Sätze gibt es auch mitgelieferte Tondateien.',
      'Ein geteilter Link enthält die ausgewählten Sätze im Link selbst. Fotos werden nie geteilt.',
      'Gezählt wird ohne Cookies, welche Bereiche genutzt werden, nie ein Satz oder ein Foto.',
    ],
    datenschutzLink: 'Datenschutzerklärung',
    werTitel: 'Wer dahintersteht',
    wer: 'Tap for Words ist ein eigenständiges Werkzeug, ursprünglich initiiert vom Schlaganfall Navigator.',
    kontakt: 'Rückmeldungen, Satzvorschläge und Fragen gern über das',
    kontaktLink: 'Kontaktformular',
    quellenTitel: 'Quellen',
    quellen: [
      { text: 'Simmons-Mackie N. u. a. 2010, PMID 21112422 und 2016, PMID 27117383 (Training der Gesprächspartner)', href: PUBMED('21112422') },
      { text: 'Kagan A. u. a. 2001, PMID 11407567 (Supported Conversation)', href: PUBMED('11407567') },
      { text: 'Canadian Stroke Best Practices, Abschnitt 7: Sprache und Kommunikation', href: CANADA },
      { text: 'Palmer R. u. a. 2019 (Big CACTUS), PMID 31397288 (Übungssoftware: Wortfindung besser, Gespräch nicht)', href: PUBMED('31397288') },
      { text: 'Brown J. A. u. a. 2019, PMID 30054630 (Text mit Sprachausgabe)', href: PUBMED('30054630') },
      { text: 'Knollman-Porter K. u. a. 2022, PMID 34941376 (Text mit Sprachausgabe)', href: PUBMED('34941376') },
      { text: 'Hux K. u. a. 2020, PMID 31689376 (Sprechtempo)', href: PUBMED('31689376') },
      { text: 'Rose T., Worrall L. 2011, PMID 21682542 (aphasiegerechte Information)', href: PUBMED('21682542') },
      { text: 'Aphasia International: „I lose words, not my intelligence“', href: APHASIA_INT },
    ],
    stand: 'Stand: Dezember 2026',
  },
};

const fr: UeberTexte = {
  title: 'Aide à la communication pour l’aphasie : gratuite, sur le téléphone',
  description: 'Aide à la communication gratuite pour les personnes avec une aphasie : choisir une image ou une phrase, l’aide affiche la phrase en grand et la lit à voix haute. Sans inscription, sans installation, même hors ligne.',
  ueberschrift: 'Aide à la communication pour l’aphasie',
  unterzeile: 'Se faire comprendre quand les mots manquent.',
  einleitung: 'Touchez une image. L’aide affiche la phrase correspondante et la lit à voix haute.',
  oeffnen: 'Ouvrir l’aide à la communication',
  neuerTab: '(s’ouvre dans un nouvel onglet)',
  vertrauen: 'Gratuite, sans publicité, sans inscription et sans installation.',
  bildAlt: 'Accueil de l’aide : en haut Oui, Non et Je ne sais pas, en dessous de grandes images pour Aide, Toilettes, Soif, Douleur, Pas compris et Dialogue',
  moeglichkeiten: [
    'Exprimer vos envies et vos besoins',
    'Montrer des phrases et les faire lire',
    'Ajouter vos phrases et vos photos',
  ],
  abgrenzung: 'L’aide à la communication ne remplace pas la logopédie.',
  hintergrundLink: 'Contexte, protection des données et sources',
  hintergrund: {
    pfad: '/fr/aide-a-la-communication-contexte/',
    title: 'Aide à la communication pour l’aphasie : contexte, données et sources',
    description: 'Sur quoi repose l’aide à la communication pour les personnes avec une aphasie, ses limites, la protection des données et qui la construit. Avec les sources scientifiques.',
    ueberschrift: 'Contexte de l’aide à la communication',
    uebersicht: 'Voir la présentation de l’aide',
    tabHinweis: 'L’aide reste ouverte dans l’onglet précédent.',
    warumTitel: 'Pourquoi cette aide existe',
    warum: 'Quand les mots manquent après un AVC, il peut être difficile de dire ce dont on a besoin. C’est pour cela que nous avons créé cette aide. Touchez une image pour afficher une phrase et la faire lire à voix haute.',
    grundlagenTitel: 'Sur quoi elle repose',
    grundlagenHinweis: 'Les sources éclairent certains choix de conception. Elles ne démontrent pas l’efficacité de l’aide elle-même.',
    grundlagen: [
      { titel: 'Se comprendre avant de s’exercer.', text: 'Les logiciels d’exercices améliorent les mots entraînés, mais pas la conversation dans une grande étude (Big CACTUS 2019). L’aide intervient donc là où la conversation a lieu.' },
      { titel: 'L’interlocuteur fait partie de la solution.', text: 'Le mieux démontré est que des interlocuteurs formés améliorent la communication. D’où la carte d’aphasie avec des demandes à l’interlocuteur.' },
      { titel: 'Texte et voix ensemble.', text: 'Le texte accompagné d’une lecture à voix haute est le plus souvent préféré. La vitesse est réglable.' },
      { titel: 'Peu de décisions.', text: 'Pas de phrases à construire symbole par symbole, pas de menus profonds. Un toucher affiche et lit une phrase prête.' },
    ],
    grenzenTitel: 'Les limites de l’aide',
    grenzen: [
      'Elle ne remplace ni la logopédie ni un appareil de communication professionnel en cas d’aphasie très sévère.',
      'Un « Oui » dans l’aide n’est pas un consentement fiable, par exemple pour une décision médicale.',
    ],
    datenschutzTitel: 'Protection des données',
    datenschutz: [
      'Les phrases, photos et réglages personnels restent dans le navigateur du téléphone. Aucun serveur ne les enregistre.',
      'La lecture se fait sur votre appareil. Des fichiers audio sont aussi fournis pour les phrases prêtes à l’emploi.',
      'Un lien partagé contient les phrases choisies dans le lien lui-même. Les photos ne sont jamais partagées.',
      'Sans cookies, nous comptons les parties utilisées, jamais une phrase ou une photo.',
    ],
    datenschutzLink: 'Déclaration de protection des données (en allemand)',
    werTitel: 'Qui est derrière',
    wer: 'Tap for Words est un outil indépendant, initié à l’origine par Schlaganfall Navigator.',
    kontakt: 'Retours, propositions de phrases et questions via le',
    kontaktLink: 'formulaire de contact (en allemand)',
    quellenTitel: 'Sources',
    quellen: [
      { text: 'Simmons-Mackie N. et al. 2010, PMID 21112422 et 2016, PMID 27117383 (formation des interlocuteurs)', href: PUBMED('21112422') },
      { text: 'Kagan A. et al. 2001, PMID 11407567 (Supported Conversation)', href: PUBMED('11407567') },
      { text: 'Canadian Stroke Best Practices, section 7 : langage et communication', href: CANADA },
      { text: 'Palmer R. et al. 2019 (Big CACTUS), PMID 31397288 (logiciel d’exercices : meilleure dénomination, pas de meilleure conversation)', href: PUBMED('31397288') },
      { text: 'Brown J. A. et al. 2019, PMID 30054630 (texte avec lecture à voix haute)', href: PUBMED('30054630') },
      { text: 'Knollman-Porter K. et al. 2022, PMID 34941376 (texte avec lecture à voix haute)', href: PUBMED('34941376') },
      { text: 'Hux K. et al. 2020, PMID 31689376 (vitesse de lecture)', href: PUBMED('31689376') },
      { text: 'Rose T., Worrall L. 2011, PMID 21682542 (information adaptée à l’aphasie)', href: PUBMED('21682542') },
      { text: 'Aphasia International : « I lose words, not my intelligence »', href: APHASIA_INT },
    ],
    stand: 'État : décembre 2026',
  },
};

const en: UeberTexte = {
  title: 'Communication aid for aphasia: free, on your own phone',
  description: 'Free communication aid for people with aphasia: choose a picture or a phrase, and the phrase is shown large and read aloud. No sign-up, no installation, works offline.',
  ueberschrift: 'Communication aid for aphasia',
  unterzeile: 'Making yourself understood when words are missing.',
  einleitung: 'Tap a picture. The communication aid shows the matching phrase and reads it aloud.',
  oeffnen: 'Open the communication aid',
  neuerTab: '(opens in a new tab)',
  vertrauen: 'Free, no adverts, no sign-up and nothing to install.',
  bildAlt: 'Start page of the communication aid: Yes, No and Don’t know at the top, below them large pictures for Help, Toilet, Thirst, Pain, Don’t get it and Talk',
  moeglichkeiten: [
    'Express what you want and need',
    'Show phrases and have them read aloud',
    'Add your own phrases and photos',
  ],
  abgrenzung: 'The communication aid does not replace speech and language therapy.',
  hintergrundLink: 'Background, privacy and sources',
  hintergrund: {
    pfad: '/en/communication-aid-background/',
    title: 'Communication aid for aphasia: background, privacy and sources',
    description: 'What the communication aid for people with aphasia is based on, where its limits are, how it handles data and who builds it. With research sources.',
    ueberschrift: 'Background to the communication aid',
    uebersicht: 'View the communication aid overview',
    tabHinweis: 'The communication aid stays open in the previous tab.',
    warumTitel: 'Why we built the communication aid',
    warum: 'When words are hard to find after a stroke, it can be difficult to say what you need in a conversation. That is why we built the communication aid. Tap a picture to show a ready-made phrase and have it read aloud.',
    grundlagenTitel: 'What it is based on',
    grundlagenHinweis: 'The sources support individual design choices. They do not establish how effective the communication aid itself is.',
    grundlagen: [
      { titel: 'Communication before practice.', text: 'Practice software improves the words that were practised, but in a large trial it did not improve conversation (Big CACTUS 2019). So the communication aid helps where the conversation takes place.' },
      { titel: 'The other person is part of the answer.', text: 'The best evidence is that trained conversation partners improve communication. That is why there is an aphasia card with requests for the other person.' },
      { titel: 'Text and voice together.', text: 'Text with speech at the same time is usually preferred. The speaking speed can be changed.' },
      { titel: 'Few decisions.', text: 'No building sentences from single symbols, no deep menus. One tap shows and speaks a ready-made phrase.' },
    ],
    grenzenTitel: 'Limits of the communication aid',
    grenzen: [
      'It does not replace speech and language therapy, or a professional communication device for very severe aphasia.',
      'A ‘Yes’ in the communication aid is not reliable consent, for example to medical decisions.',
    ],
    datenschutzTitel: 'Privacy',
    datenschutz: [
      'Your own phrases, photos and settings are kept only in the browser on the phone. No server stores them.',
      'Speech plays on your device. The aid also provides audio files for ready-made phrases.',
      'A shared link carries the chosen phrases in the link itself. Photos are never shared.',
      'Without cookies we count which sections are used, never a phrase or a photo.',
    ],
    datenschutzLink: 'Privacy policy (in German)',
    werTitel: 'Who is behind it',
    wer: 'Tap for Words is an independent tool, originally initiated by Schlaganfall Navigator.',
    kontakt: 'Feedback, phrase suggestions and questions via the',
    kontaktLink: 'contact form (in German)',
    quellenTitel: 'Sources',
    quellen: [
      { text: 'Simmons-Mackie N. et al. 2010, PMID 21112422, and 2016, PMID 27117383 (training conversation partners)', href: PUBMED('21112422') },
      { text: 'Kagan A. et al. 2001, PMID 11407567 (Supported Conversation)', href: PUBMED('11407567') },
      { text: 'Canadian Stroke Best Practices, section 7: language and communication', href: CANADA },
      { text: 'Palmer R. et al. 2019 (Big CACTUS), PMID 31397288 (practice software: better word finding, not better conversation)', href: PUBMED('31397288') },
      { text: 'Brown J. A. et al. 2019, PMID 30054630 (text with speech output)', href: PUBMED('30054630') },
      { text: 'Knollman-Porter K. et al. 2022, PMID 34941376 (text with speech output)', href: PUBMED('34941376') },
      { text: 'Hux K. et al. 2020, PMID 31689376 (speaking speed)', href: PUBMED('31689376') },
      { text: 'Rose T., Worrall L. 2011, PMID 21682542 (aphasia-friendly information)', href: PUBMED('21682542') },
      { text: 'Aphasia International: ‘I lose words, not my intelligence’', href: APHASIA_INT },
    ],
    stand: 'Last updated: December 2026',
  },
};

/** Sprachen mit eigener Landingpage und Hintergrundseite. */
export type UeberSprache = Exclude<Sprache, 'it' | 'sv'>;

const TEXTE: Record<UeberSprache, UeberTexte> = { de, fr, en };

export const ueberTexte = (sprache: UeberSprache): UeberTexte => TEXTE[sprache];

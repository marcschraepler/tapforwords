/**
 * Landingpage und konsolidierte Hintergrund-/Fachseite der Sprechhilfe (DE, FR, EN).
 * Italienisch und Schwedisch gibt es nur im Werkzeug, ohne eigene Website-Seiten.
 * Mitwirkende werden erst mit Namen genannt, wenn sie zugestimmt haben.
 */
import type { Sprache } from './sprechhilfe-basen';

interface Quelle { text: string; href: string }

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

interface Grundsatz {
  titel: string;
  text: string;
  folge?: {
    id: string;
    teile: { text?: string; link?: Quelle }[];
    zweiterAbsatz: string;
  };
}

export interface HintergrundTexte {
  pfad: string;
  title: string;
  description: string;
  ueberschrift: string;
  einleitung: string;
  aufDieserSeite: string;
  uebersicht: string;
  tabHinweis: string;
  kurzprofilTitel: string;
  kurzprofilNav: string;
  kurzprofil: { label: string; wert: string }[];
  warumTitel: string;
  warum: string;
  grundlagenTitel: string;
  grundlagenNav: string;
  grundlagenHinweis: string;
  grundlagen: Grundsatz[];
  grenzenTitel: string;
  grenzenNav: string;
  grenzen: string[];
  datenschutzTitel: string;
  datenschutzNav: string;
  datenschutz: string[];
  datenschutzLink: string;
  erprobungTitel: string;
  erprobungText: string;
  erprobungAufgaben: string[];
  erprobungHinweis: string;
  aufstellerLink: string;
  rueckmeldungLink: string;
  mitwirkungTitel: string;
  mitwirkungNav: string;
  mitwirkungText: string;
  forschungsfragenTitel: string;
  forschungsfragen: string[];
  mitwirkungHinweis: string;
  werTitel: string;
  wer: string;
  kontakt: string;
  kontaktLink: string;
  quellenTitel: string;
  quellenNav: string;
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
const DOI = (doi: string) => `https://doi.org/${doi}`;
const CANADA = 'https://www.strokebestpractices.ca/recommendations/stroke-rehabilitation-delivery/7-language-and-communication';
const NAA_ID = 'https://aphasia.org/aphasia-id-card-and-other-identification/';
const ASA_ID = 'https://www.stroke.org/en/about-stroke/effects-of-stroke/cognitive-and-communication-effects-of-stroke/aphasia';
const AAA_ID = 'https://aphasia.org.au/get-a-free-printable-aphasia-id-card/';
const APHASIA_INSTITUTE = 'https://www.aphasia.ca/';
const ASHA_APHASIA = 'https://www.asha.org/practice-portal/clinical-topics/aphasia/';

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
  hintergrundLink: 'Wissenschaftliche Grundlagen und Erprobung',
  hintergrund: {
    pfad: '/de/background/',
    title: 'Tap for Words: Forschung, Grundlagen und Datenschutz',
    description: 'Wissenschaftliche Grundlagen, Grenzen, Erprobung in Gruppen, Datenspeicherung und Quellen von Tap for Words, der kostenlosen Sprechhilfe bei Aphasie.',
    ueberschrift: 'Forschung und Erprobung',
    einleitung: 'Wissenschaftliche Grundlagen, Gestaltungsentscheidungen und offene Fragen zur Gebrauchstauglichkeit.',
    aufDieserSeite: 'Auf dieser Seite',
    uebersicht: 'Über Tap for Words',
    tabHinweis: 'Tap for Words bleibt im bisherigen Tab geöffnet.',
    kurzprofilTitel: 'Wissenschaftliches Kurzprofil',
    kurzprofilNav: 'Kurzprofil',
    kurzprofil: [
      { label: 'Zweck', wert: 'Unterstützte Kommunikation (AAC) im Alltag bei Aphasie. Kein Sprachtraining, keine Therapie, keine Diagnostik.' },
      { label: 'Ansatz', wert: 'Fertige Alltagssätze, Bilder, Text-Großanzeige, Sprachausgabe, Satzanfänge, Schreiben und Aphasiekarte.' },
      { label: 'Zugang', wert: 'Kostenlos, browserbasiert, ohne Anmeldung; eigene Sätze und Fotos bleiben lokal auf dem Gerät.' },
      { label: 'Evidenzstand', wert: 'An Forschung orientierte Gestaltung; technische Qualitätssicherung; keine klinische Validierung.' },
    ],
    warumTitel: 'Warum es Tap for Words gibt',
    warum: 'Wenn nach einem Schlaganfall die Worte fehlen, kann es schwer sein, im Gespräch zu sagen, was man gerade braucht. Dafür wurde Tap for Words entwickelt: Mit einem Tipp auf ein Bild lässt sich ein fertiger Satz groß zeigen und vorlesen.',
    grundlagenTitel: 'Wissenschaftliche Grundlagen',
    grundlagenNav: 'Wissenschaftliche Grundlagen',
    grundlagenHinweis: 'Die genannten Arbeiten stützen einzelne Gestaltungsentscheidungen. Sie belegen noch nicht die Gebrauchstauglichkeit oder klinische Wirksamkeit von Tap for Words selbst; Ergebnisse aus Studien mit älteren Erwachsenen oder Lesetherapie sind nur begrenzt übertragbar.',
    grundlagen: [
      { titel: 'Verständigung vor Übung.', text: 'Übungssoftware verbessert geübte Wörter, aber in einer großen Studie nicht das Alltagsgespräch (Big CACTUS 2019). Deshalb setzt Tap for Words dort an, wo das Gespräch stattfindet.' },
      {
        titel: 'Gesprächspartner sind entscheidend.',
        text: 'Forschung zum Training von Gesprächspartnern belegt die Bedeutung von Strategien, die Kompetenz anerkennen und Verständigung erleichtern (Kagan et al., 2001; Simmons-Mackie et al., 2010, 2016). Die persönliche Aphasiekarte überträgt dieses Prinzip in eine einfache Möglichkeit, individuelle Wünsche an unbekannte Gesprächspartner weiterzugeben.',
        folge: {
          id: 'uh-aphasia-card',
          teile: [
            { text: 'Persönlicher Aphasie-Ausweis. Die Karte knüpft an etablierte Ausweise der ' },
            { link: { text: 'National Aphasia Association', href: NAA_ID } },
            { text: ', der ' },
            { link: { text: 'American Stroke Association', href: ASA_ID } },
            { text: ' und der ' },
            { link: { text: 'Australian Aphasia Association', href: AAA_ID } },
            { text: ' an.' },
          ],
          zweiterAbsatz: 'Sie verbindet eine kurze Erklärung von Aphasie mit individuellen Kommunikationshinweisen und freiwilligen persönlichen Angaben. Tap for Words ergänzt dieses Format um optionale Sprachausgabe auf Abruf, eine Druckfassung und einen Sperrbildschirm. Diese Funktionen sollen die alltägliche Verständigung unterstützen; ihre Gebrauchstauglichkeit und Wirksamkeit in Tap for Words müssen noch untersucht werden.',
        },
      },
      { titel: 'Text und Stimme zusammen.', text: 'Text mit gleichzeitiger Sprachausgabe wird häufig bevorzugt (Brown 2019; Knollman-Porter 2022). Das Sprechtempo lässt sich anpassen (Hux 2020).' },
      { titel: 'Große, getrennte Bedienflächen und wenige Entscheidungen.', text: 'Gestützt auf Usability-Empfehlungen für ältere Menschen (Gomez-Hernandez et al. 2023), Co-Design mit Betroffenen (iReadMore 2022) und die Trennung alters- und krankheitsbedingter Hürden (MOLD-US): kein Satzbau aus Einzelsymbolen, mindestens 16 px Schrift und große getrennte Kacheln.' },
      { titel: 'Persönliche Inhalte.', text: 'Forschung zu AAC-Displays (Light et al. 2019) unterstreicht den Wert persönlich bedeutsamer Fotos und vertrauter Szenen; deshalb lassen sich eigene Sätze und Fotos hinzufügen.' },
    ],
    grenzenTitel: 'Erprobung und Grenzen',
    grenzenNav: 'Erprobung und Grenzen',
    grenzen: [
      'Keine Therapie und kein Ersatz für Logopädie oder ein individuell angepasstes professionelles Kommunikationsgerät bei sehr schwerer Aphasie.',
      'Evidenzinformiert entwickelt, nicht klinisch validiert. Eine Überlegenheit gegenüber anderen AAC-Angeboten ist nicht belegt.',
      'Ein „Ja“ in Tap for Words ist keine belastbare rechtliche oder medizinische Zustimmung.',
      'Die fachliche Prüfung durch Logopädinnen und Logopäden, empirische Tests mit Betroffenen sowie eine Einordnung nach dem Medizinprodukterecht (MDR) stehen noch aus.',
    ],
    datenschutzTitel: 'Lokale Speicherung und Offline-Nutzung',
    datenschutzNav: 'Daten & Offline',
    datenschutz: [
      'Eigene Sätze, Fotos, Aphasiekarte und Einstellungen bleiben ausschließlich lokal im Browser des Geräts. Kein Server speichert sie.',
      'Die Sprachausgabe läuft auf dem Gerät (Gerätestimmen sowie mitgelieferte Audiodateien für Standardsätze). Nach dem ersten Laden funktioniert die Anwendung auch ohne Internetverbindung.',
      'Hinweis für iOS/Safari: Browser können lokale Website-Daten nach sieben Tagen ohne Nutzung löschen, sofern Tap for Words nicht auf dem Startbildschirm abgelegt wurde.',
      'Ein geteilter Link überträgt ausgewählte Sätze im Link hinter `#` (nicht an den Server); Fotos werden nie geteilt. Für anonyme, cookie-freie Nutzungsstatistiken (Umami, ohne Sätze oder Fotos) siehe die vollständige Datenschutzerklärung.',
    ],
    datenschutzLink: 'Vollständige Datenschutzerklärung',
    erprobungTitel: 'Erprobung durch Einrichtungen und Selbsthilfegruppen',
    erprobungText: 'Selbsthilfegruppen, Kliniken und Praxen können Tap for Words unverbindlich auf den eigenen Geräten der Betroffenen ausprobieren (Richtwert: 30 bis 45 Minuten, freiwillig, ohne Zeitdruck).',
    erprobungAufgaben: [
      'Mit Tap for Words sagen, dass man Durst hat.',
      'Zeigen Sie Ihrem Gesprächspartner den Aphasie-Ausweis. Probieren Sie das stille Vorzeigen aus und nutzen Sie bei Bedarf die Sprachausgabe.',
      'Ein Missverständnis im Gespräch korrigieren.',
      'Etwas mit einem eigenen Foto erzählen (freiwillig, Foto bleibt auf dem Gerät).',
      'Einen Satz finden oder ein Wort schreiben.',
    ],
    erprobungHinweis: 'Rückmeldungen bitte freiwillig und ohne Namen, Diagnosen, Fotos oder Tonaufnahmen von Personen.',
    aufstellerLink: 'QR-Aufsteller zum Ausdrucken',
    rueckmeldungLink: 'Rückmeldung geben',
    mitwirkungTitel: 'Zusammenarbeit',
    mitwirkungNav: 'Zusammenarbeit',
    mitwirkungText: 'Fachliche Rückmeldungen, Co-Design, Gebrauchstauglichkeits-Erprobungen und Beiträge zu weiteren Sprachfassungen sind willkommen (ohne Zusage von Mitteln, Datenzugriff oder formalen Studien).',
    forschungsfragenTitel: 'Offene Fragen für Erprobung und Forschung',
    forschungsfragen: [
      'Welche Kommunikationsaufgaben führen Menschen mit Aphasie selbstständig aus, und wo entstehen Missverständnisse?',
      'Welche Illustrationen, Texte und Anpassungen (Schrift, Tempo, Stimme) helfen bei unterschiedlichen Fähigkeiten?',
      'Wird Tap for Words nach einer ersten Einführung im Alltag tatsächlich weiter genutzt?',
      'Können Menschen mit Aphasie ihren persönlichen Ausweis selbstständig finden und nutzen, und verstehen unbekannte Gesprächspartner die enthaltenen Informationen und Bitten?',
    ],
    mitwirkungHinweis: 'Kontakt für fachliche Einschätzungen, Forschungskooperationen oder sprachliche Prüfung (insbesondere Italienisch und Schwedisch sowie weitere Sprachen):',
    werTitel: 'Wer dahintersteht',
    wer: 'Tap for Words ist ein eigenständiges Projekt, ursprünglich initiiert vom Schlaganfall Navigator.',
    kontakt: 'Rückmeldungen, Satzvorschläge und Anfragen gern über',
    kontaktLink: 'Kontakt und Rückmeldung',
    quellenTitel: 'Quellen und Referenzen',
    quellenNav: 'Quellen',
    quellen: [
      { text: 'Gomez-Hernandez M. et al. 2023, Design Guidelines of Mobile Apps for Older Adults, DOI 10.2196/43186', href: DOI('10.2196/43186') },
      { text: 'iReadMore Co-Design 2022, Co-designing with people with aphasia, DOI 10.2196/39855', href: DOI('10.2196/39855') },
      { text: 'Wildenbos G. A. et al. 2018 (MOLD-US), Aging barriers influencing mobile health usability, DOI 10.1016/j.ijmedinf.2018.03.012', href: DOI('10.1016/j.ijmedinf.2018.03.012') },
      { text: 'Light J. et al. 2019, Designing effective AAC displays for individuals with developmental or acquired disabilities, PMC6436972', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6436972/' },
      { text: 'Simmons-Mackie N. et al. 2010, Communication Partner Training in Aphasia: A Systematic Review, PMID 21112422', href: PUBMED('21112422') },
      { text: 'Simmons-Mackie N. et al. 2016, Communication Partner Training in Aphasia: An Updated Systematic Review, PMID 27117383', href: PUBMED('27117383') },
      { text: 'Kagan A. et al. 2001, Training Volunteers as Conversation Partners Using Supported Conversation for Adults With Aphasia, PMID 11407567', href: PUBMED('11407567') },
      { text: 'Canadian Stroke Best Practices, Abschnitt 7: Sprache und Kommunikation', href: CANADA },
      { text: 'Palmer R. et al. 2019 (Big CACTUS), PMID 31397288 (Übungssoftware: Wortfindung besser, Gespräch nicht)', href: PUBMED('31397288') },
      { text: 'Brown J. A. et al. 2019, PMID 30054630; Knollman-Porter K. et al. 2022, PMID 34941376 (Text mit Sprachausgabe)', href: PUBMED('30054630') },
      { text: 'Hux K. u. a. 2020, PMID 31689376 (Sprechtempo)', href: PUBMED('31689376') },
      { text: 'Rose T., Worrall L. 2011, PMID 21682542 (aphasiegerechte Information)', href: PUBMED('21682542') },
      { text: 'Praktische Referenz: National Aphasia Association / American Stroke Association, Aphasia ID Card and Other Identification', href: NAA_ID },
      { text: 'Praktische Referenz: Australian Aphasia Association, Printable Aphasia ID Card', href: AAA_ID },
      { text: 'Praktische Referenz: Aphasia Institute, Supported Conversation for Adults with Aphasia (SCA)', href: APHASIA_INSTITUTE },
      { text: 'Fachliche Ressource: American Speech-Language-Hearing Association (ASHA), Aphasia Practice Portal', href: ASHA_APHASIA },
      { text: 'W3C WCAG 2.2 (Zielstufe AA) und NHS App Design System als Gestaltungsreferenzen', href: 'https://www.w3.org/TR/WCAG22/' },
    ],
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
  hintergrundLink: 'Bases scientifiques et expérimentation',
  hintergrund: {
    pfad: '/fr/background/',
    title: 'Tap for Words : bases scientifiques, évaluation et données',
    description: 'Bases scientifiques, limites, expérimentation en groupe, données locales et sources de Tap for Words, l’aide à la communication pour l’aphasie.',
    ueberschrift: 'Recherche et évaluation',
    einleitung: 'Bases scientifiques, choix de conception et questions ouvertes sur l’utilisabilité.',
    aufDieserSeite: 'Sur cette page',
    uebersicht: 'À propos de Tap for Words',
    tabHinweis: 'Tap for Words reste ouvert dans l’onglet précédent.',
    kurzprofilTitel: 'Fiche scientifique synthétique',
    kurzprofilNav: 'Fiche synthétique',
    kurzprofil: [
      { label: 'Objectif', wert: 'Communication améliorée et alternative (CAA) au quotidien en cas d’aphasie. Ni thérapie, ni diagnostic.' },
      { label: 'Approche', wert: 'Phrases du quotidien, images, affichage en grand, synthèse vocale, débuts de phrase, écriture et carte d’aphasie.' },
      { label: 'Accès', wert: 'Gratuit, dans le navigateur, sans inscription ; phrases et photos personnelles restent sur l’appareil.' },
      { label: 'Statut', wert: 'Conception éclairée par la recherche, contrôle technique ; aucune validation clinique.' },
    ],
    warumTitel: 'Pourquoi Tap for Words existe',
    warum: 'Quand les mots manquent après un AVC, il peut être difficile de dire ce dont on a besoin. C’est pour cela que Tap for Words a été créé : touchez une image pour afficher une phrase en grand et la faire lire à voix haute.',
    grundlagenTitel: 'Bases scientifiques',
    grundlagenNav: 'Bases scientifiques',
    grundlagenHinweis: 'Ces travaux éclairent certains choix de conception. Ils ne démontrent pas l’utilisabilité ni l’efficacité clinique de Tap for Words lui-même ; les études menées auprès de personnes âgées ou sur la rééducation de la lecture ne sont que partiellement transposables.',
    grundlagen: [
      { titel: 'Se comprendre avant de s’exercer.', text: 'Les logiciels d’exercices améliorent les mots entraînés, mais pas la conversation dans une grande étude (Big CACTUS 2019). Tap for Words intervient donc là où la conversation a lieu.' },
      {
        titel: 'Les interlocuteurs comptent.',
        text: 'Les recherches sur la formation des partenaires de communication soutiennent l’importance des stratégies qui reconnaissent la compétence et facilitent l’échange (Kagan et al., 2001 ; Simmons-Mackie et al., 2010, 2016). La carte personnelle d’aphasie traduit ce principe en un moyen simple de communiquer ses préférences à des interlocuteurs non familiers.',
        folge: {
          id: 'uh-aphasia-card',
          teile: [
            { text: 'Carte personnelle d’aphasie. La carte s’appuie sur les cartes d’identification établies par la ' },
            { link: { text: 'National Aphasia Association', href: NAA_ID } },
            { text: ', l’' },
            { link: { text: 'American Stroke Association', href: ASA_ID } },
            { text: ' et l’' },
            { link: { text: 'Australian Aphasia Association', href: AAA_ID } },
            { text: '.' },
          ],
          zweiterAbsatz: 'Elle associe une brève explication de l’aphasie à des préférences individuelles de communication et des informations personnelles facultatives. Tap for Words complète ce format par une lecture vocale à la demande, une version imprimable et un écran de verrouillage. Ces fonctions visent à soutenir la communication quotidienne ; leur utilisabilité et leur efficacité dans Tap for Words restent à évaluer.',
        },
      },
      { titel: 'Texte et voix ensemble.', text: 'Le texte accompagné d’une lecture à voix haute est le plus souvent préféré (Brown 2019 ; Knollman-Porter 2022). La vitesse de lecture est réglable (Hux 2020).' },
      { titel: 'Grandes zones tactiles et peu de décisions.', text: 'Appuyé sur les recommandations d’ergonomie pour adultes âgés (Gomez-Hernandez et al. 2023), le co-design avec des personnes aphasiques (iReadMore 2022) et la distinction des obstacles liés à l’âge et à la maladie (MOLD-US) : pas de construction phrase par symbole.' },
      { titel: 'Contenus personnels.', text: 'La littérature sur les écrans de CAA (Light et al. 2019) souligne l’intérêt de photos et scènes familières.' },
    ],
    grenzenTitel: 'Expérimentation et limites',
    grenzenNav: 'Expérimentation et limites',
    grenzen: [
      'Elle ne remplace ni l’orthophonie / la logopédie ni un appareil de communication professionnel en cas d’aphasie très sévère.',
      'Conception éclairée par la recherche, sans validation clinique ni supériorité démontrée par rapport à d’autres solutions de CAA.',
      'Un « Oui » dans Tap for Words n’est pas un consentement fiable, par exemple pour une décision médicale.',
      'L’examen par des orthophonistes, les essais empiriques avec des utilisateurs et l’analyse réglementaire (dispositifs médicaux) restent en cours.',
    ],
    datenschutzTitel: 'Stockage local et usage hors ligne',
    datenschutzNav: 'Données & hors ligne',
    datenschutz: [
      'Les phrases, photos, la carte d’aphasie et les réglages restent uniquement dans le navigateur de l’appareil. Aucun serveur ne les enregistre.',
      'La lecture s’effectue sur l’appareil (voix du système et fichiers audio fournis). Après le premier chargement, l’outil fonctionne hors connexion.',
      'Remarque iOS/Safari : le navigateur peut supprimer les données locales après sept jours sans utilisation si Tap for Words n’est pas ajouté à l’écran d’accueil.',
      'Un lien partagé transmet les phrases choisies après `#` (non envoyé au serveur) ; les photos ne sont jamais partagées. Pour les statistiques anonymes sans cookies (Umami, sans phrases ni photos), consultez la politique de confidentialité complète.',
    ],
    datenschutzLink: 'Politique de confidentialité complète (en anglais)',
    erprobungTitel: 'Expérimentation par les structures et groupes d’entraide',
    erprobungText: 'Les associations, cliniques et groupes peuvent tester Tap for Words sans engagement sur les téléphones des participants (environ 30 à 45 minutes, sur base volontaire).',
    erprobungAufgaben: [
      'Dire avec Tap for Words que l’on a soif.',
      'Montrer la carte personnelle d’aphasie à l’interlocuteur. Essayer de la présenter en silence et, si utile, utiliser la lecture vocale.',
      'Corriger un malentendu dans la conversation.',
      'Raconter quelque chose avec une photo personnelle (facultatif, la photo reste sur l’appareil).',
      'Trouver une phrase ou écrire un mot.',
    ],
    erprobungHinweis: 'Merci d’envoyer vos retours sans nom, diagnostic, photo ou enregistrement de personnes.',
    aufstellerLink: 'Affiche QR à imprimer',
    rueckmeldungLink: 'Donner un avis',
    mitwirkungTitel: 'Collaboration',
    mitwirkungNav: 'Collaboration',
    mitwirkungText: 'Les avis de professionnels, démarches de co-design, évaluations d’utilisabilité et relectures linguistiques sont les bienvenus (sans engagement de financement, d’accès aux données ou d’étude formelle).',
    forschungsfragenTitel: 'Questions ouvertes pour l’expérimentation',
    forschungsfragen: [
      'Quelles tâches de communication les personnes aphasiques accomplissent-elles de manière autonome, et où surviennent des blocages ?',
      'Quelles illustrations, formulations et options (taille, débit, voix) aident selon les capacités ?',
      'Tap for Words continue-t-il à être utilisé au quotidien après une première présentation ?',
      'Les personnes aphasiques peuvent-elles trouver et utiliser leur carte personnelle de manière autonome, et des interlocuteurs non familiers comprennent-ils les informations et demandes qu’elle contient ?',
    ],
    mitwirkungHinweis: 'Contact pour avis professionnels, coopérations de recherche ou relecture linguistique :',
    werTitel: 'Qui est derrière',
    wer: 'Tap for Words est un projet indépendant, initié à l’origine par Schlaganfall Navigator.',
    kontakt: 'Retours, propositions de phrases et questions via',
    kontaktLink: 'Contact et avis',
    quellenTitel: 'Sources et références',
    quellenNav: 'Sources',
    quellen: [
      { text: 'Gomez-Hernandez M. et al. 2023, Design Guidelines of Mobile Apps for Older Adults, DOI 10.2196/43186', href: DOI('10.2196/43186') },
      { text: 'iReadMore Co-Design 2022, Co-designing with people with aphasia, DOI 10.2196/39855', href: DOI('10.2196/39855') },
      { text: 'Wildenbos G. A. et al. 2018 (MOLD-US), DOI 10.1016/j.ijmedinf.2018.03.012', href: DOI('10.1016/j.ijmedinf.2018.03.012') },
      { text: 'Light J. et al. 2019, Designing effective AAC displays, PMC6436972', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6436972/' },
      { text: 'Simmons-Mackie N. et al. 2010, Communication Partner Training in Aphasia: A Systematic Review, PMID 21112422', href: PUBMED('21112422') },
      { text: 'Simmons-Mackie N. et al. 2016, Communication Partner Training in Aphasia: An Updated Systematic Review, PMID 27117383', href: PUBMED('27117383') },
      { text: 'Kagan A. et al. 2001, Training Volunteers as Conversation Partners Using Supported Conversation for Adults With Aphasia, PMID 11407567', href: PUBMED('11407567') },
      { text: 'Canadian Stroke Best Practices, section 7 : langage et communication', href: CANADA },
      { text: 'Palmer R. et al. 2019 (Big CACTUS), PMID 31397288', href: PUBMED('31397288') },
      { text: 'Brown J. A. et al. 2019, PMID 30054630 ; Knollman-Porter K. et al. 2022, PMID 34941376', href: PUBMED('30054630') },
      { text: 'Hux K. et al. 2020, PMID 31689376 (vitesse de lecture)', href: PUBMED('31689376') },
      { text: 'Rose T., Worrall L. 2011, PMID 21682542 (information adaptée à l’aphasie)', href: PUBMED('21682542') },
      { text: 'Référence pratique : National Aphasia Association / American Stroke Association, Aphasia ID Card and Other Identification', href: NAA_ID },
      { text: 'Référence pratique : Australian Aphasia Association, Printable Aphasia ID Card', href: AAA_ID },
      { text: 'Référence pratique : Aphasia Institute, Supported Conversation for Adults with Aphasia (SCA)', href: APHASIA_INSTITUTE },
      { text: 'Ressource clinique : American Speech-Language-Hearing Association (ASHA), Aphasia Practice Portal', href: ASHA_APHASIA },
      { text: 'W3C WCAG 2.2 (niveau AA visé) et NHS App Design System', href: 'https://www.w3.org/TR/WCAG22/' },
    ],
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
  hintergrundLink: 'Scientific background and testing',
  hintergrund: {
    pfad: '/background/',
    title: 'Tap for Words: research, evaluation and privacy',
    description: 'Scientific background, limits, group testing guide, local storage and sources for Tap for Words, the free communication aid for aphasia.',
    ueberschrift: 'Research & evaluation',
    einleitung: 'Scientific background, design decisions and open usability questions.',
    aufDieserSeite: 'On this page',
    uebersicht: 'About Tap for Words',
    tabHinweis: 'Tap for Words stays open in the previous tab.',
    kurzprofilTitel: 'Scientific Fact Sheet',
    kurzprofilNav: 'Fact sheet',
    kurzprofil: [
      { label: 'Purpose', wert: 'Everyday Augmentative and Alternative Communication (AAC) for people with aphasia. Not therapy or diagnostics.' },
      { label: 'Approach', wert: 'Ready-made everyday phrases, pictures, large-text display, speech output, sentence starters, writing and aphasia card.' },
      { label: 'Access', wert: 'Free, browser-based, no sign-up; personal phrases and photos stay stored locally on your device.' },
      { label: 'Evidence status', wert: 'Research-informed design and technical quality assurance; no clinical validation claimed.' },
    ],
    warumTitel: 'Why we built Tap for Words',
    warum: 'When words are hard to find after a stroke, it can be difficult to say what you need in a conversation. That is why we built Tap for Words: tap a picture to show a ready-made phrase large and have it read aloud.',
    grundlagenTitel: 'Scientific background',
    grundlagenNav: 'Scientific background',
    grundlagenHinweis: 'These sources inform individual design choices. They do not establish the usability or clinical effectiveness of Tap for Words itself; findings from older-adult or reading-therapy studies only transfer with caution.',
    grundlagen: [
      { titel: 'Communication before practice.', text: 'Practice software improves practised words, but in a large trial it did not improve everyday conversation (Big CACTUS 2019). Tap for Words therefore supports the conversation itself.' },
      {
        titel: 'Communication partners matter.',
        text: 'Research on communication partner training supports the importance of strategies that acknowledge competence and facilitate communication (Kagan et al., 2001; Simmons-Mackie et al., 2010, 2016). The personal aphasia ID card translates this principle into a simple way to communicate individual preferences to unfamiliar conversation partners.',
        folge: {
          id: 'uh-aphasia-card',
          teile: [
            { text: 'Personal aphasia ID card. The card draws on established identification cards offered by the ' },
            { link: { text: 'National Aphasia Association', href: NAA_ID } },
            { text: ', the ' },
            { link: { text: 'American Stroke Association', href: ASA_ID } },
            { text: ' and the ' },
            { link: { text: 'Australian Aphasia Association', href: AAA_ID } },
            { text: '.' },
          ],
          zweiterAbsatz: 'It combines a short explanation of aphasia with individual communication preferences and optional personal details. Tap for Words extends this format with on-demand speech output, a printable version and a phone lock screen. These features are intended to support everyday communication; their usability and effectiveness in Tap for Words remain to be evaluated.',
        },
      },
      { titel: 'Text and voice together.', text: 'Text with simultaneous speech output is usually preferred (Brown 2019; Knollman-Porter 2022). Speaking speed can be adjusted (Hux 2020).' },
      { titel: 'Large separated targets and few decisions.', text: 'Informed by mobile usability reviews for older adults (Gomez-Hernandez et al. 2023), co-design with people with aphasia (iReadMore 2022) and separating age- and condition-related barriers (MOLD-US): no symbol-by-symbol sentence construction.' },
      { titel: 'Personally meaningful content.', text: 'AAC display research (Light et al. 2019) highlights the value of familiar photos and scenes, which is why users can add their own phrases and photos.' },
    ],
    grenzenTitel: 'Testing and limits',
    grenzenNav: 'Testing & limits',
    grenzen: [
      'It does not replace speech and language therapy, or a specialist AAC device for very severe aphasia.',
      'Informed by research, not clinically validated. No superiority over other AAC tools is claimed.',
      'A ‘Yes’ in Tap for Words is not reliable consent, for example to medical decisions.',
      'Review by speech and language therapists, empirical testing with people with aphasia, and regulatory classification (MDR) remain open.',
    ],
    datenschutzTitel: 'Local storage and offline use',
    datenschutzNav: 'Data & offline',
    datenschutz: [
      'Your own phrases, photos, aphasia card and settings stay solely in your device’s browser. No server stores them.',
      'Speech runs on your device (device voices plus bundled audio files for built-in phrases). After the first load, the app works offline.',
      'Note for iOS/Safari: browsers may clear local site data after seven days of inactivity unless Tap for Words is added to the home screen.',
      'A shared link carries chosen phrases after `#` (not sent to the server); photos are never shared. For anonymous, cookie-free usage statistics (Umami, never recording phrases or photos), see the full privacy policy.',
    ],
    datenschutzLink: 'Full privacy policy',
    erprobungTitel: 'Testing with clinics and support groups',
    erprobungText: 'Support groups, clinics and therapists are welcome to try Tap for Words without obligation on participants’ own phones (around 30 to 45 minutes, voluntary, no time pressure).',
    erprobungAufgaben: [
      'Use Tap for Words to say you are thirsty.',
      'Show your aphasia ID card to a conversation partner. Try showing it silently and, if useful, use the speech output.',
      'Correct a misunderstanding in conversation.',
      'Share something using a personal photo (optional, photo stays on device).',
      'Find a phrase or write a word.',
    ],
    erprobungHinweis: 'Please send feedback voluntarily without names, diagnoses, photos or recordings of individuals.',
    aufstellerLink: 'Printable QR poster',
    rueckmeldungLink: 'Send feedback',
    mitwirkungTitel: 'Collaboration',
    mitwirkungNav: 'Collaboration',
    mitwirkungText: 'We welcome clinical and SLT feedback, co-design input, usability evaluations and native-speaker review of additional language versions (without commitments regarding funding, resources or data access).',
    forschungsfragenTitel: 'Open questions for testing and research',
    forschungsfragen: [
      'Which communication tasks can people with aphasia complete independently, and where do breakdowns occur?',
      'Which illustrations, phrasing and adjustments (font, speed, voice) help across different abilities?',
      'Do people continue using Tap for Words in everyday life after an initial introduction?',
      'Can people with aphasia find and use their personal ID card independently, and do unfamiliar communication partners understand the information and requests it contains?',
    ],
    mitwirkungHinweis: 'Contact for clinical review, research collaboration or language adaptation:',
    werTitel: 'Who is behind it',
    wer: 'Tap for Words is an independent project, originally initiated by Schlaganfall Navigator.',
    kontakt: 'Feedback, phrase suggestions and questions via',
    kontaktLink: 'Contact and feedback',
    quellenTitel: 'Sources and references',
    quellenNav: 'Sources',
    quellen: [
      { text: 'Gomez-Hernandez M. et al. 2023, Design Guidelines of Mobile Apps for Older Adults, DOI 10.2196/43186', href: DOI('10.2196/43186') },
      { text: 'iReadMore Co-Design 2022, Co-designing with people with aphasia, DOI 10.2196/39855', href: DOI('10.2196/39855') },
      { text: 'Wildenbos G. A. et al. 2018 (MOLD-US), DOI 10.1016/j.ijmedinf.2018.03.012', href: DOI('10.1016/j.ijmedinf.2018.03.012') },
      { text: 'Light J. et al. 2019, Designing effective AAC displays, PMC6436972', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6436972/' },
      { text: 'Simmons-Mackie N. et al. 2010, Communication Partner Training in Aphasia: A Systematic Review, PMID 21112422', href: PUBMED('21112422') },
      { text: 'Simmons-Mackie N. et al. 2016, Communication Partner Training in Aphasia: An Updated Systematic Review, PMID 27117383', href: PUBMED('27117383') },
      { text: 'Kagan A. et al. 2001, Training Volunteers as Conversation Partners Using Supported Conversation for Adults With Aphasia, PMID 11407567', href: PUBMED('11407567') },
      { text: 'Canadian Stroke Best Practices, section 7: language and communication', href: CANADA },
      { text: 'Palmer R. et al. 2019 (Big CACTUS), PMID 31397288 (practice software: better word finding, not better conversation)', href: PUBMED('31397288') },
      { text: 'Brown J. A. et al. 2019, PMID 30054630; Knollman-Porter K. et al. 2022, PMID 34941376 (text with speech output)', href: PUBMED('30054630') },
      { text: 'Hux K. et al. 2020, PMID 31689376 (speaking speed)', href: PUBMED('31689376') },
      { text: 'Rose T., Worrall L. 2011, PMID 21682542 (aphasia-friendly information)', href: PUBMED('21682542') },
      { text: 'Practical reference: National Aphasia Association / American Stroke Association, Aphasia ID Card and Other Identification', href: NAA_ID },
      { text: 'Practical reference: Australian Aphasia Association, Printable Aphasia ID Card', href: AAA_ID },
      { text: 'Practical reference: Aphasia Institute, Supported Conversation for Adults with Aphasia (SCA)', href: APHASIA_INSTITUTE },
      { text: 'Clinical resource: American Speech-Language-Hearing Association (ASHA), Aphasia Practice Portal', href: ASHA_APHASIA },
      { text: 'W3C WCAG 2.2 (AA target) and NHS App Design System as design references', href: 'https://www.w3.org/TR/WCAG22/' },
    ],
    stand: 'Last updated: December 2026',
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
    einleitung: 'Eine digitale Kommunikationshilfe für Menschen mit Aphasie. Für Gespräche im Alltag, zu Hause und unterwegs.',
    funktionenTitel: 'Was Tap for Words kann',
    funktionen: [
      { titel: 'Sätze zeigen und vorlesen', text: 'Mit Bildern fertige Sätze für Alltagssituationen auswählen und groß anzeigen.' },
      { titel: 'Mehr sagen', text: 'Eigene Gedanken über fertige Satzanfänge, freie Texteingabe oder große ABC- und 123-Tasten ausdrücken.' },
      { titel: 'Persönliche Inhalte', text: 'Eigene Sätze und Fotos hinzufügen. Stimme, Tempo und Darstellung anpassen.' },
      { titel: 'Aphasiekarte', text: 'Persönlichen Aphasie-Ausweis mit eigenen Kommunikationswünschen zeigen, vorlesen lassen, für das Portemonnaie drucken oder für den Sperrbildschirm speichern.' },
    ],
    zurAnwendung: 'Tap for Words öffnen',
    zugangTitel: 'Zugang und Datenschutz',
    zugangText: 'Kostenlos, werbefrei, ohne Anmeldung direkt im Browser; nach dem ersten Laden auch offline nutzbar. Persönliche Sätze, Fotos und Karteninhalte werden lokal auf dem Gerät gespeichert.',
    stimmeHinweis: 'Die Sprachausgabe hängt von verfügbaren Gerätestimmen ab; für Standardsätze stehen mitgelieferte Aufnahmen bereit.',
    zweckTitel: 'Zweck und Grenzen',
    zweckText: 'Eine Alltagshilfe zur Verständigung. Kein Sprachtraining, keine Therapie und keine Diagnostik.',
    entstehungTitel: 'Entstehung',
    entstehungText: 'Tap for Words ist aus dem Projekt Schlaganfall Navigator und persönlicher Erfahrung mit einem Schlaganfall entstanden.',
    navigatorPfad: 'https://schlaganfall-navigator.de/',
    forschungLink: 'Forschung & Erprobung',
  },
  en: {
    title: 'About Tap for Words: communication aid for aphasia',
    description: 'Features, everyday situations, privacy, offline use and background of Tap for Words, the free communication aid for aphasia.',
    ueberschrift: 'About Tap for Words',
    einleitung: 'A digital communication aid for people with aphasia. For everyday conversations, at home and out and about.',
    funktionenTitel: 'What Tap for Words can do',
    funktionen: [
      { titel: 'Show and speak phrases', text: 'Choose ready-made phrases with pictures for everyday situations and show them large.' },
      { titel: 'Say more', text: 'Express your own thoughts using sentence starters, free text or large ABC and 123 keys.' },
      { titel: 'Personal content', text: 'Add your own phrases and photos. Adjust voice, speaking speed and display.' },
      { titel: 'Aphasia card', text: 'Show a personal aphasia ID card with your communication preferences. Read it aloud, print it or save it for your phone’s lock screen.' },
    ],
    zurAnwendung: 'Open Tap for Words',
    zugangTitel: 'Access and privacy',
    zugangText: 'Free, ad-free, no sign-up directly in your browser; works offline after first load. Personal phrases, photos and card details are stored locally on your device.',
    stimmeHinweis: 'Speech output depends on available device voices; built-in recordings are included for standard phrases.',
    zweckTitel: 'Purpose and limits',
    zweckText: 'An everyday communication aid. Not language training, therapy or diagnostics.',
    entstehungTitel: 'Origin',
    entstehungText: 'Tap for Words grew out of the Schlaganfall Navigator project and personal experience of stroke.',
    navigatorPfad: 'https://schlaganfall-navigator.de/en/',
    forschungLink: 'Research & evaluation',
  },
  fr: {
    title: 'À propos de Tap for Words : aide à la communication pour l’aphasie',
    description: 'Fonctions, situations du quotidien, confidentialité, usage hors ligne et genèse de Tap for Words, l’aide à la communication pour l’aphasie.',
    ueberschrift: 'À propos de Tap for Words',
    einleitung: 'Une aide numérique à la communication pour les personnes aphasiques. Pour les échanges du quotidien, à la maison comme en déplacement.',
    funktionenTitel: 'Ce que permet Tap for Words',
    funktionen: [
      { titel: 'Afficher et lire des phrases', text: 'Choisir avec des images des phrases prêtes pour le quotidien et les afficher en grand.' },
      { titel: 'Dire plus', text: 'Exprimer ses propres idées avec des débuts de phrases, un texte libre ou les grandes touches ABC et 123.' },
      { titel: 'Contenus personnels', text: 'Ajouter ses propres phrases et photos. Régler la voix, le débit et l’affichage.' },
      { titel: 'Carte aphasie', text: 'Afficher une carte d’aphasie personnelle avec vos préférences de communication, la faire lire à voix haute, l’imprimer ou l’enregistrer pour l’écran verrouillé.' },
    ],
    zurAnwendung: 'Ouvrir Tap for Words',
    zugangTitel: 'Accès et confidentialité',
    zugangText: 'Gratuit, sans publicité, sans inscription dans le navigateur ; utilisable hors ligne après le premier chargement. Les phrases, photos et informations de carte personnelles restent sur l’appareil.',
    stimmeHinweis: 'La lecture vocale dépend des voix disponibles sur l’appareil ; des enregistrements sont fournis pour les phrases standard.',
    zweckTitel: 'Objectif et limites',
    zweckText: 'Une aide à la communication au quotidien. Ni entraînement linguistique, ni thérapie, ni diagnostic.',
    entstehungTitel: 'Genèse',
    entstehungText: 'Tap for Words est né du projet Schlaganfall Navigator et d’une expérience personnelle d’AVC.',
    navigatorPfad: 'https://schlaganfall-navigator.de/fr/',
    forschungLink: 'Recherche et évaluation',
  },
  it: {
    title: 'Informazioni su Tap for Words: aiuto per l’afasia',
    description: 'Funzioni, situazioni quotidiane, privacy, uso offline e origine di Tap for Words, l’aiuto alla comunicazione per l’afasia.',
    ueberschrift: 'Informazioni su Tap for Words',
    einleitung: 'Un aiuto digitale alla comunicazione per persone con afasia. Per le conversazioni quotidiane, a casa e fuori.',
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
    entstehungText: 'Sviluppato a partire da un’esperienza personale di ictus nell’ambito del progetto Schlaganfall Navigator.',
    navigatorPfad: 'https://schlaganfall-navigator.de/en/',
    forschungLink: 'Ricerca e valutazione',
  },
  sv: {
    title: 'Om Tap for Words: samtalsstöd vid afasi',
    description: 'Funktioner, vardagssituationer, integritet, offlineanvändning och bakgrund till Tap for Words, det kostnadsfria samtalsstödet vid afasi.',
    ueberschrift: 'Om Tap for Words',
    einleitung: 'Ett digitalt samtalsstöd för personer med afasi. För samtal i vardagen, hemma och på språng.',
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
    forschungLink: 'Forskning och utprovning',
  },
  es: {
    title: 'Acerca de Tap for Words: ayuda para hablar en afasia',
    description: 'Funciones, situaciones cotidianas, privacidad, uso sin conexión y origen de Tap for Words, la ayuda para hablar en afasia.',
    ueberschrift: 'Acerca de Tap for Words',
    einleitung: 'Una ayuda digital de comunicación para personas con afasia. Para conversaciones cotidianas, en casa y fuera.',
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
    entstehungText: 'Desarrollada a partir de experiencia personal con el ictus en el marco del proyecto Schlaganfall Navigator. Esta versión en español es nueva; agradecemos sugerencias de mejora lingüística o clínica.',
    navigatorPfad: 'https://schlaganfall-navigator.de/en/',
    forschungLink: 'Investigación y evaluación',
  },
  pt: {
    title: 'Sobre o Tap for Words: ajuda para falar na afasia',
    description: 'Funções, situações do dia a dia, privacidade, uso offline e origem do Tap for Words, a ajuda para falar na afasia.',
    ueberschrift: 'Sobre o Tap for Words',
    einleitung: 'Uma ferramenta digital de comunicação para pessoas com afasia. Para conversas no dia a dia, em casa e fora.',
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
    entstehungText: 'Desenvolvida a partir de experiência pessoal com AVC no projeto Schlaganfall Navigator. Esta versão em português é nova e adota o português do Brasil (pt-BR) como base; sugestões de revisão linguística (inclusive pt-PT) são bem-vindas.',
    navigatorPfad: 'https://schlaganfall-navigator.de/en/',
    forschungLink: 'Pesquisa e avaliação',
  },
  nl: {
    title: 'Over Tap for Words: praathulp bij afasie',
    description: 'Functies, alledaagse situaties, privacy, offline gebruik en achtergrond van Tap for Words, de gratis praathulp bij afasie.',
    ueberschrift: 'Over Tap for Words',
    einleitung: 'Een digitaal communicatiehulpmiddel voor mensen met afasie. Voor dagelijkse gesprekken, thuis en onderweg.',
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
    entstehungText: 'Ontwikkeld vanuit persoonlijke beroerte-ervaring binnen het project Schlaganfall Navigator. Deze Nederlandse versie is nieuw; opmerkingen ter verbetering zijn welkom.',
    navigatorPfad: 'https://schlaganfall-navigator.de/en/',
    forschungLink: 'Onderzoek en beproeving',
  },
  pl: {
    title: 'O Tap for Words: pomoc w mówieniu przy afazji',
    description: 'Funkcje, codzienne sytuacje, prywatność, działanie offline i historia Tap for Words, pomocy w mówieniu przy afazji.',
    ueberschrift: 'O Tap for Words',
    einleitung: 'Cyfrowe narzędzie komunikacji dla osób z afazją. Do codziennych rozmów w domu i poza nim.',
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
    entstehungText: 'Narzędzie powstało na podstawie osobistych doświadczeń po udarze w ramach projektu Schlaganfall Navigator. Ta polska wersja językowa jest nowa; uwagi dotyczące języka i treści są mile widziane.',
    navigatorPfad: 'https://schlaganfall-navigator.de/en/',
    forschungLink: 'Badania i próby',
  },
};

export const ueberWeltTexte = (sprache: Sprache): UeberSeiteTexte => UEBER_SEITE[sprache];

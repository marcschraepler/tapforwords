/**
 * Landingpage und konsolidierte Hintergrund-/Fachseite der Sprechhilfe (DE, FR, EN).
 * Italienisch und Schwedisch gibt es nur im Werkzeug, ohne eigene Website-Seiten.
 * Mitwirkende werden erst mit Namen genannt, wenn sie zugestimmt haben.
 */
import type { Sprache } from './sprechhilfe-basen';

interface Quelle { text: string; href: string }

/** Eintrag im Literaturverzeichnis: Zitat in Originalsprache, nur die Kennung am Ende ist Link. */
export interface Literatur { zitat: string; quelle?: string; kennung: string; href: string }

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
  prinzipien: { titel: string; text: string; belege: string }[];
  ehrlich: string;
  erprobungKurzTitel: string;
  erprobungKurz: string;
  mehrTitel: string;
  detailsMatrix: string;
  detailsErprobung: string;
  detailsGrenzen: string;
  detailsDaten: string;
  detailsMitwirkung: string;
  detailsQuellen: string;
  matrixKopf: [string, string, string];
  matrix: { befund: string; umsetzung: string; offen: string }[];
  karte: { teile: { text?: string; link?: Quelle }[]; text: string };
  standards: string;
  weggelassenTitel: string;
  weggelassen: string[];
  zahlStudien: string;
  zahlPraxis: string;
  zahlSprachen: string;
  grenzenTitel: string;
  grenzenNav: string;
  grenzenHinweis: string;
  grenzen: string[];
  datenschutzTitel: string;
  datenschutzNav: string;
  datenschutz: string[];
  datenschutzLink: string;
  erprobungTitel: string;
  erprobungNav: string;
  messTitel: string;
  mess: string;
  regel: string;
  anfrageLink: string;
  erprobungText: string;
  erprobungAufgaben: string[];
  erprobungHinweis: string;
  aufstellerLink: string;
  rueckmeldungLink: string;
  mitwirkungTitel: string;
  mitwirkungNav: string;
  mitwirkungText: string;
  mitwirkungGesucht: string;
  forschungsfragenTitel: string;
  forschungsfragen: string[];
  mitwirkungHinweis: string;
  werTitel: string;
  wer: string;
  kontakt: string;
  kontaktLink: string;
  quellenTitel: string;
  quellenNav: string;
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
  { zitat: 'Al-Tamimi et al. (2026). R-SPEAK, an AI-based smartphone app to enhance communication in people with expressive aphasia: qualitative acceptability and usability study.', quelle: 'J Med Internet Res', kennung: 'DOI', href: DOI('10.2196/93518') },
  { zitat: 'Brown J. A. et al. (2019). Comprehension of single versus combined modality information by people with aphasia.', quelle: 'Am J Speech Lang Pathol', kennung: 'PubMed', href: PUBMED('30054630') },
  { zitat: 'Gomez-Hernandez M. et al. (2023). Design guidelines of mobile apps for older adults.', kennung: 'DOI', href: DOI('10.2196/43186') },
  { zitat: 'Hux K. et al. (2020). Effect of text-to-speech rate on reading comprehension by adults with aphasia.', quelle: 'Am J Speech Lang Pathol', kennung: 'PubMed', href: PUBMED('31689376') },
  { zitat: 'iReadMore (2022). Co-designing with people with aphasia.', kennung: 'DOI', href: DOI('10.2196/39855') },
  { zitat: 'Kagan A. et al. (2001). Training volunteers as conversation partners using “Supported Conversation for Adults with Aphasia” (SCA): a controlled trial.', quelle: 'J Speech Lang Hear Res', kennung: 'PubMed', href: PUBMED('11407567') },
  { zitat: 'Knollman-Porter K. et al. (2022). Reading comprehension and processing time when people with aphasia use text-to-speech technology with personalized supports and features.', quelle: 'Am J Speech Lang Pathol', kennung: 'PubMed', href: PUBMED('34941376') },
  { zitat: 'Light J. et al. (2019). Designing effective AAC displays for individuals with developmental or acquired disabilities.', kennung: 'PMC', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6436972/' },
  { zitat: 'Liu N. et al. (2021). Mobile health applications for older adults: a systematic review of interface and persuasive feature design.', quelle: 'J Am Med Inform Assoc', kennung: 'DOI', href: DOI('10.1093/jamia/ocab151') },
  { zitat: 'Palmer R. et al. (2019). Self-managed, computerised speech and language therapy for patients with chronic aphasia post-stroke compared with usual care or attention control (Big CACTUS): a multicentre, single-blinded, randomised controlled trial.', quelle: 'Lancet Neurol', kennung: 'PubMed', href: PUBMED('31397288') },
  { zitat: 'Rose T. A., Worrall L. (2011). Aphasia friendly written health information: content and design characteristics.', quelle: 'Int J Speech Lang Pathol', kennung: 'PubMed', href: PUBMED('21682542') },
  { zitat: 'Simmons-Mackie N. et al. (2010). Communication partner training in aphasia: a systematic review.', quelle: 'Arch Phys Med Rehabil', kennung: 'PubMed', href: PUBMED('21112422') },
  { zitat: 'Simmons-Mackie N. et al. (2016). Communication partner training in aphasia: an updated systematic review.', quelle: 'Arch Phys Med Rehabil', kennung: 'PubMed', href: PUBMED('27117383') },
  { zitat: 'Urbano I. C. V. P. et al. (2020). From skeuomorphism to flat design: age-related differences in performance and aesthetic perceptions.', quelle: 'Behav Inf Technol', kennung: 'DOI', href: DOI('10.1080/0144929X.2020.1814867') },
  { zitat: 'Wildenbos G. A. et al. (2018). Aging barriers influencing mobile health usability for older adults (MOLD-US).', quelle: 'Int J Med Inform', kennung: 'DOI', href: DOI('10.1016/j.ijmedinf.2018.03.012') },
];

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
  hintergrundLink: 'Wissenschaftliche Grundlagen und Erprobung',
  hintergrund: {
    pfad: '/de/background/',
    title: 'Tap for Words: Forschung, Grundlagen und Datenschutz',
    description: 'Wissenschaftliche Grundlagen, Grenzen, Erprobung in Gruppen, Datenspeicherung und Quellen von Tap for Words, der kostenlosen Sprechhilfe bei Aphasie.',
    ueberschrift: 'Forschung und Erprobung',
    einleitung: 'Tap for Words beruht auf Forschung zu Aphasie, unterstützter Kommunikation und Bedienbarkeit im Alter. Fünf Prinzipien, jeweils mit Beleg.',
    aufDieserSeite: 'Auf dieser Seite',
    uebersicht: 'Über Tap for Words',
    tabHinweis: 'Tap for Words bleibt im bisherigen Tab geöffnet.',
    kurzprofilTitel: 'Auf einen Blick',
    kurzprofilNav: 'Auf einen Blick',
    kurzprofil: [
      { label: 'Zweck', wert: 'Unterstützte Kommunikation (AAC) im Alltag bei Aphasie. Kein Sprachtraining, keine Therapie, keine Diagnostik.' },
      { label: 'Ansatz', wert: 'Bilder und fertige Alltagssätze, groß angezeigt und vorgelesen; dazu Schreiben, eigene Inhalte und Aphasiekarte.' },
      { label: 'Zugang', wert: 'Kostenlos, werbefrei, ohne Anmeldung, im Browser und offline, in 9 Sprachen. Eigene Inhalte bleiben auf dem Gerät.' },
      { label: 'Evidenzstand', wert: 'Evidenzinformiert gestaltet; Gebrauchstauglichkeit und Nutzen sind noch nicht mit Betroffenen untersucht.' },
      { label: 'Gesucht', wert: 'Fachliche Prüfung, Erprobung mit Betroffenen und Forschungspartner.' },
    ],
    warumTitel: 'Warum es Tap for Words gibt',
    warum: 'Wenn nach einem Schlaganfall die Worte fehlen, kann es schwer sein, im Gespräch zu sagen, was man gerade braucht. Dafür wurde Tap for Words entwickelt: Mit einem Tipp auf ein Bild lässt sich ein fertiger Satz groß zeigen und vorlesen.',
    grundlagenTitel: 'Vom Befund zur Gestaltung',
    grundlagenNav: 'Vom Befund zur Gestaltung',
    grundlagenHinweis: 'Welcher Befund zu welcher Entscheidung geführt hat und was mit Betroffenen noch zu prüfen ist.',
    prinzipien: [
      { titel: 'Verständigung statt Übung', text: 'Fertige Sätze für den Moment, in dem das Gespräch stattfindet.', belege: 'Palmer et al. 2019' },
      { titel: 'Das Gegenüber einbeziehen', text: 'Die Aphasiekarte sagt anderen, wie sie im Gespräch helfen können.', belege: 'Kagan et al. 2001; Simmons-Mackie et al. 2016' },
      { titel: 'Sehen und hören', text: 'Jeder Satz erscheint groß und wird vorgelesen, im passenden Tempo.', belege: 'Brown et al. 2019; Hux et al. 2020' },
      { titel: 'Einfach bedienbar', text: 'Sechs große Kacheln, Ja und Nein immer oben, keine versteckten Gesten.', belege: 'Gomez-Hernandez et al. 2023; Wildenbos et al. 2018' },
      { titel: 'Modern und persönlich', text: 'Keine Seniorenoptik, dafür eigene Sätze und Fotos.', belege: 'Urbano et al. 2020; Light et al. 2019' },
    ],
    ehrlich: 'Evidenzinformiert gestaltet, aber noch nicht klinisch untersucht. Keine Therapie und kein Ersatz für Logopädie.',
    erprobungKurzTitel: 'Mit Ihrer Gruppe erproben',
    erprobungKurz: '30 bis 45 Minuten, fünf Alltagsaufgaben, auf den eigenen Handys der Teilnehmenden. Für Selbsthilfegruppen, Verbände, Kliniken und Praxen.',
    mehrTitel: 'Für Fachleute: alle Details',
    detailsMatrix: 'Alle Gestaltungsentscheidungen mit Befund und Prüfbedarf',
    detailsErprobung: 'Ablauf der Erprobung und Messgrößen',
    detailsGrenzen: 'Grenzen im Detail',
    detailsDaten: 'Daten und Offline-Nutzung',
    detailsMitwirkung: 'Zusammenarbeit und offene Forschungsfragen',
    detailsQuellen: 'Quellen',
    matrixKopf: ['Befund', 'Umsetzung in Tap for Words', 'Noch zu prüfen'],
    matrix: [
      { befund: 'Übungssoftware verbessert geübte Wörter, aber nicht das Alltagsgespräch (Palmer et al. 2019).', umsetzung: 'Verständigung statt Übung: fertige Sätze für konkrete Situationen.', offen: 'Wird die App im Alltag weiter genutzt?' },
      { befund: 'Geschulte Gesprächspartner erleichtern die Verständigung (Kagan et al. 2001; Simmons-Mackie et al. 2010, 2016).', umsetzung: 'Die Aphasiekarte erklärt dem Gegenüber, wie es helfen kann.', offen: 'Verstehen unbekannte Gesprächspartner die Karte?' },
      { befund: 'Text mit Sprachausgabe wird oft bevorzugt; das Tempo beeinflusst das Verstehen (Brown et al. 2019; Knollman-Porter et al. 2022; Hux et al. 2020).', umsetzung: 'Jeder Satz wird groß gezeigt und vorgelesen; Tempo einstellbar; der Satz bleibt auch ohne Ton sichtbar.', offen: 'Passende Standardgeschwindigkeit' },
      { befund: 'Ältere Menschen profitieren von Vereinfachung, großen getrennten Tippflächen und beständiger Navigation (Gomez-Hernandez et al. 2023; Liu et al. 2021).', umsetzung: 'Sechs große Kacheln je Seite; Ja, Nein und Weiß nicht immer oben; Tippflächen über 44 pt, Schrift ab 16 px.', offen: 'Zahl der Kacheln je Seite' },
      { befund: 'Sehr flache Oberflächen erschweren Älteren das Erkennen von Bedienelementen (Urbano et al. 2020).', umsetzung: 'Zeitgemäße Gestaltung statt Seniorenoptik, mit klar erkennbaren Schaltflächen.', offen: 'Ästhetische Präferenz der Zielgruppe' },
      { befund: 'Co-Design mit Betroffenen betont Selbstbestimmung und wenig Ablenkung (iReadMore 2022).', umsetzung: 'Eigene Sätze, Fotos und Stimme; Nutzung und Bearbeitung klar getrennt.', offen: 'Selbstständiges Anlegen eigener Sätze' },
      { befund: 'Persönlich bedeutsame Fotos sind für AAC wertvoll (Light et al. 2019).', umsetzung: 'Eigene Fotos zu eigenen Sätzen.', offen: 'Nutzen eigener Fotos gegenüber Illustrationen' },
      { befund: 'Alters- und krankheitsbedingte Hürden wirken zusammen (Wildenbos et al. 2018).', umsetzung: 'Bedeutung nie nur über Farbe oder Ton; Bedienung mit einem Finger; Hilfe, wenn kein Ton zu hören ist.', offen: 'Bedienung bei Halbseitenlähmung und Sehstörungen' },
      { befund: 'Aphasiegerechte Information braucht kurze Sätze und klare Gestaltung (Rose & Worrall 2011).', umsetzung: 'Kurze Sätze, große Schrift und viel Weißraum in allen Texten.', offen: 'Verständlichkeit der Hilfetexte' },
      { befund: 'Smartphone-AAC soll zeitgemäß wirken, damit sie im Alltag akzeptiert wird (Al-Tamimi et al. 2026).', umsetzung: 'Läuft auf dem eigenen Handy, ohne Spezialgerät.', offen: 'Soziale Akzeptanz im Alltag' },
    ],
    karte: {
      teile: [
        { text: 'Die Aphasiekarte orientiert sich an den Ausweisen der ' },
        { link: { text: 'National Aphasia Association', href: NAA_ID } },
        { text: ', der ' },
        { link: { text: 'American Stroke Association', href: ASA_ID } },
        { text: ' und der ' },
        { link: { text: 'Australian Aphasia Association', href: AAA_ID } },
        { text: '.' },
      ],
      text: 'Tap for Words ergänzt Sprachausgabe, Druckfassung und Sperrbildschirm.',
    },
    standards: 'Standards: WCAG 2.2 (Ziel AA), Apple Human Interface Guidelines und NHS App Design System.',
    weggelassenTitel: 'Bewusst weggelassen',
    weggelassen: [
      'Kein Satzbau aus Einzelsymbolen',
      'Kein Übungs- oder Punktesystem',
      'Kein Konto und keine Speicherung von Inhalten auf einem Server',
      'Keine Werbung',
      'Keine Aktion, die nur über eine Geste erreichbar ist',
    ],
    zahlStudien: 'Studien',
    zahlPraxis: 'Praxisquellen und Standards',
    zahlSprachen: '9 Sprachen',
    grenzenTitel: 'Evidenzstand und Grenzen',
    grenzenNav: 'Evidenzstand und Grenzen',
    grenzenHinweis: 'Die zitierten Studien stützen einzelne Gestaltungsentscheidungen. Ob Tap for Words selbst gebrauchstauglich ist und im Alltag hilft, ist noch nicht untersucht. Studien mit älteren Erwachsenen oder zur Lesetherapie sind nur begrenzt übertragbar.',
    grenzen: [
      'Keine Therapie und kein Ersatz für Logopädie oder ein individuell angepasstes Kommunikationsgerät.',
      'Nicht klinisch validiert; eine Überlegenheit gegenüber anderen Angeboten ist nicht belegt.',
      'Ein „Ja“ in Tap for Words ist keine belastbare rechtliche oder medizinische Zustimmung.',
      'Noch offen: fachliche Prüfung durch Logopädie, Tests mit Betroffenen und eine Einordnung nach Medizinprodukterecht (MDR).',
    ],
    datenschutzTitel: 'Lokale Speicherung und Offline-Nutzung',
    datenschutzNav: 'Daten & Offline',
    datenschutz: [
      'Eigene Sätze, Fotos, Aphasiekarte und Einstellungen bleiben ausschließlich lokal im Browser des Geräts. Kein Server speichert sie.',
      'Die Sprachausgabe läuft auf dem Gerät (Gerätestimmen und mitgelieferte Aufnahmen der Standardsätze). Nach dem ersten Laden funktioniert die Anwendung auch ohne Internet.',
      'Hinweis für iOS/Safari: Der Browser kann lokale Daten nach sieben Tagen ohne Nutzung löschen, wenn Tap for Words nicht auf dem Home-Bildschirm liegt.',
      'Ein geteilter Link enthält die ausgewählten Sätze nur im Link selbst, nicht auf dem Server; Fotos werden nie geteilt. Anonyme Nutzungsstatistik ohne Cookies (Umami): siehe Datenschutzerklärung.',
    ],
    datenschutzLink: 'Vollständige Datenschutzerklärung',
    erprobungTitel: 'Erprobung mit Gruppen und Einrichtungen',
    erprobungNav: 'Erprobung',
    messTitel: 'Was erhoben wird',
    mess: 'Selbstständiger Aufgabenerfolg, Hilfebedarf, Fehlaktionen, Orientierung, Verständlichkeit, Anstrengung, Vertrauen und ästhetische Präferenz. Berücksichtigt werden unterschiedliche Schweregrade, motorische und visuelle Einschränkungen sowie Technikerfahrung.',
    regel: 'Entscheidungsregel: Die moderne Gestaltung bleibt, solange sie keine zusätzlichen kritischen Bedienfehler verursacht.',
    anfrageLink: 'Erprobung anfragen',
    erprobungText: 'Selbsthilfegruppen, Verbände, Kliniken und Praxen können Tap for Words unverbindlich ausprobieren: auf den eigenen Handys der Teilnehmenden, etwa 30 bis 45 Minuten, freiwillig und ohne Zeitdruck.',
    erprobungAufgaben: [
      'Sagen Sie mit Tap for Words, dass Sie Durst haben.',
      'Zeigen Sie Ihre Aphasiekarte; nutzen Sie bei Bedarf die Sprachausgabe.',
      'Korrigieren Sie ein Missverständnis im Gespräch.',
      'Erzählen Sie etwas mit einem eigenen Foto (freiwillig; das Foto bleibt auf dem Gerät).',
      'Finden Sie einen Satz oder schreiben Sie ein Wort.',
    ],
    erprobungHinweis: 'Rückmeldungen bitte freiwillig und ohne Namen, Diagnosen, Fotos oder Tonaufnahmen von Personen.',
    aufstellerLink: 'QR-Aufsteller zum Ausdrucken',
    rueckmeldungLink: 'Rückmeldung geben',
    mitwirkungTitel: 'Zusammenarbeit',
    mitwirkungNav: 'Zusammenarbeit',
    mitwirkungText: 'Tap for Words bringt mit: eine funktionsfähige Anwendung in 9 Sprachen, offen dokumentierte Gestaltungsentscheidungen und kurze Entwicklungszyklen.',
    mitwirkungGesucht: 'Gesucht: Fachleute für Prüfung und Co-Design sowie Forschungspartner, die eine Evaluation methodisch verantworten (Protokoll, gegebenenfalls Ethikvotum).',
    forschungsfragenTitel: 'Offene Fragen für Erprobung und Forschung',
    forschungsfragen: [
      'Welche Kommunikationsaufgaben führen Menschen mit Aphasie selbstständig aus, und wo entstehen Missverständnisse?',
      'Welche Illustrationen, Texte und Anpassungen (Schrift, Tempo, Stimme) helfen bei unterschiedlichen Fähigkeiten?',
      'Wird Tap for Words nach einer ersten Einführung im Alltag tatsächlich weiter genutzt?',
      'Können Menschen mit Aphasie ihre persönliche Aphasiekarte selbstständig finden und nutzen, und verstehen unbekannte Gesprächspartner die enthaltenen Informationen und Bitten?',
    ],
    mitwirkungHinweis: 'Kontakt für Fachfragen, Kooperationen oder sprachliche Prüfung:',
    werTitel: 'Wer dahintersteht',
    wer: 'Tap for Words ist ein eigenständiges Projekt, ursprünglich initiiert vom Schlaganfall Navigator.',
    kontakt: 'Rückmeldungen, Satzvorschläge und Anfragen gern über',
    kontaktLink: 'Kontakt und Rückmeldung',
    quellenTitel: 'Quellen und Referenzen',
    quellenNav: 'Quellen',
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
  hintergrundLink: 'Bases scientifiques et expérimentation',
  hintergrund: {
    pfad: '/fr/background/',
    title: 'Tap for Words : bases scientifiques, évaluation et données',
    description: 'Bases scientifiques, limites, expérimentation en groupe, données locales et sources de Tap for Words, l’aide à la communication pour l’aphasie.',
    ueberschrift: 'Recherche et évaluation',
    einleitung: 'Tap for Words s’appuie sur la recherche sur l’aphasie, la communication alternative et l’ergonomie pour les personnes âgées. Cinq principes, chacun avec ses sources.',
    aufDieserSeite: 'Sur cette page',
    uebersicht: 'À propos de Tap for Words',
    tabHinweis: 'Tap for Words reste ouvert dans l’onglet précédent.',
    kurzprofilTitel: 'En bref',
    kurzprofilNav: 'En bref',
    kurzprofil: [
      { label: 'Objectif', wert: 'Communication améliorée et alternative (CAA) au quotidien en cas d’aphasie. Ni rééducation, ni thérapie, ni diagnostic.' },
      { label: 'Approche', wert: 'Images et phrases du quotidien toutes prêtes, affichées en grand et lues à voix haute ; écriture, contenus personnels et carte d’aphasie.' },
      { label: 'Accès', wert: 'Gratuit, sans publicité, sans inscription, dans le navigateur et hors ligne, en 9 langues. Les contenus personnels restent sur l’appareil.' },
      { label: 'Statut', wert: 'Conception fondée sur la recherche ; l’utilisabilité et le bénéfice n’ont pas encore été étudiés avec des personnes aphasiques.' },
      { label: 'Recherché', wert: 'Avis professionnels, essais avec des personnes aphasiques et partenaires de recherche.' },
    ],
    warumTitel: 'Pourquoi Tap for Words existe',
    warum: 'Quand les mots manquent après un AVC, il peut être difficile de dire ce dont on a besoin. C’est pour cela que Tap for Words a été créé : touchez une image pour afficher une phrase en grand et la faire lire à voix haute.',
    grundlagenTitel: 'Du constat à la conception',
    grundlagenNav: 'Du constat à la conception',
    grundlagenHinweis: 'Quel constat a mené à quel choix, et ce qui reste à vérifier avec des personnes aphasiques.',
    prinzipien: [
      { titel: 'Se comprendre plutôt que s’exercer', text: 'Des phrases prêtes pour le moment où la conversation a lieu.', belege: 'Palmer et al. 2019' },
      { titel: 'Inclure l’interlocuteur', text: 'La carte d’aphasie explique aux autres comment aider dans l’échange.', belege: 'Kagan et al. 2001 ; Simmons-Mackie et al. 2016' },
      { titel: 'Voir et entendre', text: 'Chaque phrase s’affiche en grand et est lue au débit qui convient.', belege: 'Brown et al. 2019 ; Hux et al. 2020' },
      { titel: 'Simple à utiliser', text: 'Six grandes tuiles, Oui et Non toujours en haut, aucun geste caché.', belege: 'Gomez-Hernandez et al. 2023 ; Wildenbos et al. 2018' },
      { titel: 'Moderne et personnel', text: 'Pas de « look senior », mais vos propres phrases et photos.', belege: 'Urbano et al. 2020 ; Light et al. 2019' },
    ],
    ehrlich: 'Conception fondée sur la recherche, pas encore étudiée cliniquement. Ni thérapie ni substitut à l’orthophonie.',
    erprobungKurzTitel: 'Essayer avec votre groupe',
    erprobungKurz: '30 à 45 minutes, cinq tâches du quotidien, sur les téléphones des participants. Pour groupes d’entraide, associations, cliniques et cabinets.',
    mehrTitel: 'Pour les professionnels : tous les détails',
    detailsMatrix: 'Tous les choix de conception avec constats et points à vérifier',
    detailsErprobung: 'Déroulement des essais et mesures',
    detailsGrenzen: 'Limites en détail',
    detailsDaten: 'Données et usage hors ligne',
    detailsMitwirkung: 'Collaboration et questions de recherche',
    detailsQuellen: 'Sources',
    matrixKopf: ['Constat', 'Dans Tap for Words', 'Reste à vérifier'],
    matrix: [
      { befund: 'Les logiciels d’exercices améliorent les mots entraînés, mais pas la conversation quotidienne (Palmer et al. 2019).', umsetzung: 'Se comprendre plutôt que s’exercer : des phrases prêtes pour des situations concrètes.', offen: 'L’application reste-t-elle utilisée au quotidien ?' },
      { befund: 'Des interlocuteurs formés facilitent l’échange (Kagan et al. 2001 ; Simmons-Mackie et al. 2010, 2016).', umsetzung: 'La carte d’aphasie explique à l’interlocuteur comment aider.', offen: 'Des interlocuteurs inconnus comprennent-ils la carte ?' },
      { befund: 'Le texte avec lecture vocale est souvent préféré ; le débit influence la compréhension (Brown et al. 2019 ; Knollman-Porter et al. 2022 ; Hux et al. 2020).', umsetzung: 'Chaque phrase est affichée en grand et lue ; débit réglable ; la phrase reste visible sans son.', offen: 'Débit par défaut adapté' },
      { befund: 'Les personnes âgées profitent de la simplification, de grandes zones tactiles séparées et d’une navigation stable (Gomez-Hernandez et al. 2023 ; Liu et al. 2021).', umsetzung: 'Six grandes tuiles par page ; Oui, Non et Je ne sais pas toujours en haut ; zones tactiles de plus de 44 pt, texte dès 16 px.', offen: 'Nombre de tuiles par page' },
      { befund: 'Les interfaces très plates rendent les commandes plus difficiles à repérer pour les personnes âgées (Urbano et al. 2020).', umsetzung: 'Une conception actuelle plutôt qu’un « look senior », avec des boutons bien reconnaissables.', offen: 'Préférence esthétique du public' },
      { befund: 'Le co-design avec des personnes aphasiques souligne l’autonomie et le peu de distractions (iReadMore 2022).', umsetzung: 'Phrases, photos et voix personnelles ; utilisation et modification clairement séparées.', offen: 'Création autonome de phrases personnelles' },
      { befund: 'Les photos personnellement significatives sont précieuses en CAA (Light et al. 2019).', umsetzung: 'Photos personnelles associées aux phrases personnelles.', offen: 'Intérêt des photos personnelles par rapport aux illustrations' },
      { befund: 'Les obstacles liés à l’âge et à la maladie se cumulent (Wildenbos et al. 2018).', umsetzung: 'Le sens ne passe jamais par la seule couleur ou le seul son ; utilisation à un doigt ; aide en l’absence de son.', offen: 'Utilisation en cas d’hémiparésie et de troubles visuels' },
      { befund: 'Une information adaptée à l’aphasie demande des phrases courtes et une mise en page claire (Rose & Worrall 2011).', umsetzung: 'Phrases courtes, grand texte et beaucoup d’espace dans tous les textes.', offen: 'Clarté des textes d’aide' },
      { befund: 'Une CAA sur smartphone doit paraître actuelle pour être acceptée au quotidien (Al-Tamimi et al. 2026).', umsetzung: 'Fonctionne sur son propre téléphone, sans appareil spécialisé.', offen: 'Acceptation sociale au quotidien' },
    ],
    karte: {
      teile: [
        { text: 'La carte d’aphasie s’inspire des cartes de la ' },
        { link: { text: 'National Aphasia Association', href: NAA_ID } },
        { text: ', de l’' },
        { link: { text: 'American Stroke Association', href: ASA_ID } },
        { text: ' et de l’' },
        { link: { text: 'Australian Aphasia Association', href: AAA_ID } },
        { text: '.' },
      ],
      text: 'Tap for Words y ajoute la lecture vocale, une version imprimable et un écran de verrouillage.',
    },
    standards: 'Normes : WCAG 2.2 (niveau AA visé), Apple Human Interface Guidelines et NHS App Design System.',
    weggelassenTitel: 'Volontairement absent',
    weggelassen: [
      'Pas de construction de phrase symbole par symbole',
      'Pas d’exercices ni de points',
      'Pas de compte ni de stockage de contenus sur un serveur',
      'Pas de publicité',
      'Aucune action accessible uniquement par un geste',
    ],
    zahlStudien: 'études',
    zahlPraxis: 'sources pratiques et normes',
    zahlSprachen: '9 langues',
    grenzenTitel: 'Niveau de preuve et limites',
    grenzenNav: 'Preuves et limites',
    grenzenHinweis: 'Les études citées étayent des choix de conception particuliers. L’utilisabilité de Tap for Words et son utilité au quotidien n’ont pas encore été étudiées. Les études auprès de personnes âgées ou sur la rééducation de la lecture ne sont que partiellement transposables.',
    grenzen: [
      'Ni thérapie ni substitut à l’orthophonie / la logopédie ou à un appareil de communication spécialisé.',
      'Aucune validation clinique ; aucune supériorité démontrée par rapport à d’autres solutions de CAA.',
      'Un « Oui » dans Tap for Words n’est pas un consentement fiable, par exemple pour une décision médicale.',
      'Restent à faire : examen par des orthophonistes, essais avec des personnes aphasiques et analyse réglementaire (dispositifs médicaux).',
    ],
    datenschutzTitel: 'Stockage local et usage hors ligne',
    datenschutzNav: 'Données & hors ligne',
    datenschutz: [
      'Les phrases, photos, la carte d’aphasie et les réglages restent uniquement dans le navigateur de l’appareil. Aucun serveur ne les enregistre.',
      'La lecture s’effectue sur l’appareil (voix du système et enregistrements des phrases standard). Après le premier chargement, l’outil fonctionne hors connexion.',
      'Remarque iOS/Safari : le navigateur peut effacer les données locales après sept jours sans utilisation si Tap for Words n’est pas sur l’écran d’accueil.',
      'Un lien partagé contient les phrases choisies uniquement dans le lien, pas sur le serveur ; les photos ne sont jamais partagées. Statistiques anonymes sans cookies (Umami) : voir la politique de confidentialité.',
    ],
    datenschutzLink: 'Politique de confidentialité complète (en anglais)',
    erprobungTitel: 'Essais avec des groupes et des structures',
    erprobungNav: 'Essais',
    messTitel: 'Ce qui est mesuré',
    mess: 'Réussite autonome des tâches, besoin d’aide, erreurs, orientation, compréhension, effort, confiance et préférence esthétique. Les différents degrés de sévérité, les limitations motrices et visuelles et l’expérience technique sont pris en compte.',
    regel: 'Règle de décision : la conception actuelle est conservée tant qu’elle n’entraîne pas d’erreurs d’utilisation critiques supplémentaires.',
    anfrageLink: 'Demander un essai',
    erprobungText: 'Groupes d’entraide, associations, cliniques et cabinets peuvent essayer Tap for Words sans engagement : sur les téléphones des participants, environ 30 à 45 minutes, sur base volontaire et sans pression.',
    erprobungAufgaben: [
      'Dites avec Tap for Words que vous avez soif.',
      'Montrez votre carte d’aphasie ; utilisez la lecture vocale si besoin.',
      'Corrigez un malentendu dans la conversation.',
      'Racontez quelque chose avec une photo personnelle (facultatif ; la photo reste sur l’appareil).',
      'Trouvez une phrase ou écrivez un mot.',
    ],
    erprobungHinweis: 'Merci d’envoyer vos retours sans nom, diagnostic, photo ou enregistrement de personnes.',
    aufstellerLink: 'Affiche QR à imprimer',
    rueckmeldungLink: 'Donner un avis',
    mitwirkungTitel: 'Collaboration',
    mitwirkungNav: 'Collaboration',
    mitwirkungText: 'Tap for Words apporte : une application fonctionnelle en 9 langues, des choix de conception documentés ouvertement et des cycles de développement courts.',
    mitwirkungGesucht: 'Recherché : des professionnels pour l’examen et le co-design, et des partenaires de recherche qui assument la responsabilité méthodologique d’une évaluation (protocole, avis éthique si nécessaire).',
    forschungsfragenTitel: 'Questions ouvertes pour l’expérimentation',
    forschungsfragen: [
      'Quelles tâches de communication les personnes aphasiques accomplissent-elles de manière autonome, et où surviennent des blocages ?',
      'Quelles illustrations, formulations et options (taille, débit, voix) aident selon les capacités ?',
      'Tap for Words continue-t-il à être utilisé au quotidien après une première présentation ?',
      'Les personnes aphasiques peuvent-elles trouver et utiliser leur carte personnelle de manière autonome, et des interlocuteurs non familiers comprennent-ils les informations et demandes qu’elle contient ?',
    ],
    mitwirkungHinweis: 'Contact pour questions professionnelles, coopérations ou relecture linguistique :',
    werTitel: 'Qui est derrière',
    wer: 'Tap for Words est un projet indépendant, initié à l’origine par Schlaganfall Navigator.',
    kontakt: 'Retours, propositions de phrases et questions via',
    kontaktLink: 'Contact et avis',
    quellenTitel: 'Sources et références',
    quellenNav: 'Sources',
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
  hintergrundLink: 'Scientific background and testing',
  hintergrund: {
    pfad: '/background/',
    title: 'Tap for Words: research, evaluation and privacy',
    description: 'Scientific background, limits, group testing guide, local storage and sources for Tap for Words, the free communication aid for aphasia.',
    ueberschrift: 'Research & evaluation',
    einleitung: 'Tap for Words is based on research on aphasia, augmentative and alternative communication and usability in later life. Five principles, each with evidence.',
    aufDieserSeite: 'On this page',
    uebersicht: 'About Tap for Words',
    tabHinweis: 'Tap for Words stays open in the previous tab.',
    kurzprofilTitel: 'At a glance',
    kurzprofilNav: 'At a glance',
    kurzprofil: [
      { label: 'Purpose', wert: 'Everyday Augmentative and Alternative Communication (AAC) for people with aphasia. Not language training, therapy or diagnostics.' },
      { label: 'Approach', wert: 'Pictures and ready-made everyday phrases, shown large and read aloud; plus writing, personal content and an aphasia card.' },
      { label: 'Access', wert: 'Free, ad-free, no sign-up, in the browser and offline, in 9 languages. Personal content stays on the device.' },
      { label: 'Evidence status', wert: 'Evidence-informed design; usability and benefit have not yet been studied with people with aphasia.' },
      { label: 'Looking for', wert: 'Professional review, testing with people with aphasia and research partners.' },
    ],
    warumTitel: 'Why we built Tap for Words',
    warum: 'When words are hard to find after a stroke, it can be difficult to say what you need in a conversation. That is why we built Tap for Words: tap a picture to show a ready-made phrase large and have it read aloud.',
    grundlagenTitel: 'From finding to design',
    grundlagenNav: 'From finding to design',
    grundlagenHinweis: 'Which finding led to which decision, and what still needs to be tested with people with aphasia.',
    prinzipien: [
      { titel: 'Communication, not practice', text: 'Ready-made phrases for the moment the conversation happens.', belege: 'Palmer et al. 2019' },
      { titel: 'Include the other person', text: 'The aphasia card tells others how they can help in conversation.', belege: 'Kagan et al. 2001; Simmons-Mackie et al. 2016' },
      { titel: 'See and hear', text: 'Every phrase appears large and is read aloud at a suitable speed.', belege: 'Brown et al. 2019; Hux et al. 2020' },
      { titel: 'Easy to use', text: 'Six large tiles, Yes and No always at the top, no hidden gestures.', belege: 'Gomez-Hernandez et al. 2023; Wildenbos et al. 2018' },
      { titel: 'Modern and personal', text: 'No “senior look”, but your own phrases and photos.', belege: 'Urbano et al. 2020; Light et al. 2019' },
    ],
    ehrlich: 'Evidence-informed design, not yet clinically studied. Not therapy and no replacement for speech and language therapy.',
    erprobungKurzTitel: 'Try it with your group',
    erprobungKurz: '30 to 45 minutes, five everyday tasks, on participants’ own phones. For support groups, associations, clinics and therapists.',
    mehrTitel: 'For professionals: all details',
    detailsMatrix: 'All design decisions with evidence and open questions',
    detailsErprobung: 'Testing procedure and measures',
    detailsGrenzen: 'Limits in detail',
    detailsDaten: 'Data and offline use',
    detailsMitwirkung: 'Collaboration and open research questions',
    detailsQuellen: 'Sources',
    matrixKopf: ['Finding', 'In Tap for Words', 'Still to be tested'],
    matrix: [
      { befund: 'Practice software improves practised words, but not everyday conversation (Palmer et al. 2019).', umsetzung: 'Communication instead of practice: ready-made phrases for concrete situations.', offen: 'Is the app still used in everyday life?' },
      { befund: 'Trained conversation partners make communication easier (Kagan et al. 2001; Simmons-Mackie et al. 2010, 2016).', umsetzung: 'The aphasia card tells the other person how they can help.', offen: 'Do unfamiliar partners understand the card?' },
      { befund: 'Text with speech output is often preferred; speaking rate affects comprehension (Brown et al. 2019; Knollman-Porter et al. 2022; Hux et al. 2020).', umsetzung: 'Every phrase is shown large and read aloud; adjustable speed; the phrase stays visible without sound.', offen: 'Suitable default speed' },
      { befund: 'Older adults benefit from simplification, large separated targets and stable navigation (Gomez-Hernandez et al. 2023; Liu et al. 2021).', umsetzung: 'Six large tiles per page; Yes, No and Don’t know always at the top; targets over 44 pt, text from 16 px.', offen: 'Number of tiles per page' },
      { befund: 'Very flat interfaces make controls harder to recognise for older adults (Urbano et al. 2020).', umsetzung: 'Contemporary design instead of a “senior look”, with clearly recognisable buttons.', offen: 'Aesthetic preference of the target group' },
      { befund: 'Co-design with people with aphasia stresses autonomy and few distractions (iReadMore 2022).', umsetzung: 'Own phrases, photos and voice; using and editing clearly separated.', offen: 'Creating own phrases independently' },
      { befund: 'Personally meaningful photos are valuable in AAC (Light et al. 2019).', umsetzung: 'Own photos with own phrases.', offen: 'Benefit of own photos versus illustrations' },
      { befund: 'Age- and condition-related barriers interact (Wildenbos et al. 2018).', umsetzung: 'Meaning never conveyed by colour or sound alone; one-finger operation; help when there is no sound.', offen: 'Use with hemiparesis and visual impairment' },
      { befund: 'Aphasia-friendly information needs short sentences and clear design (Rose & Worrall 2011).', umsetzung: 'Short sentences, large text and plenty of white space throughout.', offen: 'Clarity of help texts' },
      { befund: 'Smartphone AAC should look contemporary to be accepted in daily life (Al-Tamimi et al. 2026).', umsetzung: 'Runs on the person’s own phone, no special device needed.', offen: 'Social acceptance in daily life' },
    ],
    karte: {
      teile: [
        { text: 'The aphasia card is modelled on the ID cards of the ' },
        { link: { text: 'National Aphasia Association', href: NAA_ID } },
        { text: ', the ' },
        { link: { text: 'American Stroke Association', href: ASA_ID } },
        { text: ' and the ' },
        { link: { text: 'Australian Aphasia Association', href: AAA_ID } },
        { text: '.' },
      ],
      text: 'Tap for Words adds speech output, a printable version and a lock screen.',
    },
    standards: 'Standards: WCAG 2.2 (target AA), Apple Human Interface Guidelines and NHS App Design System.',
    weggelassenTitel: 'Deliberately left out',
    weggelassen: [
      'No sentence building from single symbols',
      'No practice or points system',
      'No account and no storage of content on a server',
      'No advertising',
      'No action that is only reachable by a gesture',
    ],
    zahlStudien: 'studies',
    zahlPraxis: 'practice sources and standards',
    zahlSprachen: '9 languages',
    grenzenTitel: 'Evidence status and limits',
    grenzenNav: 'Evidence and limits',
    grenzenHinweis: 'The studies cited support individual design decisions. Whether Tap for Words itself is usable and helps in everyday life has not yet been studied. Findings from older-adult or reading-therapy studies transfer only with caution.',
    grenzen: [
      'Not therapy, and no replacement for speech and language therapy or a specialist AAC device.',
      'Not clinically validated; no superiority over other AAC tools is claimed.',
      'A ‘Yes’ in Tap for Words is not reliable consent, for example to medical decisions.',
      'Still open: review by speech and language therapists, testing with people with aphasia and regulatory classification (MDR).',
    ],
    datenschutzTitel: 'Local storage and offline use',
    datenschutzNav: 'Data & offline',
    datenschutz: [
      'Your own phrases, photos, aphasia card and settings stay solely in your device’s browser. No server stores them.',
      'Speech runs on your device (device voices plus bundled recordings of the standard phrases). After the first load, the app works offline.',
      'Note for iOS/Safari: the browser may clear local data after seven days without use unless Tap for Words is on the home screen.',
      'A shared link contains the chosen phrases only in the link itself, not on the server; photos are never shared. Anonymous, cookie-free usage statistics (Umami): see the privacy policy.',
    ],
    datenschutzLink: 'Full privacy policy',
    erprobungTitel: 'Testing with groups and organisations',
    erprobungNav: 'Testing',
    messTitel: 'What is measured',
    mess: 'Independent task success, need for help, errors, orientation, comprehensibility, effort, trust and aesthetic preference. Different severity levels, motor and visual impairments and technology experience are taken into account.',
    regel: 'Decision rule: the contemporary design stays as long as it does not cause additional critical usage errors.',
    anfrageLink: 'Request a test session',
    erprobungText: 'Support groups, associations, clinics and therapists can try Tap for Words without obligation: on participants’ own phones, around 30 to 45 minutes, voluntary and without time pressure.',
    erprobungAufgaben: [
      'Use Tap for Words to say you are thirsty.',
      'Show your aphasia card; use the speech output if helpful.',
      'Correct a misunderstanding in conversation.',
      'Tell something using a personal photo (optional; the photo stays on the device).',
      'Find a phrase or write a word.',
    ],
    erprobungHinweis: 'Please send feedback voluntarily without names, diagnoses, photos or recordings of individuals.',
    aufstellerLink: 'Printable QR poster',
    rueckmeldungLink: 'Send feedback',
    mitwirkungTitel: 'Collaboration',
    mitwirkungNav: 'Collaboration',
    mitwirkungText: 'Tap for Words brings: a working application in 9 languages, openly documented design decisions and short development cycles.',
    mitwirkungGesucht: 'Looking for: experts for review and co-design, and research partners who take methodological responsibility for an evaluation (protocol, ethics approval where needed).',
    forschungsfragenTitel: 'Open questions for testing and research',
    forschungsfragen: [
      'Which communication tasks can people with aphasia complete independently, and where do breakdowns occur?',
      'Which illustrations, phrasing and adjustments (font, speed, voice) help across different abilities?',
      'Do people continue using Tap for Words in everyday life after an initial introduction?',
      'Can people with aphasia find and use their personal aphasia card independently, and do unfamiliar communication partners understand the information and requests it contains?',
    ],
    mitwirkungHinweis: 'Contact for professional questions, partnerships or language review:',
    werTitel: 'Who is behind it',
    wer: 'Tap for Words is an independent project, originally initiated by Schlaganfall Navigator.',
    kontakt: 'Feedback, phrase suggestions and questions via',
    kontaktLink: 'Contact and feedback',
    quellenTitel: 'Sources and references',
    quellenNav: 'Sources',
    quellenStudien: 'Studies',
    quellenPraxis: 'Practice and guidelines',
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
    forschungLink: 'Forschung & Erprobung',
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
    forschungLink: 'Research & evaluation',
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
    forschungLink: 'Recherche et évaluation',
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
    forschungLink: 'Ricerca e valutazione',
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
    forschungLink: 'Forskning och utprovning',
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
    forschungLink: 'Investigación y evaluación',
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
    forschungLink: 'Pesquisa e avaliação',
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
    forschungLink: 'Onderzoek en beproeving',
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
    forschungLink: 'Badania i próby',
  },
};

export const ueberWeltTexte = (sprache: Sprache): UeberSeiteTexte => UEBER_SEITE[sprache];

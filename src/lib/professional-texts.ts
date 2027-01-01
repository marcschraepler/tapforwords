/**
 * The three pages for professionals: overview, “Design and evidence”, “Get in touch”. English is Marc's wording (26.12.2026).
 * Research-informed design is not clinical effectiveness: no text may claim an effect of the app, and studies are only named on
 * the research page of the website, see docs/research-evidence.md.
 */
import type { Language } from './bases';

type Section = [title: string, text: string];
interface Part { title: string; text: string[] }

export interface ProfessionalTexts {
  overview: {
    intro: string[];
    use: Part;
    /** The last sentence introduces the list. */
    principles: Part & { list: string[] };
    research: Part;
    /** The third sentence says that no clinical study exists; see notEvaluated. */
    evaluation: Part;
    resources: Part;
    exchange: Part;
  };
  design: {
    intro: string;
    /** Choices, personal content, modes, access, partners. */
    sections: [Section, Section, Section, Section, Section];
    references: Section;
    link: string;
  };
  contact: {
    topics: string;
    topicsList: string[];
    privacy: string;
  };
}

export const PROFESSIONAL_TEXTS: Record<Language, ProfessionalTexts> = {
  de: {
    overview: {
      intro: [
        'Tap for Words ist eine Kommunikationshilfe für den Alltag von Erwachsenen mit Aphasie.',
        'Sie ergänzt vorhandene Kommunikationsstrategien und fachliche Unterstützung. Im Mittelpunkt stehen Einfachheit, Zugänglichkeit und die Nutzung im Alltag.',
        'Hier finden Sie Zweck, Gestaltungsprinzipien, wissenschaftliche Grundlagen und derzeitige Grenzen der App.',
      ],
      use: {
        title: 'Verwendungszweck',
        text: [
          'Tap for Words unterstützt die Verständigung in Alltagssituationen.',
          'Menschen mit Aphasie können damit Bedürfnisse, Wünsche und Gedanken ausdrücken: mit Bildern, gesprochenen Sätzen, Schreiben und Zeichnen.',
          'Themen und Kacheln lassen sich persönlich gestalten: mit eigenen Wörtern, Fotos und Sprachaufnahmen. Ein Aphasie-Ausweis erklärt dem Gegenüber, was im Gespräch hilft.',
          'Die App ist als Ergänzung zu vorhandenen Kommunikationswegen gedacht: zu Gesten, Sprechen, Schreiben, Kommunikationshilfen auf Papier und der Unterstützung durch das Gegenüber.',
          'Sie ist kein Sprachtraining und ersetzt weder Sprachtherapie noch individuell ausgewählte Kommunikationshilfen.',
        ],
      },
      principles: {
        title: 'Gestaltungsprinzipien',
        text: [
          'Tap for Words soll unnötige kognitive, motorische und technische Anforderungen verringern.',
          'Unterstützung soll dann verfügbar sein, wenn sie gebraucht wird, mit möglichst wenigen Schritten.',
          'Kacheln und Themen lassen sich individuell auswählen und anordnen. Ihre Positionen bleiben unverändert, bis die Person sie selbst neu anordnet.',
          'Die App folgt diesen Prinzipien:',
        ],
        list: [
          'Klare und vorhersehbare Navigation',
          'Große Tippflächen mit genügend Abstand',
          'Bilder zusammen mit geschriebenen Wörtern und gesprochenen Sätzen',
          'Vertraute Bedienung und einheitlicher Aufbau',
          'Anpassung an persönliche Kommunikationsbedürfnisse',
          'Respekt vor erwachsenen Menschen und ihrer Selbstbestimmung',
          'Nutzung ohne Konto',
        ],
      },
      research: {
        title: 'Wissenschaftliche Grundlagen',
        text: [
          'Tap for Words orientiert sich an Forschung zu Aphasie, Unterstützter Kommunikation (UK), barrierefreier Gestaltung und Mensch-Computer-Interaktion.',
          'Forschungsergebnisse fließen in einzelne Gestaltungsentscheidungen ein: in die Darstellung von Informationen, den Einsatz von Bildern und Text, die einfache Bedienung und die Unterstützung des Gegenübers.',
          'Eine Gestaltung, die sich an Forschung orientiert, belegt keine klinische Wirksamkeit der App selbst.',
        ],
      },
      evaluation: {
        title: 'Evaluation und Grenzen',
        text: [
          'Tap for Words ist eine unabhängig entwickelte Kommunikationshilfe.',
          'Die Gestaltung orientiert sich an Forschung. Das ist kein Nachweis klinischer Wirksamkeit.',
          'Tap for Words wurde bisher nicht in einer klinischen Studie formal evaluiert.',
          'Kommunikationsbedürfnisse sind verschieden. Ob die App geeignet ist, hängt von der Person, der Situation und den vorhandenen Kommunikationsstrategien ab.',
          'Für Notrufe, medizinische Entscheidungen oder Einwilligungen ist die App nicht geeignet.',
          'Rückmeldungen und eine wissenschaftliche Evaluation sind wichtig, um zu verstehen, wie die App verbessert werden kann und wie sie die Kommunikation im Alltag unterstützen könnte.',
        ],
      },
      resources: {
        title: 'Materialien',
        text: ['Für die Kommunikation im Alltag und für die fachliche Arbeit.'],
      },
      exchange: {
        title: 'Fachlicher Austausch und Zusammenarbeit',
        text: [
          'Sie möchten Tap for Words Ihren Mitgliedern oder Patienten zur Verfügung stellen? Das Projekt unterstützt Verbände und Einrichtungen bei der Weitergabe der kostenlosen App und ist offen für fachliche Rückmeldungen und Zusammenarbeit.',
          'Willkommen sind Aphasie-Verbände, Selbsthilfegruppen, Krankenhäuser, Reha-Einrichtungen, Logopädie und Sprachtherapie sowie Forschung.',
          'Sie können Erfahrungen aus dem Alltag teilen, Texte in Ihrer Sprache prüfen, über eine Evaluation sprechen oder Materialien zum Weitergeben anfragen. Alles ist freiwillig.',
          'Für das Projekt ist besonders wichtig, wie die App im Alltag genutzt wird, wo sie hilft und wo sie besser werden muss.',
        ],
      },
    },
    design: {
      intro: 'Die Gestaltung von Tap for Words orientiert sich an Forschungserkenntnissen und etablierten Leitlinien.',
      sections: [
        ['Überschaubare Auswahl', 'Wenige Kacheln, deren Anzahl sich anpassen lässt, und eine vorhersehbare Navigation sollen die Orientierung erleichtern.'],
        ['Persönliche Kommunikation', 'Eigene Bilder, Sätze und Sprachaufnahmen berücksichtigen individuelle Kommunikationsbedürfnisse.'],
        ['Mehrere Kommunikationswege', 'Bilder, Sprachausgabe, Schreiben und Zeichnen bieten unterschiedliche Möglichkeiten, sich mitzuteilen.'],
        ['Zugängliche Bedienung', 'Große Tippflächen und klare Bedienelemente berücksichtigen kognitive und motorische Einschränkungen.'],
        ['Gemeinsam kommunizieren', 'Der Aphasie-Ausweis und persönliche Gesprächsinhalte beziehen auch das Gegenüber ein.'],
      ],
      references: ['Wissenschaftliche Referenzen', 'Forschung, fachliche Empfehlungen und Gestaltungsstandards sind in der wissenschaftlichen Dokumentation aufgeführt.'],
      link: 'Wissenschaftliche Dokumentation',
    },
    contact: {
      topics: 'Zu diesen Themen sind Rückmeldungen besonders hilfreich:',
      topicsList: [
        'Verständlichkeit und selbstständige Nutzung',
        'Individuelle Kommunikationsbedürfnisse',
        'Erfahrungen aus dem Alltag',
        'Möglichkeiten der wissenschaftlichen Evaluation',
      ],
      privacy: 'Bitte übermitteln Sie keine personenbezogenen Patientendaten oder Gesundheitsinformationen.',
    },
  },
  en: {
    overview: {
      intro: [
        'Tap for Words is an everyday communication aid for adults with aphasia.',
        'It is designed to complement existing communication strategies and professional support, with a focus on simplicity, accessibility and everyday use.',
        'This section explains the purpose of the app, its design principles, research foundations and current limitations.',
      ],
      use: {
        title: 'Intended use',
        text: [
          'Tap for Words supports communication in everyday situations.',
          'It allows people with aphasia to express needs, preferences and thoughts using pictures, spoken phrases, writing and drawing.',
          'Topics and tiles can be personalised with the person’s own words, photos and voice recordings. An aphasia card tells conversation partners what helps.',
          'The app is intended for use alongside existing communication strategies, including gestures, speech, writing, paper-based communication aids and support from conversation partners.',
          'It is not a language training programme and does not replace speech and language therapy or individually selected communication aids.',
        ],
      },
      principles: {
        title: 'Design principles',
        text: [
          'The design of Tap for Words focuses on reducing unnecessary cognitive, motor and technical demands.',
          'The aim is to make communication support available when it is needed, with as few steps as possible.',
          'Tiles and topics can be selected and arranged individually. Their positions stay unchanged until the person rearranges them.',
          'The app follows these principles:',
        ],
        list: [
          'Clear and predictable navigation',
          'Large, well-spaced touch targets',
          'Pictures combined with written words and spoken phrases',
          'Familiar interactions and consistent layouts',
          'Personalisation for individual communication needs',
          'Respect for adult users and their autonomy',
          'No account required',
        ],
      },
      research: {
        title: 'Research foundations',
        text: [
          'Tap for Words is informed by research in aphasia, augmentative and alternative communication (AAC), accessible design and human-computer interaction.',
          'Research findings are used to guide individual design decisions, including the presentation of information, the use of pictures and text, interaction simplicity and support for conversation partners.',
          'Research-informed design does not establish the clinical effectiveness of the app itself.',
        ],
      },
      evaluation: {
        title: 'Evaluation and limitations',
        text: [
          'Tap for Words is an independently developed communication aid.',
          'Its design is informed by research, but this should not be interpreted as evidence of clinical effectiveness.',
          'Tap for Words has not yet been formally evaluated in a clinical study.',
          'Individual communication needs vary. The suitability of the app depends on the person, the situation and their existing communication strategies.',
          'The app is not suitable for emergency calls, medical decisions or consent.',
          'Feedback and further evaluation are important for understanding how the app can be improved and how it may support communication in everyday life.',
        ],
      },
      resources: {
        title: 'Resources',
        text: ['Materials for everyday communication and professional use.'],
      },
      exchange: {
        title: 'Professional exchange and collaboration',
        text: [
          'Would you like to make Tap for Words available to your members or patients? The project supports associations and institutions in sharing the free app, and is open to professional feedback and collaboration.',
          'Aphasia associations, self-help groups, hospitals, rehabilitation centres, speech and language therapists and researchers are all welcome.',
          'You can share everyday experiences, review texts in your language, discuss an evaluation or ask for materials to pass on. Everything is voluntary.',
          'The project is particularly interested in understanding how the app is used in everyday situations, where it is helpful and where it needs improvement.',
        ],
      },
    },
    design: {
      intro: 'Research findings and established guidelines inform the design of Tap for Words.',
      sections: [
        ['Manageable choices', 'A limited, adjustable number of tiles and predictable navigation are intended to support orientation.'],
        ['Personal communication', 'Personal pictures, phrases and voice recordings reflect individual communication needs.'],
        ['Multiple communication modes', 'Pictures, speech output, writing and drawing provide different ways to communicate.'],
        ['Accessible interaction', 'Large touch targets and clear controls consider cognitive and motor impairments.'],
        ['Communication together', 'The aphasia identification card and personalised conversation content also involve communication partners.'],
      ],
      references: ['Scientific references', 'Research, professional guidance and design standards are listed in the scientific documentation.'],
      link: 'Scientific documentation',
    },
    contact: {
      topics: 'These topics are of particular interest:',
      topicsList: ['Comprehensibility and independent use', 'Individual communication needs', 'Experiences from everyday life', 'Opportunities for scientific evaluation'],
      privacy: 'Please do not submit identifiable patient data or health information.',
    },
  },
  fr: {
    overview: {
      intro: [
        'Tap for Words est une aide à la communication au quotidien pour les adultes vivant avec une aphasie.',
        'Elle complète les stratégies de communication existantes et l’accompagnement professionnel. Elle mise sur la simplicité, l’accessibilité et l’usage au quotidien.',
        'Cette page présente l’objectif de l’application, ses principes de conception, ses fondements scientifiques et ses limites actuelles.',
      ],
      use: {
        title: 'Usage prévu',
        text: [
          'Tap for Words facilite la communication dans les situations du quotidien.',
          'Les personnes vivant avec une aphasie peuvent exprimer des besoins, des préférences et des idées avec des images, des phrases lues à voix haute, l’écriture et le dessin.',
          'Les thèmes et les cases peuvent être personnalisés avec ses propres mots, photos et enregistrements. Une carte d’aphasie explique aux interlocuteurs ce qui aide.',
          'L’application s’utilise en complément des moyens de communication existants : gestes, parole, écriture, supports de communication sur papier et soutien des interlocuteurs.',
          'Elle n’est pas un programme d’entraînement du langage. Elle ne remplace ni la rééducation orthophonique ou logopédique, ni une aide à la communication choisie individuellement.',
        ],
      },
      principles: {
        title: 'Principes de conception',
        text: [
          'La conception de Tap for Words vise à réduire les efforts cognitifs, moteurs et techniques inutiles.',
          'L’objectif est de rendre l’aide disponible au moment où elle est nécessaire, en aussi peu d’étapes que possible.',
          'Les cases et les thèmes peuvent être choisis et disposés individuellement. Leur position reste la même tant que la personne ne la change pas elle-même.',
          'L’application suit ces principes :',
        ],
        list: [
          'Une navigation claire et prévisible',
          'De grandes zones tactiles bien espacées',
          'Des images associées à des mots écrits et à des phrases lues à voix haute',
          'Des interactions familières et une présentation cohérente',
          'Une personnalisation selon les besoins de communication',
          'Le respect des adultes et de leur autonomie',
          'Aucun compte nécessaire',
        ],
      },
      research: {
        title: 'Fondements scientifiques',
        text: [
          'Tap for Words s’appuie sur la recherche sur l’aphasie, la communication alternative et améliorée (CAA), la conception accessible et l’interaction humain-machine.',
          'Les résultats de la recherche orientent certains choix de conception : la présentation des informations, l’usage des images et du texte, la simplicité d’utilisation et le soutien des interlocuteurs.',
          'S’appuyer sur la recherche ne démontre pas l’efficacité clinique de l’application elle-même.',
        ],
      },
      evaluation: {
        title: 'Évaluation et limites',
        text: [
          'Tap for Words est une aide à la communication développée de manière indépendante.',
          'Sa conception s’appuie sur la recherche, mais cela ne constitue pas une preuve d’efficacité clinique.',
          'Tap for Words n’a pas encore fait l’objet d’une évaluation formelle dans une étude clinique.',
          'Les besoins de communication varient. L’application convient plus ou moins selon la personne, ses stratégies de communication existantes et la situation.',
          'L’application ne convient pas aux appels d’urgence, aux décisions médicales ni aux consentements.',
          'Les retours et une évaluation scientifique sont importants pour comprendre comment améliorer l’application et comment elle pourrait soutenir la communication au quotidien.',
        ],
      },
      resources: {
        title: 'Ressources',
        text: ['Des supports pour la communication au quotidien et la pratique professionnelle.'],
      },
      exchange: {
        title: 'Échanges professionnels et collaboration',
        text: [
          'Vous souhaitez proposer Tap for Words à vos membres ou à vos patients ? Le projet aide les associations et les établissements à faire connaître l’application gratuite. Il est ouvert aux retours professionnels et à la collaboration.',
          'Les associations de personnes aphasiques, les groupes d’entraide, les hôpitaux, les centres de rééducation, les orthophonistes et logopédistes et les chercheurs sont les bienvenus.',
          'Vous pouvez partager des expériences du quotidien, relire des textes dans votre langue, discuter d’une évaluation ou demander des supports à distribuer. Tout est facultatif.',
          'Le projet cherche surtout à comprendre comment l’application est utilisée au quotidien, où elle est utile et où elle doit être améliorée.',
        ],
      },
    },
    design: {
      intro: 'Les résultats de la recherche et des recommandations reconnues éclairent la conception de Tap for Words.',
      sections: [
        ['Un choix limité', 'Des cases peu nombreuses et réglables ainsi qu’une navigation prévisible visent à faciliter l’orientation.'],
        ['Une communication personnelle', 'Les images, phrases et enregistrements personnels tiennent compte des besoins de communication de chacun.'],
        ['Plusieurs moyens de communiquer', 'Les images, la voix, l’écriture et le dessin offrent différentes façons de s’exprimer.'],
        ['Une utilisation accessible', 'De grandes zones tactiles et des commandes claires tiennent compte des difficultés cognitives et motrices.'],
        ['Communiquer ensemble', 'La carte d’aphasie et les contenus personnels associent aussi l’interlocuteur à la conversation.'],
      ],
      references: ['Références scientifiques', 'Les travaux de recherche, les recommandations professionnelles et les normes de conception figurent dans la documentation scientifique.'],
      link: 'Documentation scientifique',
    },
    contact: {
      topics: 'Ces sujets présentent un intérêt particulier :',
      topicsList: ['Facilité de compréhension et utilisation autonome', 'Besoins de communication individuels', 'Expériences du quotidien', 'Possibilités d’évaluation scientifique'],
      privacy: 'Merci de ne transmettre aucune donnée permettant d’identifier un patient ni aucune information de santé.',
    },
  },
  it: {
    overview: {
      intro: [
        'Tap for Words è un aiuto per la comunicazione quotidiana di adulti con afasia.',
        'Integra le strategie di comunicazione già presenti e il sostegno professionale. Punta su semplicità, accessibilità e uso nella vita di ogni giorno.',
        'Questa pagina presenta lo scopo dell’app, i principi di progettazione, le basi scientifiche e i limiti attuali.',
      ],
      use: {
        title: 'Uso previsto',
        text: [
          'Tap for Words sostiene la comunicazione nelle situazioni di ogni giorno.',
          'Le persone con afasia possono esprimere bisogni, preferenze e pensieri con immagini, frasi lette ad alta voce, scrittura e disegno.',
          'I temi e le caselle si possono personalizzare con parole, foto e registrazioni proprie. Una scheda afasia spiega all’interlocutore che cosa aiuta.',
          'L’app va usata insieme ai modi di comunicare già presenti: gesti, parola, scrittura, ausili di comunicazione su carta e sostegno dell’interlocutore.',
          'Non è un programma di esercizio del linguaggio e non sostituisce la logopedia né ausili di comunicazione scelti per la singola persona.',
        ],
      },
      principles: {
        title: 'Principi di progettazione',
        text: [
          'La progettazione di Tap for Words mira a ridurre richieste cognitive, motorie e tecniche non necessarie.',
          'L’aiuto deve essere disponibile quando serve, con il minor numero possibile di passaggi.',
          'Le caselle e i temi si possono scegliere e ordinare individualmente. La loro posizione resta invariata finché non è la persona stessa a cambiarla.',
          'L’app segue questi principi:',
        ],
        list: [
          'Navigazione chiara e prevedibile',
          'Aree da toccare grandi e ben distanziate',
          'Immagini insieme a parole scritte e frasi lette ad alta voce',
          'Modi d’uso familiari e struttura uniforme',
          'Personalizzazione secondo le esigenze di comunicazione',
          'Rispetto per le persone adulte e la loro autonomia',
          'Nessun account necessario',
        ],
      },
      research: {
        title: 'Basi scientifiche',
        text: [
          'Tap for Words tiene conto della ricerca su afasia, Comunicazione Aumentativa Alternativa (CAA), progettazione accessibile e interazione uomo-computer.',
          'I risultati della ricerca guidano singole scelte di progettazione: la presentazione delle informazioni, l’uso di immagini e testo, la semplicità d’uso e il sostegno all’interlocutore.',
          'Una progettazione che tiene conto della ricerca non dimostra l’efficacia clinica dell’app stessa.',
        ],
      },
      evaluation: {
        title: 'Valutazione e limiti',
        text: [
          'Tap for Words è un aiuto per comunicare sviluppato in modo indipendente.',
          'La progettazione tiene conto della ricerca, ma questo non è una prova di efficacia clinica.',
          'Tap for Words non è ancora stata valutata formalmente in uno studio clinico.',
          'Le esigenze di comunicazione sono diverse. L’idoneità dell’app dipende dalla persona, dalla situazione e dalle strategie di comunicazione già presenti.',
          'L’app non è adatta a chiamate di emergenza, decisioni mediche o consensi.',
          'I commenti e una valutazione scientifica sono importanti per capire come migliorare l’app e come potrebbe sostenere la comunicazione di ogni giorno.',
        ],
      },
      resources: {
        title: 'Materiali',
        text: ['Per la comunicazione di ogni giorno e per il lavoro professionale.'],
      },
      exchange: {
        title: 'Confronto professionale e collaborazione',
        text: [
          'Desidera mettere Tap for Words a disposizione dei Suoi soci o pazienti? Il progetto aiuta associazioni e strutture a diffondere l’app gratuita ed è aperto a commenti professionali e collaborazioni.',
          'Sono benvenuti associazioni per l’afasia, gruppi di auto-aiuto, ospedali, centri di riabilitazione, logopedisti e ricercatori.',
          'Può condividere esperienze della vita quotidiana, controllare i testi nella Sua lingua, parlare di una valutazione o chiedere materiali da distribuire. Tutto è facoltativo.',
          'Al progetto interessa soprattutto capire come si usa l’app nella vita quotidiana, dove è utile e dove va migliorata.',
        ],
      },
    },
    design: {
      intro: 'I risultati della ricerca e linee guida riconosciute orientano la progettazione di Tap for Words.',
      sections: [
        ['Una scelta contenuta', 'Poche caselle, regolabili, e una navigazione prevedibile hanno lo scopo di facilitare l’orientamento.'],
        ['Comunicazione personale', 'Immagini, frasi e registrazioni proprie tengono conto delle esigenze di comunicazione individuali.'],
        ['Più modi di comunicare', 'Immagini, voce, scrittura e disegno offrono modi diversi di esprimersi.'],
        ['Uso accessibile', 'Ampie aree da toccare e comandi chiari tengono conto di difficoltà cognitive e motorie.'],
        ['Comunicare insieme', 'La scheda afasia e i contenuti personali coinvolgono anche l’interlocutore.'],
      ],
      references: ['Riferimenti scientifici', 'Ricerche, raccomandazioni professionali e standard di progettazione sono elencati nella documentazione scientifica.'],
      link: 'Documentazione scientifica',
    },
    contact: {
      topics: 'Questi temi sono di particolare interesse:',
      topicsList: ['Comprensibilità e uso autonomo', 'Esigenze di comunicazione individuali', 'Esperienze della vita quotidiana', 'Possibilità di valutazione scientifica'],
      privacy: 'La preghiamo di non inviare dati che identifichino i pazienti né informazioni sulla salute.',
    },
  },
  sv: {
    overview: {
      intro: [
        'Tap for Words är ett kommunikationsstöd i vardagen för vuxna med afasi.',
        'Det kompletterar befintliga kommunikationsstrategier och professionellt stöd, med fokus på enkelhet, tillgänglighet och användning i vardagen.',
        'Här beskrivs appens syfte, designprinciper, vetenskapliga grund och nuvarande begränsningar.',
      ],
      use: {
        title: 'Avsedd användning',
        text: [
          'Tap for Words stöder kommunikationen i vardagliga situationer.',
          'Personer med afasi kan uttrycka behov, önskemål och tankar med bilder, upplästa fraser, skrivande och ritande.',
          'Ämnen och rutor kan anpassas med egna ord, foton och röstinspelningar. Ett afasikort berättar för samtalspartnern vad som hjälper.',
          'Appen är tänkt att användas tillsammans med befintliga sätt att kommunicera: gester, tal, skrift, kommunikationsstöd på papper och stöd från samtalspartnern.',
          'Den är inget program för språkträning och ersätter varken logopedisk behandling eller individuellt utvalda kommunikationshjälpmedel.',
        ],
      },
      principles: {
        title: 'Designprinciper',
        text: [
          'Utformningen av Tap for Words ska minska onödiga kognitiva, motoriska och tekniska krav.',
          'Målet är att stödet ska finnas till hands när det behövs, med så få steg som möjligt.',
          'Rutor och ämnen kan väljas och ordnas individuellt. Deras plats är oförändrad tills personen själv ordnar om dem.',
          'Appen följer dessa principer:',
        ],
        list: [
          'Tydlig och förutsägbar navigering',
          'Stora tryckytor med gott om avstånd',
          'Bilder tillsammans med skrivna ord och upplästa fraser',
          'Välbekant användning och enhetlig uppbyggnad',
          'Anpassning efter individuella kommunikationsbehov',
          'Respekt för vuxna användare och deras självbestämmande',
          'Inget konto krävs',
        ],
      },
      research: {
        title: 'Vetenskaplig grund',
        text: [
          'Tap for Words vägleds av forskning om afasi, alternativ och kompletterande kommunikation (AKK), tillgänglig design och människa-datorinteraktion.',
          'Forskningsresultat vägleder enskilda designval, till exempel hur information visas, hur bilder och text används, hur enkel appen är att använda och hur samtalspartnern får stöd.',
          'Att utformningen vägleds av forskning visar inte att själva appen har klinisk effekt.',
        ],
      },
      evaluation: {
        title: 'Utvärdering och begränsningar',
        text: [
          'Tap for Words är ett oberoende utvecklat kommunikationsstöd.',
          'Utformningen vägleds av forskning, men det ska inte tolkas som bevis för klinisk effekt.',
          'Tap for Words har ännu inte utvärderats formellt i en klinisk studie.',
          'Kommunikationsbehov varierar. Om appen passar beror på personen, situationen och de kommunikationsstrategier som redan finns.',
          'Appen är inte lämplig för nödsamtal, medicinska beslut eller samtycke.',
          'Återkoppling och fortsatt utvärdering är viktiga för att förstå hur appen kan förbättras och hur den skulle kunna stödja kommunikationen i vardagen.',
        ],
      },
      resources: {
        title: 'Material',
        text: ['För kommunikation i vardagen och för professionellt bruk.'],
      },
      exchange: {
        title: 'Professionellt utbyte och samarbete',
        text: [
          'Vill du göra Tap for Words tillgänglig för era medlemmar eller patienter? Projektet hjälper föreningar och verksamheter att sprida den kostnadsfria appen och är öppet för professionell återkoppling och samarbete.',
          'Afasiföreningar, självhjälpsgrupper, sjukhus, rehabiliteringsenheter, logopeder och forskare är välkomna.',
          'Du kan dela erfarenheter från vardagen, granska texter på ditt språk, diskutera en utvärdering eller be om material att dela ut. Allt är frivilligt.',
          'Projektet vill särskilt förstå hur appen används i vardagen, var den är till hjälp och var den behöver förbättras.',
        ],
      },
    },
    design: {
      intro: 'Forskningsresultat och etablerade riktlinjer vägleder utformningen av Tap for Words.',
      sections: [
        ['Överskådliga val', 'Få rutor, vars antal kan ändras, och en förutsägbar navigering är tänkta att göra det lättare att orientera sig.'],
        ['Personlig kommunikation', 'Egna bilder, fraser och röstinspelningar tar hänsyn till individuella kommunikationsbehov.'],
        ['Flera sätt att kommunicera', 'Bilder, tal, skrift och teckning ger olika möjligheter att uttrycka sig.'],
        ['Tillgänglig användning', 'Stora tryckytor och tydliga knappar tar hänsyn till kognitiva och motoriska svårigheter.'],
        ['Kommunicera tillsammans', 'Afasikortet och personligt samtalsinnehåll involverar även samtalspartnern.'],
      ],
      references: ['Vetenskapliga referenser', 'Forskning, professionella rekommendationer och designstandarder finns i den vetenskapliga dokumentationen.'],
      link: 'Vetenskaplig dokumentation',
    },
    contact: {
      topics: 'De här ämnena är särskilt intressanta:',
      topicsList: ['Begriplighet och självständig användning', 'Individuella kommunikationsbehov', 'Erfarenheter från vardagen', 'Möjligheter till vetenskaplig utvärdering'],
      privacy: 'Skicka inga uppgifter som kan identifiera patienter och ingen hälsoinformation.',
    },
  },
  es: {
    overview: {
      intro: [
        'Tap for Words es una ayuda para la comunicación diaria de adultos con afasia.',
        'Complementa las estrategias de comunicación existentes y el apoyo profesional. Se centra en la sencillez, la accesibilidad y el uso cotidiano.',
        'Esta página explica la finalidad de la aplicación, sus principios de diseño, su base científica y sus límites actuales.',
      ],
      use: {
        title: 'Uso previsto',
        text: [
          'Tap for Words apoya la comunicación en situaciones cotidianas.',
          'Las personas con afasia pueden expresar necesidades, preferencias e ideas con imágenes, frases leídas en voz alta, escritura y dibujo.',
          'Los temas y las casillas se pueden personalizar con palabras, fotos y grabaciones propias. Una tarjeta de afasia explica al interlocutor qué ayuda.',
          'La aplicación está pensada para usarse junto con las formas de comunicación existentes: gestos, habla, escritura, ayudas de comunicación en papel y el apoyo del interlocutor.',
          'No es un programa de entrenamiento del lenguaje y no sustituye la logopedia ni las ayudas de comunicación elegidas para cada persona.',
        ],
      },
      principles: {
        title: 'Principios de diseño',
        text: [
          'El diseño de Tap for Words busca reducir exigencias cognitivas, motoras y técnicas innecesarias.',
          'El objetivo es que el apoyo esté disponible cuando se necesita, con el menor número posible de pasos.',
          'Las casillas y los temas se pueden elegir y ordenar individualmente. Su posición no cambia hasta que la propia persona los reordena.',
          'La aplicación sigue estos principios:',
        ],
        list: [
          'Navegación clara y previsible',
          'Zonas táctiles grandes y bien separadas',
          'Imágenes junto con palabras escritas y frases leídas en voz alta',
          'Manejo conocido y estructura uniforme',
          'Personalización según las necesidades de comunicación',
          'Respeto a las personas adultas y a su autonomía',
          'Sin necesidad de cuenta',
        ],
      },
      research: {
        title: 'Base científica',
        text: [
          'Tap for Words se orienta por la investigación sobre la afasia, la comunicación aumentativa y alternativa (CAA), el diseño accesible y la interacción persona-ordenador.',
          'Los resultados de la investigación guían decisiones de diseño concretas: la presentación de la información, el uso de imágenes y texto, la sencillez de manejo y el apoyo al interlocutor.',
          'Que el diseño se oriente por la investigación no demuestra la eficacia clínica de la propia aplicación.',
        ],
      },
      evaluation: {
        title: 'Evaluación y límites',
        text: [
          'Tap for Words es una ayuda para comunicarse desarrollada de forma independiente.',
          'Su diseño se orienta por la investigación, pero esto no debe interpretarse como prueba de eficacia clínica.',
          'Tap for Words todavía no se ha evaluado formalmente en un estudio clínico.',
          'Las necesidades de comunicación varían. Que la aplicación sea adecuada depende de la persona, de sus estrategias de comunicación y de la situación.',
          'La aplicación no es adecuada para llamadas de emergencia, decisiones médicas ni consentimientos.',
          'Los comentarios y una evaluación científica son importantes para entender cómo mejorar la aplicación y cómo podría apoyar la comunicación en la vida diaria.',
        ],
      },
      resources: {
        title: 'Materiales',
        text: ['Para la comunicación diaria y el trabajo profesional.'],
      },
      exchange: {
        title: 'Intercambio profesional y colaboración',
        text: [
          '¿Desea poner Tap for Words a disposición de sus miembros o pacientes? El proyecto ayuda a asociaciones y centros a difundir la aplicación gratuita y está abierto a comentarios profesionales y a la colaboración.',
          'Son bienvenidos las asociaciones de afasia, los grupos de ayuda mutua, los hospitales, los centros de rehabilitación, los logopedas y los investigadores.',
          'Puede compartir experiencias del día a día, revisar textos en su idioma, hablar de una evaluación o pedir materiales para repartir. Todo es voluntario.',
          'Al proyecto le interesa sobre todo entender cómo se usa la aplicación en el día a día, dónde es útil y dónde necesita mejorar.',
        ],
      },
    },
    design: {
      intro: 'Los resultados de la investigación y las directrices reconocidas orientan el diseño de Tap for Words.',
      sections: [
        ['Opciones abarcables', 'Pocas casillas, de número ajustable, y una navegación previsible pretenden facilitar la orientación.'],
        ['Comunicación personal', 'Las imágenes, frases y grabaciones propias tienen en cuenta las necesidades de comunicación individuales.'],
        ['Varias formas de comunicarse', 'Las imágenes, la voz, la escritura y el dibujo ofrecen distintas maneras de expresarse.'],
        ['Uso accesible', 'Las zonas táctiles amplias y los controles claros tienen en cuenta las dificultades cognitivas y motoras.'],
        ['Comunicarse juntos', 'La tarjeta de afasia y los contenidos personales incluyen también al interlocutor.'],
      ],
      references: ['Referencias científicas', 'La investigación, las recomendaciones profesionales y los estándares de diseño figuran en la documentación científica.'],
      link: 'Documentación científica',
    },
    contact: {
      topics: 'Estos temas son de especial interés:',
      topicsList: ['Facilidad de comprensión y uso autónomo', 'Necesidades de comunicación individuales', 'Experiencias de la vida diaria', 'Posibilidades de evaluación científica'],
      privacy: 'Por favor, no envíe datos que identifiquen a pacientes ni información de salud.',
    },
  },
  pt: {
    overview: {
      intro: [
        'O Tap for Words é um recurso de comunicação para o dia a dia de adultos com afasia.',
        'Ele complementa as estratégias de comunicação existentes e o apoio profissional, com foco em simplicidade, acessibilidade e uso cotidiano.',
        'Esta página apresenta a finalidade do aplicativo, seus princípios de design, sua base científica e seus limites atuais.',
      ],
      use: {
        title: 'Uso previsto',
        text: [
          'O Tap for Words apoia a comunicação em situações do dia a dia.',
          'Pessoas com afasia podem expressar necessidades, preferências e ideias com imagens, frases lidas em voz alta, escrita e desenho.',
          'Os temas e os blocos podem ser personalizados com palavras, fotos e gravações próprias. Um cartão de afasia explica ao interlocutor o que ajuda.',
          'O aplicativo deve ser usado junto com as formas de comunicação existentes: gestos, fala, escrita, recursos de comunicação em papel e apoio do interlocutor.',
          'Ele não é um programa de treino da linguagem e não substitui a fonoaudiologia nem recursos de comunicação escolhidos para cada pessoa.',
        ],
      },
      principles: {
        title: 'Princípios de design',
        text: [
          'O design do Tap for Words busca reduzir exigências cognitivas, motoras e técnicas desnecessárias.',
          'O objetivo é que o apoio esteja disponível quando for necessário, com o menor número possível de passos.',
          'Os blocos e os temas podem ser escolhidos e organizados individualmente. A posição deles não muda até que a própria pessoa os reorganize.',
          'O aplicativo segue estes princípios:',
        ],
        list: [
          'Navegação clara e previsível',
          'Áreas de toque grandes e bem espaçadas',
          'Imagens combinadas com palavras escritas e frases lidas em voz alta',
          'Formas de uso conhecidas e estrutura uniforme',
          'Personalização conforme as necessidades de comunicação',
          'Respeito às pessoas adultas e à sua autonomia',
          'Sem necessidade de conta',
        ],
      },
      research: {
        title: 'Base científica',
        text: [
          'O Tap for Words se orienta pela pesquisa sobre afasia, comunicação aumentativa e alternativa (CAA), design acessível e interação humano-computador.',
          'Os resultados da pesquisa orientam decisões específicas de design: a apresentação das informações, o uso de imagens e texto, a simplicidade de uso e o apoio ao interlocutor.',
          'Um design orientado pela pesquisa não comprova a eficácia clínica do próprio aplicativo.',
        ],
      },
      evaluation: {
        title: 'Avaliação e limites',
        text: [
          'O Tap for Words é um recurso de comunicação desenvolvido de forma independente.',
          'Seu design se orienta pela pesquisa, mas isso não deve ser entendido como prova de eficácia clínica.',
          'O Tap for Words ainda não foi avaliado formalmente em um estudo clínico.',
          'As necessidades de comunicação variam. Se o aplicativo é adequado depende da pessoa, da situação e das estratégias de comunicação que ela já usa.',
          'O aplicativo não é adequado para chamadas de emergência, decisões médicas ou consentimentos.',
          'Comentários e uma avaliação científica são importantes para entender como o aplicativo pode ser melhorado e como poderia apoiar a comunicação no dia a dia.',
        ],
      },
      resources: {
        title: 'Materiais',
        text: ['Para a comunicação no dia a dia e o trabalho profissional.'],
      },
      exchange: {
        title: 'Troca profissional e colaboração',
        text: [
          'Você quer oferecer o Tap for Words aos seus associados ou pacientes? O projeto ajuda associações e instituições a divulgar o aplicativo gratuito e está aberto a comentários profissionais e à colaboração.',
          'São bem-vindos associações de afasia, grupos de autoajuda, hospitais, centros de reabilitação, fonoaudiólogos e pesquisadores.',
          'Você pode compartilhar experiências do dia a dia, revisar textos no seu idioma, conversar sobre uma avaliação ou pedir materiais para distribuir. Tudo é voluntário.',
          'O projeto tem interesse especial em entender como o aplicativo é usado no dia a dia, onde ele ajuda e onde precisa melhorar.',
        ],
      },
    },
    design: {
      intro: 'Resultados de pesquisa e diretrizes reconhecidas orientam o design do Tap for Words.',
      sections: [
        ['Poucas opções por vez', 'Poucos blocos, em número ajustável, e uma navegação previsível buscam facilitar a orientação.'],
        ['Comunicação pessoal', 'Imagens, frases e gravações próprias levam em conta as necessidades individuais de comunicação.'],
        ['Várias formas de comunicação', 'Imagens, voz, escrita e desenho oferecem maneiras diferentes de se expressar.'],
        ['Uso acessível', 'Áreas de toque grandes e controles claros levam em conta dificuldades cognitivas e motoras.'],
        ['Comunicar em conjunto', 'O cartão de afasia e os conteúdos pessoais também envolvem o interlocutor.'],
      ],
      references: ['Referências científicas', 'Pesquisas, recomendações profissionais e padrões de design estão listados na documentação científica.'],
      link: 'Documentação científica',
    },
    contact: {
      topics: 'Estes temas são de interesse especial:',
      topicsList: ['Facilidade de compreensão e uso independente', 'Necessidades individuais de comunicação', 'Experiências do dia a dia', 'Possibilidades de avaliação científica'],
      privacy: 'Por favor, não envie dados que identifiquem pacientes nem informações de saúde.',
    },
  },
  nl: {
    overview: {
      intro: [
        'Tap for Words is een communicatiehulpmiddel voor het dagelijks leven van volwassenen met afasie.',
        'Het is een aanvulling op bestaande communicatiestrategieën en professionele ondersteuning. Eenvoud, toegankelijkheid en dagelijks gebruik staan voorop.',
        'Hier leest u over het doel van de app, de ontwerpprincipes, de wetenschappelijke basis en de huidige beperkingen.',
      ],
      use: {
        title: 'Beoogd gebruik',
        text: [
          'Tap for Words ondersteunt communicatie in alledaagse situaties.',
          'Mensen met afasie kunnen behoeften, voorkeuren en gedachten uitdrukken met afbeeldingen, voorgelezen zinnen, schrijven en tekenen.',
          'Onderwerpen en tegels zijn aan te passen met eigen woorden, foto’s en stemopnamen. Een afasiekaart vertelt gesprekspartners wat helpt.',
          'De app is bedoeld naast bestaande manieren van communiceren: gebaren, spreken, schrijven, communicatiehulpmiddelen op papier en steun van gesprekspartners.',
          'De app is geen programma voor taaltraining en vervangt geen logopedie of persoonlijk gekozen communicatiehulpmiddelen.',
        ],
      },
      principles: {
        title: 'Ontwerpprincipes',
        text: [
          'Het ontwerp van Tap for Words is erop gericht onnodige cognitieve, motorische en technische eisen te verminderen.',
          'Het doel is dat ondersteuning er is wanneer die nodig is, met zo min mogelijk stappen.',
          'Tegels en onderwerpen zijn individueel te kiezen en te ordenen. Hun plaats blijft gelijk totdat de persoon ze zelf anders ordent.',
          'De app volgt deze principes:',
        ],
        list: [
          'Duidelijke en voorspelbare navigatie',
          'Grote aanraakvlakken met voldoende tussenruimte',
          'Afbeeldingen samen met geschreven woorden en voorgelezen zinnen',
          'Vertrouwde bediening en een vaste opbouw',
          'Aanpassing aan persoonlijke communicatiebehoeften',
          'Respect voor volwassen gebruikers en hun autonomie',
          'Geen account nodig',
        ],
      },
      research: {
        title: 'Wetenschappelijke basis',
        text: [
          'Tap for Words maakt gebruik van kennis uit onderzoek naar afasie, ondersteunde communicatie (OC), toegankelijk ontwerp en mens-computerinteractie.',
          'Onderzoeksresultaten geven richting aan afzonderlijke ontwerpkeuzes: de weergave van informatie, het gebruik van beeld en tekst, de eenvoud van de bediening en de steun voor gesprekspartners.',
          'Een ontwerp dat gebruikmaakt van kennis uit onderzoek bewijst niet dat de app zelf klinisch werkzaam is.',
        ],
      },
      evaluation: {
        title: 'Evaluatie en beperkingen',
        text: [
          'Tap for Words is een onafhankelijk ontwikkeld communicatiehulpmiddel.',
          'Het ontwerp maakt gebruik van kennis uit onderzoek, maar dat is geen bewijs van klinische werkzaamheid.',
          'Tap for Words is nog niet formeel geëvalueerd in een klinische studie.',
          'Communicatiebehoeften verschillen. Of de app geschikt is, hangt af van de persoon, de situatie en de bestaande communicatiestrategieën.',
          'De app is niet geschikt voor noodoproepen, medische beslissingen of toestemming.',
          'Feedback en verdere evaluatie zijn belangrijk om te begrijpen hoe de app beter kan en hoe de app communicatie in het dagelijks leven zou kunnen ondersteunen.',
        ],
      },
      resources: {
        title: 'Materialen',
        text: ['Voor de dagelijkse communicatie en voor professioneel gebruik.'],
      },
      exchange: {
        title: 'Professionele uitwisseling en samenwerking',
        text: [
          'Wilt u Tap for Words aanbieden aan uw leden of patiënten? Het project helpt verenigingen en instellingen om de gratis app te verspreiden en staat open voor professionele feedback en samenwerking.',
          'Afasieverenigingen, zelfhulpgroepen, ziekenhuizen, revalidatiecentra, logopedisten en onderzoekers zijn welkom.',
          'U kunt ervaringen uit het dagelijks leven delen, teksten in uw taal nakijken, een evaluatie bespreken of materiaal aanvragen om uit te delen. Alles is vrijwillig.',
          'Het project wil vooral begrijpen hoe de app in het dagelijks leven wordt gebruikt, waar de app helpt en waar verbetering nodig is.',
        ],
      },
    },
    design: {
      intro: 'Onderzoeksresultaten en erkende richtlijnen geven richting aan het ontwerp van Tap for Words.',
      sections: [
        ['Overzichtelijke keuze', 'Weinig tegels, waarvan het aantal instelbaar is, en een voorspelbare navigatie zijn bedoeld om de oriëntatie te vergemakkelijken.'],
        ['Persoonlijke communicatie', 'Eigen afbeeldingen, zinnen en stemopnamen houden rekening met individuele communicatiebehoeften.'],
        ['Meerdere manieren van communiceren', 'Afbeeldingen, spraak, schrijven en tekenen bieden verschillende mogelijkheden om zich te uiten.'],
        ['Toegankelijke bediening', 'Grote tikvlakken en duidelijke knoppen houden rekening met cognitieve en motorische beperkingen.'],
        ['Samen communiceren', 'De afasiekaart en persoonlijke gespreksinhoud betrekken ook de gesprekspartner.'],
      ],
      references: ['Wetenschappelijke referenties', 'Onderzoek, professionele aanbevelingen en ontwerpstandaarden staan in de wetenschappelijke documentatie.'],
      link: 'Wetenschappelijke documentatie',
    },
    contact: {
      topics: 'Deze onderwerpen zijn bijzonder interessant:',
      topicsList: ['Begrijpelijkheid en zelfstandig gebruik', 'Individuele communicatiebehoeften', 'Ervaringen uit het dagelijks leven', 'Mogelijkheden voor wetenschappelijke evaluatie'],
      privacy: 'Stuur geen gegevens waarmee patiënten te herkennen zijn en geen gezondheidsinformatie.',
    },
  },
  pl: {
    overview: {
      intro: [
        'Tap for Words to pomoc w codziennej komunikacji dla dorosłych z afazją.',
        'Uzupełnia dotychczasowe strategie komunikacji i wsparcie specjalistów. Najważniejsze są prostota, dostępność i codzienne użycie.',
        'Ta strona opisuje cel aplikacji, zasady projektowania, podstawy naukowe i obecne ograniczenia.',
      ],
      use: {
        title: 'Przeznaczenie',
        text: [
          'Tap for Words wspiera porozumiewanie się w codziennych sytuacjach.',
          'Osoby z afazją mogą wyrażać potrzeby, preferencje i myśli za pomocą obrazków, zdań czytanych na głos, pisania i rysowania.',
          'Tematy i kafelki można dostosować, dodając własne słowa, zdjęcia i nagrania głosu. Karta afazji wyjaśnia rozmówcy, co pomaga.',
          'Aplikacja jest przeznaczona do używania razem z dotychczasowymi sposobami komunikacji: gestami, mową, pismem, papierowymi pomocami komunikacyjnymi i wsparciem rozmówców.',
          'Nie jest programem do ćwiczenia mowy i nie zastępuje terapii logopedycznej ani indywidualnie dobranych pomocy komunikacyjnych.',
        ],
      },
      principles: {
        title: 'Zasady projektowania',
        text: [
          'Projekt Tap for Words ma ograniczać zbędne wymagania poznawcze, ruchowe i techniczne.',
          'Chodzi o to, aby wsparcie było dostępne wtedy, gdy jest potrzebne, w jak najmniejszej liczbie kroków.',
          'Kafelki i tematy można wybierać i układać indywidualnie. Ich położenie nie zmienia się, dopóki dana osoba sama ich nie ułoży na nowo.',
          'Aplikacja kieruje się tymi zasadami:',
        ],
        list: [
          'Jasna i przewidywalna nawigacja',
          'Duże pola dotyku z odpowiednimi odstępami',
          'Obrazki połączone ze słowem pisanym i zdaniami czytanymi na głos',
          'Znajoma obsługa i spójny układ',
          'Dostosowanie do indywidualnych potrzeb komunikacyjnych',
          'Szacunek dla dorosłych użytkowników i ich samodzielności',
          'Bez zakładania konta',
        ],
      },
      research: {
        title: 'Podstawy naukowe',
        text: [
          'Tap for Words czerpie z badań nad afazją, komunikacją wspomagającą i alternatywną (AAC), projektowaniem dostępnym oraz interakcją człowieka z komputerem.',
          'Wyniki badań są wskazówką przy poszczególnych decyzjach projektowych: jak przedstawiać informacje, jak używać obrazków i tekstu, jak uprościć obsługę i jak wspierać rozmówców.',
          'Projekt, który czerpie z badań, nie jest dowodem skuteczności klinicznej samej aplikacji.',
        ],
      },
      evaluation: {
        title: 'Ocena i ograniczenia',
        text: [
          'Tap for Words to niezależnie rozwijana pomoc w komunikacji.',
          'Jej projekt czerpie z badań, ale nie należy tego rozumieć jako dowodu skuteczności klinicznej.',
          'Tap for Words nie została jeszcze formalnie oceniona w badaniu klinicznym.',
          'Potrzeby komunikacyjne są różne. To, czy aplikacja będzie odpowiednia, zależy od osoby, jej dotychczasowych strategii komunikacji i sytuacji.',
          'Aplikacja nie nadaje się do wzywania pomocy w nagłych wypadkach, podejmowania decyzji medycznych ani udzielania zgody.',
          'Opinie i dalsza ocena są ważne, aby zrozumieć, jak można ulepszyć aplikację i jak mogłaby ona wspierać komunikację na co dzień.',
        ],
      },
      resources: {
        title: 'Materiały',
        text: ['Do codziennej komunikacji i pracy zawodowej.'],
      },
      exchange: {
        title: 'Wymiana doświadczeń i współpraca',
        text: [
          'Chcesz udostępnić Tap for Words członkom swojej organizacji lub pacjentom? Projekt pomaga stowarzyszeniom i placówkom w rozpowszechnianiu bezpłatnej aplikacji i jest otwarty na opinie specjalistów oraz współpracę.',
          'Zapraszamy organizacje zajmujące się afazją, grupy samopomocy, szpitale, ośrodki rehabilitacji, logopedów i badaczy.',
          'Możesz podzielić się doświadczeniami z codzienności, sprawdzić teksty w swoim języku, porozmawiać o ocenie aplikacji lub poprosić o materiały do rozdania. Wszystko jest dobrowolne.',
          'Dla projektu szczególnie ważne jest, jak aplikacja jest używana na co dzień, gdzie pomaga, a gdzie wymaga poprawy.',
        ],
      },
    },
    design: {
      intro: 'Wyniki badań i uznane wytyczne są wskazówką przy projektowaniu Tap for Words.',
      sections: [
        ['Przejrzysty wybór', 'Niewielka liczba kafelków, którą można zmienić, i przewidywalna nawigacja mają ułatwiać orientację.'],
        ['Osobista komunikacja', 'Własne obrazki, zdania i nagrania głosu uwzględniają indywidualne potrzeby komunikacyjne.'],
        ['Różne sposoby komunikacji', 'Obrazki, mowa, pisanie i rysowanie dają różne możliwości wyrażania siebie.'],
        ['Dostępna obsługa', 'Duże pola dotykowe i czytelne przyciski uwzględniają trudności poznawcze i ruchowe.'],
        ['Wspólna komunikacja', 'Karta afazji i osobiste treści rozmów angażują także rozmówcę.'],
      ],
      references: ['Źródła naukowe', 'Badania, zalecenia specjalistów i standardy projektowania są wymienione w dokumentacji naukowej.'],
      link: 'Dokumentacja naukowa',
    },
    contact: {
      topics: 'Szczególnie interesujące są te tematy:',
      topicsList: ['Zrozumiałość i samodzielne korzystanie', 'Indywidualne potrzeby komunikacyjne', 'Doświadczenia z codziennego życia', 'Możliwości oceny naukowej'],
      privacy: 'Nie przesyłaj danych pozwalających zidentyfikować pacjentów ani informacji o zdrowiu.',
    },
  },
  tr: {
    overview: {
      intro: [
        'Tap for Words, afazili yetişkinler için günlük bir iletişim yardımcısıdır.',
        'Var olan iletişim stratejilerini ve uzman desteğini tamamlar. Sadelik, erişilebilirlik ve günlük kullanım ön plandadır.',
        'Bu sayfa uygulamanın amacını, tasarım ilkelerini, bilimsel temelini ve şu anki sınırlarını açıklar.',
      ],
      use: {
        title: 'Kullanım amacı',
        text: [
          'Tap for Words günlük durumlarda iletişimi destekler.',
          'Afazili kişiler ihtiyaçlarını, tercihlerini ve düşüncelerini resimlerle, sesli okunan cümlelerle, yazarak ve çizerek ifade edebilir.',
          'Konular ve kutucuklar kişinin kendi kelimeleri, fotoğrafları ve ses kayıtlarıyla kişiselleştirilebilir. Afazi kartı, karşıdaki kişiye neyin yardımcı olduğunu anlatır.',
          'Uygulama, var olan iletişim yollarıyla birlikte kullanılmak içindir: jestler, konuşma, yazı, kâğıt üzerindeki iletişim araçları ve karşıdaki kişinin desteği.',
          'Bir dil çalışma programı değildir. Dil ve konuşma terapisinin ya da kişiye özel seçilmiş iletişim yardımcılarının yerini tutmaz.',
        ],
      },
      principles: {
        title: 'Tasarım ilkeleri',
        text: [
          'Tap for Words’ün tasarımı, gereksiz bilişsel, motor ve teknik yükleri azaltmayı amaçlar.',
          'Amaç, desteğin gerektiği anda ve olabildiğince az adımla hazır olmasıdır.',
          'Kutucuklar ve konular kişiye göre seçilip sıralanabilir. Kişi kendisi yeniden sıralayana kadar yerleri değişmez.',
          'Uygulama şu ilkeleri izler:',
        ],
        list: [
          'Anlaşılır ve öngörülebilir gezinme',
          'Büyük ve aralıklı dokunma alanları',
          'Yazılı kelimeler ve sesli okunan cümlelerle birlikte resimler',
          'Tanıdık kullanım ve tutarlı düzen',
          'Bireysel iletişim ihtiyaçlarına göre kişiselleştirme',
          'Yetişkin kullanıcılara ve özerkliklerine saygı',
          'Hesap gerekmez',
        ],
      },
      research: {
        title: 'Bilimsel temel',
        text: [
          'Tap for Words; afazi, alternatif ve destekleyici iletişim (ADİ), erişilebilir tasarım ve insan-bilgisayar etkileşimi alanlarındaki araştırmalardan yararlanır.',
          'Araştırma bulguları tek tek tasarım kararlarına yön verir: bilgilerin sunumu, resim ve metin kullanımı, kullanım kolaylığı ve karşıdaki kişiye destek.',
          'Tasarımın araştırmalardan yararlanması, uygulamanın kendisinin klinik etkisini kanıtlamaz.',
        ],
      },
      evaluation: {
        title: 'Değerlendirme ve sınırlar',
        text: [
          'Tap for Words, bağımsız olarak geliştirilen bir iletişim yardımcısıdır.',
          'Tasarımı araştırmalardan yararlanır, ancak bu klinik etkinin kanıtı olarak anlaşılmamalıdır.',
          'Tap for Words henüz klinik bir çalışmada sistematik biçimde değerlendirilmedi.',
          'İletişim ihtiyaçları kişiden kişiye değişir. Uygulamanın uygun olup olmadığı kişiye, duruma ve var olan iletişim stratejilerine bağlıdır.',
          'Uygulama acil çağrılar, tıbbi kararlar ya da onay vermek için uygun değildir.',
          'Geri bildirimler ve bilimsel bir değerlendirme, uygulamanın nasıl geliştirilebileceğini ve günlük iletişimi nasıl destekleyebileceğini anlamak için önemlidir.',
        ],
      },
      resources: {
        title: 'Materyaller',
        text: ['Günlük iletişim ve mesleki kullanım için.'],
      },
      exchange: {
        title: 'Mesleki görüş alışverişi ve iş birliği',
        text: [
          'Tap for Words’ü üyelerinize veya hastalarınıza sunmak ister misiniz? Proje, derneklerin ve kurumların bu ücretsiz uygulamayı paylaşmasına destek olur; mesleki geri bildirimlere ve iş birliğine açıktır.',
          'Afazi dernekleri, öz yardım grupları, hastaneler, rehabilitasyon merkezleri, dil ve konuşma terapistleri ve araştırmacılar davetlidir.',
          'Günlük hayattan deneyimlerinizi paylaşabilir, kendi dilinizdeki metinleri kontrol edebilir, bir değerlendirme hakkında konuşabilir veya dağıtmak için materyal isteyebilirsiniz. Hepsi gönüllüdür.',
          'Proje için özellikle uygulamanın günlük hayatta nasıl kullanıldığı, nerede yardımcı olduğu ve nerede geliştirilmesi gerektiği önemlidir.',
        ],
      },
    },
    design: {
      intro: 'Araştırma bulguları ve kabul görmüş kılavuzlar Tap for Words’ün tasarımına yol gösterir.',
      sections: [
        ['Az ve öz seçenek', 'Sayısı ayarlanabilen az sayıda kutucuk ve öngörülebilir gezinme, yön bulmayı kolaylaştırmayı amaçlar.'],
        ['Kişisel iletişim', 'Kişinin kendi resimleri, cümleleri ve ses kayıtları bireysel iletişim ihtiyaçlarını dikkate alır.'],
        ['Birden fazla iletişim yolu', 'Resimler, sesli okuma, yazma ve çizim, kendini anlatmak için farklı yollar sunar.'],
        ['Erişilebilir kullanım', 'Büyük dokunma alanları ve açık düğmeler bilişsel ve motor güçlükleri dikkate alır.'],
        ['Birlikte iletişim', 'Afazi kartı ve kişisel konuşma içerikleri karşıdaki kişiyi de iletişime katar.'],
      ],
      references: ['Bilimsel kaynaklar', 'Araştırmalar, mesleki öneriler ve tasarım standartları bilimsel belgelerde listelenir.'],
      link: 'Bilimsel belgeler',
    },
    contact: {
      topics: 'Şu konular özellikle ilgi çekicidir:',
      topicsList: ['Anlaşılırlık ve bağımsız kullanım', 'Bireysel iletişim ihtiyaçları', 'Günlük hayattan deneyimler', 'Bilimsel değerlendirme olanakları'],
      privacy: 'Lütfen hastaların kimliğini belli eden veriler ya da sağlık bilgileri göndermeyin.',
    },
  },
  uk: {
    overview: {
      intro: [
        'Tap for Words є засобом щоденного спілкування для дорослих з афазією.',
        'Він доповнює наявні стратегії спілкування та підтримку фахівців. Головне тут простота, доступність і щоденне використання.',
        'На цій сторінці описано мету застосунку, принципи дизайну, наукове підґрунтя та наявні обмеження.',
      ],
      use: {
        title: 'Призначення',
        text: [
          'Tap for Words підтримує спілкування у щоденних ситуаціях.',
          'Люди з афазією можуть висловлювати потреби, уподобання й думки за допомогою малюнків, озвучених фраз, письма й малювання.',
          'Теми й плитки можна доповнити власними словами, фото й записами голосу. Картка афазії пояснює співрозмовникові, що допомагає.',
          'Застосунок призначено для використання разом з наявними способами спілкування: жестами, мовленням, письмом, паперовими засобами спілкування та підтримкою співрозмовника.',
          'Це не програма для тренування мовлення. Застосунок не замінює логопедичну терапію чи індивідуально підібрані засоби спілкування.',
        ],
      },
      principles: {
        title: 'Принципи дизайну',
        text: [
          'Дизайн Tap for Words має зменшувати зайві когнітивні, моторні й технічні вимоги.',
          'Мета в тому, щоб підтримка була доступна тоді, коли вона потрібна, за якомога меншу кількість кроків.',
          'Плитки й теми можна вибирати й упорядковувати індивідуально. Їхнє розташування не змінюється, доки людина сама його не змінить.',
          'Застосунок дотримується таких принципів:',
        ],
        list: [
          'Чітка й передбачувана навігація',
          'Великі зони дотику з достатніми відстанями',
          'Малюнки разом із написаними словами й озвученими фразами',
          'Звичне користування та єдина будова сторінок',
          'Пристосування до індивідуальних потреб у спілкуванні',
          'Повага до дорослих користувачів та їхньої самостійності',
          'Без облікового запису',
        ],
      },
      research: {
        title: 'Наукове підґрунтя',
        text: [
          'Tap for Words спирається на дослідження афазії, альтернативної та додаткової комунікації (АДК), доступного дизайну та взаємодії людини з комп’ютером.',
          'Результати досліджень допомагають ухвалювати окремі рішення щодо дизайну: як подавати інформацію, як використовувати малюнки й текст, як спростити користування і як підтримати співрозмовника.',
          'Дизайн, що спирається на дослідження, не доводить клінічної ефективності самого застосунку.',
        ],
      },
      evaluation: {
        title: 'Оцінювання та обмеження',
        text: [
          'Tap for Words є незалежно розробленим засобом спілкування.',
          'Його дизайн спирається на дослідження, але це не слід вважати доказом клінічної ефективності.',
          'Tap for Words ще не проходив формального оцінювання в клінічному дослідженні.',
          'Потреби у спілкуванні різні. Чи підходить застосунок, залежить від людини, її наявних стратегій спілкування та ситуації.',
          'Застосунок не підходить для екстрених викликів, медичних рішень чи надання згоди.',
          'Відгуки й подальше оцінювання важливі, щоб зрозуміти, як поліпшити застосунок і як він міг би підтримувати щоденне спілкування.',
        ],
      },
      resources: {
        title: 'Матеріали',
        text: ['Для щоденного спілкування та професійної роботи.'],
      },
      exchange: {
        title: 'Професійний обмін і співпраця',
        text: [
          'Бажаєте запропонувати Tap for Words членам своєї організації чи пацієнтам? Проєкт допомагає об’єднанням і закладам поширювати безкоштовний застосунок і відкритий до фахових відгуків та співпраці.',
          'Запрошуємо організації людей з афазією, групи взаємодопомоги, лікарні, реабілітаційні центри, логопедів і дослідників.',
          'Ви можете поділитися повсякденним досвідом, перевірити тексти своєю мовою, обговорити оцінювання або попросити матеріали для поширення. Усе це добровільно.',
          'Для проєкту особливо важливо зрозуміти, як застосунком користуються щодня, де він допомагає, а де його треба поліпшити.',
        ],
      },
    },
    design: {
      intro: 'Результати досліджень і визнані настанови є орієнтиром для дизайну Tap for Words.',
      sections: [
        ['Невеликий вибір', 'Невелика кількість плиток, яку можна змінити, і передбачувана навігація мають полегшити орієнтування.'],
        ['Особисте спілкування', 'Власні зображення, речення й записи голосу враховують індивідуальні потреби у спілкуванні.'],
        ['Різні способи спілкування', 'Малюнки, озвучення, письмо й малювання дають різні можливості висловитися.'],
        ['Доступне користування', 'Великі ділянки для дотику й чіткі кнопки враховують когнітивні та моторні труднощі.'],
        ['Спілкуватися разом', 'Картка афазії та особистий зміст розмов залучають і співрозмовника.'],
      ],
      references: ['Наукові джерела', 'Дослідження, фахові рекомендації та стандарти дизайну наведено в науковій документації.'],
      link: 'Наукова документація',
    },
    contact: {
      topics: 'Особливо цікаві такі теми:',
      topicsList: ['Зрозумілість і самостійне користування', 'Індивідуальні потреби у спілкуванні', 'Досвід щоденного життя', 'Можливості наукового оцінювання'],
      privacy: 'Будь ласка, не надсилайте даних, за якими можна впізнати пацієнтів, або відомостей про здоров’я.',
    },
  },
  ru: {
    overview: {
      intro: [
        'Tap for Words является средством повседневного общения для взрослых с афазией.',
        'Оно дополняет имеющиеся стратегии общения и поддержку специалистов. Главное здесь простота, доступность и повседневное использование.',
        'На этой странице описаны цель приложения, принципы дизайна, научная основа и нынешние ограничения.',
      ],
      use: {
        title: 'Назначение',
        text: [
          'Tap for Words поддерживает общение в повседневных ситуациях.',
          'Люди с афазией могут выражать потребности, предпочтения и мысли с помощью картинок, озвученных фраз, письма и рисования.',
          'Темы и плитки можно дополнить своими словами, фото и записями голоса. Карточка афазии объясняет собеседнику, что помогает.',
          'Приложение предназначено для использования вместе с имеющимися способами общения: жестами, речью, письмом, бумажными средствами общения и поддержкой собеседника.',
          'Это не программа для тренировки речи. Приложение не заменяет занятия с логопедом и индивидуально подобранные средства общения.',
        ],
      },
      principles: {
        title: 'Принципы дизайна',
        text: [
          'Дизайн Tap for Words призван уменьшить лишние когнитивные, двигательные и технические требования.',
          'Цель в том, чтобы поддержка была доступна тогда, когда она нужна, за как можно меньшее число шагов.',
          'Плитки и темы можно выбирать и упорядочивать индивидуально. Их расположение не меняется, пока человек сам его не изменит.',
          'Приложение следует таким принципам:',
        ],
        list: [
          'Понятная и предсказуемая навигация',
          'Крупные зоны касания с достаточными промежутками',
          'Картинки вместе с написанными словами и озвученными фразами',
          'Привычное управление и единое устройство страниц',
          'Настройка под индивидуальные потребности в общении',
          'Уважение к взрослым пользователям и их самостоятельности',
          'Без учётной записи',
        ],
      },
      research: {
        title: 'Научная основа',
        text: [
          'Tap for Words опирается на исследования афазии, альтернативной и дополнительной коммуникации (АДК), доступного дизайна и взаимодействия человека с компьютером.',
          'Результаты исследований помогают принимать отдельные решения о дизайне: как подавать информацию, как использовать картинки и текст, как упростить управление и как поддержать собеседника.',
          'Дизайн с опорой на исследования не доказывает клинической эффективности самого приложения.',
        ],
      },
      evaluation: {
        title: 'Оценка и ограничения',
        text: [
          'Tap for Words является независимо разработанным средством общения.',
          'Его дизайн опирается на исследования, но это не следует считать доказательством клинической эффективности.',
          'Tap for Words ещё не проходило формальной оценки в клиническом исследовании.',
          'Потребности в общении различны. Подходит ли приложение, зависит от человека, его имеющихся стратегий общения и ситуации.',
          'Приложение не подходит для экстренных вызовов, медицинских решений и выражения согласия.',
          'Отзывы и дальнейшая оценка важны, чтобы понять, как улучшить приложение и как оно могло бы поддерживать повседневное общение.',
        ],
      },
      resources: {
        title: 'Материалы',
        text: ['Для повседневного общения и профессиональной работы.'],
      },
      exchange: {
        title: 'Профессиональный обмен и сотрудничество',
        text: [
          'Хотите предложить Tap for Words участникам вашей организации или пациентам? Проект помогает объединениям и учреждениям распространять бесплатное приложение и открыт для профессиональных отзывов и сотрудничества.',
          'Приглашаем организации людей с афазией, группы взаимопомощи, больницы, реабилитационные центры, логопедов и исследователей.',
          'Вы можете поделиться повседневным опытом, проверить тексты на своём языке, обсудить оценку приложения или запросить материалы для распространения. Всё это добровольно.',
          'Для проекта особенно важно понять, как приложение используют в повседневной жизни, где оно помогает, а где его нужно улучшить.',
        ],
      },
    },
    design: {
      intro: 'Результаты исследований и признанные рекомендации служат ориентиром для дизайна Tap for Words.',
      sections: [
        ['Небольшой выбор', 'Небольшое число плиток, которое можно изменить, и предсказуемая навигация призваны облегчить ориентацию.'],
        ['Личное общение', 'Свои изображения, предложения и записи голоса учитывают индивидуальные потребности в общении.'],
        ['Разные способы общения', 'Картинки, озвучивание, письмо и рисование дают разные возможности выразить себя.'],
        ['Доступное управление', 'Крупные области касания и чёткие кнопки учитывают когнитивные и моторные трудности.'],
        ['Общаться вместе', 'Карточка афазии и личное содержание разговоров вовлекают и собеседника.'],
      ],
      references: ['Научные источники', 'Исследования, профессиональные рекомендации и стандарты дизайна перечислены в научной документации.'],
      link: 'Научная документация',
    },
    contact: {
      topics: 'Особенно интересны такие темы:',
      topicsList: ['Понятность и самостоятельное использование', 'Индивидуальные потребности в общении', 'Опыт повседневной жизни', 'Возможности научной оценки'],
      privacy: 'Пожалуйста, не присылайте данные, по которым можно установить личность пациентов, а также сведения о здоровье.',
    },
  },
  zh: {
    overview: {
      intro: ['Tap for Words 是为成年失语症人士设计的日常沟通工具。', '它补充现有的沟通策略和专业支持，注重简单、无障碍和日常使用。', '这一页说明应用的用途、设计原则、研究基础和目前的局限。'],
      use: {
        title: '用途',
        text: [
          'Tap for Words 支持日常情境中的沟通。',
          '失语症人士可以用图片、朗读的句子、写字和画画，表达需要、喜好和想法。',
          '主题和图卡可以加入自己的词语、照片和录音。失语症卡片告诉对方怎样做会有帮助。',
          '这款应用应与现有的沟通方式一起使用，包括手势、说话、写字、纸质沟通工具和沟通伙伴的支持。',
          '它不是语言训练程序，不能代替言语治疗，也不能代替为个人选配的沟通工具。',
        ],
      },
      principles: {
        title: '设计原则',
        text: ['Tap for Words 的设计着重减少不必要的认知、动作和技术负担。', '目标是在需要的时候，用尽可能少的步骤提供沟通支持。', '图卡和主题可以按个人需要选择和排列。在本人重新排列之前，它们的位置保持不变。', '应用遵循以下原则：'],
        list: ['导航清楚、可以预料', '触摸区域大，间距足够', '图片配有文字和朗读的句子', '操作方式熟悉，页面布局一致', '可按个人沟通需要调整', '尊重成年使用者和他们的自主权', '不需要账户'],
      },
      research: {
        title: '研究基础',
        text: ['Tap for Words 参考了失语症、辅助沟通（AAC）、无障碍设计和人机交互方面的研究。', '研究结果用来指导具体的设计决定，包括信息的呈现、图片和文字的使用、操作的简单程度，以及对沟通伙伴的支持。', '设计参考了研究，并不能证明应用本身的临床效果。'],
      },
      evaluation: {
        title: '评估与局限',
        text: [
          'Tap for Words 是独立开发的沟通工具。',
          '它的设计参考了研究，但这不应被理解为临床效果的证明。',
          'Tap for Words 尚未在临床研究中接受正式评估。',
          '每个人的沟通需要不同。应用是否合适，取决于使用者、情境和现有的沟通策略。',
          '这款应用不适合用于紧急呼救、医疗决定或签字同意。',
          '意见和进一步的评估很重要，有助于了解怎样改进应用，以及它可能怎样支持日常沟通。',
        ],
      },
      resources: {
        title: '资料',
        text: ['供日常沟通和专业工作使用。'],
      },
      exchange: {
        title: '专业交流与合作',
        text: [
          '您想把 Tap for Words 提供给您的会员或患者吗？本项目支持协会和机构推广这款免费应用，也欢迎专业意见与合作。',
          '欢迎失语症协会、互助小组、医院、康复机构、言语治疗师和研究人员参与。',
          '您可以分享日常使用经验、检查您所用语言的文字、讨论评估，或者索取可供分发的材料。一切均属自愿。',
          '本项目特别希望了解：应用在日常生活中怎样使用，哪些地方有帮助，哪些地方需要改进。',
        ],
      },
    },
    design: {
      intro: '研究结果和公认的指南为 Tap for Words 的设计提供参考。',
      sections: [
        ['选项少而清楚', '图卡不多，数量可调，导航方式固定，目的是让人更容易找到方向。'],
        ['个人化的沟通', '自己的图片、句子和录音，照顾到每个人不同的沟通需要。'],
        ['多种沟通方式', '图片、朗读、书写和画画，提供了不同的表达方式。'],
        ['无障碍操作', '较大的点按区域和清楚的按钮，考虑到认知和动作上的困难。'],
        ['一起沟通', '失语症卡片和个人的谈话内容，也让对方参与进来。'],
      ],
      references: ['科学参考资料', '相关研究、专业建议和设计标准，都列在科学文档中。'],
      link: '科学文档',
    },
    contact: {
      topics: '以下主题特别受关注：',
      topicsList: ['是否易懂、能否独立使用', '每个人的沟通需要', '日常生活中的经验', '进行科学评估的可能'],
      privacy: '请不要提交可以识别患者身份的数据或健康信息。',
    },
  },
};

/** “Tap for Words has not yet been formally evaluated in a clinical study.” Change it only when a study exists. */
export const notEvaluated = (language: Language) => PROFESSIONAL_TEXTS[language].overview.evaluation.text[2]!;

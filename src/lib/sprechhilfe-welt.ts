/**
 * Gemeinsame Konfiguration der eigenständigen Sprechhilfe-Produktwelt (DE, FR, IT, EN, SV):
 * einheitliche Navigation, Sprachpfade je Bereich, Footer und Kontaktseite.
 */
import { SPRECHHILFE_BASEN, SPRECHHILFE_NAMEN, SPRACHEN, type Sprache } from './sprechhilfe-basen';

export type ProduktBereich = 'anwendung' | 'ueber' | 'forschung' | 'kontakt';

export interface WeltTexte {
  produktName: string;
  navLabel: string;
  nav: { anwendung: string; ueber: string; forschung: string };
  spracheLabel: string;
  pfade: { anwendung: string; ueber: string; forschung: string; kontakt: string };
  forschungFremdsprache: boolean;
  fuss: {
    anbieter: string;
    anbieterPfad: string;
    abgrenzung: string;
    kontakt: string;
    datenschutz: string;
    impressum: string;
  };
  kontaktseite: {
    title: string;
    description: string;
    ueberschrift: string;
    einleitung: string;
    fachTitel: string;
    fachText: string;
    formularHinweis: string;
    formularLink: string;
    zurueck: string;
    formular: {
      titel: string;
      nachrichtLabel: string;
      nameLabel: string;
      emailLabel: string;
      senden: string;
      sendet: string;
      leer: string;
      emailFalsch: string;
      fehler: string;
      danke: string;
    };
  };
}

export const SPRECHHILFE_WELT: Record<Sprache, WeltTexte> = {
  de: {
    produktName: 'Tap for Words',
    navLabel: 'Bereiche der Sprechhilfe',
    nav: { anwendung: 'Anwendung', ueber: 'Über die Sprechhilfe', forschung: 'Forschung & Erprobung' },
    spracheLabel: 'Sprache wählen',
    pfade: {
      anwendung: SPRECHHILFE_BASEN.de,
      ueber: '/ueber-die-sprechhilfe/',
      forschung: '/sprechhilfe-hintergrund/',
      kontakt: '/sprechhilfe-kontakt/',
    },
    forschungFremdsprache: false,
    fuss: {
      anbieter: 'Ursprünglich initiiert vom Schlaganfall Navigator',
      anbieterPfad: 'https://schlaganfall-navigator.de/?von=tapforwords',
      abgrenzung: 'Kommunikationshilfe, kein Therapieangebot.',
      kontakt: 'Kontakt',
      datenschutz: 'Datenschutz',
      impressum: 'Impressum',
    },
    kontaktseite: {
      title: 'Kontakt und Rückmeldung: Sprechhilfe bei Aphasie',
      description: 'Rückmeldungen, fachliche Einschätzungen und Fragen zur Sprechhilfe bei Aphasie von Schlaganfall Navigator.',
      ueberschrift: 'Kontakt und Rückmeldung',
      einleitung: 'Sie haben die Sprechhilfe ausprobiert oder möchten sie fachlich begleiten? Wir freuen uns über Ihre Rückmeldung.',
      fachTitel: 'Für Fachleute und Einrichtungen',
      fachText: 'Wir freuen uns über Hinweise zur Gebrauchstauglichkeit, fachliche Einschätzungen, Ideen zur Erprobung und Beiträge zu weiteren Sprachfassungen.',
      formularHinweis: 'Alternativ können Sie auch das',
      formularLink: 'Rückmeldeformular in der Anwendung',
      zurueck: 'Zur Anwendung',
      formular: {
        titel: 'Nachricht schreiben',
        nachrichtLabel: 'Ihre Nachricht',
        nameLabel: 'Ihr Name (freiwillig)',
        emailLabel: 'Ihre E-Mail-Adresse, falls Sie eine Antwort möchten',
        senden: 'Nachricht senden',
        sendet: 'Wird gesendet …',
        leer: 'Bitte schreiben Sie Ihre Nachricht.',
        emailFalsch: 'Bitte prüfen Sie Ihre E-Mail-Adresse, zum Beispiel name@beispiel.de.',
        fehler: 'Das hat nicht geklappt. Bitte versuchen Sie es später noch einmal oder schreiben Sie an contact@tapforwords.app.',
        danke: 'Vielen Dank für Ihre Nachricht! Wir lesen jede Rückmeldung.',
      },
    },
  },
  en: {
    produktName: 'Tap for Words',
    navLabel: 'Communication aid sections',
    nav: { anwendung: 'Communication aid', ueber: 'About', forschung: 'Research & evaluation' },
    spracheLabel: 'Choose language',
    pfade: {
      anwendung: SPRECHHILFE_BASEN.en,
      ueber: '/en/about-the-communication-aid/',
      forschung: '/en/communication-aid-background/',
      kontakt: '/en/communication-aid-contact/',
    },
    forschungFremdsprache: false,
    fuss: {
      anbieter: 'Originally initiated by Schlaganfall Navigator',
      anbieterPfad: 'https://schlaganfall-navigator.de/en/about/',
      abgrenzung: 'Communication aid, not a therapy tool.',
      kontakt: 'Contact',
      datenschutz: 'Privacy',
      impressum: 'Legal notice',
    },
    kontaktseite: {
      title: 'Contact and feedback: Communication aid for aphasia',
      description: 'Feedback, clinical input and questions about the communication aid for aphasia by Schlaganfall Navigator.',
      ueberschrift: 'Contact and feedback',
      einleitung: 'Have you tried the communication aid or would you like to review it from a clinical perspective? We welcome your feedback.',
      fachTitel: 'For clinicians and organisations',
      fachText: 'We welcome usability observations, clinical feedback, testing ideas and contributions to additional language versions.',
      formularHinweis: 'Alternatively, you can use the',
      formularLink: 'feedback form inside the app',
      zurueck: 'Back to the communication aid',
      formular: {
        titel: 'Send a message',
        nachrichtLabel: 'Your message',
        nameLabel: 'Your name (optional)',
        emailLabel: 'Your email address, if you would like a reply',
        senden: 'Send message',
        sendet: 'Sending…',
        leer: 'Please enter your message.',
        emailFalsch: 'Please check your email address, for example name@example.com.',
        fehler: 'Something went wrong. Please try again later or email contact@tapforwords.app.',
        danke: 'Thank you for your message! We read every piece of feedback.',
      },
    },
  },
  fr: {
    produktName: 'Tap for Words',
    navLabel: 'Rubriques de l’aide à la communication',
    nav: { anwendung: 'Application', ueber: 'À propos', forschung: 'Recherche et évaluation' },
    spracheLabel: 'Choisir la langue',
    pfade: {
      anwendung: SPRECHHILFE_BASEN.fr,
      ueber: '/fr/a-propos-aide-a-la-communication/',
      forschung: '/fr/aide-a-la-communication-contexte/',
      kontakt: '/fr/aide-a-la-communication-contact/',
    },
    forschungFremdsprache: false,
    fuss: {
      anbieter: 'Initié à l’origine par Schlaganfall Navigator',
      anbieterPfad: 'https://schlaganfall-navigator.de/fr/a-propos/',
      abgrenzung: 'Aide à la communication, pas un outil de thérapie.',
      kontakt: 'Contact',
      datenschutz: 'Confidentialité',
      impressum: 'Mentions légales',
    },
    kontaktseite: {
      title: 'Contact et avis : Aide à la communication pour l’aphasie',
      description: 'Retours d’expérience, avis professionnels et questions sur l’aide à la communication pour l’aphasie de Schlaganfall Navigator.',
      ueberschrift: 'Contact et avis',
      einleitung: 'Vous avez essayé l’aide à la communication ou souhaitez l’évaluer sur le plan professionnel ? Nous serons ravis de recevoir votre avis.',
      fachTitel: 'Pour les professionnels et les structures',
      fachText: 'Nous accueillons volontiers les retours sur l’ergonomie, les avis cliniques, les propositions d’expérimentation et les contributions à d’autres langues.',
      formularHinweis: 'Vous pouvez également utiliser le',
      formularLink: 'formulaire d’avis dans l’application',
      zurueck: 'Retour à l’application',
      formular: {
        titel: 'Écrire un message',
        nachrichtLabel: 'Votre message',
        nameLabel: 'Votre nom (facultatif)',
        emailLabel: 'Votre adresse e-mail, si vous souhaitez une réponse',
        senden: 'Envoyer le message',
        sendet: 'Envoi en cours…',
        leer: 'Veuillez écrire votre message.',
        emailFalsch: 'Veuillez vérifier votre adresse e-mail, par exemple nom@exemple.fr.',
        fehler: 'L’envoi a échoué. Veuillez réessayer plus tard ou écrire à contact@tapforwords.app.',
        danke: 'Merci pour votre message ! Nous lisons chaque retour.',
      },
    },
  },
  it: {
    produktName: 'Tap for Words',
    navLabel: 'Sezioni dell’aiuto alla comunicazione',
    nav: { anwendung: 'Applicazione', ueber: 'Informazioni', forschung: 'Ricerca e valutazione' },
    spracheLabel: 'Scegli la lingua',
    pfade: {
      anwendung: SPRECHHILFE_BASEN.it,
      ueber: '/it/informazioni-aiuto-alla-comunicazione/',
      forschung: '/en/communication-aid-background/',
      kontakt: '/it/contatto-aiuto-alla-comunicazione/',
    },
    forschungFremdsprache: true,
    fuss: {
      anbieter: 'Iniziato originariamente da Schlaganfall Navigator',
      anbieterPfad: 'https://schlaganfall-navigator.de/?von=tapforwords',
      abgrenzung: 'Aiuto alla comunicazione, non è uno strumento terapeutico.',
      kontakt: 'Contatto',
      datenschutz: 'Privacy',
      impressum: 'Note legali',
    },
    kontaktseite: {
      title: 'Contatto e feedback: Aiuto alla comunicazione per l’afasia',
      description: 'Osservazioni, pareri professionali e domande sull’aiuto alla comunicazione per l’afasia di Schlaganfall Navigator.',
      ueberschrift: 'Contatto e feedback',
      einleitung: 'Ha provato l’aiuto alla comunicazione o desidera valutarlo dal punto di vista professionale? Saremo lieti di ricevere un Suo riscontro.',
      fachTitel: 'Per professionisti ed enti',
      fachText: 'Accogliamo con piacere segnalazioni sull’usabilità, pareri clinici, idee per la sperimentazione e contributi per altre lingue.',
      formularHinweis: 'In alternativa può utilizzare il',
      formularLink: 'modulo di feedback nell’applicazione',
      zurueck: 'Torna all’applicazione',
      formular: {
        titel: 'Scrivi un messaggio',
        nachrichtLabel: 'Il Suo messaggio',
        nameLabel: 'Il Suo nome (facoltativo)',
        emailLabel: 'Il Suo indirizzo e-mail, se desidera una risposta',
        senden: 'Invia messaggio',
        sendet: 'Invio in corso…',
        leer: 'Inserisca un messaggio.',
        emailFalsch: 'Controlli il Suo indirizzo e-mail, ad esempio nome@esempio.it.',
        fehler: 'Invio non riuscito. Riprovi più tardi o scriva a contact@tapforwords.app.',
        danke: 'Grazie per il Suo messaggio! Leggiamo ogni riscontro.',
      },
    },
  },
  sv: {
    produktName: 'Tap for Words',
    navLabel: 'Avsnitt i samtalsstödet',
    nav: { anwendung: 'Användning', ueber: 'Om samtalsstödet', forschung: 'Forskning och utprovning' },
    spracheLabel: 'Välj språk',
    pfade: {
      anwendung: SPRECHHILFE_BASEN.sv,
      ueber: '/sv/om-samtalsstod/',
      forschung: '/en/communication-aid-background/',
      kontakt: '/sv/kontakt-samtalsstod/',
    },
    forschungFremdsprache: true,
    fuss: {
      anbieter: 'Ursprungligen initierat av Schlaganfall Navigator',
      anbieterPfad: 'https://schlaganfall-navigator.de/?von=tapforwords',
      abgrenzung: 'Samtalsstöd, inget terapiverktyg.',
      kontakt: 'Kontakt',
      datenschutz: 'Integritet',
      impressum: 'Juridisk information',
    },
    kontaktseite: {
      title: 'Kontakt och synpunkter: Samtalsstöd vid afasi',
      description: 'Synpunkter, fackmässig återkoppling och frågor om samtalsstödet vid afasi från Schlaganfall Navigator.',
      ueberschrift: 'Kontakt och synpunkter',
      einleitung: 'Har du provat samtalsstödet eller vill du ge fackmässig återkoppling? Vi tar gärna emot dina synpunkter.',
      fachTitel: 'För vårdpersonal och föreningar',
      fachText: 'Vi välkomnar synpunkter på användbarhet, klinisk bedömning, förslag på utprovning och bidrag till fler språkversioner.',
      formularHinweis: 'Alternativt kan du använda',
      formularLink: 'synpunktsformuläret i verktyget',
      zurueck: 'Tillbaka till verktyget',
      formular: {
        titel: 'Skriv ett meddelande',
        nachrichtLabel: 'Ditt meddelande',
        nameLabel: 'Ditt namn (valfritt)',
        emailLabel: 'Din e-postadress, om du vill ha svar',
        senden: 'Skicka meddelande',
        sendet: 'Skickar…',
        leer: 'Skriv ett meddelande.',
        emailFalsch: 'Kontrollera din e-postadress, till exempel namn@exempel.se.',
        fehler: 'Det gick inte att skicka. Försök igen senare eller mejla contact@tapforwords.app.',
        danke: 'Tack för ditt meddelande! Vi läser alla synpunkter.',
      },
    },
  },
  es: {
    produktName: 'Tap for Words',
    navLabel: 'Secciones de la ayuda',
    nav: { anwendung: 'Aplicación', ueber: 'Sobre la ayuda', forschung: 'Investigación y evaluación' },
    spracheLabel: 'Elegir idioma',
    pfade: {
      anwendung: SPRECHHILFE_BASEN.es,
      ueber: '/es/sobre-ayuda-para-hablar/',
      forschung: '/en/communication-aid-background/',
      kontakt: '/es/contacto-ayuda-para-hablar/',
    },
    forschungFremdsprache: true,
    fuss: {
      anbieter: 'Iniciado originalmente por Schlaganfall Navigator',
      anbieterPfad: 'https://schlaganfall-navigator.de/?von=tapforwords',
      abgrenzung: 'Ayuda de comunicación diaria. No es un tratamiento.',
      kontakt: 'Contacto',
      datenschutz: 'Privacidad',
      impressum: 'Aviso legal',
    },
    kontaktseite: {
      title: 'Contacto y comentarios: Ayuda para hablar en afasia',
      description: 'Comentarios, valoración clínica y preguntas sobre la ayuda para hablar en afasia de Schlaganfall Navigator.',
      ueberschrift: 'Contacto y comentarios',
      einleitung: '¿Ha probado la ayuda para hablar o desea aportar comentarios profesionales? Sus observaciones son bienvenidas.',
      fachTitel: 'Para profesionales y asociaciones',
      fachText: 'Agradecemos comentarios sobre usabilidad, valoración clínica, propuestas de evaluación y colaboración en la revisión lingüística de nuevas versiones.',
      formularHinweis: 'También puede usar el',
      formularLink: 'formulario de comentarios dentro de la aplicación',
      zurueck: 'Volver a la aplicación',
      formular: {
        titel: 'Escribir un mensaje',
        nachrichtLabel: 'Su mensaje',
        nameLabel: 'Su nombre (opcional)',
        emailLabel: 'Su correo electrónico, si desea una respuesta',
        senden: 'Enviar mensaje',
        sendet: 'Enviando…',
        leer: 'Por favor, escriba su mensaje.',
        emailFalsch: 'Revise su correo electrónico, por ejemplo nombre@ejemplo.es.',
        fehler: 'No se pudo enviar. Inténtelo de nuevo más tarde o escriba a contact@tapforwords.app.',
        danke: '¡Gracias por su mensaje! Leemos todos los comentarios.',
      },
    },
  },
  pt: {
    produktName: 'Tap for Words',
    navLabel: 'Seções da ajuda',
    nav: { anwendung: 'Aplicativo', ueber: 'Sobre a ajuda', forschung: 'Pesquisa e avaliação' },
    spracheLabel: 'Escolher idioma',
    pfade: {
      anwendung: SPRECHHILFE_BASEN.pt,
      ueber: '/pt/sobre-ajuda-para-falar/',
      forschung: '/en/communication-aid-background/',
      kontakt: '/pt/contato-ajuda-para-falar/',
    },
    forschungFremdsprache: true,
    fuss: {
      anbieter: 'Iniciado originalmente pelo Schlaganfall Navigator',
      anbieterPfad: 'https://schlaganfall-navigator.de/?von=tapforwords',
      abgrenzung: 'Ajuda de comunicação diária. Não é terapia.',
      kontakt: 'Contato',
      datenschutz: 'Privacidade',
      impressum: 'Aviso legal',
    },
    kontaktseite: {
      title: 'Contato e retorno: Ajuda para falar na afasia',
      description: 'Comentários, avaliação clínica e dúvidas sobre a ajuda para falar na afasia do Schlaganfall Navigator.',
      ueberschrift: 'Contato e retorno',
      einleitung: 'Você testou a ajuda para falar ou gostaria de enviar um retorno profissional? Suas sugestões são bem-vindas.',
      fachTitel: 'Para profissionais e associações',
      fachText: 'Recebemos com satisfação comentários sobre usabilidade, avaliação fonoaudiológica ou clínica, propostas de teste e revisão linguística (pt-BR e pt-PT).',
      formularHinweis: 'Se preferir, você também pode usar o',
      formularLink: 'formulário de retorno dentro do aplicativo',
      zurueck: 'Voltar para o aplicativo',
      formular: {
        titel: 'Escrever uma mensagem',
        nachrichtLabel: 'Sua mensagem',
        nameLabel: 'Seu nome (opcional)',
        emailLabel: 'Seu e-mail, caso queira uma resposta',
        senden: 'Enviar mensagem',
        sendet: 'Enviando…',
        leer: 'Por favor, escreva sua mensagem.',
        emailFalsch: 'Verifique seu e-mail, por exemplo nome@exemplo.com.',
        fehler: 'Não foi possível enviar. Tente novamente mais tarde ou escreva para contact@tapforwords.app.',
        danke: 'Obrigado pela sua mensagem! Lemos cada retorno.',
      },
    },
  },
  nl: {
    produktName: 'Tap for Words',
    navLabel: 'Onderdelen van de praathulp',
    nav: { anwendung: 'Toepassing', ueber: 'Over de praathulp', forschung: 'Onderzoek en beproeving' },
    spracheLabel: 'Taal kiezen',
    pfade: {
      anwendung: SPRECHHILFE_BASEN.nl,
      ueber: '/nl/over-praathulp/',
      forschung: '/en/communication-aid-background/',
      kontakt: '/nl/contact-praathulp/',
    },
    forschungFremdsprache: true,
    fuss: {
      anbieter: 'Oorspronkelijk geïnitieerd door Schlaganfall Navigator',
      anbieterPfad: 'https://schlaganfall-navigator.de/?von=tapforwords',
      abgrenzung: 'Hulpmiddel voor alledaagse communicatie. Geen therapie.',
      kontakt: 'Contact',
      datenschutz: 'Privacy',
      impressum: 'Colofon',
    },
    kontaktseite: {
      title: 'Contact en feedback: Praathulp bij afasie',
      description: 'Feedback, inhoudelijke beoordeling en vragen over de praathulp bij afasie van Schlaganfall Navigator.',
      ueberschrift: 'Contact en feedback',
      einleitung: 'Heeft u de praathulp uitgeprobeerd of wilt u inhoudelijke feedback geven? Wij horen graag uw ervaringen.',
      fachTitel: 'Voor zorgprofessionals en verenigingen',
      fachText: 'Wij verwelkomen opmerkingen over bruikbaarheid, klinische beoordeling, ideeën voor praktijktoetsing en taalrevisie.',
      formularHinweis: 'U kunt ook het',
      formularLink: 'feedbackformulier in de toepassing gebruiken',
      zurueck: 'Terug naar de toepassing',
      formular: {
        titel: 'Bericht schrijven',
        nachrichtLabel: 'Uw bericht',
        nameLabel: 'Uw naam (optioneel)',
        emailLabel: 'Uw e-mailadres, als u een reactie wilt',
        senden: 'Bericht verzenden',
        sendet: 'Verzenden…',
        leer: 'Vul uw bericht in.',
        emailFalsch: 'Controleer uw e-mailadres, bijvoorbeeld naam@voorbeeld.nl.',
        fehler: 'Verzenden mislukt. Probeer het later opnieuw of mail naar contact@tapforwords.app.',
        danke: 'Bedankt voor uw bericht! We lezen elke reactie.',
      },
    },
  },
  pl: {
    produktName: 'Tap for Words',
    navLabel: 'Sekcje pomocy w mówieniu',
    nav: { anwendung: 'Aplikacja', ueber: 'O pomocy', forschung: 'Badania i próby' },
    spracheLabel: 'Wybierz język',
    pfade: {
      anwendung: SPRECHHILFE_BASEN.pl,
      ueber: '/pl/o-pomocy-w-mowieniu/',
      forschung: '/en/communication-aid-background/',
      kontakt: '/pl/kontakt-pomoc-w-mowieniu/',
    },
    forschungFremdsprache: true,
    fuss: {
      anbieter: 'Pierwotnie zainicjowane przez Schlaganfall Navigator',
      anbieterPfad: 'https://schlaganfall-navigator.de/?von=tapforwords',
      abgrenzung: 'Pomoc w codziennej komunikacji. Nie jest terapią.',
      kontakt: 'Kontakt',
      datenschutz: 'Prywatność',
      impressum: 'Informacje prawne',
    },
    kontaktseite: {
      title: 'Kontakt i opinie: Pomoc w mówieniu przy afazji',
      description: 'Opinie, uwagi merytoryczne i pytania dotyczące pomocy w mówieniu przy afazji z projektu Schlaganfall Navigator.',
      ueberschrift: 'Kontakt i opinie',
      einleitung: 'Czy narzędzie zostało wypróbowane lub chcesz przekazać uwagi merytoryczne? Każda informacja zwrotna jest mile widziana.',
      fachTitel: 'Dla specjalistów i stowarzyszeń',
      fachText: 'Zapraszamy do zgłaszania uwag dotyczących użyteczności, oceny klinicznej lub logopedycznej, prób z grupami oraz korekty językowej.',
      formularHinweis: 'Możesz również skorzystać z',
      formularLink: 'formularza opinii w aplikacji',
      zurueck: 'Powrót do aplikacji',
      formular: {
        titel: 'Napisz wiadomość',
        nachrichtLabel: 'Twoja wiadomość',
        nameLabel: 'Twoje imię (opcjonalnie)',
        emailLabel: 'Twój adres e-mail, jeśli oczekujesz odpowiedzi',
        senden: 'Wyślij wiadomość',
        sendet: 'Wysyłanie…',
        leer: 'Proszę wpisać wiadomość.',
        emailFalsch: 'Sprawdź adres e-mail, na przykład nazwa@przyklad.pl.',
        fehler: 'Wysyłanie nie powiodło się. Spróbuj ponownie później lub napisz na contact@tapforwords.app.',
        danke: 'Dziękujemy za wiadomość! Czytamy każdą opinię.',
      },
    },
  },
};

export const weltTexte = (sprache: Sprache): WeltTexte => SPRECHHILFE_WELT[sprache];

/** Pfad desselben Bereichs in einer Zielsprache (für den globalen Sprachschalter). */
export function weltPfad(sprache: Sprache, bereich: ProduktBereich): string {
  return SPRECHHILFE_WELT[sprache].pfade[bereich];
}

/** Sortierte Liste aller unterstützten Sprachen nach Eigenschreibweise. */
export const WELT_SPRACHEN_SORTIERT: Sprache[] = [...SPRACHEN].sort((a, b) =>
  SPRECHHILFE_NAMEN[a].localeCompare(SPRECHHILFE_NAMEN[b]),
);

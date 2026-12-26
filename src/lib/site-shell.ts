/**
 * Shared configuration of the standalone Sprechhilfe product world (DE, FR, IT, EN, SV):
 * uniform navigation, language paths per area, footer and contact page.
 */
import { APP_BASES, APP_NAMES, LANGUAGES, type Language } from './bases';

export type ProductArea = 'anwendung' | 'ueber' | 'forschung' | 'kontakt';

export interface SiteTexts {
  productName: string;
  navLabel: string;
  nav: { anwendung: string; };
  languageLabel: string;
  pfade: { anwendung: string; ueber: string; forschung: string; kontakt: string };
  researchForeignLanguage: boolean;
  fuss: {
    disclaimer: string;
    kontakt: string;
    privacy: string;
    impressum: string;
  };
  contactPage: {
    title: string;
    description: string;
    heading: string;
    zurueck: string;
    form: {
      titel: string;
      messageLabel: string;
      nameLabel: string;
      emailLabel: string;
      send: string;
      sends: string;
      leer: string;
      emailWrong: string;
      fehler: string;
      danke: string;
    };
  };
}

export const APP_SITE: Record<Language, SiteTexts> = {
  de: {
    productName: 'Tap for Words',
    navLabel: 'Bereiche von Tap for Words',
    nav: { anwendung: 'Ausprobieren', },
    languageLabel: 'Sprache wählen',
    pfade: {
      anwendung: APP_BASES.de,
      ueber: '/de/about/',
      forschung: '/de/background/',
      kontakt: '/de/contact/',
    },
    researchForeignLanguage: false,
    fuss: {
      disclaimer: 'Kommunikationshilfe, kein Therapieangebot.',
      kontakt: 'Kontakt',
      privacy: 'Datenschutz',
      impressum: 'Impressum',
    },
    contactPage: {
      title: 'Kontakt und Rückmeldung: Tap for Words',
      description: 'Rückmeldungen, fachliche Einschätzungen und Fragen zu Tap for Words, der kostenlosen Kommunikationshilfe bei Aphasie.',
      heading: 'Kontakt und Rückmeldung',
      zurueck: 'Zurück zu Tap for Words',
      form: {
        titel: 'Nachricht schreiben',
        messageLabel: 'Ihre Nachricht',
        nameLabel: 'Ihr Name (freiwillig)',
        emailLabel: 'Ihre E-Mail-Adresse, falls Sie eine Antwort möchten',
        send: 'Nachricht senden',
        sends: 'Wird gesendet …',
        leer: 'Bitte schreiben Sie Ihre Nachricht.',
        emailWrong: 'Bitte prüfen Sie Ihre E-Mail-Adresse, zum Beispiel name@beispiel.de.',
        fehler: 'Das hat nicht geklappt. Bitte versuchen Sie es später noch einmal.',
        danke: 'Vielen Dank für Ihre Nachricht! Wir lesen jede Rückmeldung.',
      },
    },
  },
  en: {
    productName: 'Tap for Words',
    navLabel: 'Tap for Words sections',
    nav: { anwendung: 'Try it', },
    languageLabel: 'Choose language',
    pfade: {
      anwendung: APP_BASES.en,
      ueber: '/about/',
      forschung: '/background/',
      kontakt: '/contact/',
    },
    researchForeignLanguage: false,
    fuss: {
      disclaimer: 'Communication aid, not a therapy tool.',
      kontakt: 'Contact',
      privacy: 'Privacy',
      impressum: 'Legal notice',
    },
    contactPage: {
      title: 'Contact and feedback: Tap for Words',
      description: 'Feedback, clinical input and questions about Tap for Words, the free communication aid for aphasia.',
      heading: 'Contact and feedback',
      zurueck: 'Back to Tap for Words',
      form: {
        titel: 'Send a message',
        messageLabel: 'Your message',
        nameLabel: 'Your name (optional)',
        emailLabel: 'Your email address, if you would like a reply',
        send: 'Send message',
        sends: 'Sending…',
        leer: 'Please enter your message.',
        emailWrong: 'Please check your email address, for example name@example.com.',
        fehler: 'Something went wrong. Please try again later.',
        danke: 'Thank you for your message! We read every piece of feedback.',
      },
    },
  },
  fr: {
    productName: 'Tap for Words',
    navLabel: 'Rubriques de Tap for Words',
    nav: { anwendung: 'Essayer', },
    languageLabel: 'Choisir la langue',
    pfade: {
      anwendung: APP_BASES.fr,
      ueber: '/fr/about/',
      forschung: '/fr/background/',
      kontakt: '/fr/contact/',
    },
    researchForeignLanguage: false,
    fuss: {
      disclaimer: 'Aide à la communication, pas un outil de thérapie.',
      kontakt: 'Contact',
      privacy: 'Confidentialité',
      impressum: 'Mentions légales',
    },
    contactPage: {
      title: 'Contact et avis : Tap for Words',
      description: 'Retours d’expérience, avis professionnels et questions sur Tap for Words, l’aide à la communication gratuite pour l’aphasie.',
      heading: 'Contact et avis',
      zurueck: 'Retour à Tap for Words',
      form: {
        titel: 'Écrire un message',
        messageLabel: 'Votre message',
        nameLabel: 'Votre nom (facultatif)',
        emailLabel: 'Votre adresse e-mail, si vous souhaitez une réponse',
        send: 'Envoyer le message',
        sends: 'Envoi en cours…',
        leer: 'Veuillez écrire votre message.',
        emailWrong: 'Veuillez vérifier votre adresse e-mail, par exemple nom@exemple.fr.',
        fehler: 'L’envoi a échoué. Veuillez réessayer plus tard.',
        danke: 'Merci pour votre message ! Nous lisons chaque retour.',
      },
    },
  },
  it: {
    productName: 'Tap for Words',
    navLabel: 'Sezioni di Tap for Words',
    nav: { anwendung: 'Prova', },
    languageLabel: 'Scegli la lingua',
    pfade: {
      anwendung: APP_BASES.it,
      ueber: '/it/about/',
      forschung: '/it/background/',
      kontakt: '/it/contact/',
    },
    researchForeignLanguage: false,
    fuss: {
      disclaimer: 'Aiuto alla comunicazione, non è uno strumento terapeutico.',
      kontakt: 'Contatto',
      privacy: 'Privacy',
      impressum: 'Note legali',
    },
    contactPage: {
      title: 'Contatto e feedback: Tap for Words',
      description: 'Osservazioni, pareri professionali e domande su Tap for Words, l’aiuto alla comunicazione gratuito per l’afasia.',
      heading: 'Contatto e feedback',
      zurueck: 'Torna a Tap for Words',
      form: {
        titel: 'Scrivi un messaggio',
        messageLabel: 'Il Suo messaggio',
        nameLabel: 'Il Suo nome (facoltativo)',
        emailLabel: 'Il Suo indirizzo e-mail, se desidera una risposta',
        send: 'Invia messaggio',
        sends: 'Invio in corso…',
        leer: 'Inserisca un messaggio.',
        emailWrong: 'Controlli il Suo indirizzo e-mail, ad esempio nome@esempio.it.',
        fehler: 'Invio non riuscito. Riprovi più tardi.',
        danke: 'Grazie per il Suo messaggio! Leggiamo ogni riscontro.',
      },
    },
  },
  sv: {
    productName: 'Tap for Words',
    navLabel: 'Delar av Tap for Words',
    nav: { anwendung: 'Prova', },
    languageLabel: 'Välj språk',
    pfade: {
      anwendung: APP_BASES.sv,
      ueber: '/sv/about/',
      forschung: '/sv/background/',
      kontakt: '/sv/contact/',
    },
    researchForeignLanguage: false,
    fuss: {
      disclaimer: 'Samtalsstöd, inget terapiverktyg.',
      kontakt: 'Kontakt',
      privacy: 'Integritet',
      impressum: 'Juridisk information',
    },
    contactPage: {
      title: 'Kontakt och synpunkter: Tap for Words',
      description: 'Synpunkter, fackmässig återkoppling och frågor om Tap for Words, det kostnadsfria kommunikationsstödet vid afasi.',
      heading: 'Kontakt och synpunkter',
      zurueck: 'Tillbaka till Tap for Words',
      form: {
        titel: 'Skriv ett meddelande',
        messageLabel: 'Ditt meddelande',
        nameLabel: 'Ditt namn (valfritt)',
        emailLabel: 'Din e-postadress, om du vill ha svar',
        send: 'Skicka meddelande',
        sends: 'Skickar…',
        leer: 'Skriv ett meddelande.',
        emailWrong: 'Kontrollera din e-postadress, till exempel namn@exempel.se.',
        fehler: 'Det gick inte att skicka. Försök igen senare.',
        danke: 'Tack för ditt meddelande! Vi läser alla synpunkter.',
      },
    },
  },
  es: {
    productName: 'Tap for Words',
    navLabel: 'Secciones de Tap for Words',
    nav: { anwendung: 'Probar', },
    languageLabel: 'Elegir idioma',
    pfade: {
      anwendung: APP_BASES.es,
      ueber: '/es/about/',
      forschung: '/es/background/',
      kontakt: '/es/contact/',
    },
    researchForeignLanguage: false,
    fuss: {
      disclaimer: 'Ayuda de comunicación diaria. No es un tratamiento.',
      kontakt: 'Contacto',
      privacy: 'Privacidad',
      impressum: 'Aviso legal',
    },
    contactPage: {
      title: 'Contacto y comentarios: Tap for Words',
      description: 'Comentarios, opiniones profesionales y preguntas sobre Tap for Words, la ayuda gratuita para comunicarse con afasia.',
      heading: 'Contacto y comentarios',
      zurueck: 'Volver a Tap for Words',
      form: {
        titel: 'Escribir un mensaje',
        messageLabel: 'Su mensaje',
        nameLabel: 'Su nombre (opcional)',
        emailLabel: 'Su correo electrónico, si desea una respuesta',
        send: 'Enviar mensaje',
        sends: 'Enviando…',
        leer: 'Por favor, escriba su mensaje.',
        emailWrong: 'Revise su correo electrónico, por ejemplo nombre@ejemplo.es.',
        fehler: 'No se pudo enviar. Inténtelo de nuevo más tarde.',
        danke: '¡Gracias por su mensaje! Leemos todos los comentarios.',
      },
    },
  },
  pt: {
    productName: 'Tap for Words',
    navLabel: 'Seções do Tap for Words',
    nav: { anwendung: 'Experimentar', },
    languageLabel: 'Escolher idioma',
    pfade: {
      anwendung: APP_BASES.pt,
      ueber: '/pt/about/',
      forschung: '/pt/background/',
      kontakt: '/pt/contact/',
    },
    researchForeignLanguage: false,
    fuss: {
      disclaimer: 'Ajuda de comunicação diária. Não é terapia.',
      kontakt: 'Contato',
      privacy: 'Privacidade',
      impressum: 'Aviso legal',
    },
    contactPage: {
      title: 'Contato e retorno: Tap for Words',
      description: 'Comentários, opiniões de profissionais e dúvidas sobre o Tap for Words, o recurso gratuito de comunicação para afasia.',
      heading: 'Contato e retorno',
      zurueck: 'Voltar para Tap for Words',
      form: {
        titel: 'Escrever uma mensagem',
        messageLabel: 'Sua mensagem',
        nameLabel: 'Seu nome (opcional)',
        emailLabel: 'Seu e-mail, caso queira uma resposta',
        send: 'Enviar mensagem',
        sends: 'Enviando…',
        leer: 'Por favor, escreva sua mensagem.',
        emailWrong: 'Verifique seu e-mail, por exemplo nome@exemplo.com.',
        fehler: 'Não foi possível enviar. Tente novamente mais tarde.',
        danke: 'Obrigado pela sua mensagem! Lemos cada retorno.',
      },
    },
  },
  nl: {
    productName: 'Tap for Words',
    navLabel: 'Onderdelen van Tap for Words',
    nav: { anwendung: 'Uitproberen', },
    languageLabel: 'Taal kiezen',
    pfade: {
      anwendung: APP_BASES.nl,
      ueber: '/nl/about/',
      forschung: '/nl/background/',
      kontakt: '/nl/contact/',
    },
    researchForeignLanguage: false,
    fuss: {
      disclaimer: 'Hulpmiddel voor alledaagse communicatie. Geen therapie.',
      kontakt: 'Contact',
      privacy: 'Privacy',
      impressum: 'Colofon',
    },
    contactPage: {
      title: 'Contact en feedback: Tap for Words',
      description: 'Feedback, inhoudelijke beoordeling en vragen over Tap for Words, de gratis communicatiehulp bij afasie.',
      heading: 'Contact en feedback',
      zurueck: 'Terug naar Tap for Words',
      form: {
        titel: 'Bericht schrijven',
        messageLabel: 'Uw bericht',
        nameLabel: 'Uw naam (optioneel)',
        emailLabel: 'Uw e-mailadres, als u een reactie wilt',
        send: 'Bericht verzenden',
        sends: 'Verzenden…',
        leer: 'Vul uw bericht in.',
        emailWrong: 'Controleer uw e-mailadres, bijvoorbeeld naam@voorbeeld.nl.',
        fehler: 'Verzenden mislukt. Probeer het later opnieuw.',
        danke: 'Bedankt voor uw bericht! We lezen elke reactie.',
      },
    },
  },
  pl: {
    productName: 'Tap for Words',
    navLabel: 'Sekcje Tap for Words',
    nav: { anwendung: 'Wypróbuj', },
    languageLabel: 'Wybierz język',
    pfade: {
      anwendung: APP_BASES.pl,
      ueber: '/pl/about/',
      forschung: '/pl/background/',
      kontakt: '/pl/contact/',
    },
    researchForeignLanguage: false,
    fuss: {
      disclaimer: 'Pomoc w codziennej komunikacji. Nie jest terapią.',
      kontakt: 'Kontakt',
      privacy: 'Prywatność',
      impressum: 'Informacje prawne',
    },
    contactPage: {
      title: 'Kontakt i opinie: Tap for Words',
      description: 'Opinie, uwagi merytoryczne i pytania dotyczące Tap for Words, bezpłatnej pomocy w komunikacji przy afazji.',
      heading: 'Kontakt i opinie',
      zurueck: 'Powrót do Tap for Words',
      form: {
        titel: 'Napisz wiadomość',
        messageLabel: 'Twoja wiadomość',
        nameLabel: 'Twoje imię (opcjonalnie)',
        emailLabel: 'Twój adres e-mail, jeśli oczekujesz odpowiedzi',
        send: 'Wyślij wiadomość',
        sends: 'Wysyłanie…',
        leer: 'Proszę wpisać wiadomość.',
        emailWrong: 'Sprawdź adres e-mail, na przykład nazwa@przyklad.pl.',
        fehler: 'Wysyłanie nie powiodło się. Spróbuj ponownie później.',
        danke: 'Dziękujemy za wiadomość! Czytamy każdą opinię.',
      },
    },
  },
  tr: {
    productName: 'Tap for Words',
    navLabel: 'Tap for Words bölümleri',
    nav: { anwendung: 'Dene', },
    languageLabel: 'Dil seçin',
    pfade: {
      anwendung: APP_BASES.tr,
      ueber: '/tr/about/',
      forschung: '/tr/background/',
      kontakt: '/tr/contact/',
    },
    researchForeignLanguage: false,
    fuss: {
      disclaimer: 'İletişim yardımcısıdır, terapi aracı değildir.',
      kontakt: 'İletişim',
      privacy: 'Gizlilik',
      impressum: 'Yasal bilgiler',
    },
    contactPage: {
      title: 'İletişim ve geri bildirim: Tap for Words',
      description: 'Afazi için ücretsiz iletişim yardımcısı Tap for Words hakkında geri bildirim, uzman görüşü ve sorular.',
      heading: 'İletişim ve geri bildirim',
      zurueck: 'Tap for Words uygulamasına dön',
      form: {
        titel: 'Mesaj gönderin',
        messageLabel: 'Mesajınız',
        nameLabel: 'Adınız (isteğe bağlı)',
        emailLabel: 'Cevap isterseniz e-posta adresiniz',
        send: 'Mesajı gönder',
        sends: 'Gönderiliyor…',
        leer: 'Lütfen mesajınızı yazın.',
        emailWrong: 'Lütfen e-posta adresinizi kontrol edin, örneğin ad@example.com.',
        fehler: 'Bir sorun oluştu. Lütfen daha sonra tekrar deneyin.',
        danke: 'Mesajınız için teşekkürler! Her geri bildirimi okuyoruz.',
      },
    },
  },
  uk: {
    productName: 'Tap for Words',
    navLabel: 'Розділи Tap for Words',
    nav: { anwendung: 'Спробувати', },
    languageLabel: 'Виберіть мову',
    pfade: {
      anwendung: APP_BASES.uk,
      ueber: '/uk/about/',
      forschung: '/uk/background/',
      kontakt: '/uk/contact/',
    },
    researchForeignLanguage: false,
    fuss: {
      disclaimer: 'Допомога у спілкуванні, а не засіб терапії.',
      kontakt: 'Контакти',
      privacy: 'Конфіденційність',
      impressum: 'Правова інформація',
    },
    contactPage: {
      title: 'Контакти й відгуки: Tap for Words',
      description: 'Відгуки, зауваження фахівців і запитання про Tap for Words, безкоштовну допомогу у спілкуванні при афазії.',
      heading: 'Контакти й відгуки',
      zurueck: 'Назад до Tap for Words',
      form: {
        titel: 'Надіслати повідомлення',
        messageLabel: 'Ваше повідомлення',
        nameLabel: 'Ваше ім’я (необов’язково)',
        emailLabel: 'Ваша електронна пошта, якщо хочете отримати відповідь',
        send: 'Надіслати повідомлення',
        sends: 'Надсилається…',
        leer: 'Напишіть, будь ласка, повідомлення.',
        emailWrong: 'Перевірте, будь ласка, адресу електронної пошти, наприклад name@example.com.',
        fehler: 'Щось пішло не так. Спробуйте пізніше, будь ласка.',
        danke: 'Дякуємо за повідомлення! Ми читаємо кожен відгук.',
      },
    },
  },
  ru: {
    productName: 'Tap for Words',
    navLabel: 'Разделы Tap for Words',
    nav: { anwendung: 'Попробовать', },
    languageLabel: 'Выберите язык',
    pfade: {
      anwendung: APP_BASES.ru,
      ueber: '/ru/about/',
      forschung: '/ru/background/',
      kontakt: '/ru/contact/',
    },
    researchForeignLanguage: false,
    fuss: {
      disclaimer: 'Помощь в общении, а не средство терапии.',
      kontakt: 'Контакты',
      privacy: 'Конфиденциальность',
      impressum: 'Правовая информация',
    },
    contactPage: {
      title: 'Контакты и отзывы: Tap for Words',
      description: 'Отзывы, замечания специалистов и вопросы о Tap for Words, бесплатной помощи в общении при афазии.',
      heading: 'Контакты и отзывы',
      zurueck: 'Назад к Tap for Words',
      form: {
        titel: 'Отправить сообщение',
        messageLabel: 'Ваше сообщение',
        nameLabel: 'Ваше имя (необязательно)',
        emailLabel: 'Ваша электронная почта, если хотите получить ответ',
        send: 'Отправить сообщение',
        sends: 'Отправляется…',
        leer: 'Напишите, пожалуйста, сообщение.',
        emailWrong: 'Проверьте, пожалуйста, адрес электронной почты, например name@example.com.',
        fehler: 'Что-то пошло не так. Попробуйте позже, пожалуйста.',
        danke: 'Спасибо за сообщение! Мы читаем каждый отзыв.',
      },
    },
  },
  zh: {
    productName: 'Tap for Words',
    navLabel: 'Tap for Words 的页面',
    nav: { anwendung: '试用', },
    languageLabel: '选择语言',
    pfade: {
      anwendung: APP_BASES.zh,
      ueber: '/zh/about/',
      forschung: '/zh/background/',
      kontakt: '/zh/contact/',
    },
    researchForeignLanguage: false,
    fuss: {
      disclaimer: '沟通工具，不是治疗工具。',
      kontakt: '联系',
      privacy: '隐私',
      impressum: '法律信息',
    },
    contactPage: {
      title: '联系和反馈：Tap for Words',
      description: '对免费失语症沟通工具 Tap for Words 的反馈、专业建议和问题。',
      heading: '联系和反馈',
      zurueck: '返回 Tap for Words',
      form: {
        titel: '发送留言',
        messageLabel: '您的留言',
        nameLabel: '您的姓名（可不填）',
        emailLabel: '您的电子邮箱（想收到回复时填写）',
        send: '发送留言',
        sends: '正在发送……',
        leer: '请写留言。',
        emailWrong: '请检查电子邮箱地址，例如 name@example.com。',
        fehler: '没有成功。请稍后再试。',
        danke: '谢谢您的留言！每一条我们都会看。',
      },
    },
  },
};

export const siteTexts = (language: Language): SiteTexts => APP_SITE[language];

/** Path of the same area in a target language (for the global language switcher). */
export function sitePath(language: Language, area: ProductArea): string {
  return APP_SITE[language].pfade[area];
}

/** Sorted list of all supported languages by their own spelling. */
export const SITE_LANGUAGES_SORTED: Language[] = [...LANGUAGES].sort((a, b) =>
  APP_NAMES[a].localeCompare(APP_NAMES[b]),
);

/** Texts around „Wort finden“ for the help page, desktop column, „Über“ and „Forschung“. The provider appears only as a placeholder. */
import type { Language } from './bases';

export interface WordPageTexts {
  entry: string;
  steps: { describe: string; tap: string; zeigen: string };
  ueber: { titel: string; text: string; kurz: string; access: string };
  forschung: { area: string; titel: string; text: [string, string] };
}

export const WORD_PAGES: Record<Language, WordPageTexts> = {
  de: {
    entry: 'Sie wissen, was Sie meinen, aber das Wort fehlt?',
    steps: { describe: 'Beschreiben', tap: 'Wort antippen', zeigen: 'Zeigen und vorlesen' },
    ueber: {
      titel: 'Fehlendes Wort finden',
      text: 'Beschreiben, was gemeint ist: {anbieter} schlägt bis zu drei Wörter vor. Das passende Wort anzeigen, vorlesen lassen und speichern.',
      kurz: 'Beschreiben und passende Wörter erhalten.',
      access: '„Wort finden“ braucht Internet und sendet Ihre Beschreibung an {anbieter}.',
    },
    forschung: {
      area: 'Wortfindung',
      titel: 'Hilfe, wenn ein Wort fehlt',
      text: [
        'Wer ein Wort nicht findet, kann beschreiben, was gemeint ist. Das Umschreiben wird auch in der Aphasietherapie als Strategie genutzt.',
        'Bei der optionalen Wortsuche öffnet sich {anbieter} mit der eingegebenen Beschreibung. Dort können Wortvorschläge erscheinen. Die Person entscheidet selbst, welches Wort passt. {anbieter} ist ein externer Dienst, braucht Internet und kann eine Anmeldung verlangen.',
      ],
    },
  },
  en: {
    entry: 'You know what you mean, but the word is missing?',
    steps: { describe: 'Describe it', tap: 'Tap the word', zeigen: 'Show it and hear it' },
    ueber: {
      titel: 'Find a missing word',
      text: 'Describe what you mean: {anbieter} suggests up to three words. Show the right word, have it read aloud and save it.',
      kurz: 'Describe it and get matching words.',
      access: '“Find a word” needs the internet and sends your description to {anbieter}.',
    },
    forschung: {
      area: 'Word finding',
      titel: 'Help when a word is missing',
      text: [
        'People who cannot find a word can describe what they mean. Describing is also used as a strategy in aphasia therapy.',
        'The optional word search opens {anbieter} with the description that was entered. Word suggestions may appear there. The person decides which word fits. {anbieter} is an external service, needs the internet and may ask for a sign-in.',
      ],
    },
  },
  fr: {
    entry: 'Vous savez ce que vous voulez dire, mais le mot vous manque ?',
    steps: { describe: 'Décrire', tap: 'Toucher le mot', zeigen: 'Montrer et écouter' },
    ueber: {
      titel: 'Trouver un mot manquant',
      text: 'Décrivez ce que vous voulez dire : {anbieter} propose jusqu’à trois mots. Affichez le bon mot, faites-le lire et enregistrez-le.',
      kurz: 'Décrire et recevoir des mots qui conviennent.',
      access: '« Trouver un mot » nécessite Internet et envoie votre description à {anbieter}.',
    },
    forschung: {
      area: 'Recherche du mot',
      titel: 'De l’aide quand un mot manque',
      text: [
        'Une personne qui ne trouve pas un mot peut décrire ce qu’elle veut dire. Cette stratégie est aussi utilisée dans la thérapie de l’aphasie.',
        'La recherche de mots facultative ouvre {anbieter} avec la description saisie. Des propositions de mots peuvent y apparaître. C’est la personne qui décide quel mot convient. {anbieter} est un service externe, nécessite Internet et peut demander une connexion à un compte.',
      ],
    },
  },
  it: {
    entry: 'Sa che cosa intende, ma le manca la parola?',
    steps: { describe: 'Descrivere', tap: 'Toccare la parola', zeigen: 'Mostrare e ascoltare' },
    ueber: {
      titel: 'Trovare una parola che manca',
      text: 'Descriva che cosa intende: {anbieter} propone fino a tre parole. Mostri la parola giusta, la faccia leggere ad alta voce e la salvi.',
      kurz: 'Descrivere e ricevere parole adatte.',
      access: '«Trovare una parola» richiede internet e invia la sua descrizione a {anbieter}.',
    },
    forschung: {
      area: 'Ricerca della parola',
      titel: 'Aiuto quando manca una parola',
      text: [
        'Chi non trova una parola può descrivere che cosa intende. Questa strategia è usata anche nella terapia dell’afasia.',
        'La ricerca facoltativa di parole apre {anbieter} con la descrizione inserita. Lì possono comparire delle proposte. È la persona a decidere quale parola è giusta. {anbieter} è un servizio esterno, richiede Internet e può chiedere di accedere con un account.',
      ],
    },
  },
  es: {
    entry: '¿Sabe lo que quiere decir, pero le falta la palabra?',
    steps: { describe: 'Describir', tap: 'Tocar la palabra', zeigen: 'Mostrar y escuchar' },
    ueber: {
      titel: 'Encontrar la palabra que falta',
      text: 'Describa lo que quiere decir: {anbieter} propone hasta tres palabras. Muestre la palabra adecuada, escúchela en voz alta y guárdela.',
      kurz: 'Describir y recibir palabras adecuadas.',
      access: '«Encontrar una palabra» necesita internet y envía su descripción a {anbieter}.',
    },
    forschung: {
      area: 'Búsqueda de palabras',
      titel: 'Ayuda cuando falta una palabra',
      text: [
        'Quien no encuentra una palabra puede describir lo que quiere decir. Esta estrategia también se utiliza en la terapia de la afasia.',
        'La búsqueda opcional de palabras abre {anbieter} con la descripción introducida. Allí pueden aparecer propuestas de palabras. La persona decide qué palabra es la adecuada. {anbieter} es un servicio externo, necesita Internet y puede pedir que se inicie sesión.',
      ],
    },
  },
  pt: {
    entry: 'Sabe o que quer dizer, mas falta a palavra?',
    steps: { describe: 'Descrever', tap: 'Tocar na palavra', zeigen: 'Mostrar e ouvir' },
    ueber: {
      titel: 'Encontrar a palavra que falta',
      text: 'Descreva o que você quer dizer: {anbieter} sugere até três palavras. Mostre a palavra certa, ouça em voz alta e salve.',
      kurz: 'Descrever e receber palavras adequadas.',
      access: '“Encontrar uma palavra” precisa de internet e envia a sua descrição para {anbieter}.',
    },
    forschung: {
      area: 'Procura de palavras',
      titel: 'Ajuda quando falta uma palavra',
      text: [
        'Quem não encontra uma palavra pode descrever o que quer dizer. Essa estratégia também é usada na terapia da afasia.',
        'A busca opcional de palavras abre o {anbieter} com a descrição digitada. Lá podem aparecer sugestões de palavras. A própria pessoa decide qual palavra é a certa. O {anbieter} é um serviço externo, precisa de internet e pode pedir login.',
      ],
    },
  },
  nl: {
    entry: 'U weet wat u bedoelt, maar het woord ontbreekt?',
    steps: { describe: 'Beschrijven', tap: 'Op het woord tikken', zeigen: 'Laten zien en voorlezen' },
    ueber: {
      titel: 'Een ontbrekend woord vinden',
      text: 'Beschrijf wat u bedoelt: {anbieter} stelt maximaal drie woorden voor. Toon het juiste woord, laat het voorlezen en sla het op.',
      kurz: 'Beschrijven en passende woorden krijgen.',
      access: '“Woord zoeken” heeft internet nodig en stuurt uw beschrijving naar {anbieter}.',
    },
    forschung: {
      area: 'Woordvinding',
      titel: 'Hulp als een woord ontbreekt',
      text: [
        'Wie een woord niet kan vinden, kan beschrijven wat hij of zij bedoelt. Omschrijven wordt ook in de afasietherapie als strategie gebruikt.',
        'Het optionele zoeken naar woorden opent {anbieter} met de ingevoerde beschrijving. Daar kunnen woordsuggesties verschijnen. De persoon beslist zelf welk woord past. {anbieter} is een externe dienst, heeft internet nodig en kan om aanmelding vragen.',
      ],
    },
  },
  pl: {
    entry: 'Wiesz, co masz na myśli, ale brakuje Ci słowa?',
    steps: { describe: 'Opisz', tap: 'Dotknij słowa', zeigen: 'Pokaż i odtwórz' },
    ueber: {
      titel: 'Znajdowanie brakującego słowa',
      text: 'Opisz, co masz na myśli: {anbieter} podpowie do trzech słów. Pokaż właściwe słowo, odtwórz je na głos i zapisz.',
      kurz: 'Opisz i otrzymaj pasujące słowa.',
      access: '„Znajdź słowo” wymaga internetu i wysyła Twój opis do {anbieter}.',
    },
    forschung: {
      area: 'Znajdowanie słów',
      titel: 'Pomoc, gdy brakuje słowa',
      text: [
        'Osoba, która nie może znaleźć słowa, może opisać, co ma na myśli. Opisywanie jest też stosowane jako strategia w terapii afazji.',
        'Opcjonalne wyszukiwanie słów otwiera {anbieter} z wpisanym opisem. Mogą się tam pojawić propozycje słów. Osoba sama decyduje, które słowo pasuje. {anbieter} to zewnętrzna usługa, wymaga internetu i może poprosić o zalogowanie.',
      ],
    },
  },
  tr: {
    entry: 'Ne demek istediğinizi biliyorsunuz ama kelime mi eksik?',
    steps: { describe: 'Tarif edin', tap: 'Kelimeye dokunun', zeigen: 'Gösterin ve dinleyin' },
    ueber: {
      titel: 'Eksik kelimeyi bulmak',
      text: 'Ne demek istediğinizi tarif edin: {anbieter} en fazla üç kelime önerir. Doğru kelimeyi gösterin, sesli okutun ve kaydedin.',
      kurz: 'Tarif edin ve uygun kelimeleri alın.',
      access: '“Kelime bul” için internet gerekir. Tarifiniz {anbieter} hizmetine gönderilir.',
    },
    forschung: {
      area: 'Kelime bulma',
      titel: 'Bir kelime eksik olduğunda yardım',
      text: [
        'Bir kelimeyi bulamayan kişi ne demek istediğini tarif edebilir. Tarif etmek afazi terapisinde de bir strateji olarak kullanılır.',
        'İsteğe bağlı kelime araması, yazılan tarifle {anbieter} hizmetini açar. Orada kelime önerileri çıkabilir. Hangi kelimenin uyduğuna kişi kendisi karar verir. {anbieter} dış bir hizmettir, internet gerektirir ve oturum açmanızı isteyebilir.',
      ],
    },
  },
  uk: {
    entry: 'Ви знаєте, що хочете сказати, але бракує слова?',
    steps: { describe: 'Опишіть', tap: 'Торкніться слова', zeigen: 'Покажіть і послухайте' },
    ueber: {
      titel: 'Знайти потрібне слово',
      text: 'Опишіть, що Ви маєте на увазі: {anbieter} запропонує до трьох слів. Покажіть потрібне слово, озвучте його і збережіть.',
      kurz: 'Опишіть і отримайте відповідні слова.',
      access: 'Для «Знайти слово» потрібен інтернет. Ваш опис буде надіслано до {anbieter}.',
    },
    forschung: {
      area: 'Пошук слів',
      titel: 'Допомога, коли бракує слова',
      text: [
        'Хто не може знайти слово, може описати, що має на увазі. Опис використовують і як стратегію в терапії афазії.',
        'Необов’язковий пошук слова відкриває {anbieter} із введеним описом. Там можуть з’явитися пропозиції слів. Яке слово підходить, вирішує сама людина. {anbieter} є зовнішнім сервісом, потребує інтернету й може попросити увійти.',
      ],
    },
  },
  ru: {
    entry: 'Вы знаете, что хотите сказать, но не хватает слова?',
    steps: { describe: 'Опишите', tap: 'Коснитесь слова', zeigen: 'Покажите и послушайте' },
    ueber: {
      titel: 'Найти нужное слово',
      text: 'Опишите, что вы имеете в виду: {anbieter} предложит до трёх слов. Покажите нужное слово, озвучьте его и сохраните.',
      kurz: 'Опишите и получите подходящие слова.',
      access: 'Для «Найти слово» нужен интернет. Ваше описание будет отправлено в {anbieter}.',
    },
    forschung: {
      area: 'Поиск слов',
      titel: 'Помощь, когда не хватает слова',
      text: [
        'Кто не может найти слово, может описать, что имеет в виду. Описание используют и как стратегию в терапии афазии.',
        'Необязательный поиск слова открывает {anbieter} с введённым описанием. Там могут появиться предложения слов. Какое слово подходит, решает сам человек. {anbieter} является внешним сервисом, требует интернета и может попросить войти.',
      ],
    },
  },
  zh: {
    entry: '知道想说什么，却想不起那个词？',
    steps: { describe: '描述', tap: '点一个词', zeigen: '显示并朗读' },
    ueber: {
      titel: '找到合适的词',
      text: '描述您的意思，{anbieter} 会给出最多三个词。可以显示、朗读并保存合适的词。',
      kurz: '描述一下，就能得到合适的词。',
      access: '“找词”需要网络。您的描述会发送到 {anbieter}。',
    },
    forschung: {
      area: '找词',
      titel: '想不起词时的帮助',
      text: [
        '想不起一个词时，可以描述它的意思。描述也是失语症治疗中使用的一种方法。',
        '可选的找词功能会带着您写的描述打开 {anbieter}，那里可能会出现一些建议的词。哪个词合适，由本人决定。{anbieter} 是外部服务，需要网络，也可能要求登录。',
      ],
    },
  },
  sv: {
    entry: 'Vet du vad du menar, men ordet saknas?',
    steps: { describe: 'Beskriv', tap: 'Tryck på ordet', zeigen: 'Visa och lyssna' },
    ueber: {
      titel: 'Hitta ett ord som saknas',
      text: 'Beskriv vad du menar: {anbieter} föreslår upp till tre ord. Visa rätt ord, få det uppläst och spara det.',
      kurz: 'Beskriv och få passande ord.',
      access: '”Hitta ett ord” kräver internet och skickar din beskrivning till {anbieter}.',
    },
    forschung: {
      area: 'Ordfinnande',
      titel: 'Hjälp när ett ord saknas',
      text: [
        'Den som inte hittar ett ord kan beskriva vad som menas. Att beskriva används också som strategi i afasiterapi.',
        'Den valfria ordsökningen öppnar {anbieter} med beskrivningen som skrivits in. Där kan ordförslag visas. Personen avgör själv vilket ord som passar. {anbieter} är en extern tjänst, kräver internet och kan be om inloggning.',
      ],
    },
  },
};

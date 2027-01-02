/**
 * Texts of the introduction (src/components/app/FirstUse.astro). The names of the functions are not repeated here: they come
 * from the same sources as the buttons, so that the introduction never calls a button differently than the screen does.
 */
import type { Language } from './bases';

export interface FirstUseTexts {
  /** What the app is for, in one sentence. */
  purpose: string;
  /** Where on the screen the functions are. */
  top: string;
  bottom: string;
  topics: string;
  card: string;
  /** Joins the names of “Write” and “Draw”. */
  and: string;
  say: string;
  settings: string;
  /** The one action; leads to the board. */
  start: string;
  /** Row in the help that opens the introduction again. */
  again: string;
}

export const FIRST_USE_TEXTS: Record<Language, FirstUseTexts> = {
  de: { purpose: 'Diese App hilft Ihnen, sich mitzuteilen.', top: 'Oben', bottom: 'Unten', topics: 'Weitere Wörter und Sätze finden.', card: 'Anderen Ihre Aphasie erklären.', and: 'und', say: 'Selbst etwas mitteilen.', settings: 'Die App anpassen.', start: 'Jetzt ausprobieren', again: 'So funktioniert die App' },
  en: { purpose: 'This app helps you communicate.', top: 'At the top', bottom: 'At the bottom', topics: 'Find more words and sentences.', card: 'Explain your aphasia to others.', and: 'and', say: 'Say something in your own way.', settings: 'Adjust the app.', start: 'Try it now', again: 'How the app works' },
  fr: { purpose: 'Cette application vous aide à communiquer.', top: 'En haut', bottom: 'En bas', topics: 'Trouver d’autres mots et phrases.', card: 'Expliquer votre aphasie aux autres.', and: 'et', say: 'Dire quelque chose vous-même.', settings: 'Adapter l’application.', start: 'Essayer maintenant', again: 'Comment fonctionne l’application' },
  it: { purpose: 'Questa app La aiuta a comunicare.', top: 'In alto', bottom: 'In basso', topics: 'Trovare altre parole e frasi.', card: 'Spiegare agli altri la Sua afasia.', and: 'e', say: 'Dire qualcosa a modo Suo.', settings: 'Adattare l’app.', start: 'Provi ora', again: 'Come funziona l’app' },
  sv: { purpose: 'Den här appen hjälper dig att kommunicera.', top: 'Högst upp', bottom: 'Längst ner', topics: 'Hitta fler ord och meningar.', card: 'Förklara din afasi för andra.', and: 'och', say: 'Säg något på ditt eget sätt.', settings: 'Anpassa appen.', start: 'Prova nu', again: 'Så fungerar appen' },
  es: { purpose: 'Esta app le ayuda a comunicarse.', top: 'Arriba', bottom: 'Abajo', topics: 'Encontrar más palabras y frases.', card: 'Explicar su afasia a otras personas.', and: 'y', say: 'Decir algo a su manera.', settings: 'Adaptar la app.', start: 'Probar ahora', again: 'Cómo funciona la app' },
  pt: { purpose: 'Este app ajuda você a se comunicar.', top: 'Em cima', bottom: 'Embaixo', topics: 'Encontrar mais palavras e frases.', card: 'Explicar sua afasia a outras pessoas.', and: 'e', say: 'Dizer algo do seu jeito.', settings: 'Adaptar o app.', start: 'Experimentar agora', again: 'Como o app funciona' },
  nl: { purpose: 'Deze app helpt u te communiceren.', top: 'Bovenaan', bottom: 'Onderaan', topics: 'Andere woorden en zinnen vinden.', card: 'Uw afasie aan anderen uitleggen.', and: 'en', say: 'Zelf iets vertellen.', settings: 'De app aanpassen.', start: 'Nu proberen', again: 'Zo werkt de app' },
  pl: { purpose: 'Ta aplikacja pomaga Ci się porozumiewać.', top: 'Na górze', bottom: 'Na dole', topics: 'Znajdź inne słowa i zdania.', card: 'Wyjaśnij innym swoją afazję.', and: 'i', say: 'Przekaż coś po swojemu.', settings: 'Dostosuj aplikację.', start: 'Wypróbuj teraz', again: 'Jak działa aplikacja' },
  tr: { purpose: 'Bu uygulama iletişim kurmanıza yardımcı olur.', top: 'Üstte', bottom: 'Altta', topics: 'Başka kelimeler ve cümleler bulun.', card: 'Afazinizi başkalarına açıklayın.', and: 've', say: 'Kendiniz bir şey anlatın.', settings: 'Uygulamayı kendinize göre ayarlayın.', start: 'Şimdi deneyin', again: 'Uygulama nasıl çalışır?' },
  uk: { purpose: 'Цей застосунок допомагає Вам спілкуватися.', top: 'Угорі', bottom: 'Унизу', topics: 'Знайдіть інші слова й речення.', card: 'Поясніть іншим свою афазію.', and: 'і', say: 'Скажіть щось по-своєму.', settings: 'Налаштуйте застосунок для себе.', start: 'Спробувати зараз', again: 'Як працює застосунок' },
  ru: { purpose: 'Это приложение помогает вам общаться.', top: 'Вверху', bottom: 'Внизу', topics: 'Найдите другие слова и предложения.', card: 'Объясните другим свою афазию.', and: 'и', say: 'Скажите что-то по-своему.', settings: 'Настройте приложение для себя.', start: 'Попробовать сейчас', again: 'Как работает приложение' },
  zh: { purpose: '这个应用帮助您与人沟通。', top: '上方', bottom: '下方', topics: '查找其他词语和句子。', card: '向别人说明您的失语症。', and: '和', say: '用自己的方式表达。', settings: '按您的需要调整应用。', start: '现在试试', again: '应用使用方法' },
};

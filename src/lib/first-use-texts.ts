/**
 * Texts of the introduction (src/components/app/FirstUse.astro). The names of the functions are not repeated here: they come
 * from the same sources as the buttons, so that the introduction never calls a button differently than the screen does.
 */
import type { Language } from './bases';

export interface FirstUseTexts {
  /** Says that this is an introduction and not the app. */
  tag: string;
  welcome: string;
  lead: string;
  /** The main function: tapping the pictures. */
  pictures: string;
  card: string;
  topics: string;
  /** Joins the names of “Write” and “Draw”. */
  and: string;
  say: string;
  /** Only shown where the build has “Lesen”. */
  read: string;
  settings: string;
  /** The one action; leads to the board. */
  start: string;
  /** Row in the help that opens the introduction again. */
  again: string;
}

export const FIRST_USE_TEXTS: Record<Language, FirstUseTexts> = {
  de: { tag: 'Kurze Einführung', welcome: 'Willkommen!', lead: 'So hilft Ihnen Tap for Words.', pictures: 'Bilder antippen', card: 'Ihre Aphasie erklären.', topics: 'Weitere Wörter finden.', and: 'und', say: 'Selbst etwas mitteilen.', read: 'Text fotografieren und vorlesen.', settings: 'Die App anpassen.', start: 'Jetzt ausprobieren', again: 'So funktioniert die App' },
  en: { tag: 'Quick introduction', welcome: 'Welcome!', lead: 'How Tap for Words helps you.', pictures: 'Tap pictures', card: 'Explain your aphasia.', topics: 'Find more words.', and: 'and', say: 'Say something in your own way.', read: 'Photograph a text and hear it.', settings: 'Adjust the app.', start: 'Try it now', again: 'How the app works' },
  fr: { tag: 'Courte introduction', welcome: 'Bienvenue !', lead: 'Voici comment Tap for Words vous aide.', pictures: 'Toucher les images', card: 'Expliquer votre aphasie.', topics: 'Trouver d’autres mots.', and: 'et', say: 'Dire quelque chose vous-même.', read: 'Photographier un texte et l’écouter.', settings: 'Adapter l’application.', start: 'Essayer maintenant', again: 'Comment fonctionne l’application' },
  it: { tag: 'Breve introduzione', welcome: 'Le diamo il benvenuto!', lead: 'Ecco come La aiuta Tap for Words.', pictures: 'Toccare le immagini', card: 'Spiegare la Sua afasia.', topics: 'Trovare altre parole.', and: 'e', say: 'Dire qualcosa a modo Suo.', read: 'Fotografare un testo e ascoltarlo.', settings: 'Adattare l’app.', start: 'Provi ora', again: 'Come funziona l’app' },
  sv: { tag: 'Kort introduktion', welcome: 'Välkommen!', lead: 'Så hjälper Tap for Words dig.', pictures: 'Tryck på bilderna', card: 'Förklara din afasi.', topics: 'Hitta fler ord.', and: 'och', say: 'Säg något på ditt eget sätt.', read: 'Fotografera en text och lyssna.', settings: 'Anpassa appen.', start: 'Prova nu', again: 'Så fungerar appen' },
  es: { tag: 'Breve introducción', welcome: '¡Le damos la bienvenida!', lead: 'Así le ayuda Tap for Words.', pictures: 'Tocar las imágenes', card: 'Explicar su afasia.', topics: 'Encontrar más palabras.', and: 'y', say: 'Decir algo a su manera.', read: 'Fotografiar un texto y escucharlo.', settings: 'Adaptar la app.', start: 'Probar ahora', again: 'Cómo funciona la app' },
  pt: { tag: 'Breve introdução', welcome: 'Boas-vindas!', lead: 'Veja como o Tap for Words ajuda você.', pictures: 'Tocar nas imagens', card: 'Explicar sua afasia.', topics: 'Encontrar mais palavras.', and: 'e', say: 'Dizer algo do seu jeito.', read: 'Fotografar um texto e ouvi-lo.', settings: 'Adaptar o app.', start: 'Experimentar agora', again: 'Como o app funciona' },
  nl: { tag: 'Korte uitleg', welcome: 'Welkom!', lead: 'Zo helpt Tap for Words u.', pictures: 'Afbeeldingen aantikken', card: 'Uw afasie uitleggen.', topics: 'Andere woorden vinden.', and: 'en', say: 'Zelf iets vertellen.', read: 'Tekst fotograferen en laten voorlezen.', settings: 'De app aanpassen.', start: 'Nu proberen', again: 'Zo werkt de app' },
  pl: { tag: 'Krótkie wprowadzenie', welcome: 'Witamy!', lead: 'Tak pomaga Ci Tap for Words.', pictures: 'Dotykaj obrazków', card: 'Wyjaśnij swoją afazję.', topics: 'Znajdź więcej słów.', and: 'i', say: 'Przekaż coś po swojemu.', read: 'Sfotografuj tekst i posłuchaj go.', settings: 'Dostosuj aplikację.', start: 'Wypróbuj teraz', again: 'Jak działa aplikacja' },
  tr: { tag: 'Kısa tanıtım', welcome: 'Hoş geldiniz!', lead: 'Tap for Words size böyle yardımcı olur.', pictures: 'Resimlere dokunun', card: 'Afazinizi açıklayın.', topics: 'Başka kelimeler bulun.', and: 've', say: 'Kendiniz bir şey anlatın.', read: 'Metnin fotoğrafını çekin ve dinleyin.', settings: 'Uygulamayı kendinize göre ayarlayın.', start: 'Şimdi deneyin', again: 'Uygulama nasıl çalışır?' },
  uk: { tag: 'Короткий вступ', welcome: 'Вітаємо!', lead: 'Ось як Tap for Words Вам допомагає.', pictures: 'Торкайтеся малюнків', card: 'Поясніть свою афазію.', topics: 'Знайдіть більше слів.', and: 'і', say: 'Скажіть щось по-своєму.', read: 'Сфотографуйте текст і послухайте його.', settings: 'Налаштуйте застосунок для себе.', start: 'Спробувати зараз', again: 'Як працює застосунок' },
  ru: { tag: 'Краткое введение', welcome: 'Добро пожаловать!', lead: 'Вот как Tap for Words вам помогает.', pictures: 'Касайтесь картинок', card: 'Объясните свою афазию.', topics: 'Найдите больше слов.', and: 'и', say: 'Скажите что-то по-своему.', read: 'Сфотографируйте текст и послушайте его.', settings: 'Настройте приложение для себя.', start: 'Попробовать сейчас', again: 'Как работает приложение' },
  zh: { tag: '简短介绍', welcome: '欢迎！', lead: 'Tap for Words 这样帮助您。', pictures: '点图片', card: '说明您的失语症。', topics: '查找其他词语。', and: '和', say: '用自己的方式表达。', read: '拍下文字，听应用朗读。', settings: '按您的需要调整应用。', start: '现在试试', again: '应用使用方法' },
};

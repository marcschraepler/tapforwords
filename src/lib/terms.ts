/**
 * The product vocabulary: one concept, one name, one symbol, in the navigation and in the settings alike.
 * Glossary and rules: AGENTS.md. No synonyms; rename only deliberately and everywhere at once.
 */
import type { Language } from './bases';

export interface Terms {
  /** The tiles at hand when the app opens. */
  home: string;
  /** Settings: arranging them. */
  myHome: string;
  printHome: string;
  /** Groups of tiles for situations and interests. */
  topics: string;
  /** Settings: choosing, arranging and creating them. */
  myTopics: string;
}

export const TERMS: Record<Language, Terms> = {
  de: { home: 'Startseite', myHome: 'Meine Startseite', printHome: 'Startseite drucken', topics: 'Themen', myTopics: 'Meine Themen' },
  en: { home: 'Home', myHome: 'My Home', printHome: 'Print Home', topics: 'Topics', myTopics: 'My topics' },
  fr: { home: 'Accueil', myHome: 'Mon accueil', printHome: 'Imprimer l’accueil', topics: 'Thèmes', myTopics: 'Mes thèmes' },
  it: { home: 'Pagina iniziale', myHome: 'La mia pagina iniziale', printHome: 'Stampa la pagina iniziale', topics: 'Temi', myTopics: 'I miei temi' },
  sv: { home: 'Startsida', myHome: 'Min startsida', printHome: 'Skriv ut startsidan', topics: 'Ämnen', myTopics: 'Mina ämnen' },
  es: { home: 'Página de inicio', myHome: 'Mi página de inicio', printHome: 'Imprimir la página de inicio', topics: 'Temas', myTopics: 'Mis temas' },
  pt: { home: 'Página inicial', myHome: 'Minha página inicial', printHome: 'Imprimir a página inicial', topics: 'Temas', myTopics: 'Meus temas' },
  nl: { home: 'Startpagina', myHome: 'Mijn startpagina', printHome: 'Startpagina printen', topics: 'Onderwerpen', myTopics: 'Mijn onderwerpen' },
  pl: { home: 'Strona startowa', myHome: 'Moja strona startowa', printHome: 'Wydrukuj stronę startową', topics: 'Tematy', myTopics: 'Moje tematy' },
  tr: { home: 'Başlangıç sayfası', myHome: 'Başlangıç sayfam', printHome: 'Başlangıç sayfasını yazdır', topics: 'Konular', myTopics: 'Konularım' },
  uk: { home: 'Початкова сторінка', myHome: 'Моя початкова сторінка', printHome: 'Надрукувати початкову сторінку', topics: 'Теми', myTopics: 'Мої теми' },
  ru: { home: 'Главная страница', myHome: 'Моя главная страница', printHome: 'Распечатать главную страницу', topics: 'Темы', myTopics: 'Мои темы' },
  zh: { home: '首页', myHome: '我的首页', printHome: '打印首页', topics: '主题', myTopics: '我的主题' },
};

/** One symbol per destination, wherever a way leads there. */
export const NAV_ICONS = {
  home: 'ph:squares-four-bold',
  topics: 'ph:list-bullets-bold',
  card: 'ph:identification-card-bold',
} as const;

import { siteOriginFrom } from './site';

/** Separate file so that layout and client scripts know the areas without loading the texts. */
export type Language = 'de' | 'fr' | 'it' | 'en' | 'sv' | 'es' | 'pt' | 'nl' | 'pl' | 'tr' | 'uk' | 'ru' | 'zh';

/** The picture instructions exist in four languages. */
export type ImageLanguage = Exclude<Language, 'sv' | 'es' | 'pt' | 'nl' | 'pl' | 'tr' | 'uk' | 'ru' | 'zh'>;

export const APP_BASES: Record<Language, string> = {
  en: '/',
  de: '/de/',
  fr: '/fr/',
  it: '/it/',
  sv: '/sv/',
  es: '/es/',
  pt: '/pt/',
  nl: '/nl/',
  pl: '/pl/',
  tr: '/tr/',
  uk: '/uk/',
  ru: '/ru/',
  zh: '/zh/',
};

/** In the selection every language is called what it calls itself. */
export const APP_NAMES: Record<Language, string> = {
  de: 'Deutsch',
  fr: 'Français',
  it: 'Italiano',
  en: 'English',
  sv: 'Svenska',
  es: 'Español',
  pt: 'Português',
  nl: 'Nederlands',
  pl: 'Polski',
  tr: 'Türkçe',
  uk: 'Українська',
  ru: 'Русский',
  zh: '简体中文',
};

export const LANGUAGES = Object.keys(APP_BASES) as Language[];

export const appLanguage = (path: string): Language | null =>
  (['de', 'fr', 'it', 'sv', 'es', 'pt', 'nl', 'pl', 'tr', 'uk', 'ru', 'zh'] as const).find((s) => path.startsWith(APP_BASES[s])) ?? (path.startsWith('/') ? 'en' : null);

/** Picture instructions (06.12.2026): own tool with its own address, own manifest and offline cache. */
export const PICTURE_GUIDE_BASES: Record<ImageLanguage, string> = {
  de: '/bildanleitung/',
  fr: '/fr/guide-en-images/',
  it: '/it/guida-con-immagini/',
  en: '/en/picture-guide/',
};

export const IMAGE_LANGUAGES = Object.keys(PICTURE_GUIDE_BASES) as ImageLanguage[];

export const pictureGuideLanguage = (path: string): ImageLanguage | null =>
  IMAGE_LANGUAGES.find((s) => path.startsWith(PICTURE_GUIDE_BASES[s])) ?? null;

/** Language tag for `lang` and `hreflang`: Chinese is the simplified script of mainland China, not Chinese in general. */
export const languageTag = (language: Language): string => (language === 'zh' ? 'zh-CN' : language);

/** Title of a page in the browser tab. French puts a space before the colon, Chinese uses its own. */
export const pageTitle = (language: Language, name: string) => `Tap for Words${language === 'fr' ? ' :' : language === 'zh' ? '：' : ':'}${language === 'zh' ? '' : ' '}${name}`;

/** Counterparts of one page for `hreflang`, in every language it exists in; English is the default for all others. */
export const languageAlternates = (path: (language: Language) => string, languages: readonly Language[] = LANGUAGES) => [
  ...languages.map((language) => ({ hreflang: languageTag(language), href: siteOriginFrom(undefined) + path(language) })),
  { hreflang: 'x-default', href: siteOriginFrom(undefined) + path('en') },
];

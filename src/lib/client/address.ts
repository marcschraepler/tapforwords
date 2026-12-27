import type { Language } from '../bases';

/** Address on pictures of the card, in the language of the card: `tapforwords.app/fr`. English has no folder. */
export const appAddress = (language: Language): string => `tapforwords.app${language === 'en' ? '' : `/${language}`}`;

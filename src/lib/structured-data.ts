/**
 * What search engines read about the product (schema.org, JSON-LD). One application, one website and one maker with fixed
 * `@id`s; every page refers to the same three. Only facts that are visible on the website: no ratings, no user numbers,
 * no organisation, because the project has none. Without ratings Google shows no rich result, and that is accepted.
 */
import { appContent, type Language } from './app';
import { LANGUAGES, languageTag } from './bases';
import { siteOriginFrom } from './site';
import { MAKER } from './story-texts';
import { WEB_TEXTS } from './web-texts';
import { WORD_FIND_ACTIVE } from './word-provider';

export const REPOSITORY = 'https://github.com/marcschraepler/tapforwords';
const ORIGIN = siteOriginFrom(undefined);
export const WEBSITE_ID = `${ORIGIN}/#website`;
export const APPLICATION_ID = `${ORIGIN}/#application`;
export const CREATOR_ID = `${ORIGIN}/#creator`;

type Node = Record<string, unknown>;
const ref = (id: string) => ({ '@id': id });

const creator: Node = { '@type': 'Person', '@id': CREATOR_ID, name: MAKER, url: 'https://marcschraepler.com/' };

/** Google reads the site name only from the start page of the domain; the other languages repeat the same node. */
const website: Node = {
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  name: 'Tap for Words',
  alternateName: ['TapForWords', 'tapforwords.app'],
  url: `${ORIGIN}/`,
  publisher: ref(CREATOR_ID),
};

/** What “About the app” lists on the website; the word search is the last entry. */
export const featureTitles = (language: Language): string[] => {
  const titles = WEB_TEXTS[language].ueber.eintraege.map(([title]) => title);
  return WORD_FIND_ACTIVE ? titles : titles.slice(0, -1);
};

function application(language: Language, withFeatures: boolean): Node {
  const f = appContent(language);
  return {
    '@type': 'WebApplication',
    '@id': APPLICATION_ID,
    name: 'Tap for Words',
    alternateName: 'TapForWords',
    url: `${ORIGIN}/`,
    description: f.boardPage.appDescription,
    applicationCategory: 'HealthApplication',
    operatingSystem: f.boardPage.operatingSystem,
    inLanguage: LANGUAGES.map(languageTag),
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    ...(withFeatures ? { featureList: featureTitles(language) } : {}),
    screenshot: `${ORIGIN}/sprechhilfe-bilder/bildschirme/${language}-tafel.jpg`,
    creator: ref(CREATOR_ID),
    publisher: ref(CREATOR_ID),
    sameAs: REPOSITORY,
  };
}

function page(type: 'WebPage' | 'AboutPage', language: Language, path: string, name: string, description: string): Node {
  return {
    '@type': type,
    '@id': `${ORIGIN}${path}#page`,
    url: `${ORIGIN}${path}`,
    name,
    description,
    inLanguage: languageTag(language),
    isPartOf: ref(WEBSITE_ID),
    about: ref(APPLICATION_ID),
  };
}

const graph = (...nodes: Node[]) => ({ '@context': 'https://schema.org', '@graph': nodes });

/** Start page and “About the app”: the full description of the product. */
export const productData = (type: 'WebPage' | 'AboutPage', language: Language, path: string, name: string, description: string) =>
  graph(website, application(language, type === 'AboutPage'), creator, page(type, language, path, name, description));

/** Pages below the start page: where they belong, nothing about the product repeated. */
export const breadcrumbData = (steps: [name: string, path?: string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: steps.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, ...(path ? { item: `${ORIGIN}${path}` } : {}) })),
});

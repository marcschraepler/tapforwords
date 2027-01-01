import type { PartnerProfile } from '../../lib/partners';

/** Two invented organisations. They only exist in builds with PUBLIC_TFW_DEMO_PARTNERS=1: the preview and the browser tests. */
export const DEMO: readonly PartnerProfile[] = [
  {
    id: 'demo-bruecke',
    status: 'demo',
    name: 'Brücke Kommunikation',
    language: 'de',
    logo: 'demo-bruecke.svg',
    introductions: {
      de: 'Kommunikationshilfen für den Alltag entdecken.',
      fr: 'Découvrir des aides à la communication au quotidien.',
      en: 'Discover communication aids for everyday life.',
    },
    board: 'hospital',
    publicPrint: true,
  },
  {
    id: 'demo-paroles',
    status: 'demo',
    name: 'Paroles Ensemble',
    language: 'fr',
    logo: 'demo-paroles.svg',
    introductions: {
      fr: 'Des outils pour faciliter les échanges au quotidien.',
      de: 'Hilfsmittel für Gespräche im Alltag.',
      en: 'Tools for everyday conversations.',
    },
    board: 'home',
    publicPrint: true,
  },
];

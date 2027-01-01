import type { PartnerContent } from '../../lib/partners';

/** Two invented organisations for the preview and the tests. Their logos are the SVG files of the same name. They are never in a build: scripts/partner-seed.mjs puts them into a database. */
export const DEMO: readonly { id: string; content: Omit<PartnerContent, 'logo'> }[] = [
  {
    id: 'demo-bruecke',
    content: {
      name: 'Brücke Kommunikation',
      language: 'de',
      introductions: {
        de: 'Kommunikationshilfen für den Alltag entdecken.',
        fr: 'Découvrir des aides à la communication au quotidien.',
        en: 'Discover communication aids for everyday life.',
      },
      board: 'hospital',
      publicPrint: true,
    },
  },
  {
    id: 'demo-paroles',
    content: {
      name: 'Paroles Ensemble',
      language: 'fr',
      introductions: {
        fr: 'Des outils pour faciliter les échanges au quotidien.',
        de: 'Hilfsmittel für Gespräche im Alltag.',
        en: 'Tools for everyday conversations.',
      },
      board: 'home',
      publicPrint: true,
    },
  },
];

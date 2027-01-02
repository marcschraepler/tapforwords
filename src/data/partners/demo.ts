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
      // Addresses under .example lead nowhere, on purpose. The last link has no French label: the English one is shown.
      links: {
        website: 'https://bruecke.example/',
        legalNotice: 'https://bruecke.example/impressum/',
        privacyPolicy: 'https://bruecke.example/datenschutz/',
        additional: [
          { url: 'https://bruecke.example/beratung/', labels: { de: 'Beratungsangebote', en: 'Support services', fr: 'Services d’accompagnement' } },
          { url: 'https://bruecke.example/gruppen/', labels: { de: 'Selbsthilfegruppen', en: 'Self-help groups', fr: 'Groupes d’entraide' } },
          { url: 'https://bruecke.example/angehoerige/', labels: { de: 'Informationen für Angehörige', en: 'Information for families' } },
        ],
      },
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

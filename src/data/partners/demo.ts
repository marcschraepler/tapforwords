import type { PartnerProfile } from '../../lib/partners';

/** Two invented organisations. They only exist in builds with PUBLIC_TFW_DEMO_PARTNERS=1: the preview and the browser tests. */
export const DEMO: readonly PartnerProfile[] = [
  {
    id: 'demo-bruecke',
    status: 'demo',
    name: 'Brücke Kommunikation',
    language: 'de',
    logo: 'demo-bruecke.svg',
    texts: {
      de: { introduction: 'Kommunikationshilfen für den Alltag entdecken.' },
      fr: { introduction: 'Découvrir des aides à la communication au quotidien.' },
      en: { introduction: 'Discover communication aids for everyday life.' },
    },
    boards: ['hospital', 'doctor', 'home'],
    publicPrint: true,
  },
  {
    id: 'demo-paroles',
    status: 'demo',
    name: 'Paroles Ensemble',
    language: 'fr',
    logo: 'demo-paroles.svg',
    texts: {
      fr: { introduction: 'Des outils pour faciliter les échanges au quotidien.' },
      de: { introduction: 'Hilfsmittel für Gespräche im Alltag.' },
      en: { introduction: 'Tools for everyday conversations.' },
    },
    boards: ['home', 'travel', 'doctor'],
    template: 'home',
    publicPrint: true,
  },
];

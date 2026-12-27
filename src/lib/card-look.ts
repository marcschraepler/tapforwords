/**
 * Dark mode only, while the card is held out: 'theme' darkens the body of the card like the app (look A), 'light' keeps it light
 * like paper (look B). Chosen when building, never by the person: PUBLIC_CARD_LOOK=theme or light.
 */
export const CARD_LOOK: 'theme' | 'light' = import.meta.env.PUBLIC_CARD_LOOK === 'theme' ? 'theme' : 'light';

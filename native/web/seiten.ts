/** Website-Seiten liegen nicht in der App: Kontakt und Rückmeldung brauchen den Server (Turnstile, /api/kontakt), der Rest ist Auftritt. */
const WEBSEITE = /^\/(?:(?:de|fr|it|sv|es|pt|nl|pl)\/)?(?:about|background|contact|privacy|legal-notice|help\/feedback)\/$/;

export const WEBSITE = 'https://tapforwords.app';

export const istWebseite = (pfad: string): boolean => WEBSEITE.test(pfad);

/** Website pages are not in the app: contact and feedback need the server (Turnstile, /api/kontakt), the rest is public presence. */
const WEBSEITE = /^\/(?:(?:de|fr|it|sv|es|pt|nl|pl)\/)?(?:about|background|contact|privacy|legal-notice|help\/feedback)\/$/;

export const WEBSITE = 'https://tapforwords.app';

export const istWebseite = (pfad: string): boolean => WEBSEITE.test(pfad);

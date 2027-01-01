/** Website pages are not in the app: contact and feedback, also below /help/, need the server (Turnstile, /api/kontakt), the rest is public presence. */
const SITE_PAGE_PATTERN = /^\/(?:(?:de|fr|it|sv|es|pt|nl|pl|tr|uk|ru|zh)\/)?(?:about|background|contact|privacy|legal-notice|help\/(?:feedback|contact))\/$/;

export const WEBSITE = 'https://tapforwords.app';

export const isWebsite = (path: string): boolean => SITE_PAGE_PATTERN.test(path);

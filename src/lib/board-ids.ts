/** Apart from the templates, so that scripts in the browser do not load the texts of all languages. */
export const BOARD_IDS = ['hospital', 'doctor', 'pharmacy', 'office', 'home', 'travel'] as const;
export type BoardId = (typeof BOARD_IDS)[number];

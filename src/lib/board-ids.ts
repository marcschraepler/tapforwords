/** Apart from the templates, so that scripts in the browser do not load the texts of all languages. */
export const BOARD_IDS = ['hospital', 'doctor', 'pharmacy', 'office', 'home', 'travel'] as const;
export type BoardId = (typeof BOARD_IDS)[number];

/**
 * What stands on the six public boards, read from left to right, then from top to bottom, on the screen and on paper. Page,
 * PDF and printed QR code depend on these lists; the personal topics (topics.ts) only start from them.
 * What the home page does not have comes first; otherwise the first page looks as if nothing had changed.
 */
export const BOARD_TILES: Readonly<Record<BoardId, readonly string[]>> = {
  hospital: ['aufstehen', 'erklaeren', 'kalt', 'warm', 'hilfe', 'toilette', 'durst', 'schmerzen', 'hunger'],
  doctor: ['schmerzen', 'verstehe', 'arzt-langsamer', 'arzt-aufschreiben', 'mit-mir-reden', 'was-nun', 'rezept-neu', 'ueberweisung', 'therapie'],
  pharmacy: ['rezept-haben', 'abholen', 'suche', 'preis', 'karte', 'betrag', 'verstehe', 'nicht-das', 'zeit'],
  office: ['antrag', 'brief', 'verstehe', 'amt-zeit', 'einfach', 'schriftlich', 'begleitung', 'termin', 'ja-oder-nein'],
  home: ['freude', 'traurig', 'angst', 'gefaellt', 'gefaellt-nicht', 'mitreden', 'entscheiden', 'erzaehlen', 'zusammen'],
  travel: ['hilfe', 'verlaufen', 'weg-zeigen', 'haltestelle', 'wo-toilette', 'nach-hause', 'taxi', 'langsamer', 'danke-geduld'],
};

// Welche Icons astro-icon laden darf.
//
// Warum das explizit sein muss: `icon()` ohne `include` laedt jede installierte
// @iconify-json-Sammlung **vollstaendig** in das virtuelle Modul
// `virtual:astro-icon`. Bei ph (9161 Icons), circle-flags (731) und flagpack
// (256) waren das 5,61 MB Quelltext in einem einzigen Modul.
//
// Das hat den Dev-Server bis zum 18.08.2026 komplett lahmgelegt: jede Route
// lieferte nur noch eine Fehlerseite. Vites Import-Analyse meldete dabei
// "Failed to parse source for import analysis because the content contains
// invalid JS syntax" an `virtual:astro-icon`.
//
// ⚠️ Diese Meldung ist irrefuehrend. Es gab keinen Syntaxfehler: derselbe
// Quelltext parst mit es-module-lexer einwandfrei. Vite umschliesst den
// Lexer-Aufruf mit einem try/catch, das *jeden* Fehler als Syntaxfehler
// ausgibt. Ausschlaggebend ist allein die Modulgroesse. Gemessen am
// laufenden Dev-Server (Astro 7.0.4, Vite 8.1.1):
//
//   101 KB (diese Liste)              -> 200
//   1,27 MB (erste 3000 ph-Icons)     -> 200
//   1,45 MB (letzte 3000 ph-Icons)    -> 200
//   2,72 MB (erste 6000 ph-Icons)     -> 200
//   4,74 MB (ph + circle-flags ganz)  -> 500
//   5,61 MB (alle drei Sammlungen)    -> 500
//
// Erste und letzte 3000 Icons funktionieren beide, ein einzelnes defektes Icon
// scheidet damit aus. Die Grenze liegt zwischen 2,7 und 4,7 MB, was zur
// Speicheranforderung des WASM-Lexers passt (er waechst um 4 Byte je Zeichen,
// bei 4,74 MB also rund 19 MB). Der Produktionsbuild war nie betroffen, er
// durchlaeuft die Import-Analyse des Dev-Servers nicht.
//
// ⚠️ Zweite Falle: astro-icon ergaenzt jede installierte Sammlung, die in
// `include` FEHLT, stillschweigend als `["*"]` (loadIconifyCollections.js).
// Eine neue @iconify-json-Abhaengigkeit, die hier nicht eingetragen wird,
// bringt den Dev-Server also erneut zum Erliegen. Beim Hinzufuegen eines
// Icon-Pakets deshalb immer auch hier eintragen.
//
// ⚠️ Diese Liste ist die vollstaendige Menge der im Projekt verwendbaren Icons.
// Ein `<Icon name="ph:...">` mit einem Namen, der hier fehlt, rendert nicht.
// `src/lib/__tests__/icon-include.test.ts` faengt genau das ab: der Test liest
// alle Icon-Namen aus `src/` und vergleicht sie gegen diese Datei. Beim
// Ergaenzen eines Icons also hier eintragen, sonst schlaegt der Test fehl.

/** Icons aus @iconify-json/ph (Phosphor). */
export const ICON_PH = [
  // Zeichenfläche: Leeren (21.12.2026)
  'eraser-bold',
  // Aktionen der Merkliste (07.12.2026)
  'arrows-down-up',
  'trash',
  'arrow-up',
  'arrow-down',
  // Anordnen, Tafeldruck (1.2.0)
  'arrows-left-right-bold',
  'dots-six-vertical-bold',
  'arrow-line-left-bold',
  // Sprechhilfe (/sprechhilfe/, 02.12.2026 & UX-Redesign 03.12.2026)
  'arrow-counter-clockwise-bold',
  'arrow-fat-up-bold',
  'arrow-line-up-bold',
  'dots-three-bold',
  'lock-simple-bold',
  'arrow-right-bold',
  'arrow-square-out-bold',
  'bell-slash-bold',
  'bus-bold',
  'chat-circle-bold',
  'chat-circle-dots-bold',
  'chat-circle-dots-fill',
  'calendar-bold',
  'chart-bar-bold',
  'credit-card-bold',
  'envelope-bold',
  'hand-tap-bold',
  'gear-six-bold',
  'gear-six-fill',
  'squares-four-bold',
  'list-bullets-bold',
  'list-bullets-fill',
  'question-bold',
  'gender-male-bold',
  'gender-female-bold',
  'heartbeat-bold',
  'lightbulb-bold',
  'map-trifold-bold',
  'moon-bold',
  'note-pencil-bold',
  'package-bold',
  'prescription-bold',
  'receipt-bold',
  'shower-bold',
  'tag-bold',
  'taxi-bold',
  'bandaids-bold',
  'bank-bold',
  'caret-down-bold',
  'caret-left-bold',
  'caret-line-left-bold',
  'caret-right-bold',
  'chat-dots-bold',
  'clock-counter-clockwise-bold',
  'chat-teardrop-text-bold',
  'chats-bold',
  'check-square-bold',
  'device-mobile-bold',
  'copy-bold',
  'download-simple-bold', 'image-bold', 'floppy-disk-bold',
  'upload-simple-bold',
  'plus-square-bold',
  'ear-slash-bold',
  'gauge-bold',
  'hand-heart-bold',
  'hand-palm-bold',
  'hand-pointing-bold',
  'hourglass-bold',
  'hourglass-medium-bold',
  'identification-card-bold',
  'info-bold',
  'keyboard-bold',
  'lifebuoy-bold',
  'pencil-simple-bold',
  'play-bold',
  'sliders-bold',
  'target-bold',
  'trash-bold',
  'user-circle-bold',
  'users-bold',
  'shopping-bag-bold',
  'squares-four-bold',
  'chats-circle-bold',
  'globe',
  'globe-bold',
  'star-bold',
  'speaker-high-bold',
  'speaker-x-bold',
  'stop-bold',
  'speaker-slash-bold',
  'x-bold',
  'question-bold',
  'smiley-bold',
  'smiley-sad-bold',
  'smiley-angry-bold',
  'smiley-nervous-bold',
  'thumbs-up-bold',
  'thumbs-down-bold',
  'user-bold',
  'map-pin-bold',
  'clock-bold',
  'warning-bold',
  'heart-bold',
  'pencil-simple-line-bold',
  'pencil-simple-line-fill',
  'backspace-bold',
  'eye-bold',
  'camera-bold',
  // Kachel-Editor: Bild hinzufügen (21.12.2026)
  'image-square-bold',
  'arrows-clockwise-bold',
  'share-network-bold',
  'plus-bold',
  'arrow-left-bold',
  'check-bold',
  'circle-half-bold',
  'eye',
  'qr-code',
  'arrow-left',
  'arrow-right',
  'arrow-square-out',
  'arrow-up-right',
  'arrow-circle-right-fill',
  'arrow-square-out-duotone',
  'arrow-up-bold',
  'arrow-down-bold',
  'eye-slash-bold',
  'barbell',
  'bell-ringing',
  'chats-circle',
  'laptop',
  'bed-bold',
  'hand-waving-bold',
  'book-open-bold',
  // Informationsseiten in der App (11.12.2026)
  'brain-bold',
  'hand-bold',
  'waveform-bold',
  'github-logo-bold',
  'book-open-duotone',
  'bookmark-simple',
  'bookmark-simple-fill',
  'caret-down',
  'caret-left',
  'caret-right',
  'chat-circle-dots-duotone',
  'chat-circle-text',
  'chat-circle-text-duotone',
  'check',
  'check-circle-bold',
  'coffee',
  'coins-bold',
  'device-mobile',
  'drop-bold',
  'envelope',
  'eyeglasses-bold',
  'file-text-bold',
  'file-text-duotone',
  'flag-duotone',
  'flask-bold',
  'fork-knife-bold',
  'hand-coins-bold',
  'heart',
  'hospital',
  'hospital-duotone',
  'house-fill',
  'house-line',
  'house-line-duotone',
  'info',
  'info-duotone',
  'lightning-bold',
  'link-bold',
  'link-simple-bold',
  'list-checks-bold',
  'magnifying-glass',
  'magnifying-glass-bold',
  'funnel-simple-bold',
  'map-pin',
  'map-pin-plus',
  'megaphone-simple',
  'minus-circle-fill',
  'pencil-simple',
  'phone',
  'phone-bold',
  'scales-bold',
  'seal-check-bold',
  'signpost-bold',
  'shield-check-bold',
  'cursor-click-bold',
  'text-aa-bold',
  'phone-duotone',
  'phone-x-bold',
  'plus',
  'x',
  'link',
  'plus-circle-fill',
  'printer-bold',
  'prohibit-bold',
  'share-network-duotone',
  'shield-check',
  'star-fill',
  'stethoscope-bold',
  'storefront',
  'thermometer-cold-bold',
  'thermometer-hot-bold',
  'thumbs-down',
  'thumbs-down-fill',
  'thumbs-up',
  'thumbs-up-fill',
  'toilet-bold',
  'users',
  'users-duotone',
  'users-three-bold',
  'warning',
  'x-circle-bold',
  // Alltagskompass-Kacheln (06.12.2026): flächige Variante, schneller wiederzuerkennen als Linien
  'fork-knife-fill',
  'jar-fill',
  'knife-fill',
  'cooking-pot-fill',
  't-shirt-fill',
  'sock-fill',
  'sneaker-fill',
  'shower-fill',
  'toilet-fill',
  'person-simple-hike-fill',
  'armchair-fill',
  'key-fill',
  'bell-ringing-fill',
  'device-mobile-fill',
  'eyeglasses-fill',
  'laptop-fill',
  'chats-circle-fill',
  'pencil-simple-fill',
  'arrow-counter-clockwise',
  // Merkliste (07.12.2026): Typ-Symbole der Eintragszeilen, Teilen und Drucken
  'book-open',
  'currency-eur',
  'file-text',
  'house',
  'lightbulb',
  'list-checks',
  'printer',
  'share-network',
  'users-three',
];

/**
 * Laenderflaggen aus @iconify-json/circle-flags.
 * Nur die drei Zielmaerkte; die Sammlung enthaelt 731 Flaggen.
 */
export const ICON_CIRCLE_FLAGS = ['at', 'ch', 'de'];

/**
 * Wird als `include` an `icon()` in astro.config.mjs uebergeben.
 *
 * @iconify-json/flagpack ist bewusst nicht enthalten und am 18.08.2026 auch
 * als Abhaengigkeit entfernt worden: es wurde an keiner Stelle in `src/`
 * verwendet, brachte aber 256 Icons und 0,87 MB in das virtuelle Modul ein.
 */
export const ICON_INCLUDE = {
  ph: ICON_PH,
  'circle-flags': ICON_CIRCLE_FLAGS,
};

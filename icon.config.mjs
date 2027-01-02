// Which icons astro-icon may load.
//
// Why this has to be explicit: `icon()` without `include` loads every installed
// @iconify-json collection **completely** into the virtual module
// `virtual:astro-icon`. With ph (9161 icons), circle-flags (731) and flagpack
// (256) that was 5.61 MB of source code in a single module.
//
// This had completely paralysed the dev server until 18.08.2026: every route
// returned only an error page. Vite's import analysis reported
// "Failed to parse source for import analysis because the content contains
// invalid JS syntax" on `virtual:astro-icon`.
//
// ⚠️ This message is misleading. There was no syntax error: the same
// source parses perfectly with es-module-lexer. Vite wraps the
// lexer call in a try/catch that reports *every* error as a syntax
// error. Only the module size is decisive. Measured on the
// running dev server (Astro 7.0.4, Vite 8.1.1):
//
//   101 KB (this list)                -> 200
//   1.27 MB (first 3000 ph icons)     -> 200
//   1.45 MB (last 3000 ph icons)      -> 200
//   2.72 MB (first 6000 ph icons)     -> 200
//   4.74 MB (all of ph + circle-flags) -> 500
//   5.61 MB (all three collections)   -> 500
//
// The first and the last 3000 icons both work, so a single broken icon
// is ruled out. The limit lies between 2.7 and 4.7 MB, which fits the
// memory request of the WASM lexer (it grows by 4 bytes per character,
// so around 19 MB for 4.74 MB). The production build was never affected, it
// does not go through the dev server's import analysis.
//
// ⚠️ Second trap: astro-icon silently adds every installed collection that is
// MISSING from `include` as `["*"]` (loadIconifyCollections.js).
// So a new @iconify-json dependency that is not entered here
// brings the dev server down again. When adding an
// icon package, therefore always enter it here as well.
//
// ⚠️ This list is the complete set of icons usable in the project.
// An `<Icon name="ph:...">` with a name that is missing here does not render.
// `src/lib/__tests__/icon-include.test.ts` catches exactly that: the test reads
// all icon names from `src/` and compares them against this file. So when
// adding an icon, enter it here, otherwise the test fails.

/** Icons from @iconify-json/ph (Phosphor). */
export const ICON_PH = [
  // Experiment “Read” (31.12.2026)
  'scan-bold', 'clipboard-text-bold',
  // App update (27.12.2026)
  'check-circle-bold',
  // Ready-made boards (25.12.2026)
  'file-pdf-bold', 'plus-circle-bold',
  // Own recording of a tile (22.12.2026)
  'microphone-bold',
  // Write: clear (21.12.2026)
  'eraser-bold',
  // Drawing surface: start over (21.12.2026)
  'file-plus-bold',
  // Actions of the saved list (07.12.2026)
  'arrows-down-up',
  'trash',
  'arrow-up',
  'arrow-down',
  // Arranging, board printing (1.2.0)
  'arrows-left-right-bold',
  'dots-six-vertical-bold',
  'arrow-line-left-bold',
  // Speech aid (/sprechhilfe/, 02.12.2026 & UX redesign 03.12.2026)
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
  'person-simple-circle-bold',
  'stack-bold',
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
  'caret-right-bold',
  'chat-dots-bold',
  'clock-counter-clockwise-bold',
  'chat-teardrop-text-bold',
  'chats-bold',
  'check-square-bold',
  'device-mobile-bold',
  'compass-bold',
  'copy-bold',
  'download-simple-bold', 'export-bold', 'image-bold', 'floppy-disk-bold',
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
  'question-mark-bold',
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
  // Tile editor: add picture (21.12.2026)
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
  'arrows-down-up-bold',
  'eye-slash-bold',
  'barbell',
  'bell-ringing',
  'chats-circle',
  'laptop',
  'bed-bold',
  'hand-waving-bold',
  'book-open-bold',
  // Information pages in the app (11.12.2026)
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
  // Alltagskompass tiles (06.12.2026): filled variant, recognised faster than lines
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
  // Saved list (07.12.2026): type symbols of the entry rows, share and print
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
 * Country flags from @iconify-json/circle-flags.
 * Only the three target markets; the collection contains 731 flags.
 */
export const ICON_CIRCLE_FLAGS = ['at', 'ch', 'de'];

/**
 * Passed as `include` to `icon()` in astro.config.mjs.
 *
 * @iconify-json/flagpack is deliberately not included and was also removed as a
 * dependency on 18.08.2026: it was not used anywhere in `src/`,
 * but brought 256 icons and 0.87 MB into the virtual module.
 */
export const ICON_INCLUDE = {
  ph: ICON_PH,
  'circle-flags': ICON_CIRCLE_FLAGS,
};

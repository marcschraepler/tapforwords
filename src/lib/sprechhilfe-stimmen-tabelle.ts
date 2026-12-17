/**
 * Geschlecht bekannter Systemstimmen, nur aus Angaben der Hersteller. Die Web Speech API
 * nennt keines, und aus einem Vornamen wird nichts geschlossen.
 *
 * Apple: `AVSpeechSynthesisVoice.gender` und Apples Stimmenkataloge (`/System/Library/AssetsV2`,
 * auch nicht geladene Stimmen), ausgelesen am 07.12.2026 unter macOS 27.2.1 mit
 * `swift scripts/sprechhilfe-stimmen.swift`. Nach einem macOS-Update neu ausführen.
 *
 * Microsoft: „Appendix A: Supported languages and voices“, abgerufen am 07.12.2026,
 * https://support.microsoft.com/en-us/windows/appendix-a-supported-languages-and-voices-4486e345-7730-53da-fcfe-55cc64300f01
 * (die Seite schreibt „Hortence“, die Stimme heißt in Windows „Hortense“).
 */
export type Geschlecht = 'w' | 'm';

const aus = (w: string, m: string): Record<string, Geschlecht> =>
  Object.fromEntries([
    ...w.split(',').map((k) => [k.trim(), 'w'] as const),
    ...m.split(',').map((k) => [k.trim(), 'm'] as const),
  ]);

/** Apple-Kennung (`voiceURI` in Safari). */
export const APPLE_NACH_KENNUNG = aus(
  `com.apple.voice.compact.de-DE.Anna, com.apple.voice.super-compact.de-DE.Anna, com.apple.siri.natural.Helena,
   com.apple.voice.enhanced.de-DE.Anna, com.apple.voice.premium.de-DE.Anna, com.apple.voice.compact.de-DE.Petra,
   com.apple.ttsbundle.siri_Helena_de-DE_compact,
   com.apple.voice.super-compact.en-AU.Karen, com.apple.voice.compact.en-IE.Moira, com.apple.voice.super-compact.en-IE.Moira,
   com.apple.voice.Tara, com.apple.voice.super-compact.en-US.Samantha, com.apple.voice.super-compact.en-ZA.Tessa,
   com.apple.voice.compact.fr-CA.Amelie, com.apple.voice.super-compact.fr-CA.Amelie,
   com.apple.voice.compact.it-IT.Alice, com.apple.voice.super-compact.it-IT.Alice,
   com.apple.voice.compact.sv-SE.Alva, com.apple.voice.super-compact.sv-SE.Alva, com.apple.voice.enhanced.sv-SE.Alva,
   com.apple.voice.premium.sv-SE.Alva, com.apple.voice.compact.sv-SE.Klara, com.apple.voice.enhanced.sv-SE.Klara, com.apple.ttsbundle.Klara`,
  `com.apple.siri.natural.de-DE-D, com.apple.ttsbundle.gryphon-neural_de-DE-D_de-DE_premium,
   com.apple.voice.compact.de-DE.Markus, com.apple.voice.enhanced.de-DE.Markus, com.apple.ttsbundle.siri_Martin_de-DE_compact,
   com.apple.voice.compact.de-DE.Viktor, com.apple.voice.compact.de-DE.Yannick, com.apple.speech.synthesis.voice.Fred,
   com.apple.voice.compact.en-GB.Daniel, com.apple.voice.super-compact.en-GB.Daniel, com.apple.voice.Aman,
   com.apple.voice.super-compact.en-IN.Rishi, com.apple.voice.compact.fr-FR.Thomas, com.apple.voice.super-compact.fr-FR.Thomas,
   com.apple.voice.compact.sv-SE.Oskar, com.apple.voice.enhanced.sv-SE.Oskar, com.apple.ttsbundle.Oskar`,
);

/** Apple-Name je Sprache, klein und ohne Akzente, weil Chrome am Mac keine Kennung meldet. */
export const APPLE_NACH_NAME = aus(
  `de-de|anna, de-de|helena, de-de|petra, de-de|stimme 2, en-au|catherine, en-au|karen,
   en-au|matilda, en-gb|fiona, en-gb|kate, en-gb|martha, en-gb|serena, en-gb|stephanie,
   en-ie|moira, en-in|isha, en-in|sangeeta, en-in|tara, en-in|veena, en-us|agnes,
   en-us|allison, en-us|ava, en-us|joelle, en-us|kathy, en-us|nicky, en-us|noelle,
   en-us|princess, en-us|samantha, en-us|susan, en-us|vicki, en-us|victoria, en-us|zoe,
   en-za|tessa, fr-be|aude, fr-ca|amelie, fr-ca|chantal, fr-fr|audrey, fr-fr|aurelie,
   fr-fr|marie, it-it|alice, sv-se|alva, sv-se|klara, es-es|monica, es-es|marisol,
   es-mx|paulina, pt-br|luciana, pt-pt|joana, pt-pt|catarina, nl-nl|claire, nl-be|ellen, pl-pl|zosia, pl-pl|ewa`,
  `de-de|markus, de-de|martin, de-de|stimme 4, de-de|viktor, de-de|yannick, en-au|gordon,
   en-au|lee, en-gb|arthur, en-gb|daniel, en-gb|malcolm, en-gb|oliver, en-in|aman,
   en-in|rishi, en-us|aaron, en-us|alex, en-us|bruce, en-us|evan, en-us|fred,
   en-us|junior, en-us|nathan, en-us|ralph, en-us|tom, fr-ca|nicolas, fr-fr|daniel,
   fr-fr|thomas, sv-se|oskar, es-es|jorge, es-mx|juan, pt-br|felipe,
   nl-nl|xander, pl-pl|krzysztof`,
);

/** Vorname hinter „Microsoft “ im Stimmnamen von Windows. */
export const MICROSOFT_NACH_NAME = aus(
  `hedda, katja, caroline, hortense, julie, elsa, catherine, linda, hazel, susan, heera, zira, jenny, aria, sonia, neerja, denise, helena, laura, elvira, dalia, maria,
   francisca, raquel, fenna, colette, hanna, paulina, agnieszka, zofia`,
  `michael, stefan, karsten, claude, paul, guillaume, cosimo, james, richard, george, ravi, sean, david, mark, guy, ryan, prabhat, henri, conrad, bengt, pablo, raul, alvaro, jorge, daniel, antonio, duarte,
   frank, maarten, adam, marek`,
);

/**
 * Stimmen von „Speech Services by Google“: Android nennt kein Geschlecht. Gemessen an der Tonhöhe
 * auf einem Pixel 9 Pro XL (17.12.2026; männlich bis 143 Hz, weiblich ab 160 Hz). Für die übrigen
 * Sprachen waren dort keine Stimmen installiert.
 */
export const ANDROID_NACH_KENNUNG: Readonly<Record<string, Geschlecht>> = Object.fromEntries([
  ...'de-DE-language de-de-x-dea-local de-de-x-nfh-local de-de-x-star02-local de-de-x-star08-local de-de-x-star12-local de-de-x-star16-local en-GB-language en-US-language en-gb-x-gba-local en-gb-x-gbc-local en-gb-x-gbg-local en-us-x-iob-local en-us-x-iog-local en-us-x-msm00013-local en-us-x-sfg-local en-us-x-star02-local en-us-x-star08-local en-us-x-star12-local en-us-x-star16-local en-us-x-tpc-local en-us-x-tpf-local fr-CA-language fr-FR-language fr-ca-x-caa-local fr-ca-x-cac-local fr-fr-x-fra-local fr-fr-x-frc-local fr-fr-x-vlf-local'.split(' ').map((k) => [k, 'w'] as const),
  ...'de-de-x-deb-local de-de-x-deg-local de-de-x-star04-local de-de-x-star05-local de-de-x-star11-local de-de-x-star13-local en-gb-x-gbb-local en-gb-x-gbd-local en-gb-x-rjs-local en-us-x-iol-local en-us-x-iom-local en-us-x-star04-local en-us-x-star05-local en-us-x-star11-local en-us-x-star13-local en-us-x-tpd-local fr-ca-x-cab-local fr-ca-x-cad-local fr-fr-x-frb-local fr-fr-x-frd-local'.split(' ').map((k) => [k, 'm'] as const),
]);

/** Words of the material a partner passes on, next to those of the app itself. Only in the three languages Marc has approved. */
export const KIT_LANGUAGES = ['en', 'de', 'fr'] as const;
export type KitLanguage = (typeof KIT_LANGUAGES)[number];

export const KIT_TEXTS: Record<KitLanguage, { scan: string; free: string; text: string }> = {
  de: {
    scan: 'Code mit der Kamera scannen',
    free: 'Ohne Werbung. Ohne Anmeldung.',
    text: 'Tap for Words ist eine kostenlose Kommunikationshilfe für Erwachsene mit Aphasie. Bebilderte Sätze lassen sich anzeigen und vorlesen. Eigene Kacheln, Schreiben, Zeichnen und ein persönlicher Aphasie-Ausweis unterstützen die Verständigung im Alltag. Ohne Werbung und Anmeldung. Die App ersetzt keine individuell angepasste Therapie.',
  },
  fr: {
    scan: 'Scannez le code avec l’appareil photo',
    free: 'Sans publicité. Sans inscription.',
    text: 'Tap for Words est une aide à la communication gratuite pour les adultes avec aphasie. Les phrases illustrées peuvent être affichées en grand et lues à voix haute. On peut aussi personnaliser les cases, écrire, dessiner et créer une carte d’aphasie. Sans publicité ni inscription. L’application ne remplace pas un accompagnement thérapeutique individualisé.',
  },
  en: {
    scan: 'Scan the code with the camera',
    free: 'No advertising. No sign-up.',
    text: 'Tap for Words is a free communication aid for adults with aphasia. Illustrated phrases can be shown in large type and read aloud. People can also personalise tiles, write, draw and create an aphasia card. No advertising or sign-up. It does not replace individualised therapy.',
  },
};

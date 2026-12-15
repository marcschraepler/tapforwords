/** Kurze Texte von „Meine Daten“: Bezeichnung, ein Satz zur lokalen Speicherung und die zwei Aktionen. */
import type { Sprache } from './sprechhilfe-basen';

export interface DatenTexte { titel: string; info: string; sichern: string; wiederherstellen: string }

export const DATEN_TEXTE: Record<Sprache, DatenTexte> = {
  de: { titel: 'Meine Daten', info: 'Ihre persönlichen Sätze und Fotos bleiben auf Ihrem Gerät.', sichern: 'Daten sichern', wiederherstellen: 'Daten wiederherstellen' },
  en: { titel: 'My data', info: 'Your personal phrases and photos stay on your device.', sichern: 'Back up data', wiederherstellen: 'Restore data' },
  fr: { titel: 'Mes données', info: 'Vos phrases et photos personnelles restent sur votre appareil.', sichern: 'Sauvegarder les données', wiederherstellen: 'Restaurer les données' },
  it: { titel: 'I miei dati', info: 'Le sue frasi e foto personali restano sul suo dispositivo.', sichern: 'Salva i dati', wiederherstellen: 'Recupera i dati' },
  sv: { titel: 'Mina data', info: 'Dina egna meningar och foton stannar på din enhet.', sichern: 'Säkerhetskopiera data', wiederherstellen: 'Återskapa data' },
  es: { titel: 'Mis datos', info: 'Sus frases y fotos personales se quedan en su dispositivo.', sichern: 'Guardar datos', wiederherstellen: 'Restaurar datos' },
  pt: { titel: 'Meus dados', info: 'Suas frases e fotos pessoais ficam no seu dispositivo.', sichern: 'Fazer backup dos dados', wiederherstellen: 'Restaurar dados' },
  nl: { titel: 'Mijn gegevens', info: 'Uw persoonlijke zinnen en foto’s blijven op uw apparaat.', sichern: 'Gegevens opslaan', wiederherstellen: 'Gegevens terugzetten' },
  pl: { titel: 'Moje dane', info: 'Twoje zdania i zdjęcia zostają na Twoim urządzeniu.', sichern: 'Utwórz kopię danych', wiederherstellen: 'Przywróć dane' },
};

/** Short texts of „Meine Daten“: label, one sentence on local storage and the two actions. */
import type { Language } from './bases';

export interface DataTexts { titel: string; info: string; save: string; restore: string }

export const DATA_TEXTS: Record<Language, DataTexts> = {
  de: { titel: 'Meine Daten', info: 'Ihre persönlichen Sätze und Fotos bleiben auf Ihrem Gerät.', save: 'Daten sichern', restore: 'Daten wiederherstellen' },
  en: { titel: 'My data', info: 'Your personal phrases and photos stay on your device.', save: 'Back up data', restore: 'Restore data' },
  fr: { titel: 'Mes données', info: 'Vos phrases et photos personnelles restent sur votre appareil.', save: 'Sauvegarder les données', restore: 'Restaurer les données' },
  it: { titel: 'I miei dati', info: 'Le sue frasi e foto personali restano sul suo dispositivo.', save: 'Salva i dati', restore: 'Recupera i dati' },
  sv: { titel: 'Mina data', info: 'Dina egna meningar och foton stannar på din enhet.', save: 'Säkerhetskopiera data', restore: 'Återskapa data' },
  es: { titel: 'Mis datos', info: 'Sus frases y fotos personales se quedan en su dispositivo.', save: 'Guardar datos', restore: 'Restaurar datos' },
  pt: { titel: 'Meus dados', info: 'Suas frases e fotos pessoais ficam no seu dispositivo.', save: 'Fazer backup dos dados', restore: 'Restaurar dados' },
  nl: { titel: 'Mijn gegevens', info: 'Uw persoonlijke zinnen en foto’s blijven op uw apparaat.', save: 'Gegevens opslaan', restore: 'Gegevens terugzetten' },
  pl: { titel: 'Moje dane', info: 'Twoje zdania i zdjęcia zostają na Twoim urządzeniu.', save: 'Utwórz kopię danych', restore: 'Przywróć dane' },
};

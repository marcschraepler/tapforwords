/** Texts that read differently in the apps than in the browser. */
import type { Language } from './app';

export const STORAGE_ERROR_APP: Record<Language, string> = {
  de: 'Speichern ist gerade nicht möglich. Vielleicht ist der Speicher des Geräts voll.',
  en: 'Saving is not possible right now. The device storage may be full.',
  fr: 'Impossible d’enregistrer pour le moment. La mémoire de l’appareil est peut-être pleine.',
  it: 'Al momento non è possibile salvare. La memoria del dispositivo potrebbe essere piena.',
  sv: 'Det går inte att spara just nu. Enhetens lagring kan vara full.',
  es: 'Ahora no es posible guardar. Quizá el almacenamiento del dispositivo esté lleno.',
  pt: 'Não é possível salvar agora. Talvez o espaço do aparelho esteja cheio.',
  nl: 'Opslaan is nu niet mogelijk. Mogelijk is het geheugen vol.',
  pl: 'Teraz nie można zapisać. Pamięć urządzenia może być pełna.',
  tr: 'Şu anda kaydedilemiyor. Cihazın belleği dolu olabilir.',
  uk: 'Зараз не вдається зберегти. Можливо, пам’ять пристрою заповнена.',
  ru: 'Сейчас не удаётся сохранить. Возможно, память устройства заполнена.',
  zh: '现在无法保存。设备的空间可能满了。',
};

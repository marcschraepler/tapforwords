import type { Appearance, DisplayOption } from './appearance';
import type { Language } from './bases';

type Texts = { titel: string; title: string; description: string; } & Record<Appearance | DisplayOption, string>;

export const APPEARANCE_TEXTS: Record<Language, Texts> = {
  de: { titel: 'Darstellung', title: 'Tap for Words: Darstellung', description: 'Helle oder dunkle Darstellung wählen oder der Einstellung Ihres Geräts folgen.', hell: 'Hell', dunkel: 'Dunkel', system: 'Wie mein Gerät', largerText: 'Größere Schrift', highContrast: 'Hoher Kontrast' },
  en: { titel: 'Appearance', title: 'Tap for Words: Appearance', description: 'Choose light or dark appearance, or follow the setting of your device.', hell: 'Light', dunkel: 'Dark', system: 'Same as my device', largerText: 'Larger text', highContrast: 'High contrast' },
  fr: { titel: 'Apparence', title: 'Tap for Words : Apparence', description: 'Choisir une apparence claire ou sombre, ou suivre le réglage de votre appareil.', hell: 'Clair', dunkel: 'Sombre', system: 'Comme mon appareil', largerText: 'Texte plus grand', highContrast: 'Contraste élevé' },
  it: { titel: 'Aspetto', title: 'Tap for Words: Aspetto', description: 'Scegliere l’aspetto chiaro o scuro, oppure seguire l’impostazione del dispositivo.', hell: 'Chiaro', dunkel: 'Scuro', system: 'Come il mio dispositivo', largerText: 'Testo più grande', highContrast: 'Contrasto elevato' },
  sv: { titel: 'Utseende', title: 'Tap for Words: Utseende', description: 'Välj ljust eller mörkt utseende, eller följ enhetens inställning.', hell: 'Ljust', dunkel: 'Mörkt', system: 'Som min enhet', largerText: 'Större text', highContrast: 'Hög kontrast' },
  es: { titel: 'Apariencia', title: 'Tap for Words: Apariencia', description: 'Elegir apariencia clara u oscura, o seguir el ajuste de su dispositivo.', hell: 'Clara', dunkel: 'Oscura', system: 'Como mi dispositivo', largerText: 'Texto más grande', highContrast: 'Alto contraste' },
  pt: { titel: 'Aparência', title: 'Tap for Words: Aparência', description: 'Escolher aparência clara ou escura, ou seguir a configuração do dispositivo.', hell: 'Clara', dunkel: 'Escura', system: 'Como meu dispositivo', largerText: 'Texto maior', highContrast: 'Alto contraste' },
  nl: { titel: 'Weergave', title: 'Tap for Words: Weergave', description: 'Lichte of donkere weergave kiezen, of de instelling van uw apparaat volgen.', hell: 'Licht', dunkel: 'Donker', system: 'Zoals mijn apparaat', largerText: 'Grotere tekst', highContrast: 'Hoog contrast' },
  pl: { titel: 'Wygląd', title: 'Tap for Words: Wygląd', description: 'Wybór jasnego lub ciemnego wyglądu albo ustawienia urządzenia.', hell: 'Jasny', dunkel: 'Ciemny', system: 'Jak moje urządzenie', largerText: 'Większy tekst', highContrast: 'Wysoki kontrast' },
  tr: { titel: 'Görünüm', title: 'Tap for Words: Görünüm', description: 'Açık ya da koyu görünümü seçin ya da cihazınızın ayarını kullanın.', hell: 'Açık', dunkel: 'Koyu', system: 'Cihazımla aynı', largerText: 'Daha büyük yazı', highContrast: 'Yüksek kontrast' },
  uk: { titel: 'Вигляд', title: 'Tap for Words: Вигляд', description: 'Виберіть світлий або темний вигляд чи налаштування Вашого пристрою.', hell: 'Світлий', dunkel: 'Темний', system: 'Як на моєму пристрої', largerText: 'Більший текст', highContrast: 'Висока контрастність' },
  ru: { titel: 'Вид', title: 'Tap for Words: Вид', description: 'Выберите светлый или тёмный вид или настройку вашего устройства.', hell: 'Светлый', dunkel: 'Тёмный', system: 'Как на моём устройстве', largerText: 'Крупный текст', highContrast: 'Высокий контраст' },
  zh: { titel: '外观', title: 'Tap for Words：外观', description: '选择浅色或深色外观，或跟随设备设置。', hell: '浅色', dunkel: '深色', system: '跟随我的设备', largerText: '更大字体', highContrast: '高对比度' },
};

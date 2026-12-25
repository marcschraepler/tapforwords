import type { Appearance } from './appearance';
import type { Language } from './bases';

/** `automatic`: the short name of `system` for the settings overview; `system` starts with it, so that people find it again. */
type Texts = { titel: string; title: string; description: string; automatic: string } & Record<Appearance, string>;

export const APPEARANCE_TEXTS: Record<Language, Texts> = {
  de: { titel: 'Darstellung', title: 'Tap for Words: Darstellung', description: 'Helle oder dunkle Darstellung wählen oder der Einstellung Ihres Geräts folgen.', hell: 'Hell', dunkel: 'Dunkel', system: 'Automatisch (wie mein Gerät)', automatic: 'Automatisch' },
  en: { titel: 'Appearance', title: 'Tap for Words: Appearance', description: 'Choose light or dark appearance, or follow the setting of your device.', hell: 'Light', dunkel: 'Dark', system: 'Automatic (same as my device)', automatic: 'Automatic' },
  fr: { titel: 'Apparence', title: 'Tap for Words : Apparence', description: 'Choisir une apparence claire ou sombre, ou suivre le réglage de votre appareil.', hell: 'Clair', dunkel: 'Sombre', system: 'Automatique (comme mon appareil)', automatic: 'Automatique' },
  it: { titel: 'Aspetto', title: 'Tap for Words: Aspetto', description: 'Scegliere l’aspetto chiaro o scuro, oppure seguire l’impostazione del dispositivo.', hell: 'Chiaro', dunkel: 'Scuro', system: 'Automatico (come il mio dispositivo)', automatic: 'Automatico' },
  sv: { titel: 'Utseende', title: 'Tap for Words: Utseende', description: 'Välj ljust eller mörkt utseende, eller följ enhetens inställning.', hell: 'Ljust', dunkel: 'Mörkt', system: 'Automatiskt (som min enhet)', automatic: 'Automatiskt' },
  es: { titel: 'Apariencia', title: 'Tap for Words: Apariencia', description: 'Elegir apariencia clara u oscura, o seguir el ajuste de su dispositivo.', hell: 'Clara', dunkel: 'Oscura', system: 'Automática (como mi dispositivo)', automatic: 'Automática' },
  pt: { titel: 'Aparência', title: 'Tap for Words: Aparência', description: 'Escolher aparência clara ou escura, ou seguir a configuração do dispositivo.', hell: 'Clara', dunkel: 'Escura', system: 'Automática (como meu dispositivo)', automatic: 'Automática' },
  nl: { titel: 'Weergave', title: 'Tap for Words: Weergave', description: 'Lichte of donkere weergave kiezen, of de instelling van uw apparaat volgen.', hell: 'Licht', dunkel: 'Donker', system: 'Automatisch (zoals mijn apparaat)', automatic: 'Automatisch' },
  pl: { titel: 'Wygląd', title: 'Tap for Words: Wygląd', description: 'Wybór jasnego lub ciemnego wyglądu albo ustawienia urządzenia.', hell: 'Jasny', dunkel: 'Ciemny', system: 'Automatyczny (jak moje urządzenie)', automatic: 'Automatyczny' },
  tr: { titel: 'Görünüm', title: 'Tap for Words: Görünüm', description: 'Açık ya da koyu görünümü seçin ya da cihazınızın ayarını kullanın.', hell: 'Açık', dunkel: 'Koyu', system: 'Otomatik (cihazımla aynı)', automatic: 'Otomatik' },
  uk: { titel: 'Вигляд', title: 'Tap for Words: Вигляд', description: 'Виберіть світлий або темний вигляд чи налаштування Вашого пристрою.', hell: 'Світлий', dunkel: 'Темний', system: 'Автоматично (як на моєму пристрої)', automatic: 'Автоматично' },
  ru: { titel: 'Вид', title: 'Tap for Words: Вид', description: 'Выберите светлый или тёмный вид или настройку вашего устройства.', hell: 'Светлый', dunkel: 'Тёмный', system: 'Автоматически (как на моём устройстве)', automatic: 'Автоматически' },
  zh: { titel: '外观', title: 'Tap for Words：外观', description: '选择浅色或深色外观，或跟随设备设置。', hell: '浅色', dunkel: '深色', system: '自动（跟随我的设备）', automatic: '自动' },
};

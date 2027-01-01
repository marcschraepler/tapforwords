/** Notice of a partner profile in every language. Says who passed on the app, never that somebody recommends it. */
import type { Language } from './bases';

export interface PartnerTexts {
  /** Stands above the name, which follows on a line of its own. */
  by: string;
  demo: string;
  more: string;
  suggestions: string;
  independent: string;
  remove: string;
  removed: string;
  print: string;
}

export const PARTNER_TEXTS: Record<Language, PartnerTexts> = {
  de: {
    by: 'Weitergegeben von',
    demo: 'Beispiel. Diese Organisation ist erfunden.',
    more: 'Mehr dazu',
    suggestions: 'Vorschläge',
    independent: 'Tap for Words ist unabhängig. Die Organisation sieht nicht, was Sie in der App tun.',
    remove: 'Diesen Hinweis entfernen',
    removed: 'Der Hinweis ist entfernt. Ihre Kacheln und Einstellungen sind unverändert.',
    print: 'Tafel mit Logo drucken',
  },
  en: {
    by: 'Passed on by',
    demo: 'Example. This organisation is invented.',
    more: 'More about this',
    suggestions: 'Suggestions',
    independent: 'Tap for Words is independent. The organisation does not see what you do in the app.',
    remove: 'Remove this notice',
    removed: 'The notice is removed. Your tiles and settings are unchanged.',
    print: 'Print board with logo',
  },
  fr: {
    by: 'Transmis par',
    demo: 'Exemple. Cette organisation est fictive.',
    more: 'En savoir plus',
    suggestions: 'Suggestions',
    independent: 'Tap for Words est indépendant. L’organisation ne voit pas ce que vous faites dans l’application.',
    remove: 'Retirer cette mention',
    removed: 'La mention est retirée. Vos cases et vos réglages n’ont pas changé.',
    print: 'Imprimer le tableau avec le logo',
  },
  it: {
    by: 'Condiviso da',
    demo: 'Esempio. Questa organizzazione è inventata.',
    more: 'Maggiori informazioni',
    suggestions: 'Suggerimenti',
    independent: 'Tap for Words è indipendente. L’organizzazione non vede che cosa fa nell’app.',
    remove: 'Rimuovi questo avviso',
    removed: 'L’avviso è stato rimosso. Le caselle e le impostazioni non sono cambiate.',
    print: 'Stampa la tavola con il logo',
  },
  sv: {
    by: 'Förmedlad av',
    demo: 'Exempel. Organisationen är påhittad.',
    more: 'Mer om detta',
    suggestions: 'Förslag',
    independent: 'Tap for Words är oberoende. Organisationen ser inte vad du gör i appen.',
    remove: 'Ta bort den här uppgiften',
    removed: 'Uppgiften är borttagen. Dina rutor och inställningar är oförändrade.',
    print: 'Skriv ut tavlan med logotyp',
  },
  es: {
    by: 'Compartido por',
    demo: 'Ejemplo. Esta organización es inventada.',
    more: 'Más información',
    suggestions: 'Sugerencias',
    independent: 'Tap for Words es independiente. La organización no ve lo que usted hace en la aplicación.',
    remove: 'Quitar este aviso',
    removed: 'El aviso se ha quitado. Sus casillas y ajustes no han cambiado.',
    print: 'Imprimir el tablero con el logotipo',
  },
  pt: {
    by: 'Compartilhado por',
    demo: 'Exemplo. Esta organização é inventada.',
    more: 'Saiba mais',
    suggestions: 'Sugestões',
    independent: 'O Tap for Words é independente. A organização não vê o que você faz no aplicativo.',
    remove: 'Remover este aviso',
    removed: 'O aviso foi removido. Seus blocos e ajustes não mudaram.',
    print: 'Imprimir a prancha com o logotipo',
  },
  nl: {
    by: 'Doorgegeven door',
    demo: 'Voorbeeld. Deze organisatie is verzonnen.',
    more: 'Meer hierover',
    suggestions: 'Suggesties',
    independent: 'Tap for Words is onafhankelijk. De organisatie ziet niet wat u in de app doet.',
    remove: 'Deze vermelding verwijderen',
    removed: 'De vermelding is verwijderd. Uw tegels en instellingen zijn niet veranderd.',
    print: 'Bord met logo printen',
  },
  pl: {
    by: 'Przekazane przez',
    demo: 'Przykład. Ta organizacja jest zmyślona.',
    more: 'Więcej informacji',
    suggestions: 'Propozycje',
    independent: 'Tap for Words jest niezależną aplikacją. Organizacja nie widzi, co robisz w aplikacji.',
    remove: 'Usuń tę informację',
    removed: 'Informacja została usunięta. Twoje kafelki i ustawienia się nie zmieniły.',
    print: 'Wydrukuj tablicę z logo',
  },
  tr: {
    by: 'Paylaşan kuruluş',
    demo: 'Örnek. Bu kuruluş gerçek değildir.',
    more: 'Daha fazla bilgi',
    suggestions: 'Öneriler',
    independent: 'Tap for Words bağımsızdır. Kuruluş, uygulamada ne yaptığınızı görmez.',
    remove: 'Bu bilgiyi kaldır',
    removed: 'Bilgi kaldırıldı. Kutucuklarınız ve ayarlarınız değişmedi.',
    print: 'Panoyu logoyla yazdır',
  },
  uk: {
    by: 'Застосунок передає',
    demo: 'Приклад. Цю організацію вигадано.',
    more: 'Докладніше',
    suggestions: 'Пропозиції',
    independent: 'Tap for Words — незалежний застосунок. Організація не бачить, що ви в ньому робите.',
    remove: 'Прибрати цю позначку',
    removed: 'Позначку прибрано. Ваші плитки й налаштування не змінилися.',
    print: 'Надрукувати дошку з логотипом',
  },
  ru: {
    by: 'Приложение передаёт',
    demo: 'Пример. Эта организация вымышленная.',
    more: 'Подробнее',
    suggestions: 'Предложения',
    independent: 'Tap for Words — независимое приложение. Организация не видит, что вы в нём делаете.',
    remove: 'Убрать эту пометку',
    removed: 'Пометка убрана. Ваши плитки и настройки не изменились.',
    print: 'Распечатать доску с логотипом',
  },
  zh: {
    by: '分享机构',
    demo: '示例。该机构为虚构。',
    more: '了解更多',
    suggestions: '建议',
    independent: 'Tap for Words 是独立的应用。该机构看不到您在应用中的操作。',
    remove: '移除此提示',
    removed: '提示已移除。您的图卡和设置没有变化。',
    print: '打印带标志的沟通板',
  },
};

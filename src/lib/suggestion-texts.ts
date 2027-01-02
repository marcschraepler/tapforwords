/** Texts of the switch “Suggest frequent tiles” in “My Home” (suggestions-flag.ts). Adding uses the words of HOME_TEXTS. */
import type { Language } from './bases';

export interface SuggestionTexts {
  label: string;
  text: string;
  decline: string;
  /** One sentence for the privacy page, only in its three languages. */
  privacy?: string;
}

export const SUGGESTION_TEXTS: Record<Language, SuggestionTexts> = {
  de: {
    label: 'Häufige Kacheln vorschlagen',
    text: 'Die App schlägt Kacheln vor, die Sie oft verwenden. Ihre Kacheln behalten ihren Platz.',
    decline: 'Nicht vorschlagen',
    privacy: 'Wenn Sie „Häufige Kacheln vorschlagen“ einschalten, zählt die App auf Ihrem Gerät, an wie vielen Tagen Sie eine Kachel aus „Themen“ benutzt haben und wann zuletzt. Diese Zahlen werden nicht übertragen und stehen nicht in der Sicherung. Sie werden gelöscht, wenn Sie die Funktion ausschalten oder „Eigene Daten löschen“ wählen.',
  },
  en: {
    label: 'Suggest frequent tiles',
    text: 'The app suggests tiles that you use often. Your tiles keep their places.',
    decline: 'Don’t suggest',
    privacy: 'If you switch on “Suggest frequent tiles”, the app counts on your device on how many days you used a tile from “Topics”, and when you last did. These numbers are not transmitted and are not part of the backup. They are deleted when you switch the function off or choose “Delete my data”.',
  },
  fr: {
    label: 'Proposer les cases fréquentes',
    text: 'L’application propose des cases que vous utilisez souvent. Vos cases gardent leur place.',
    decline: 'Ne pas proposer',
    privacy: 'Si vous activez « Proposer les cases fréquentes », l’application compte sur votre appareil combien de jours vous avez utilisé une case des « Thèmes », et note la dernière fois. Ces nombres ne sont pas transmis et ne figurent pas dans la sauvegarde. Ils sont supprimés lorsque vous désactivez la fonction ou choisissez « Supprimer mes données ».',
  },
  it: { label: 'Suggerisci caselle frequenti', text: 'L’app suggerisce le caselle che usa spesso. Le Sue caselle restano al loro posto.', decline: 'Non suggerire' },
  sv: { label: 'Föreslå vanliga rutor', text: 'Appen föreslår rutor som du använder ofta. Dina rutor behåller sin plats.', decline: 'Föreslå inte' },
  es: { label: 'Sugerir casillas frecuentes', text: 'La aplicación sugiere casillas que usa a menudo. Sus casillas conservan su lugar.', decline: 'No sugerir' },
  pt: { label: 'Sugerir blocos frequentes', text: 'O aplicativo sugere blocos que você usa com frequência. Seus blocos continuam no lugar.', decline: 'Não sugerir' },
  nl: { label: 'Veelgebruikte tegels voorstellen', text: 'De app stelt tegels voor die u vaak gebruikt. Uw tegels houden hun plaats.', decline: 'Niet voorstellen' },
  pl: { label: 'Proponuj częste kafelki', text: 'Aplikacja proponuje kafelki, których często używasz. Twoje kafelki zostają na swoich miejscach.', decline: 'Nie proponuj' },
  tr: { label: 'Sık kullanılan kutucukları öner', text: 'Uygulama, sık kullandığınız kutucukları önerir. Kutucuklarınız yerinde kalır.', decline: 'Önerme' },
  uk: { label: 'Пропонувати часті плитки', text: 'Застосунок пропонує плитки, якими Ви часто користуєтеся. Ваші плитки залишаються на своїх місцях.', decline: 'Не пропонувати' },
  ru: { label: 'Предлагать частые плитки', text: 'Приложение предлагает плитки, которыми вы часто пользуетесь. Ваши плитки остаются на своих местах.', decline: 'Не предлагать' },
  zh: { label: '推荐常用图卡', text: '应用会推荐您经常使用的图卡。您的图卡位置不变。', decline: '不推荐' },
};

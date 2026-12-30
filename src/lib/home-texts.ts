/** Texts for choosing what stands on the home page: adding a tile from a ready-made board and resetting it. */
import type { Language } from './bases';

export interface HomeTexts {
  /** Corner button in the large view of a ready-made board. */
  add: string;
  /** Accessible name, contains `add`: alone, the German and Italian ones could be read as a way to the home page. */
  addLabel: string;
  /** Status in the same place. */
  there: string;
  failed: string;
  /** Back to the six tiles of a first visit. */
  resetHome: string;
  homeIsReset: string;
}

export const HOME_TEXTS: Record<Language, HomeTexts> = {
  de: { add: 'Zur Startseite', addLabel: 'Zur Startseite hinzufügen', there: 'Auf der Startseite', failed: 'Das Speichern hat nicht geklappt. Bitte noch einmal.', resetHome: 'Startseite zurücksetzen', homeIsReset: 'Die Startseite ist zurückgesetzt. Eigene Kacheln bleiben.' },
  en: { add: 'Add to Home', addLabel: 'Add to Home', there: 'On Home', failed: 'Saving did not work. Please try again.', resetHome: 'Reset Home', homeIsReset: 'Home is reset. Your own tiles stay.' },
  fr: { add: 'Ajouter à l’accueil', addLabel: 'Ajouter à l’accueil', there: 'Sur l’accueil', failed: 'L’enregistrement n’a pas fonctionné. Veuillez réessayer.', resetHome: 'Réinitialiser l’accueil', homeIsReset: 'L’accueil est réinitialisé. Vos propres cases restent.' },
  it: { add: 'Alla pagina iniziale', addLabel: 'Aggiungi alla pagina iniziale', there: 'Nella pagina iniziale', failed: 'Il salvataggio non è riuscito. Riprovi.', resetHome: 'Ripristina la pagina iniziale', homeIsReset: 'La pagina iniziale è ripristinata. Le Sue caselle restano.' },
  sv: { add: 'Lägg på startsidan', addLabel: 'Lägg på startsidan', there: 'På startsidan', failed: 'Det gick inte att spara. Försök igen.', resetHome: 'Återställ startsidan', homeIsReset: 'Startsidan är återställd. Dina egna rutor finns kvar.' },
  es: { add: 'Añadir a inicio', addLabel: 'Añadir a inicio', there: 'En inicio', failed: 'No se pudo guardar. Inténtelo de nuevo.', resetHome: 'Restablecer la página de inicio', homeIsReset: 'La página de inicio se ha restablecido. Sus casillas propias se conservan.' },
  pt: { add: 'Pôr na página inicial', addLabel: 'Pôr na página inicial', there: 'Na página inicial', failed: 'Não deu para salvar. Tente de novo.', resetHome: 'Redefinir a página inicial', homeIsReset: 'A página inicial foi redefinida. Seus próprios blocos continuam.' },
  nl: { add: 'Op startpagina zetten', addLabel: 'Op startpagina zetten', there: 'Op startpagina', failed: 'Opslaan is niet gelukt. Probeer het opnieuw.', resetHome: 'Startpagina herstellen', homeIsReset: 'De startpagina is hersteld. Uw eigen tegels blijven.' },
  pl: { add: 'Dodaj na stronę startową', addLabel: 'Dodaj na stronę startową', there: 'Na stronie startowej', failed: 'Nie udało się zapisać. Spróbuj ponownie.', resetHome: 'Przywróć stronę startową', homeIsReset: 'Strona startowa została przywrócona. Własne kafelki zostają.' },
  tr: { add: 'Başlangıç sayfasına ekle', addLabel: 'Başlangıç sayfasına ekle', there: 'Başlangıç sayfasında', failed: 'Kaydedilemedi. Lütfen yeniden deneyin.', resetHome: 'Başlangıç sayfasını sıfırla', homeIsReset: 'Başlangıç sayfası sıfırlandı. Kendi kutucuklarınız kalır.' },
  uk: { add: 'Додати на початкову', addLabel: 'Додати на початкову', there: 'На початковій', failed: 'Не вдалося зберегти. Спробуйте ще раз.', resetHome: 'Скинути початкову сторінку', homeIsReset: 'Початкову сторінку скинуто. Ваші власні плитки залишаються.' },
  ru: { add: 'Добавить на главную', addLabel: 'Добавить на главную', there: 'На главной', failed: 'Не удалось сохранить. Попробуйте ещё раз.', resetHome: 'Сбросить главную страницу', homeIsReset: 'Главная страница сброшена. Ваши собственные плитки остаются.' },
  zh: { add: '添加到首页', addLabel: '添加到首页', there: '已在首页', failed: '没有保存成功。请再试一次。', resetHome: '重置首页', homeIsReset: '首页已重置。您自己的图卡会保留。' },
};

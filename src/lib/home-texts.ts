/** Texts for choosing what stands on the home page: adding a tile from a ready-made board and hiding all tiles of the app. */
import type { Language } from './bases';

export interface HomeTexts {
  /** Corner button in the large view of a ready-made board. */
  add: string;
  /** Accessible name, contains `add`: alone, the German and Italian ones could be read as a way to the home page. */
  addLabel: string;
  /** Status in the same place. */
  there: string;
  failed: string;
  hideAll: string;
  allHidden: string;
}

export const HOME_TEXTS: Record<Language, HomeTexts> = {
  de: { add: 'Zur Startseite', addLabel: 'Zur Startseite hinzufügen', there: 'Auf Startseite', failed: 'Das Speichern hat nicht geklappt. Bitte noch einmal.', hideAll: 'Alle ausblenden', allHidden: 'Alle Kacheln der App sind ausgeblendet.' },
  en: { add: 'Add to start page', addLabel: 'Add to start page', there: 'On start page', failed: 'Saving did not work. Please try again.', hideAll: 'Hide all', allHidden: 'All tiles of the app are hidden.' },
  fr: { add: 'Ajouter à l’accueil', addLabel: 'Ajouter à l’accueil', there: 'Sur l’accueil', failed: 'L’enregistrement n’a pas fonctionné. Veuillez réessayer.', hideAll: 'Tout masquer', allHidden: 'Toutes les cases de l’application sont masquées.' },
  it: { add: 'Alla pagina iniziale', addLabel: 'Aggiungi alla pagina iniziale', there: 'Nella pagina iniziale', failed: 'Il salvataggio non è riuscito. Riprovi.', hideAll: 'Nascondi tutte', allHidden: 'Tutte le caselle dell’app sono nascoste.' },
  sv: { add: 'Lägg på startsidan', addLabel: 'Lägg på startsidan', there: 'På startsidan', failed: 'Det gick inte att spara. Försök igen.', hideAll: 'Dölj alla', allHidden: 'Alla appens rutor är dolda.' },
  es: { add: 'Añadir a inicio', addLabel: 'Añadir a inicio', there: 'En inicio', failed: 'No se pudo guardar. Inténtelo de nuevo.', hideAll: 'Ocultar todas', allHidden: 'Todas las casillas de la app están ocultas.' },
  pt: { add: 'Pôr na página inicial', addLabel: 'Pôr na página inicial', there: 'Na página inicial', failed: 'Não deu para salvar. Tente de novo.', hideAll: 'Ocultar todos', allHidden: 'Todos os blocos do app estão ocultos.' },
  nl: { add: 'Op startpagina zetten', addLabel: 'Op startpagina zetten', there: 'Op startpagina', failed: 'Opslaan is niet gelukt. Probeer het opnieuw.', hideAll: 'Alles verbergen', allHidden: 'Alle tegels van de app zijn verborgen.' },
  pl: { add: 'Dodaj na stronę startową', addLabel: 'Dodaj na stronę startową', there: 'Na stronie startowej', failed: 'Nie udało się zapisać. Spróbuj ponownie.', hideAll: 'Ukryj wszystkie', allHidden: 'Wszystkie kafelki aplikacji są ukryte.' },
  tr: { add: 'Başlangıca ekle', addLabel: 'Başlangıca ekle', there: 'Başlangıçta', failed: 'Kaydedilemedi. Lütfen yeniden deneyin.', hideAll: 'Tümünü gizle', allHidden: 'Uygulamanın tüm kutucukları gizli.' },
  uk: { add: 'Додати на початкову', addLabel: 'Додати на початкову', there: 'На початковій', failed: 'Не вдалося зберегти. Спробуйте ще раз.', hideAll: 'Приховати всі', allHidden: 'Усі плитки застосунку приховано.' },
  ru: { add: 'Добавить на главную', addLabel: 'Добавить на главную', there: 'На главной', failed: 'Не удалось сохранить. Попробуйте ещё раз.', hideAll: 'Скрыть все', allHidden: 'Все плитки приложения скрыты.' },
  zh: { add: '添加到首页', addLabel: '添加到首页', there: '已在首页', failed: '没有保存成功。请再试一次。', hideAll: '全部隐藏', allHidden: '应用自带的图卡已全部隐藏。' },
};

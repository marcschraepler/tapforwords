/** Texts for starting the app over as if it had just been installed. German is the reference for content. */
import type { Language } from './bases';

export interface FullResetTexts {
  title: string;
  intro: string;
  question: string;
  text: string;
  confirm: string;
  /** The app reloads afterwards; without a network nothing may be deleted. */
  offline: string;
  failed: string;
}

export const FULL_RESET_TEXTS: Record<Language, FullResetTexts> = {
  de: { title: 'App komplett zurücksetzen', intro: 'Danach ist die App wie neu installiert.', question: 'App komplett zurücksetzen?', text: 'Alle eigenen Kacheln, Themen, Fotos und Aufnahmen, Ihr Aphasie-Ausweis und alle Einstellungen werden gelöscht. Das lässt sich nicht rückgängig machen.', confirm: 'Alles löschen', offline: 'Dafür brauchen Sie Internet. Es wurde nichts gelöscht.', failed: 'Es konnte nicht alles gelöscht werden. Bitte noch einmal.' },
  en: { title: 'Reset the whole app', intro: 'The app will then be as if newly installed.', question: 'Reset the whole app?', text: 'All your own tiles, topics, photos and recordings, your aphasia card and all settings will be deleted. This cannot be undone.', confirm: 'Delete everything', offline: 'You need the internet for this. Nothing was deleted.', failed: 'Not everything could be deleted. Please try again.' },
  fr: { title: 'Réinitialiser toute l’application', intro: 'L’application sera ensuite comme neuve.', question: 'Réinitialiser toute l’application ?', text: 'Toutes vos cases, vos thèmes, vos photos et vos enregistrements, votre carte d’aphasie et tous les réglages seront supprimés. Cette action est définitive.', confirm: 'Tout supprimer', offline: 'Il faut une connexion Internet. Rien n’a été supprimé.', failed: 'Tout n’a pas pu être supprimé. Veuillez réessayer.' },
  it: { title: 'Ripristina tutta l’app', intro: 'Dopo, l’app sarà come appena installata.', question: 'Ripristinare tutta l’app?', text: 'Tutte le Sue caselle, foto e registrazioni, i Suoi temi, la Sua scheda afasia e tutte le impostazioni verranno eliminate. Non si può annullare.', confirm: 'Elimina tutto', offline: 'Serve una connessione a Internet. Non è stato eliminato nulla.', failed: 'Non è stato possibile eliminare tutto. Riprovi.' },
  sv: { title: 'Återställ hela appen', intro: 'Sedan är appen som nyinstallerad.', question: 'Återställa hela appen?', text: 'Alla dina egna rutor, ämnen, foton och inspelningar, ditt afasikort och alla inställningar raderas. Det går inte att ångra.', confirm: 'Radera allt', offline: 'Du behöver internet för detta. Inget har raderats.', failed: 'Allt kunde inte raderas. Försök igen.' },
  es: { title: 'Restablecer toda la app', intro: 'Después, la app estará como recién instalada.', question: '¿Restablecer toda la app?', text: 'Se borrarán todas sus casillas propias, fotos y grabaciones, sus temas, su tarjeta de afasia y todos los ajustes. No se puede deshacer.', confirm: 'Borrar todo', offline: 'Necesita internet para esto. No se ha borrado nada.', failed: 'No se pudo borrar todo. Inténtelo de nuevo.' },
  pt: { title: 'Redefinir todo o app', intro: 'Depois, o app fica como recém-instalado.', question: 'Redefinir todo o app?', text: 'Todos os seus blocos, temas, fotos e gravações, o seu cartão de afasia e todos os ajustes serão apagados. Não é possível desfazer.', confirm: 'Apagar tudo', offline: 'Você precisa de internet para isso. Nada foi apagado.', failed: 'Não deu para apagar tudo. Tente de novo.' },
  nl: { title: 'Hele app resetten', intro: 'Daarna is de app als nieuw.', question: 'Hele app resetten?', text: 'Al uw eigen tegels, onderwerpen, foto’s en opnames, uw afasiekaart en alle instellingen worden gewist. Dit kan niet ongedaan worden gemaakt.', confirm: 'Alles wissen', offline: 'Hiervoor hebt u internet nodig. Er is niets gewist.', failed: 'Niet alles kon worden gewist. Probeer het opnieuw.' },
  pl: { title: 'Zresetuj całą aplikację', intro: 'Potem aplikacja będzie jak nowa.', question: 'Zresetować całą aplikację?', text: 'Wszystkie Twoje kafelki, tematy, zdjęcia i nagrania, karta afazji i wszystkie ustawienia zostaną usunięte. Tego nie można cofnąć.', confirm: 'Usuń wszystko', offline: 'Do tego potrzebny jest internet. Nic nie usunięto.', failed: 'Nie udało się usunąć wszystkiego. Spróbuj ponownie.' },
  tr: { title: 'Uygulamayı tamamen sıfırla', intro: 'Uygulama sonra yeni yüklenmiş gibi olur.', question: 'Uygulama tamamen sıfırlansın mı?', text: 'Tüm kendi kutucuklarınız, konularınız, fotoğraflarınız ve ses kayıtlarınız, afazi kartınız ve tüm ayarlar silinir. Bu geri alınamaz.', confirm: 'Her şeyi sil', offline: 'Bunun için internet gerekir. Hiçbir şey silinmedi.', failed: 'Her şey silinemedi. Lütfen yeniden deneyin.' },
  uk: { title: 'Скинути весь застосунок', intro: 'Після цього застосунок буде як щойно встановлений.', question: 'Скинути весь застосунок?', text: 'Усі Ваші плитки, теми, фото й записи, картку афазії та всі налаштування буде видалено. Це не можна скасувати.', confirm: 'Видалити все', offline: 'Для цього потрібен інтернет. Нічого не видалено.', failed: 'Не вдалося видалити все. Спробуйте ще раз.' },
  ru: { title: 'Сбросить всё приложение', intro: 'После этого приложение будет как только что установленное.', question: 'Сбросить всё приложение?', text: 'Все ваши плитки, темы, фото и записи, карточка афазии и все настройки будут удалены. Это нельзя отменить.', confirm: 'Удалить всё', offline: 'Для этого нужен интернет. Ничего не удалено.', failed: 'Не удалось удалить всё. Попробуйте ещё раз.' },
  zh: { title: '重置整个应用', intro: '之后应用就像刚安装时一样。', question: '要重置整个应用吗？', text: '您自己的所有图卡、主题、照片和录音、失语症卡片以及所有设置都会删除。此操作无法撤销。', confirm: '全部删除', offline: '此操作需要联网。没有删除任何内容。', failed: '未能全部删除。请再试一次。' },
};

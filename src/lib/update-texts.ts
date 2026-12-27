import type { Language } from './bases';

/** App update on “About the app”: states, actions and version details (Marc, 27.12.2026). */
interface UpdateTexts {
  upToDate: string;
  current: string;
  newer: string;
  available: string;
  check: string;
  checking: string;
  now: string;
  running: string;
  wait: string;
  kept: string;
  ready: string;
  readyText: string;
  /** Only when a photo of the drawing could not be saved: restarting would lose it. */
  drawing: string;
  restart: string;
  later: string;
  completed: string;
  offline: string;
  checkFailed: string;
  failed: string;
  failedOffline: string;
  details: string;
  runningVersion: string;
  runningBuild: string;
  latestVersion: string;
  latestBuild: string;
  environment: string;
  production: string;
  preview: string;
  local: string;
  active: string;
  inactive: string;
  connection: string;
  online: string;
  noConnection: string;
  unknown: string;
  copy: string;
}

export const UPDATE_TEXTS: Record<Language, UpdateTexts> = {
  de: {
    upToDate: 'Die App ist aktuell', current: 'Aktuelle Version', newer: 'Neue Version', available: 'Update verfügbar',
    check: 'Nach Updates suchen', checking: 'Suche nach Updates …', now: 'Jetzt aktualisieren', running: 'Die App wird aktualisiert …', wait: 'Bitte warten.',
    kept: 'Ihre persönlichen Kacheln und Einstellungen bleiben erhalten.', ready: 'Update bereit', readyText: 'Starten Sie die App neu, um das Update abzuschließen.',
    drawing: 'Ihre Zeichnung ist nicht gespeichert. Sie geht beim Neustart verloren.', restart: 'App neu starten', later: 'Später', completed: 'Update abgeschlossen.',
    offline: 'Stellen Sie eine Internetverbindung her, um nach Updates zu suchen.', checkFailed: 'Die Suche nach Updates ist fehlgeschlagen. Bitte versuchen Sie es erneut.', failed: 'Das Update ist fehlgeschlagen. Bitte versuchen Sie es erneut.',
    failedOffline: 'Keine Internetverbindung. Stellen Sie eine Verbindung her und versuchen Sie es erneut.',
    details: 'Versionsdetails', runningVersion: 'Laufende Version', runningBuild: 'Laufender Build', latestVersion: 'Neueste Version', latestBuild: 'Neuester Build',
    environment: 'Umgebung', production: 'Live', preview: 'Vorschau', local: 'Lokal', active: 'Aktiv', inactive: 'Nicht aktiv', connection: 'Verbindung', online: 'Online', noConnection: 'Offline', unknown: 'Unbekannt', copy: 'Technische Informationen kopieren',
  },
  en: {
    upToDate: 'App is up to date', current: 'Current version', newer: 'New version', available: 'Update available',
    check: 'Check for updates', checking: 'Checking for updates …', now: 'Update now', running: 'Updating the app …', wait: 'Please wait.',
    kept: 'Your personal tiles and settings will be kept.', ready: 'Update ready', readyText: 'Restart the app to finish the update.',
    drawing: 'Your drawing is not saved. It will be lost when the app restarts.', restart: 'Restart app', later: 'Later', completed: 'Update completed.',
    offline: 'Connect to the internet to check for updates.', checkFailed: 'Could not check for updates. Please try again.', failed: 'Update failed. Please try again.',
    failedOffline: 'No internet connection. Connect to the internet and try again.',
    details: 'Version details', runningVersion: 'Running version', runningBuild: 'Running build', latestVersion: 'Latest version', latestBuild: 'Latest build',
    environment: 'Environment', production: 'Production', preview: 'Preview', local: 'Local', active: 'Active', inactive: 'Not active', connection: 'Connection', online: 'Online', noConnection: 'Offline', unknown: 'Unknown', copy: 'Copy diagnostic information',
  },
  fr: {
    upToDate: 'L’application est à jour', current: 'Version actuelle', newer: 'Nouvelle version', available: 'Mise à jour disponible',
    check: 'Rechercher des mises à jour', checking: 'Recherche de mises à jour …', now: 'Mettre à jour', running: 'Mise à jour en cours …', wait: 'Veuillez patienter.',
    kept: 'Vos cases personnelles et vos réglages sont conservés.', ready: 'Mise à jour prête', readyText: 'Redémarrez l’application pour terminer la mise à jour.',
    drawing: 'Votre dessin n’est pas enregistré. Il sera perdu au redémarrage.', restart: 'Redémarrer l’application', later: 'Plus tard', completed: 'Mise à jour terminée.',
    offline: 'Connectez-vous à Internet pour rechercher des mises à jour.', checkFailed: 'Impossible de rechercher les mises à jour. Réessayez.', failed: 'La mise à jour a échoué. Réessayez.',
    failedOffline: 'Pas de connexion Internet. Connectez-vous à Internet et réessayez.',
    details: 'Détails de la version', runningVersion: 'Version utilisée', runningBuild: 'Build utilisé', latestVersion: 'Dernière version', latestBuild: 'Dernier build',
    environment: 'Environnement', production: 'Production', preview: 'Aperçu', local: 'Local', active: 'Actif', inactive: 'Inactif', connection: 'Connexion', online: 'En ligne', noConnection: 'Hors ligne', unknown: 'Non disponible', copy: 'Copier les informations techniques',
  },
  it: {
    upToDate: 'L’app è aggiornata', current: 'Versione attuale', newer: 'Nuova versione', available: 'Aggiornamento disponibile',
    check: 'Cerca aggiornamenti', checking: 'Ricerca di aggiornamenti …', now: 'Aggiorna ora', running: 'Aggiornamento dell’app …', wait: 'Attenda, per favore.',
    kept: 'Le Sue caselle personali e le impostazioni restano salvate.', ready: 'Aggiornamento pronto', readyText: 'Riavvii l’app per completare l’aggiornamento.',
    drawing: 'Il Suo disegno non è salvato. Con il riavvio andrà perso.', restart: 'Riavvia l’app', later: 'Più tardi', completed: 'Aggiornamento completato.',
    offline: 'Si colleghi a Internet per cercare aggiornamenti.', checkFailed: 'Impossibile cercare aggiornamenti. Riprovi.', failed: 'Aggiornamento non riuscito. Riprovi.',
    failedOffline: 'Nessuna connessione a Internet. Si colleghi a Internet e riprovi.',
    details: 'Dettagli della versione', runningVersion: 'Versione in uso', runningBuild: 'Build in uso', latestVersion: 'Ultima versione', latestBuild: 'Ultima build',
    environment: 'Ambiente', production: 'Produzione', preview: 'Anteprima', local: 'Locale', active: 'Attivo', inactive: 'Non attivo', connection: 'Connessione', online: 'Online', noConnection: 'Offline', unknown: 'Non disponibile', copy: 'Copia le informazioni tecniche',
  },
  sv: {
    upToDate: 'Appen är uppdaterad', current: 'Nuvarande version', newer: 'Ny version', available: 'Det finns en uppdatering',
    check: 'Sök efter uppdateringar', checking: 'Söker efter uppdateringar …', now: 'Uppdatera nu', running: 'Appen uppdateras …', wait: 'Vänta lite.',
    kept: 'Dina personliga rutor och inställningar finns kvar.', ready: 'Uppdateringen är redo', readyText: 'Starta om appen för att slutföra uppdateringen.',
    drawing: 'Din teckning är inte sparad. Den försvinner när appen startas om.', restart: 'Starta om appen', later: 'Senare', completed: 'Uppdateringen är slutförd.',
    offline: 'Anslut till internet för att söka efter uppdateringar.', checkFailed: 'Det gick inte att söka efter uppdateringar. Försök igen.', failed: 'Uppdateringen misslyckades. Försök igen.',
    failedOffline: 'Ingen internetanslutning. Anslut till internet och försök igen.',
    details: 'Versionsinformation', runningVersion: 'Version som används', runningBuild: 'Build som används', latestVersion: 'Senaste version', latestBuild: 'Senaste build',
    environment: 'Miljö', production: 'Produktion', preview: 'Förhandsvisning', local: 'Lokal', active: 'Aktiv', inactive: 'Inte aktiv', connection: 'Anslutning', online: 'Online', noConnection: 'Offline', unknown: 'Okänt', copy: 'Kopiera teknisk information',
  },
  es: {
    upToDate: 'La app está actualizada', current: 'Versión actual', newer: 'Nueva versión', available: 'Actualización disponible',
    check: 'Buscar actualizaciones', checking: 'Buscando actualizaciones …', now: 'Actualizar ahora', running: 'Actualizando la app …', wait: 'Espere, por favor.',
    kept: 'Sus casillas personales y sus ajustes se conservan.', ready: 'Actualización lista', readyText: 'Reinicie la app para terminar la actualización.',
    drawing: 'Su dibujo no está guardado. Se perderá al reiniciar.', restart: 'Reiniciar la app', later: 'Más tarde', completed: 'Actualización terminada.',
    offline: 'Conéctese a internet para buscar actualizaciones.', checkFailed: 'No se pudieron buscar actualizaciones. Inténtelo de nuevo.', failed: 'No se pudo actualizar. Inténtelo de nuevo.',
    failedOffline: 'No hay conexión a internet. Conéctese a internet e inténtelo de nuevo.',
    details: 'Detalles de la versión', runningVersion: 'Versión en uso', runningBuild: 'Build en uso', latestVersion: 'Última versión', latestBuild: 'Último build',
    environment: 'Entorno', production: 'Producción', preview: 'Vista previa', local: 'Local', active: 'Activo', inactive: 'Inactivo', connection: 'Conexión', online: 'En línea', noConnection: 'Sin conexión', unknown: 'No disponible', copy: 'Copiar la información técnica',
  },
  pt: {
    upToDate: 'O app está atualizado', current: 'Versão atual', newer: 'Nova versão', available: 'Atualização disponível',
    check: 'Procurar atualizações', checking: 'Procurando atualizações …', now: 'Atualizar agora', running: 'Atualizando o app …', wait: 'Aguarde, por favor.',
    kept: 'Seus blocos pessoais e suas configurações serão mantidos.', ready: 'Atualização pronta', readyText: 'Reinicie o app para concluir a atualização.',
    drawing: 'Seu desenho não está salvo. Ele será perdido ao reiniciar.', restart: 'Reiniciar o app', later: 'Mais tarde', completed: 'Atualização concluída.',
    offline: 'Conecte-se à internet para procurar atualizações.', checkFailed: 'Não foi possível procurar atualizações. Tente novamente.', failed: 'A atualização falhou. Tente novamente.',
    failedOffline: 'Sem conexão com a internet. Conecte-se à internet e tente novamente.',
    details: 'Detalhes da versão', runningVersion: 'Versão em uso', runningBuild: 'Build em uso', latestVersion: 'Versão mais recente', latestBuild: 'Build mais recente',
    environment: 'Ambiente', production: 'Produção', preview: 'Prévia', local: 'Local', active: 'Ativo', inactive: 'Inativo', connection: 'Conexão', online: 'Online', noConnection: 'Offline', unknown: 'Não disponível', copy: 'Copiar informações técnicas',
  },
  nl: {
    upToDate: 'De app is up-to-date', current: 'Huidige versie', newer: 'Nieuwe versie', available: 'Update beschikbaar',
    check: 'Zoeken naar updates', checking: 'Bezig met zoeken naar updates …', now: 'Nu bijwerken', running: 'De app wordt bijgewerkt …', wait: 'Even geduld.',
    kept: 'Uw persoonlijke tegels en instellingen blijven bewaard.', ready: 'Update staat klaar', readyText: 'Start de app opnieuw om de update af te ronden.',
    drawing: 'Uw tekening is niet opgeslagen. Bij opnieuw starten gaat die verloren.', restart: 'App opnieuw starten', later: 'Later', completed: 'Update voltooid.',
    offline: 'Maak verbinding met internet om naar updates te zoeken.', checkFailed: 'Zoeken naar updates is niet gelukt. Probeer het opnieuw.', failed: 'De update is niet gelukt. Probeer het opnieuw.',
    failedOffline: 'Geen internetverbinding. Maak verbinding met internet en probeer het opnieuw.',
    details: 'Versiegegevens', runningVersion: 'Gebruikte versie', runningBuild: 'Gebruikte build', latestVersion: 'Nieuwste versie', latestBuild: 'Nieuwste build',
    environment: 'Omgeving', production: 'Productie', preview: 'Voorbeeld', local: 'Lokaal', active: 'Actief', inactive: 'Niet actief', connection: 'Verbinding', online: 'Online', noConnection: 'Offline', unknown: 'Onbekend', copy: 'Technische informatie kopiëren',
  },
  pl: {
    upToDate: 'Aplikacja jest aktualna', current: 'Obecna wersja', newer: 'Nowa wersja', available: 'Dostępna aktualizacja',
    check: 'Sprawdź aktualizacje', checking: 'Sprawdzanie aktualizacji …', now: 'Aktualizuj teraz', running: 'Aktualizowanie aplikacji …', wait: 'Proszę czekać.',
    kept: 'Twoje własne kafelki i ustawienia zostaną zachowane.', ready: 'Aktualizacja gotowa', readyText: 'Uruchom aplikację ponownie, aby zakończyć aktualizację.',
    drawing: 'Twój rysunek nie jest zapisany. Zniknie po ponownym uruchomieniu.', restart: 'Uruchom aplikację ponownie', later: 'Później', completed: 'Aktualizacja zakończona.',
    offline: 'Połącz się z internetem, aby sprawdzić aktualizacje.', checkFailed: 'Nie udało się sprawdzić aktualizacji. Spróbuj jeszcze raz.', failed: 'Aktualizacja się nie udała. Spróbuj jeszcze raz.',
    failedOffline: 'Brak połączenia z internetem. Połącz się z internetem i spróbuj jeszcze raz.',
    details: 'Szczegóły wersji', runningVersion: 'Używana wersja', runningBuild: 'Używany build', latestVersion: 'Najnowsza wersja', latestBuild: 'Najnowszy build',
    environment: 'Środowisko', production: 'Produkcja', preview: 'Podgląd', local: 'Lokalne', active: 'Aktywny', inactive: 'Nieaktywny', connection: 'Połączenie', online: 'Online', noConnection: 'Offline', unknown: 'Brak danych', copy: 'Kopiuj informacje techniczne',
  },
  tr: {
    upToDate: 'Uygulama güncel', current: 'Şu anki sürüm', newer: 'Yeni sürüm', available: 'Güncelleme var',
    check: 'Güncellemeleri denetle', checking: 'Güncellemeler denetleniyor …', now: 'Şimdi güncelle', running: 'Uygulama güncelleniyor …', wait: 'Lütfen bekleyin.',
    kept: 'Kişisel kutucuklarınız ve ayarlarınız korunur.', ready: 'Güncelleme hazır', readyText: 'Güncellemeyi tamamlamak için uygulamayı yeniden başlatın.',
    drawing: 'Çiziminiz kaydedilmedi. Yeniden başlatınca silinir.', restart: 'Uygulamayı yeniden başlat', later: 'Daha sonra', completed: 'Güncelleme tamamlandı.',
    offline: 'Güncellemeleri denetlemek için internete bağlanın.', checkFailed: 'Güncellemeler denetlenemedi. Lütfen tekrar deneyin.', failed: 'Güncelleme başarısız oldu. Lütfen tekrar deneyin.',
    failedOffline: 'İnternet bağlantısı yok. İnternete bağlanın ve tekrar deneyin.',
    details: 'Sürüm ayrıntıları', runningVersion: 'Kullanılan sürüm', runningBuild: 'Kullanılan derleme', latestVersion: 'En son sürüm', latestBuild: 'En son derleme',
    environment: 'Ortam', production: 'Canlı', preview: 'Önizleme', local: 'Yerel', active: 'Etkin', inactive: 'Etkin değil', connection: 'Bağlantı', online: 'Çevrimiçi', noConnection: 'Çevrimdışı', unknown: 'Bilinmiyor', copy: 'Teknik bilgileri kopyala',
  },
  uk: {
    upToDate: 'У Вас остання версія', current: 'Поточна версія', newer: 'Нова версія', available: 'Доступне оновлення',
    check: 'Перевірити оновлення', checking: 'Пошук оновлень …', now: 'Оновити зараз', running: 'Застосунок оновлюється …', wait: 'Зачекайте, будь ласка.',
    kept: 'Ваші власні плитки та налаштування збережуться.', ready: 'Оновлення готове', readyText: 'Перезапустіть застосунок, щоб завершити оновлення.',
    drawing: 'Ваш малюнок не збережено. Після перезапуску він зникне.', restart: 'Перезапустити застосунок', later: 'Пізніше', completed: 'Оновлення завершено.',
    offline: 'Підключіться до інтернету, щоб перевірити оновлення.', checkFailed: 'Не вдалося перевірити оновлення. Спробуйте ще раз, будь ласка.', failed: 'Не вдалося оновити. Спробуйте ще раз, будь ласка.',
    failedOffline: 'Немає з’єднання з інтернетом. Підключіться до інтернету і спробуйте ще раз.',
    details: 'Відомості про версію', runningVersion: 'Запущена версія', runningBuild: 'Запущена збірка', latestVersion: 'Остання версія', latestBuild: 'Остання збірка',
    environment: 'Середовище', production: 'Робоче', preview: 'Попередній перегляд', local: 'Локальне', active: 'Активний', inactive: 'Неактивний', connection: 'З’єднання', online: 'Онлайн', noConnection: 'Офлайн', unknown: 'Невідомо', copy: 'Копіювати технічну інформацію',
  },
  ru: {
    upToDate: 'У вас последняя версия', current: 'Текущая версия', newer: 'Новая версия', available: 'Доступно обновление',
    check: 'Проверить обновления', checking: 'Поиск обновлений …', now: 'Обновить сейчас', running: 'Приложение обновляется …', wait: 'Подождите, пожалуйста.',
    kept: 'Ваши личные плитки и настройки сохранятся.', ready: 'Обновление готово', readyText: 'Перезапустите приложение, чтобы завершить обновление.',
    drawing: 'Ваш рисунок не сохранён. После перезапуска он пропадёт.', restart: 'Перезапустить приложение', later: 'Позже', completed: 'Обновление завершено.',
    offline: 'Подключитесь к интернету, чтобы проверить обновления.', checkFailed: 'Не удалось проверить обновления. Попробуйте ещё раз, пожалуйста.', failed: 'Не удалось обновить. Попробуйте ещё раз, пожалуйста.',
    failedOffline: 'Нет соединения с интернетом. Подключитесь к интернету и попробуйте ещё раз.',
    details: 'Сведения о версии', runningVersion: 'Запущенная версия', runningBuild: 'Запущенная сборка', latestVersion: 'Последняя версия', latestBuild: 'Последняя сборка',
    environment: 'Среда', production: 'Рабочая', preview: 'Предпросмотр', local: 'Локальная', active: 'Активен', inactive: 'Не активен', connection: 'Соединение', online: 'Онлайн', noConnection: 'Офлайн', unknown: 'Неизвестно', copy: 'Копировать техническую информацию',
  },
  zh: {
    upToDate: '应用已是最新版本', current: '当前版本', newer: '新版本', available: '有可用更新',
    check: '检查更新', checking: '正在检查更新……', now: '立即更新', running: '正在更新应用……', wait: '请稍候。',
    kept: '您自己的图卡和设置会保留。', ready: '更新已准备好', readyText: '请重新启动应用，完成更新。',
    drawing: '您的画还没有保存。重新启动后会丢失。', restart: '重新启动应用', later: '以后再说', completed: '更新已完成。',
    offline: '请连接网络，然后检查更新。', checkFailed: '无法检查更新。请再试一次。', failed: '更新没有成功。请再试一次。',
    failedOffline: '没有网络连接。请连接网络，然后再试一次。',
    details: '版本详情', runningVersion: '正在使用的版本', runningBuild: '正在使用的构建', latestVersion: '最新版本', latestBuild: '最新构建',
    environment: '环境', production: '正式版', preview: '预览版', local: '本地', active: '已启用', inactive: '未启用', connection: '网络连接', online: '在线', noConnection: '离线', unknown: '未知', copy: '复制技术信息',
  },
};

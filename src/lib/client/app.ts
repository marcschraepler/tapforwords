import { onPage } from './lifecycle';
import { NATIVE } from '../native';
import { asApp } from './as-app';
import { areaGroup, trackUmami, countTile } from '../umami-track';
import { rememberLanguageChoice } from './language';
import { DESKTOP } from '../desktop';
import { isCustomUid } from '../board';
import { voicesChoice, tempoChoice } from './mine';
import { homePage } from './home';
import { topicsPage } from './topics-page';
import { writePage } from './write';
import { dictation } from './dictation';
import { drawingSurface } from './draw';
import { haptics } from './haptics';
import { copyText } from './share';
import { adjustWordSize, keepWordSize } from './word-size';
import { keepAwake } from './wakelock';
import { SPEAK_EVENT, SOUND_ERROR_EVENT, SOUND_START_EVENT, activeGender, initVoice, canSpeakFreely, canSpeak, speak, speakRecording, speaksCurrent, voicesState, stop, soundRunning, showPlayback, stopMeant } from './speak';
import { recordingUrl } from './recordings';
import { announce } from './announcement';
import { addToHome, isOnHome } from './inventory';
import { staysStored, remove, read, write, STORAGE_KEYS } from './storage';
import { settingsValues, arrowChoice } from './choice';
import { appearanceChoice, readAppearance } from './appearance';
import { fullReset } from './full-reset';
import { reset } from './reset';
import { boardPrint } from './board-print';
import { tileGrid } from './tiles';
import { topicPages } from './topic-board';
import { comeBack, settingsOpenedFrom } from './return';
import { historyGuard } from './history-guard';
import { lockAfterOpen } from './lock';
import { discardStrayTaps } from './stray-tap';
import { showFirstUse, endFirstUse } from './first-use';
import { installHelp } from './install';
import { deletesUnusedData, voicesDevice } from '../install';
import { pageTexts } from './texts';
import { cardOutput, cardEdit, cardPrint, adoptOldCard, forgetCardLanguage } from './card';
import { cardView } from './card-view';
import { cardSave } from './card-save';
import { stayInOneBuild } from './same-build';
import { partnerContext } from './partner';
import type { Language } from '../bases';

/**
 * Tap for Words: tapping shows a sentence large and speaks it with a voice
 * of the device. Nothing leaves the device: own sentences live in localStorage,
 * a shared link carries them after `#`, which the browser never sends to the
 * server. Umami only receives what `umami-track.ts` explicitly allows, never a sentence.
 */

/** Where a shown sentence came from (area of the page), never the sentence itself. */
const sourceFrom = (el: HTMLElement): string => el.closest<HTMLElement>('[data-app-area]')?.dataset.appArea ?? 'sonst';

function registerOffline(): void {
  if (NATIVE || !import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const base = pageTexts().basis;
  navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).catch(() => {
    /* without a worker everything works, just not without a network */
  });
}

// Where the browser blocks sessionStorage: this module stays loaded while the pages change.
let currentPath = '';
let previousPath: string | null = null;

/** Path of the page last opened in this session; reloading the same page does not count as a change. */
function rememberPreviousPage(): string | null {
  if (currentPath && currentPath !== location.pathname) previousPath = currentPath;
  currentPath = location.pathname;
  try {
    const now = sessionStorage.getItem('sh-seite-jetzt');
    if (now && now !== location.pathname) sessionStorage.setItem('sh-seite-vorher', now);
    sessionStorage.setItem('sh-seite-jetzt', location.pathname);
    return sessionStorage.getItem('sh-seite-vorher');
  } catch {
    return previousPath;
  }
}

let routed: string | undefined;
if (typeof document !== 'undefined') {
  document.addEventListener('astro:before-preparation', (e) => {
    routed = (e as Event & { navigationType?: string }).navigationType;
  });
  // The board's own button opens the card to hold it out. The history entry keeps that, so that reloading and going back
  // and forward still know it; every other way in is the public tool, however much is stored on the device.
  const toShow = (e: Event) => (e as Event & { sourceElement?: Element }).sourceElement?.closest?.('[data-app-card]') != null;
  let showing = false;
  // Inline scripts run too late here, after the page transition has taken its picture.
  document.addEventListener('astro:before-swap', (e) => {
    const { navigationType, newDocument } = e as Event & { navigationType?: string; newDocument?: Document };
    const marked = Boolean((history.state as { appCardShown?: boolean } | null)?.appCardShown);
    const isCard = (page?: Document) => Boolean(page?.querySelector('[data-app-card-view]'));
    // Until the swap the state belongs to the page being left; another language of the app keeps the card held out.
    showing = navigationType !== 'traverse' && (toShow(e) || (marked && isCard(document) && isCard(newDocument)));
    const kept = navigationType === 'traverse' && marked;
    if (showing || kept || asApp()) newDocument?.querySelector('[data-app-entry]')?.removeAttribute('data-app-entry');
  });
  // Only now does the address, and with it the history entry, belong to the new page.
  document.addEventListener('astro:after-swap', () => {
    if (showing) history.replaceState({ ...(history.state as object | null), appCardShown: true }, '');
    showing = false;
    // Only a load of the whole page needs it (BoardPage.astro); left behind, it would mark a later way in.
    try {
      sessionStorage.removeItem('sh-karte-zeigen');
    } catch {}
  });
}

/**
 * Page behind this one in the history. After the browser's “back”, the page last open lies ahead instead, and going back
 * once more could leave the app; the entry itself therefore keeps where it was opened from.
 */
function pageBehind(last: string | null): string | null {
  const state = history.state as { appFrom?: string } | null;
  if (state?.appFrom) return state.appFrom;
  const kind = (performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
  if (routed ? routed === 'traverse' : kind === 'back_forward') return null;
  // Without a state the page router has not numbered this entry yet; writing one now would break its count.
  if (last && state) history.replaceState({ ...state, appFrom: last }, '');
  return last || document.referrer;
}

// Once per session and not per page: the first tap and its unwanted second one often lie on two different pages.
discardStrayTaps();
stayInOneBuild();
// Written out like the condition for “Read” below, so that the bundler leaves the script out of the apps.
if (import.meta.env.PUBLIC_TFW_NATIVE !== '1' && typeof document !== 'undefined') partnerContext();

onPage<HTMLElement>('[data-app-root]', (root, signal) => {
  showFirstUse(root, signal);
  const dialog = root.querySelector<HTMLDialogElement>('[data-app-large]');
  const largeText = root.querySelector<HTMLElement>('[data-app-large-text]');
  if (largeText) keepWordSize(largeText, signal);
  const largeImage = root.querySelector<HTMLImageElement>('[data-app-large-image]');
  const largeSign = root.querySelector<HTMLElement>('[data-app-large-sign]');
  const largeEdit = root.querySelector<HTMLElement>('[data-app-large-edit]');
  const voiceStatus = root.querySelector<HTMLElement>('[data-app-voice-status]');
  const showButton = root.querySelector<HTMLButtonElement>('[data-app-show]');
  const showText = root.querySelector<HTMLElement>('[data-app-show-text]');
  const replayed = root.querySelector<HTMLButtonElement>('[data-app-replay]');
  const noVoice = root.querySelector<HTMLElement>('[data-app-no-voice]');
  const device = voicesDevice(navigator.userAgent, navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (device) root.querySelectorAll<HTMLElement>('[data-app-voices-device]').forEach((el) => (el.hidden = el.dataset.appVoicesDevice !== device));
  const dataInfo = root.querySelector<HTMLElement>('[data-app-data-info][data-may-delete]');
  const deletes = asApp() ? null : deletesUnusedData(navigator.userAgent, navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (dataInfo && deletes) dataInfo.textContent = [dataInfo.dataset.mayDelete, deletes === 'touch' ? dataInfo.dataset.homeScreen : ''].join(' ').trim();
  const { t } = pageTexts();
  let voiceMissingReported = false;
  let shownLarge = false;
  let trigger: HTMLElement | null = null;
  let shownTile: string | undefined;
  /** Own recording of the tile shown large; it also speaks without any voice on the device. Looked up each time, because the address changes when recordings are read again. */
  const recording = () => recordingUrl(shownTile);
  const noVoiceText = noVoice?.textContent ?? '';

  const showSound = () => {
    const speaks = voicesState() === 'bereit' && canSpeakFreely();
    if (showButton) showButton.dataset.speaking = String(speaks);
    if (showText) showText.textContent = speaks ? t.showAndSpeak : t.largeShow;
  };

  const showVoices = voicesChoice(root, signal);
  // iOS Safari only shows :active if a touch listener exists.
  root.addEventListener('touchstart', () => {}, { passive: true, signal });

  // Once per page view, without a sentence.
  const reportVoiceMissing = (reason: 'keine-stimme' | 'nicht-unterstuetzt' | 'ansage-fehlgeschlagen') => {
    if (voiceMissingReported) return;
    voiceMissingReported = true;
    trackUmami('sprechhilfe-stimme-fehlt', { grund: reason });
  };
  // Only after something was shown large: automated page views have no voice either and would dominate the count.
  const checkVoiceMissing = () => {
    if (shownLarge && voicesState() === 'keine') reportVoiceMissing(canSpeak() ? 'keine-stimme' : 'nicht-unterstuetzt');
  };

  const genderValue = root.querySelector<HTMLElement>('[data-app-gender-value]');
  /** Tapped before the voice search ended: spoken as soon as a voice is there. */
  let waiting: string | null = null;
  const canRepeat = () => recording() !== undefined || (voicesState() === 'bereit' && Boolean(largeText?.textContent));
  /** Make visible and, only when it appears, announce. */
  const showNoVoice = (visible: boolean) => {
    if (!noVoice) return;
    if (visible && noVoice.hidden) announce(noVoice.textContent ?? '');
    noVoice.hidden = !visible;
  };
  if (!/\/(?:my-card|aphasia-card)\//.test(location.pathname) || /\/help\//.test(location.pathname)) forgetCardLanguage();
  // Before the card is shown, so that it already holds what the former page left behind.
  adoptOldCard();
  const card = cardView(root, signal);
  const voiceChanged = () => {
    checkVoiceMissing();
    showVoices();
    if (genderValue) {
      const kind = activeGender();
      genderValue.textContent = kind ? (genderValue.dataset[kind] ?? '') : '';
    }
    const state = voicesState();
    const ready = state === 'bereit';
    const no = state === 'keine';
    if (voiceStatus) {
      voiceStatus.dataset.state = ready ? 'bereit' : no ? 'keine' : 'prueft';
      voiceStatus.textContent = ready ? '' : no ? t.voiceNo : t.voiceChecks;
    }
    if (replayed) replayed.hidden = !canRepeat();
    if (no && noVoice) noVoice.textContent = noVoiceText;
    showNoVoice(no && !recording());
    showSound();
    if (waiting !== null && state !== 'laedt') {
      const sentence = waiting;
      waiting = null;
      if (dialog?.open) reportSilent(speak(sentence));
    }
    card?.voiceChanged();
  };
  if (root.querySelector('[data-app-settings]')) write(STORAGE_KEYS.SETTINGS, 'gesehen');
  initVoice(signal, voiceChanged);
  voiceChanged();

  // In full screen „Nochmal sagen“ turns into „Stopp“ during the announcement (and back).
  const showStopp = () => {
    if (!replayed) return;
    showPlayback(replayed);
    replayed.setAttribute('aria-disabled', String(speaksCurrent() && !soundRunning()));
  };
  document.addEventListener(SPEAK_EVENT, showStopp, { signal });
  document.addEventListener(SOUND_START_EVENT, () => (dialog?.open || card) && trackUmami('sprechhilfe-audio-start'), { signal });
  document.addEventListener(
    SOUND_ERROR_EVENT,
    () => {
      haptics('warnung');
      if (noVoice && dialog?.open) {
        noVoice.textContent = t.soundError;
        noVoice.hidden = false;
        announce(t.soundError);
      }
      const test = root.querySelector<HTMLElement>('[data-app-test-mute]');
      if (test) test.textContent = t.soundError;
      reportVoiceMissing('ansage-fehlgeschlagen');
    },
    { signal },
  );
  // An announcement ends with the page; otherwise Safari lets it keep running past the page change.
  signal.addEventListener('abort', stop);
  window.addEventListener('pagehide', stop, { signal });

  // Keyboard focus and jumps must stop below the sticky header, whose height depends on text size, title and notch. A header
  // that would take more than a third of the screen scrolls along instead.
  const bar = root.querySelector<HTMLElement>('.app-bar-below');
  if (bar && typeof ResizeObserver === 'function') {
    const measure = () => {
      if (root.dataset.appMode === 'anordnen') return;
      const tall = bar.offsetHeight > innerHeight / 3;
      bar.toggleAttribute('data-app-tall', tall);
      document.documentElement.style.setProperty('--kopf-hoehe', tall ? '0px' : `${bar.offsetHeight}px`);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    window.addEventListener('resize', measure, { signal });
    signal.addEventListener('abort', () => {
      observer.disconnect();
      document.documentElement.style.removeProperty('--kopf-hoehe');
    });
  }

  // Back leads to the previous view like the browser does, so its state is kept; otherwise the link applies.
  // The ClientRouter leaves document.referrer at the first request: remember the previous page ourselves.
  const previousPage = rememberPreviousPage();
  const before = pageBehind(previousPage);
  const back = root.querySelector<HTMLAnchorElement>('[data-app-back]');
  // Opened from a ready-made board, the visible link leads there too, even where the browser cannot go back (duplicated tab).
  const openedFrom = back && location.pathname === back.dataset.appBack ? settingsOpenedFrom() ?? previousPage : previousPage;
  if (back && openedFrom && (JSON.parse(back.dataset.appBoards ?? '[]') as string[]).includes(openedFrom)) back.href = openedFrom;
  // The card editor and “Save & share” are opened from the card or from “My aphasia card” in the settings; “Fertig” and “Zurück” lead to where that was.
  const done = root.querySelector<HTMLAnchorElement>('[data-app-card-done]');
  const opensFromTwo = done ?? root.querySelector('[data-app-card-save]');
  const opener = opensFromTwo && back && before
    ? [back.pathname, ...(JSON.parse(back.dataset.appBackToo ?? '[]') as string[])].find((p) => p && new URL(before, location.origin).href === new URL(p, location.origin).href)
    : undefined;
  if (back && opener) back.href = opener;
  if (back && done && opener) {
    done.href = opener;
    done.addEventListener(
      'click',
      (e) => {
        e.preventDefault();
        back.click();
      },
      { signal },
    );
  }
  /** “Drucken”, the card editor and “Save & share” belong to the settings but keep their public address outside them; going back there would run in circles. */
  const belowSettings = (path: string) => /\/my-card\/(?:edit|save)\/$/.test(path) || [...root.querySelectorAll<HTMLAnchorElement>('[data-app-settings] a')].some((a) => !a.hash && a.pathname === path);
  back?.addEventListener(
    'click',
    (e) => {
      if (history.length < 2 || !before) return;
      const from = new URL(before, location.origin);
      const help = back.dataset.appBack ?? '';
      const too: string[] = back.dataset.appBackToo ? JSON.parse(back.dataset.appBackToo) : [];
      const fits =
        location.pathname === help
          ? from.pathname.startsWith(back.pathname) && !from.pathname.startsWith(help) && !belowSettings(from.pathname)
          : from.pathname === back.pathname || too.some((p) => from.pathname === p || (p === back.pathname && from.pathname.startsWith(p)));
      if (from.origin !== location.origin || !fits) return;
      e.preventDefault();
      history.back();
    },
    { signal },
  );

  const photoAlt = largeImage?.alt ?? '';

  const opened = dialog ? lockAfterOpen(dialog, signal) : () => undefined;
  const guard = historyGuard(signal, () => (dialog?.open ? () => dialog.close() : null));
  keepAwake(root, dialog, signal);

  const alignDialog = () => {
    if (!dialog) return;
    if (window.matchMedia?.(DESKTOP).matches !== true || asApp()) {
      dialog.style.top = '';
      dialog.style.left = '';
      dialog.style.width = '';
      dialog.style.height = '';
      return;
    }
    const r = root.getBoundingClientRect();
    const edge = parseFloat(getComputedStyle(root).borderLeftWidth) || 0;
    // Only the visible part of the frame: on a scrolled page the way back would otherwise lie outside the window.
    const top = Math.max(r.top + edge, 0);
    const bottom = Math.min(r.bottom - edge, window.innerHeight);
    dialog.style.top = `${top}px`;
    dialog.style.left = `${r.left + edge}px`;
    dialog.style.width = `${Math.max(0, r.width - 2 * edge)}px`;
    dialog.style.height = `${Math.max(0, bottom - top)}px`;
  };
  window.addEventListener('resize', () => dialog?.open && alignDialog(), { signal });
  window.addEventListener('scroll', () => dialog?.open && alignDialog(), { passive: true, signal });

  /** Even with a ready voice, a sentence without a recording stays silent if the device itself does not speak. */
  const reportSilent = (speaks: boolean) => {
    if (speaks) {
      if (replayed) replayed.hidden = false;
      return;
    }
    if (replayed) replayed.hidden = true;
    if (voicesState() !== 'bereit') return;
    if (noVoice) noVoice.textContent = t.voiceMissingSentence;
    showNoVoice(true);
  };
  const say = (sentence: string) => {
    const own = recording();
    const speaks = own ? speakRecording(sentence, own) : speak(sentence);
    waiting = !speaks && voicesState() === 'laedt' ? sentence : null;
    reportSilent(speaks);
  };

  /** On a board under “Topics”: put the shown tile on the home page as well, or say that it is there. Own tiles always have their place there. */
  const toHome = root.querySelector<HTMLElement>('[data-app-to-home]');
  const onHome = root.querySelector<HTMLElement>('[data-app-on-home]');
  const showHome = () => {
    if (!toHome || !onHome) return;
    const bundled = shownTile !== undefined && !isCustomUid(shownTile);
    const there = bundled && isOnHome(shownTile!);
    toHome.hidden = !bundled || there;
    onHome.hidden = !there;
  };

  const showLarge = (sentence: string, from: HTMLElement, imageUrl?: string, motif = false) => {
    if (!dialog || !largeText) return;
    waiting = null;
    haptics('leicht');
    from.classList.remove('app-tap-prompt');
    void from.offsetWidth;
    from.classList.add('app-tap-prompt');
    trigger = from;
    shownTile = from.closest<HTMLElement>('[data-app-tiles] > li')?.dataset.appId;
    if (largeEdit) {
      // „Ja“, „Nein“ and „Weiß nicht“ stay fixed.
      const uid = from.closest<HTMLElement>('[data-app-tiles] > li')?.dataset.appId;
      largeEdit.hidden = !uid;
      largeEdit.dataset.appUid = uid ?? '';
    }
    showHome();
    largeText.textContent = sentence;
    if (largeImage) {
      largeImage.hidden = !imageUrl;
      if (imageUrl) largeImage.src = imageUrl;
      else largeImage.removeAttribute('src');
      largeImage.alt = motif ? '' : photoAlt;
      largeImage.closest('.app-large-inner')?.classList.toggle('app-with-image', Boolean(imageUrl) && !motif);
      largeImage.closest('.app-large-inner')?.classList.toggle('app-picture', motif);
    }
    if (largeSign) {
      const sign = from.closest('.app-yn') ? from.querySelector('svg')?.cloneNode(true) : undefined;
      // The first icon of its kind on a page also carries the definition; copying it would double its id.
      if (sign instanceof Element) sign.querySelector('symbol')?.remove();
      largeSign.replaceChildren(...(sign ? [sign] : []));
      largeSign.hidden = !sign;
    }
    if (noVoice) {
      noVoice.textContent = noVoiceText;
      showNoVoice(!recording() && voicesState() === 'keine');
    }
    largeText.classList.toggle('app-large-long', sentence.length > 70);
    if (!dialog.open) {
      alignDialog();
      dialog.showModal();
      opened();
      guard.arm();
      endFirstUse(root);
    }
    adjustWordSize(largeText);
    if (sentence || recording()) say(sentence);
    else if (replayed) replayed.hidden = !canRepeat();
    trackUmami('sprechhilfe-gross', { quelle: areaGroup(sourceFrom(from)), app: asApp() });
    shownLarge = true;
    checkVoiceMissing();
    countTile(from.dataset.appCount ?? from.closest<HTMLElement>('[data-app-start] li')?.dataset.appId);
  };

  root.addEventListener(
    'click',
    (e) => {
      const target = e.target as HTMLElement;
      const sentenceButton = target.closest<HTMLElement>('[data-sentence]');
      if (sentenceButton && !sentenceButton.closest('[data-app-large]')) {
        // A tile without an image keeps its former symbol hidden in the document.
        const symbol = sentenceButton.querySelector<SVGSVGElement>('.app-image');
        const motif = symbol?.style.display === 'none' ? null : symbol?.querySelector('image')?.getAttribute('href');
        showLarge(sentenceButton.dataset.sentence ?? '', sentenceButton, motif ?? undefined, Boolean(motif));
        return;
      }
      if (target.closest('[data-app-card]')) {
        endFirstUse(root);
        trackUmami('sprechhilfe-gross', { quelle: 'karte', app: asApp() });
        shownLarge = true;
        checkVoiceMissing();
      }
      if (target.closest('[data-app-close]')) dialog?.close();
      if (toHome && target.closest('[data-app-to-home]') && shownTile) {
        if (addToHome(shownTile)) {
          haptics('leicht');
          staysStored();
          showHome();
          // The button is gone; the focus also reads the new state aloud.
          onHome?.focus({ preventScroll: true });
        } else if (noVoice) {
          noVoice.textContent = toHome.dataset.failed ?? '';
          showNoVoice(true);
        }
      }
      if (target.closest('[data-app-replay]') && largeText && (largeText.textContent || recording())) {
        if (soundRunning()) {
          if (!stopMeant(e)) return;
          haptics('mittel');
          stop();
          trackUmami('sprechhilfe-stopp', { quelle: 'gross' });
        } else if (speaksCurrent()) {
          // Requested, no sound yet: a second tap would double the announcement.
        } else {
          haptics('leicht');
          if (noVoice && voicesState() !== 'keine') noVoice.hidden = true;
          say(largeText.textContent ?? '');
          trackUmami('sprechhilfe-audio-wiederholt');
        }
      }
      const print = target.closest('[data-app-print]');
      if (print && print.getAttribute('aria-disabled') !== 'true') {
        trackUmami('sprechhilfe-drucken');
        window.print();
      }
    },
    { signal },
  );

  dialog?.addEventListener(
    'close',
    () => {
      stop();
      waiting = null;
      if (largeImage) {
        largeImage.hidden = true;
        largeImage.removeAttribute('src');
      }
      trigger?.focus();
    },
    { signal },
  );

  const stage = root.closest<HTMLElement>('.app-stage') ?? root;
  root.querySelectorAll<HTMLElement>('a[data-app-language]:not([aria-current])').forEach((a) =>
    a.addEventListener(
      'click',
      () => {
        const target = a.dataset.appLanguage ?? '';
        rememberLanguageChoice(target);
        trackUmami('sprechhilfe-sprache', { ziel: target as Language });
      },
      { signal },
    ),
  );

  const copyButton = stage.querySelector<HTMLButtonElement>('[data-app-copy]');
  const textToCopy = copyButton?.querySelector<HTMLElement>('[data-app-copy-text]');
  const copyStatus = stage.querySelector<HTMLElement>('[data-app-copy-status]');
  let copyTimer: ReturnType<typeof setTimeout> | undefined;
  copyButton?.addEventListener(
    'click',
    async () => {
      const target = copyButton.dataset.appCopy;
      if (!target) return;
      const ok = await copyText(target);
      if (!ok) return;
      const confirmed = copyButton.dataset.appCopied ?? '';
      const fallbackValue = copyButton.dataset.appCopyLabel ?? '';
      copyButton.dataset.copied = 'true';
      if (textToCopy) textToCopy.textContent = confirmed;
      if (copyStatus) copyStatus.textContent = confirmed;
      trackUmami('sprechhilfe-link-kopieren');
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copyButton.dataset.copied = 'false';
        if (textToCopy) textToCopy.textContent = fallbackValue;
        if (copyStatus) copyStatus.textContent = '';
      }, 3000);
    },
    { signal },
  );

  /* Stored up to 1.1.1 without any way to see it. */
  remove(STORAGE_KEYS.HISTORY);
  cardEdit(root, signal);
  cardOutput(root, signal);
  cardSave(root, signal);
  cardPrint(root, signal);
  boardPrint(root, signal);
  writePage(root, signal, showLarge);
  drawingSurface(root, signal);
  topicPages(root, signal, showLarge);
  const again = comeBack(root, signal);
  tileGrid(root, signal, again.blatt);
  tempoChoice(root, signal);
  arrowChoice(root, signal);
  appearanceChoice(root, signal);
  const values = () => settingsValues(root, readAppearance);
  values();
  document.addEventListener('app-appearance', values, { signal });
  window.addEventListener('pageshow', (e) => e.persisted && (values(), voiceChanged()), { signal });
  homePage(root, signal, showLarge);
  topicsPage(root, signal);
  // After the pages: their handlers for clicks change a field first, then dictation notices it.
  dictation(root, signal);
  const notice = document.querySelector<HTMLElement>('[data-app-try]');
  const showNotice = () => notice?.toggleAttribute('data-empty', root.dataset.appMode === 'anordnen');
  root.addEventListener('app-mode', showNotice, { signal });
  showNotice();
  again.fokus();
  // The condition is written out here, not imported: only then the bundler sees that it is false and leaves the page script out of the apps.
  if (import.meta.env.PUBLIC_TFW_NATIVE !== '1' && root.querySelector('[data-app-read]')) {
    void import('./read').then(({ readPage }) => !signal.aborted && readPage(root, signal));
  }
  if (root.querySelector('[data-app-backup], [data-app-image-save]')) {
    void import('./backup').then(
      ({ backup, imageSave }) => {
        if (signal.aborted) return;
        backup(root, signal);
        imageSave(root, signal);
      },
      () => {
        root.querySelectorAll('[data-app-backup-save], [data-app-backup-load], [data-app-tileshare-give], [data-app-tileshare-add]').forEach((k) => {
          const message = root.querySelector<HTMLElement>(k.matches('[data-app-tileshare-give], [data-app-tileshare-add]') ? '[data-app-tileshare-message]' : '[data-app-backup-message]');
          k.addEventListener(
            'click',
            () => {
              if (!message) return;
              message.textContent = t.backupNotReady;
              message.classList.add('app-error');
              message.hidden = false;
            },
            { signal },
          );
        });
      },
    );
  }
  reset(root, signal);
  fullReset(root, signal);
  installHelp(root, signal, asApp);
  // „Zurück“ brings the page back in its old state; after „Zurücksetzen“ or a loaded backup it would otherwise be saved again.
  window.addEventListener('pageshow', (e) => e.persisted && root.dispatchEvent(new CustomEvent('app-mine-new')), { signal });
  if (asApp()) {
    root.querySelectorAll<HTMLElement>('[data-app-only-browser]').forEach((el) => (el.hidden = true));
    // Open legal texts / website pages from the standalone window in the system browser instead of dropping out of the app shell.
    const appBase = pageTexts().basis;
    root.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((a) => {
      if (a.origin === location.origin && !a.pathname.startsWith(appBase)) {
        a.target = '_blank';
        a.rel = 'noopener';
      }
    });
  }
  // Launch from the home screen or via a shortcut (start_url and shortcuts in the manifest carry ?von=).
  const from = new URLSearchParams(location.search).get('von');
  if (asApp() && (from === 'startbildschirm' || from === 'kurzbefehl')) trackUmami('sprechhilfe-app-start', { weg: from });
  if (asApp() || (read(STORAGE_KEYS.SENTENCES) ?? '[]') !== '[]') staysStored();
  registerOffline();
});

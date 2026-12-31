import { announce } from './announcement';
import { NATIVE } from '../native';
import { CUSTOM_MAX_COUNT } from '../limits';
import { sentenceUid } from '../order';
import { cleanSentence, loadCustom } from '../sentences';
import { append, prepareForShow, deleteLast } from '../write';
import { createWordHandover, isWordReturnLink, readWordReturnLink } from '../find-word';
import { trackUmami } from '../umami-track';
import { asApp } from './as-app';
import { haptics } from './haptics';
import { saveNewSentence } from './custom-save';
import { createWordInternSearch, type WordInternSearch } from './word-internal';
import { retrieveDraft, rememberDraft } from './draft';
import { SPEAK_EVENT, SOUND_ERROR_EVENT, speak, speaksCurrent, stop, stopMeant } from './speak';
import { observeInventory, read, STORAGE_KEYS } from './storage';
import { fill, pageTexts } from './texts';
import { keepWordSize, adjustWordSize } from './word-size';

type KeysMode = 'system' | 'abc' | '123';

/** Searches since the app was loaded, only for the coarse bucket in the statistics; never stored. */
let wordSearch = 0;
const reportWordSearch = (target: 'anbieter' | 'intern') => {
  wordSearch++;
  trackUmami('sprechhilfe-wort-suche', { anzahl: wordSearch === 1 ? '1' : wordSearch === 2 ? '2' : '3plus', ziel: target, app: asApp() });
};

/**
 * “Schreiben”: type a message, show it large or have it read aloud.
 * Plus the views for “Wort finden” and the found word.
 */
export function writePage(
  root: HTMLElement,
  signal: AbortSignal,
  showLarge: (sentence: string, from: HTMLElement, imageUrl?: string, motif?: boolean) => void,
): void {
  const area = root.querySelector<HTMLElement>('[data-app-write]');
  const field = area?.querySelector<HTMLTextAreaElement>('[data-app-field]');
  if (!area || !field) return;

  const backRow = area.querySelector<HTMLElement>('[data-app-write-return]');
  const writeBoard = area.querySelector<HTMLElement>('[data-app-board="schreiben"]');
  const back = root.querySelector<HTMLElement>('[data-app-write-back]');
  const backLink = root.querySelector<HTMLElement>('a[data-app-back]');
  const title = root.querySelector<HTMLElement>('.app-title');
  const mainTitle = title?.textContent?.trim() ?? '';
  const backText = back?.querySelector('span');
  const backDefault = backText?.textContent ?? '';

  const showButton = area.querySelector<HTMLElement>('[data-app-show]');
  const clearButton = area.querySelector<HTMLElement>('[data-app-clear]');
  const empty = area.querySelector<HTMLElement>('[data-app-empty]');
  const keysSwitch = area.querySelector<HTMLElement>('[data-app-keys-toggle]');
  const keysText = area.querySelector<HTMLElement>('[data-app-keys-text]');
  const keysField = area.querySelector<HTMLElement>('[data-app-keypad]');
  const keysAbc = area.querySelector<HTMLElement>('[data-app-keys-abc]');
  const keys123 = area.querySelector<HTMLElement>('[data-app-keys-123]');
  const keysKindButtons = [...area.querySelectorAll<HTMLElement>('[data-app-keys-kind]')];

  // “Wort finden”: own field, only in the memory of the view; if it is missing, the function is switched off.
  const wordBoard = area.querySelector<HTMLElement>('[data-app-board="wort-finden"]');
  const wordField = wordBoard?.querySelector<HTMLTextAreaElement>('[data-app-word-field]') ?? null;
  const wordButton = wordBoard?.querySelector<HTMLElement>('[data-app-word-go]');
  const wordStatus = wordBoard?.querySelector<HTMLElement>('[data-app-word-status]');
  const wordClear = wordBoard?.querySelector<HTMLElement>('[data-app-word-clear]');
  const wordBack = wordBoard?.querySelector<HTMLElement>('[data-app-word-return]');
  const wordKeysSlot = wordBoard?.querySelector<HTMLElement>('[data-app-word-keys]');
  const wordActive = !!(wordBoard && wordField);
  // Word search directly in the app: only if the build has switched it on (`data-app-word-internal`).
  let internSearch: WordInternSearch | null = null;

  // Result of a return link: the word lives only in this variable, never in storage, URL or history state.
  const resultBoard = area.querySelector<HTMLElement>('[data-app-board="wort-gefunden"]');
  const resultWord = resultBoard?.querySelector<HTMLElement>('[data-app-word-result]');
  const readAloudButton = resultBoard?.querySelector<HTMLElement>('[data-app-word-read]');
  const readAloudText = resultBoard?.querySelector<HTMLElement>('[data-app-word-read-text]');
  const saveButton = resultBoard?.querySelector<HTMLElement>('[data-app-word-secure]');
  const saveText = resultBoard?.querySelector<HTMLElement>('[data-app-word-secure-text]');
  const resultStatus = resultBoard?.querySelector<HTMLElement>('[data-app-word-result-status]');
  let found: string | null = null;

  type Area = '' | 'schreiben' | 'wort-finden' | 'wort-gefunden';
  let openArea: Area = '';
  const desktopHint = document.querySelector<HTMLElement>('[data-app-try-word]');
  let cleared: string | null = null;
  let wordCleared: string | null = null;
  const imWord = () => openArea === 'wort-finden' && wordField !== null;
  const activeField = (): HTMLTextAreaElement => (imWord() ? wordField! : field);
  const remember = (f: HTMLTextAreaElement) => {
    if (f === field) rememberDraft(field.value);
  };
  const setWordStatus = (text: string) => {
    if (wordStatus) wordStatus.textContent = text;
  };
  let keysMode: KeysMode = 'system';

  const showAndSay = (bar: HTMLElement | null | undefined, visible: boolean) => {
    if (!bar) return;
    if (visible && bar.hidden) announce(bar.querySelector('span')?.textContent ?? '');
    bar.hidden = !visible;
  };
  const showBack = (visible: boolean) => showAndSay(backRow, visible);
  /** A single place for all messages below the buttons: there is never more than one. */
  const showMessage = (kind: 'leer' | 'rueck' | null) => {
    // A second, accidental tap must not hide the way back to the deleted text.
    if (cleared !== null) kind = 'rueck';
    if (empty) {
      if (kind === 'leer' && empty.hidden) announce(empty.textContent ?? '');
      empty.hidden = kind !== 'leer';
    }
    showBack(kind === 'rueck');
  };
  const reportEmpty = () => {
    haptics('warnung');
    if (cleared !== null) announce(backRow?.querySelector('span')?.textContent ?? '');
    showMessage('leer');
    if (keysMode === 'system') field.focus();
  };
  const textChanged = () => {
    cleared = null;
    showMessage(null);
  };

  const showWordBack = (visible: boolean) => showAndSay(wordBack, visible);
  /** With the large keys the text field would be useless: move to the next visible button. */
  const focusAfter = (...targets: (HTMLElement | null | undefined)[]) => targets.find((z) => z && !z.closest('[hidden]'))?.focus();

  const updateWordEmpty = () => {
    if (!wordField) return;
    wordButton?.setAttribute('aria-disabled', String(wordField.value.trim().length === 0));
    if (wordClear) wordClear.hidden = wordField.value.length === 0;
    internSearch?.checkChange(wordField.value);
  };

  const discardWord = () => {
    if (!wordField) return;
    wordField.value = '';
    wordCleared = null;
    internSearch?.zuruecksetzen();
    showWordBack(false);
    setWordStatus('');
    updateWordEmpty();
  };

  const updateEmpty = () => {
    if (imWord()) {
      updateWordEmpty();
      return;
    }
    const emptyText = field.value.trim().length === 0;
    const noSign = field.value.length === 0;
    showButton?.setAttribute('aria-disabled', String(emptyText));
    clearButton?.setAttribute('aria-disabled', String(noSign));
  };

  const setKeysMode = (mode: KeysMode) => {
    keysMode = mode;
    const large = mode !== 'system';
    area.dataset.keys = mode;
    if (keysField) keysField.hidden = !large;
    if (keysAbc) keysAbc.hidden = mode !== 'abc';
    if (keys123) keys123.hidden = mode !== '123';
    if (keysSwitch) keysSwitch.setAttribute('aria-expanded', String(large));
    if (keysText && keysSwitch) {
      keysText.textContent = (large ? keysSwitch.dataset.appKeysOn : keysSwitch.dataset.appKeysOff) ?? '';
    }
    field.inputMode = large ? 'none' : '';
    if (wordField) wordField.inputMode = large ? 'none' : '';
    for (const k of keysKindButtons) {
      k.setAttribute('aria-pressed', String(k.dataset.appKeysKind === mode));
    }
  };
  setKeysMode('system');

  const loadDraft = () => {
    field.value = retrieveDraft() ?? field.value;
    updateEmpty();
  };
  loadDraft();
  window.addEventListener(
    'pageshow',
    () => {
      loadDraft();
    },
    { signal },
  );
  window.addEventListener('pagehide', () => rememberDraft(field.value), { signal });

  /*
   * iOS lays the on-screen keyboard over the page instead of shrinking it: the large field then shrinks far enough
   * that the buttons below it stay visible above the keyboard. So does Chrome on Android; the Android app shrinks the page itself.
   * Where too little of the field would remain, “Zeigen und vorlesen” comes first.
   */
  const FIELD_MIN = 96;
  const writeActions = area.querySelector<HTMLElement>('.app-write-actions');
  const fieldFrame = area.querySelector<HTMLElement>('[data-app-writefield-frame]');
  const dictationStrip = fieldFrame?.querySelector<HTMLElement>('[data-dictation]');
  const fitFieldToKeyboard = () => {
    const v = window.visualViewport;
    if (!fieldFrame) return;
    // A tap on a button takes the focus first: if the field grew right then, the button would move away under the finger.
    const inUse = document.activeElement === field || fieldFrame.style.height !== '';
    const openArea = v && inUse && keysMode === 'system' && window.innerHeight - v.height > 120;
    if (!v || !openArea || !showButton || writeBoard?.hidden) {
      fieldFrame.style.removeProperty('height');
      fieldFrame.style.removeProperty('flex');
      fieldFrame.style.removeProperty('min-height');
      return;
    }
    const box = fieldFrame.getBoundingClientRect();
    const heightAbove = (last: HTMLElement) => v.offsetTop + v.height - box.top - (last.getBoundingClientRect().bottom - box.bottom) - 12;
    const withActions = writeActions ? heightAbove(writeActions) : 0;
    const strip = dictationStrip?.offsetHeight ?? 0;
    const height = withActions >= FIELD_MIN + strip ? withActions : heightAbove(showButton);
    fieldFrame.style.flex = 'none';
    fieldFrame.style.minHeight = '0';
    fieldFrame.style.height = `${Math.max(height, 72 + strip)}px`;
  };
  window.visualViewport?.addEventListener('resize', fitFieldToKeyboard, { signal });
  field.addEventListener('focus', fitFieldToKeyboard, { signal });
  if (dictationStrip && typeof ResizeObserver !== 'undefined') {
    const watch = new ResizeObserver(fitFieldToKeyboard);
    watch.observe(dictationStrip);
    signal.addEventListener('abort', () => watch.disconnect());
  }
  field.addEventListener('blur', fitFieldToKeyboard, { signal });
  const normalizeHash = (rawHash: string): { mode: Area; autoAbc?: boolean } => {
    if (rawHash === 'schreiben' || rawHash === '') return { mode: 'schreiben' };
    if (rawHash === 'wort-finden' && wordActive) return { mode: 'wort-finden' };
    // Without a result in memory (e.g. after reloading) only the word search remains.
    if (rawHash === 'wort-gefunden' && wordActive) return { mode: found !== null ? 'wort-gefunden' : 'wort-finden' };
    if (rawHash === 'abc') return { mode: 'schreiben', autoAbc: true };
    return { mode: 'schreiben' };
  };

  const setSave = (state: 'offen' | 'gespeichert' | 'schon') => {
    if (!resultBoard || !saveButton) return;
    const saved = state !== 'offen';
    saveButton.dataset.saved = String(saved);
    saveButton.setAttribute('aria-disabled', String(saved));
    if (saveText) {
      const d = resultBoard.dataset;
      saveText.textContent = (state === 'offen' ? d.appTextSave : state === 'gespeichert' ? d.appTextSaved : d.appTextAlready) ?? '';
    }
  };
  const setResultStatus = (text: string) => {
    if (resultStatus) resultStatus.textContent = text;
  };
  const showReadAloud = () => {
    if (!resultBoard || !readAloudButton || !readAloudText) return;
    const speaks = found !== null && speaksCurrent(found);
    readAloudButton.dataset.speaking = String(speaks);
    readAloudText.textContent = (speaks ? resultBoard.dataset.appTextStop : resultBoard.dataset.appTextRead) ?? '';
  };
  const isStored = () => found !== null && loadCustom(read(STORAGE_KEYS.SENTENCES)).includes(cleanSentence(found));
  const showResult = () => {
    if (resultWord) resultWord.textContent = found ?? '';
    setSave(isStored() ? 'schon' : 'offen');
    setResultStatus('');
    showReadAloud();
  };

  /** An incoming `#wort=…` is transport only: remove it from the address at once, check it, keep it in the memory of the view. */
  const takeReturnLink = (): 'gueltig' | 'ungueltig' | null => {
    if (!isWordReturnLink(location.hash)) return null;
    const word = wordActive ? readWordReturnLink(location.hash) : null;
    const target = !wordActive ? '' : word ? '#wort-gefunden' : '#wort-finden';
    history.replaceState(history.state, '', location.pathname + location.search + target);
    if (!wordActive) return null;
    if (word === null) return 'ungueltig';
    found = word;
    return 'gueltig';
  };

  const showArea = () => {
    const returnLink = takeReturnLink();
    if (returnLink) trackUmami('sprechhilfe-wort-zurueck', { ergebnis: returnLink, app: asApp() });
    if (location.hash === '#wort-gefunden' && found === null) {
      history.replaceState(history.state, '', location.pathname + location.search + (wordActive ? '#wort-finden' : ''));
    }
    const hash = location.hash.slice(1);
    const { mode, autoAbc } = normalizeHash(hash);
    // A newly incoming word replaces one already shown, even if the area stays the same.
    if (mode === openArea && !autoAbc && !returnLink) return;
    const before = openArea;
    openArea = mode;
    if (autoAbc && keysMode === 'system') setKeysMode('abc');
    const imWrite = mode === 'schreiben';
    const imWordMode = mode === 'wort-finden';
    const imResult = mode === 'wort-gefunden';
    const bottom = imWordMode || imResult;
    // With the own word search, description and suggestions are kept while switching between search and word card.
    const staysImWord = internSearch !== null && (imWordMode || imResult);
    if ((before === 'wort-finden' || (internSearch !== null && before === 'wort-gefunden')) && !staysImWord && !imWordMode) discardWord();
    if (before === 'wort-gefunden' || imResult) stop();
    if (!imResult) {
      found = null;
      if (resultWord) resultWord.textContent = '';
    } else {
      showResult();
    }
    if (writeBoard) writeBoard.hidden = !imWrite;
    if (wordBoard) wordBoard.hidden = !imWordMode;
    if (resultBoard) resultBoard.hidden = !imResult;
    if (imResult && resultWord) adjustWordSize(resultWord);
    // The single keyboard moves into the opened view instead of being duplicated.
    if (wordKeysSlot && writeBoard && keysSwitch && keysField) {
      if (imWordMode) wordKeysSlot.append(keysSwitch, keysField);
      else writeBoard.append(keysSwitch, keysField);
    }
    area.dataset.modus = mode;
    if (desktopHint) {
      desktopHint.textContent = (imWordMode ? desktopHint.dataset.appTryWord : desktopHint.dataset.appTryWrite) ?? '';
      desktopHint.toggleAttribute('data-empty', imResult);
    }
    area.toggleAttribute('data-below', bottom);
    if (back) back.hidden = !bottom;
    if (backLink) backLink.hidden = bottom;
    if (backText) backText.textContent = imResult && !internSearch ? mainTitle : backDefault;
    if (title) {
      const belowTitle = (imResult ? resultBoard : imWordMode ? wordBoard : writeBoard)?.getAttribute('aria-label') ?? '';
      title.textContent = bottom ? belowTitle : mainTitle;
    }
    window.scrollTo?.(0, 0);
    if (imResult) resultWord?.focus({ preventScroll: true });
    else if ((bottom || imWrite) && keysMode === 'system' && returnLink !== 'ungueltig') activeField().focus({ preventScroll: true });
    if (returnLink === 'ungueltig') setWordStatus(wordBoard?.dataset.appWordInvalid ?? '');
  };

  const openHash = (hash: string) => {
    history.pushState({ appArea: true }, '', `#${hash}`);
    showArea();
  };

  if (!NATIVE && wordActive && wordBoard?.hasAttribute('data-app-word-internal')) {
    internSearch = createWordInternSearch({
      tafel: wordBoard,
      setStatus: setWordStatus,
      choose: (word) => {
        found = word;
        openHash('wort-gefunden');
      },
      signal,
    });
  }

  observeInventory(signal, () => {
    if (openArea === 'wort-gefunden' && isStored() !== (saveButton?.dataset.saved === 'true')) setSave(isStored() ? 'schon' : 'offen');
  });
  if (resultWord) keepWordSize(resultWord, signal);

  const startHash = location.hash;
  showArea();
  if (startHash === '#wort-finden' && wordActive) trackUmami('sprechhilfe-wort-offen', { weg: 'link', app: asApp() });
  window.addEventListener('popstate', showArea, { signal });
  window.addEventListener('hashchange', showArea, { signal });
  window.addEventListener('pageshow', (e) => e.persisted && showArea(), { signal });
  document.addEventListener(SPEAK_EVENT, showReadAloud, { signal });
  document.addEventListener(
    SOUND_ERROR_EVENT,
    () => openArea === 'wort-gefunden' && setResultStatus(resultBoard?.dataset.appTextSound ?? ''),
    { signal },
  );
  window.addEventListener('pagehide', stop, { signal });

  wordField?.addEventListener(
    'input',
    () => {
      wordCleared = null;
      showWordBack(false);
      setWordStatus('');
      updateWordEmpty();
    },
    { signal },
  );
  window.addEventListener('online', () => setWordStatus(''), { signal });

  field.addEventListener(
    'input',
    () => {
      textChanged();
      updateEmpty();
      rememberDraft(field.value);
    },
    { signal },
  );

  const startWordSearch = (extern = false) => {
    if (!wordBoard || !wordField) return;
    const handover = createWordHandover(wordBoard.dataset.appWordPrompt ?? '', wordField.value, undefined, wordBoard.dataset.appWordBase ?? '');
    if (!handover) {
      haptics('warnung');
      trackUmami('sprechhilfe-wort-fehler', { grund: 'leer' });
      setWordStatus(wordBoard.dataset.appWordEmpty ?? '');
      wordField.focus();
      return;
    }
    if (navigator.onLine === false) {
      trackUmami('sprechhilfe-wort-fehler', { grund: 'offline' });
      setWordStatus(wordBoard.dataset.appWordOffline ?? '');
      return;
    }
    setWordStatus('');
    if (internSearch && !extern) {
      reportWordSearch('intern');
      void internSearch.suche();
      return;
    }
    try {
      // window.open with noopener returns null even on success; the return value says nothing about success.
      window.open(handover.url, '_blank', 'noopener,noreferrer');
      reportWordSearch('anbieter');
    } catch {
      trackUmami('sprechhilfe-wort-fehler', { grund: 'fenster' });
      setWordStatus(wordBoard.dataset.appWordError ?? '');
    }
  };

  // Only the explicit action creates the word, via the same operation as “Speichern” when writing.
  const saveWord = () => {
    if (found === null || !resultBoard || saveButton?.dataset.saved === 'true') return;
    const sentence = cleanSentence(found);
    const result = saveNewSentence(sentence, loadCustom(read(STORAGE_KEYS.SENTENCES)));
    const d = resultBoard.dataset;
    if (result === 'gespeichert') {
      haptics('leicht');
      setResultStatus('');
      setSave('gespeichert');
      trackUmami('sprechhilfe-wort-genutzt', { art: 'gespeichert', app: asApp() });
      rememberNewTile(sentenceUid(sentence));
    } else if (result === 'schon-da') {
      setResultStatus('');
      setSave('schon');
    } else {
      haptics('warnung');
      trackUmami('sprechhilfe-wort-fehler', { grund: result === 'voll' ? 'voll' : 'gesperrt' });
      setResultStatus(result === 'voll' ? fill(d.appTextFull ?? '', { max: CUSTOM_MAX_COUNT }) : (d.appTextLocked ?? ''));
    }
  };

  /** On the next visit the board opens the page of this tile and highlights it. */
  const rememberNewTile = (uid: string) => {
    try {
      sessionStorage.setItem(STORAGE_KEYS.NEW_SENTENCE, uid);
    } catch {
      /* without session storage the board stays on page 1 */
    }
  };

  const leaveResult = () => {
    history.replaceState(history.state, '', `${location.pathname}${location.search}#wort-finden`);
    showArea();
  };

  root.addEventListener(
    'click',
    (e) => {
      const target = e.target as HTMLElement;
      if (resultBoard && target.closest('[data-app-word-read]')) {
        if (found === null) return;
        if (speaksCurrent(found)) {
          if (stopMeant(e)) stop();
          return;
        }
        if (!speak(found)) setResultStatus(resultBoard.dataset.appTextSound ?? '');
        else {
          setResultStatus('');
          trackUmami('sprechhilfe-wort-genutzt', { art: 'vorgelesen', app: asApp() });
        }
        return;
      }
      if (resultBoard && target.closest('[data-app-word-secure]')) {
        saveWord();
        return;
      }
      if (resultBoard && target.closest('[data-app-word-other]')) {
        if (internSearch) discardWord();
        leaveResult();
        return;
      }
      const mode = target.closest<HTMLElement>('[data-app-mode]');
      if (mode?.dataset.appMode === 'wort-finden' && wordActive) {
        trackUmami('sprechhilfe-wort-offen', { weg: 'schreiben', app: asApp() });
        openHash('wort-finden');
        return;
      }
      if (wordBoard && target.closest('[data-app-word-external]')) {
        startWordSearch(true);
        return;
      }
      if (wordBoard && target.closest('[data-app-word-go]')) {
        startWordSearch();
        return;
      }
      if (wordField && target.closest('[data-app-word-clear]')) {
        haptics('mittel');
        if (wordField.value.trim().length > 0) {
          wordCleared = wordField.value;
          showWordBack(true);
        }
        wordField.value = '';
        setWordStatus('');
        updateWordEmpty();
        if (keysMode === 'system') wordField.focus();
        else focusAfter(wordBack?.querySelector<HTMLElement>('[data-app-word-return-button]'), wordButton);
        return;
      }
      if (wordField && target.closest('[data-app-word-return-button]') && wordCleared !== null) {
        wordField.value = wordCleared;
        wordCleared = null;
        showWordBack(false);
        updateWordEmpty();
        if (keysMode === 'system') wordField.focus();
        else focusAfter(wordClear, wordButton);
        return;
      }
      if (target.closest('[data-app-write-back]')) {
        // A return link often opens a fresh tab: never go back blindly, but to “Schreiben”. Only the own word search still has its suggestions.
        if (openArea === 'wort-gefunden' && internSearch) {
          leaveResult();
          return;
        }
        if (openArea !== 'wort-gefunden' && history.state?.appArea) {
          history.back();
          return;
        }
        history.replaceState(null, '', location.pathname + location.search);
        showArea();
        return;
      }
      if (target.closest('[data-app-keys-toggle]')) {
        haptics('leicht');
        setKeysMode(keysMode === 'system' ? 'abc' : 'system');
        if (keysMode === 'system') activeField().focus();
        return;
      }
      const kindButton = target.closest<HTMLElement>('[data-app-keys-kind]');
      if (kindButton?.dataset.appKeysKind) {
        haptics('leicht');
        setKeysMode(kindButton.dataset.appKeysKind as KeysMode);
        return;
      }
      const key = target.closest<HTMLElement>('[data-app-key]');
      if (key) {
        haptics('leicht');
        const target2 = activeField();
        const updated = append(target2.value, key.dataset.appKey ?? '', pageTexts().language);
        if (updated === target2.value) return;
        target2.value = updated;
        if (target2 === field) textChanged();
        else {
          wordCleared = null;
          showWordBack(false);
          setWordStatus('');
        }
        updateEmpty();
        remember(target2);
        target2.scrollTop = target2.scrollHeight;
        return;
      }
      if (target.closest('[data-app-sign-back]')) {
        haptics('leicht');
        const target2 = activeField();
        if (target2.value === '') return;
        target2.value = deleteLast(target2.value);
        if (target2 === field) textChanged();
        else {
          wordCleared = null;
          showWordBack(false);
          setWordStatus('');
        }
        updateEmpty();
        remember(target2);
        return;
      }
      if (target.closest('[data-app-clear]')) {
        if (field.value.trim().length === 0) {
          const hadSign = field.value.length > 0;
          field.value = '';
          if (hadSign) rememberDraft('');
          updateEmpty();
          return reportEmpty();
        }
        haptics('mittel');
        cleared = field.value;
        field.value = '';
        showMessage('rueck');
        updateEmpty();
        rememberDraft('');
        if (keysMode === 'system') field.focus();
        else focusAfter(backRow?.querySelector<HTMLElement>('[data-app-write-return-button]'), showButton);
        return;
      }
      if (target.closest('[data-app-write-return-button]') && cleared !== null) {
        field.value = cleared;
        cleared = null;
        updateEmpty();
        rememberDraft(field.value);
        showMessage(null);
        if (keysMode === 'system') field.focus();
        else focusAfter(clearButton, showButton);
        return;
      }
      const show = target.closest<HTMLElement>('[data-app-show]');
      if (show) {
        const text = prepareForShow(field.value, pageTexts().language);
        if (!text) return reportEmpty();
        cleared = null;
        showMessage(null);
        field.value = text;
        updateEmpty();
        showLarge(text, show);
      }
    },
    { signal },
  );

}

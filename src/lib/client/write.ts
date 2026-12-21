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
import { SPEAK_EVENT, SOUND_ERROR_EVENT, speak, speaksCurrent, stop } from './speak';
import { observeInventory, read, STORAGE_KEYS } from './storage';
import { fill } from './texts';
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
  const area = root.querySelector<HTMLElement>('[data-sh-schreiben]');
  const field = area?.querySelector<HTMLTextAreaElement>('[data-sh-feld]');
  if (!area || !field) return;

  const backRow = area.querySelector<HTMLElement>('[data-sh-schreib-rueck]');
  const writeBoard = area.querySelector<HTMLElement>('[data-sh-tafel="schreiben"]');
  const back = root.querySelector<HTMLElement>('[data-sh-schreib-zurueck]');
  const backLink = root.querySelector<HTMLElement>('a[data-sh-zurueck]');
  const title = root.querySelector<HTMLElement>('.sh-titel');
  const mainTitle = title?.textContent?.trim() ?? '';
  const backText = back?.querySelector('span');
  const backDefault = backText?.textContent ?? '';

  const showButton = area.querySelector<HTMLElement>('[data-sh-zeigen]');
  const clearButton = area.querySelector<HTMLElement>('[data-sh-leeren]');
  const empty = area.querySelector<HTMLElement>('[data-sh-leer]');
  const keysSwitch = area.querySelector<HTMLElement>('[data-sh-tasten-umschalten]');
  const keysText = area.querySelector<HTMLElement>('[data-sh-tasten-text]');
  const keysField = area.querySelector<HTMLElement>('[data-sh-tastenfeld]');
  const keysAbc = area.querySelector<HTMLElement>('[data-sh-tasten-abc]');
  const keys123 = area.querySelector<HTMLElement>('[data-sh-tasten-123]');
  const keysKindButtons = [...area.querySelectorAll<HTMLElement>('[data-sh-tasten-art]')];

  // “Wort finden”: own field, only in the memory of the view; if it is missing, the function is switched off.
  const wordBoard = area.querySelector<HTMLElement>('[data-sh-tafel="wort-finden"]');
  const wordField = wordBoard?.querySelector<HTMLTextAreaElement>('[data-sh-wort-feld]') ?? null;
  const wordButton = wordBoard?.querySelector<HTMLElement>('[data-sh-wort-los]');
  const wordStatus = wordBoard?.querySelector<HTMLElement>('[data-sh-wort-status]');
  const wordClear = wordBoard?.querySelector<HTMLElement>('[data-sh-wort-leeren]');
  const wordBack = wordBoard?.querySelector<HTMLElement>('[data-sh-wort-rueck]');
  const wordKeysSlot = wordBoard?.querySelector<HTMLElement>('[data-sh-wort-tasten]');
  const wordActive = !!(wordBoard && wordField);
  // Word search directly in the app: only if the build has switched it on (`data-sh-wort-intern`).
  let internSearch: WordInternSearch | null = null;

  // Result of a return link: the word lives only in this variable, never in storage, URL or history state.
  const resultBoard = area.querySelector<HTMLElement>('[data-sh-tafel="wort-gefunden"]');
  const resultWord = resultBoard?.querySelector<HTMLElement>('[data-sh-wort-ergebnis]');
  const readAloudButton = resultBoard?.querySelector<HTMLElement>('[data-sh-wort-vorlesen]');
  const readAloudText = resultBoard?.querySelector<HTMLElement>('[data-sh-wort-vorlesen-text]');
  const saveButton = resultBoard?.querySelector<HTMLElement>('[data-sh-wort-sichern]');
  const saveText = resultBoard?.querySelector<HTMLElement>('[data-sh-wort-sichern-text]');
  const resultStatus = resultBoard?.querySelector<HTMLElement>('[data-sh-wort-ergebnis-status]');
  let found: string | null = null;

  type Area = '' | 'schreiben' | 'wort-finden' | 'wort-gefunden';
  let openArea: Area = '';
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
    area.dataset.tasten = mode;
    if (keysField) keysField.hidden = !large;
    if (keysAbc) keysAbc.hidden = mode !== 'abc';
    if (keys123) keys123.hidden = mode !== '123';
    if (keysSwitch) keysSwitch.setAttribute('aria-expanded', String(large));
    if (keysText && keysSwitch) {
      keysText.textContent = (large ? keysSwitch.dataset.shTastenAn : keysSwitch.dataset.shTastenAus) ?? '';
    }
    field.inputMode = large ? 'none' : '';
    if (wordField) wordField.inputMode = large ? 'none' : '';
    for (const k of keysKindButtons) {
      k.setAttribute('aria-pressed', String(k.dataset.shTastenArt === mode));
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
   * that “Zeigen und sprechen” stays visible above the keyboard. Android shrinks the page itself.
   */
  const fieldFrame = area.querySelector<HTMLElement>('[data-sh-schreibfeld-rahmen]');
  const fitFieldToKeyboard = () => {
    const v = window.visualViewport;
    const openArea = v && document.activeElement === field && keysMode === 'system' && window.innerHeight - v.height > 120;
    if (!fieldFrame) return;
    if (!v || !openArea || !showButton || writeBoard?.hidden) {
      fieldFrame.style.removeProperty('height');
      fieldFrame.style.removeProperty('flex');
      fieldFrame.style.removeProperty('min-height');
      return;
    }
    const box = fieldFrame.getBoundingClientRect();
    const below = showButton.getBoundingClientRect().bottom - box.bottom;
    const height = v.offsetTop + v.height - box.top - below - 12;
    fieldFrame.style.flex = 'none';
    fieldFrame.style.minHeight = '0';
    fieldFrame.style.height = `${Math.max(height, 72)}px`;
  };
  window.visualViewport?.addEventListener('resize', fitFieldToKeyboard, { signal });
  field.addEventListener('focus', fitFieldToKeyboard, { signal });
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
    saveButton.dataset.gespeichert = String(saved);
    saveButton.setAttribute('aria-disabled', String(saved));
    if (saveText) {
      const d = resultBoard.dataset;
      saveText.textContent = (state === 'offen' ? d.shTextSpeichern : state === 'gespeichert' ? d.shTextGespeichert : d.shTextSchon) ?? '';
    }
  };
  const setResultStatus = (text: string) => {
    if (resultStatus) resultStatus.textContent = text;
  };
  const showReadAloud = () => {
    if (!resultBoard || !readAloudButton || !readAloudText) return;
    const speaks = found !== null && speaksCurrent(found);
    readAloudButton.dataset.spricht = String(speaks);
    readAloudText.textContent = (speaks ? resultBoard.dataset.shTextStopp : resultBoard.dataset.shTextVorlesen) ?? '';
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
    area.toggleAttribute('data-unter', bottom);
    if (back) back.hidden = !bottom;
    if (backLink) backLink.hidden = bottom;
    if (backText) backText.textContent = imResult && !internSearch ? mainTitle : backDefault;
    if (title) {
      const belowTitle = (imResult ? resultBoard : imWordMode ? wordBoard : writeBoard)?.getAttribute('aria-label') ?? '';
      const newTitle = bottom ? belowTitle : mainTitle;
      title.textContent = newTitle;
      title.classList.toggle('sh-titel-lang', bottom && newTitle.length > 22);
    }
    window.scrollTo?.(0, 0);
    if (imResult) resultWord?.focus({ preventScroll: true });
    else if ((bottom || imWrite) && keysMode === 'system' && returnLink !== 'ungueltig') activeField().focus({ preventScroll: true });
    if (returnLink === 'ungueltig') setWordStatus(wordBoard?.dataset.shWortUngueltig ?? '');
  };

  const openHash = (hash: string) => {
    history.pushState({ shBereich: true }, '', `#${hash}`);
    showArea();
  };

  if (!NATIVE && wordActive && wordBoard?.hasAttribute('data-sh-wort-intern')) {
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
    if (openArea === 'wort-gefunden' && isStored() !== (saveButton?.dataset.gespeichert === 'true')) setSave(isStored() ? 'schon' : 'offen');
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
    () => openArea === 'wort-gefunden' && setResultStatus(resultBoard?.dataset.shTextTon ?? ''),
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
    const handover = createWordHandover(wordBoard.dataset.shWortPrompt ?? '', wordField.value, undefined, wordBoard.dataset.shWortBasis ?? '');
    if (!handover) {
      haptics('warnung');
      trackUmami('sprechhilfe-wort-fehler', { grund: 'leer' });
      setWordStatus(wordBoard.dataset.shWortLeer ?? '');
      wordField.focus();
      return;
    }
    if (navigator.onLine === false) {
      trackUmami('sprechhilfe-wort-fehler', { grund: 'offline' });
      setWordStatus(wordBoard.dataset.shWortOffline ?? '');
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
      setWordStatus(wordBoard.dataset.shWortFehler ?? '');
    }
  };

  // Only the explicit action creates the word, via the same operation as “Speichern” when writing.
  const saveWord = () => {
    if (found === null || !resultBoard || saveButton?.dataset.gespeichert === 'true') return;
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
      setResultStatus(result === 'voll' ? fill(d.shTextVoll ?? '', { max: CUSTOM_MAX_COUNT }) : (d.shTextGesperrt ?? ''));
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
      if (resultBoard && target.closest('[data-sh-wort-vorlesen]')) {
        if (found === null) return;
        if (speaksCurrent(found)) {
          stop();
          return;
        }
        if (!speak(found)) setResultStatus(resultBoard.dataset.shTextTon ?? '');
        else {
          setResultStatus('');
          trackUmami('sprechhilfe-wort-genutzt', { art: 'vorgelesen', app: asApp() });
        }
        return;
      }
      if (resultBoard && target.closest('[data-sh-wort-sichern]')) {
        saveWord();
        return;
      }
      if (resultBoard && target.closest('[data-sh-wort-anderes]')) {
        if (internSearch) discardWord();
        leaveResult();
        return;
      }
      const mode = target.closest<HTMLElement>('[data-sh-modus]');
      if (mode?.dataset.shModus === 'wort-finden' && wordActive) {
        trackUmami('sprechhilfe-wort-offen', { weg: 'schreiben', app: asApp() });
        openHash('wort-finden');
        return;
      }
      if (wordBoard && target.closest('[data-sh-wort-extern]')) {
        startWordSearch(true);
        return;
      }
      if (wordBoard && target.closest('[data-sh-wort-los]')) {
        startWordSearch();
        return;
      }
      if (wordField && target.closest('[data-sh-wort-leeren]')) {
        haptics('mittel');
        if (wordField.value.trim().length > 0) {
          wordCleared = wordField.value;
          showWordBack(true);
        }
        wordField.value = '';
        setWordStatus('');
        updateWordEmpty();
        if (keysMode === 'system') wordField.focus();
        else focusAfter(wordBack?.querySelector<HTMLElement>('[data-sh-wort-rueck-knopf]'), wordButton);
        return;
      }
      if (wordField && target.closest('[data-sh-wort-rueck-knopf]') && wordCleared !== null) {
        wordField.value = wordCleared;
        wordCleared = null;
        showWordBack(false);
        updateWordEmpty();
        if (keysMode === 'system') wordField.focus();
        else focusAfter(wordClear, wordButton);
        return;
      }
      if (target.closest('[data-sh-schreib-zurueck]')) {
        // A return link often opens a fresh tab: never go back blindly, but to “Schreiben”. Only the own word search still has its suggestions.
        if (openArea === 'wort-gefunden' && internSearch) {
          leaveResult();
          return;
        }
        if (openArea !== 'wort-gefunden' && history.state?.shBereich) {
          history.back();
          return;
        }
        history.replaceState(null, '', location.pathname + location.search);
        showArea();
        return;
      }
      if (target.closest('[data-sh-tasten-umschalten]')) {
        haptics('leicht');
        setKeysMode(keysMode === 'system' ? 'abc' : 'system');
        if (keysMode === 'system') activeField().focus();
        return;
      }
      const kindButton = target.closest<HTMLElement>('[data-sh-tasten-art]');
      if (kindButton?.dataset.shTastenArt) {
        haptics('leicht');
        setKeysMode(kindButton.dataset.shTastenArt as KeysMode);
        return;
      }
      const key = target.closest<HTMLElement>('[data-sh-taste]');
      if (key) {
        haptics('leicht');
        const target2 = activeField();
        const updated = append(target2.value, key.dataset.shTaste ?? '');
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
      if (target.closest('[data-sh-zeichen-zurueck]')) {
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
      if (target.closest('[data-sh-leeren]')) {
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
        else focusAfter(backRow?.querySelector<HTMLElement>('[data-sh-schreib-rueck-knopf]'), showButton);
        return;
      }
      if (target.closest('[data-sh-schreib-rueck-knopf]') && cleared !== null) {
        field.value = cleared;
        cleared = null;
        updateEmpty();
        rememberDraft(field.value);
        showMessage(null);
        if (keysMode === 'system') field.focus();
        else focusAfter(clearButton, showButton);
        return;
      }
      const show = target.closest<HTMLElement>('[data-sh-zeigen]');
      if (show) {
        const text = prepareForShow(field.value);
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

/**
 * Page “Lesen” / “Read” (ReadPage.astro). Photo and text exist only in the variables of this page: nothing is written to
 * storage, to the address, to the history or to the statistics, and leaving the page drops them.
 */
import { LANGUAGES, languageTag, type Language } from '../bases';
import { speechPieces, textOfInput, textOfLines, textOfParagraphs, type ReadText } from '../reading';
import { announce } from './announcement';
import { historyGuard } from './history-guard';
import { copyText } from './share';
import { shrink } from './shrink-image';
import { SOUND_ERROR_EVENT, SPEAK_EVENT, canSpeakFreely, hasVoice, showPlayback, speak, speaksCurrent, stop, stopMeant, voicesState } from './speak';
import { pageTexts } from './texts';

type View = 'start' | 'busy' | 'text' | 'edit';

interface Texts {
  recognising: string;
  loadingOnce: string;
  found: string;
  empty: string;
  noText: string;
  failed: string;
  offlineFirst: string;
  noVoice: string;
  pasteFailed: string;
  photoLoads: string;
  explainCopied: string;
  explainNotCopied: string;
  explainOffline: string;
  prompts: Record<Language, string>;
}

/** Larger than any photo of a phone; what is bigger is not a photo of a page. */
const FILE_MAX_BYTES = 60 * 1024 * 1024;
/** Longest edge handed to the recognition: enough for the small print of a letter, small enough for an old phone's memory. */
export const READ_EDGE = 2200;
/** Remembered while the tab is open, so that a second photo does not ask again; it is a choice, not content. */
const LANGUAGE_KEY = 'tfw-read-language';
const PAUSE_MS = 250;

export function readPage(appRoot: HTMLElement, signal: AbortSignal): void {
  const root = appRoot.querySelector<HTMLElement>('[data-app-read]');
  if (!root) return;
  const one = <T extends HTMLElement>(name: string, within: ParentNode = root): T => within.querySelector<T>(`[data-app-read-${name}]`)!;
  const t = JSON.parse(root.dataset.appReadTexts ?? '{}') as Texts;
  const page = pageTexts().language;

  const views: Record<View, HTMLElement> = { start: one('start'), busy: one('busy'), text: one('result'), edit: one('edit') };
  const cameraRow = one('camera-row');
  const cameraInput = one<HTMLInputElement>('camera-input');
  const fileInput = one<HTMLInputElement>('file');
  const problem = one('problem');
  const problemText = one('problem-text');
  const again = one<HTMLButtonElement>('again');
  const preview = one<HTMLImageElement>('preview');
  const status = one('status');
  const progress = one<HTMLProgressElement>('progress');
  const list = one('text');
  const template = one<HTMLTemplateElement>('paragraph');
  const unsureNote = one('unsure');
  const cutNote = one('cut');
  const voiceNote = one('voice');
  const all = one<HTMLButtonElement>('all');
  const originalButton = one<HTMLButtonElement>('original');
  const field = one<HTMLTextAreaElement>('field');
  const editNote = one('edit-note');
  const clipboardButton = one<HTMLButtonElement>('clipboard');
  const languageRow = one('language-row');
  const languageChoice = one<HTMLSelectElement>('language');
  const originalView = one<HTMLDialogElement>('original-view', appRoot);
  const originalImage = one<HTMLImageElement>('original-image', appRoot);
  // Absent when no service is chosen for “Einfacher erklären” (src/lib/ai.ts).
  const explain = root.querySelector<HTMLAnchorElement>('[data-app-read-explain]');
  const explainNote = root.querySelector<HTMLElement>('[data-app-read-explain-note]');
  const back = appRoot.querySelector<HTMLAnchorElement>('[data-app-back]');

  let view: View = 'start';
  let paragraphs: string[] = [];
  /** The text is still what the recognition found: another language may recognise it anew. */
  let untouched = false;
  let picture: Blob | null = null;
  let pictureAddress = '';
  let attempt = 0;
  let recognition: AbortController | null = null;
  let language: Language = page;
  try {
    const stored = sessionStorage.getItem(LANGUAGE_KEY) as Language | null;
    if (stored && LANGUAGES.includes(stored)) language = stored;
  } catch {
    /* without storage the choice lasts until the page is left */
  }
  languageChoice.value = language;

  const applyLanguage = () => {
    const tag = languageTag(language);
    list.lang = tag;
    field.lang = tag;
  };
  applyLanguage();

  /* Reading aloud: one piece after the other, each started by the end of the one before. */
  let pieces: { text: string; item: HTMLElement }[] = [];
  let at = -1;
  let whole = false;
  let next = 0;
  const speaking = () => at >= 0;
  const buttonOf = (item: HTMLElement) => item.querySelector<HTMLElement>('[data-app-read-say]')!;
  const showSpeaking = () => {
    const current = speaking() ? pieces[at]!.item : null;
    for (const item of list.children as HTMLCollectionOf<HTMLElement>) {
      const mine = item === current;
      item.dataset.speaking = String(mine);
      const button = buttonOf(item);
      if (mine) showPlayback(button);
      else button.dataset.stop = 'false';
    }
    if (speaking() && whole) showPlayback(all);
    else all.dataset.stop = 'false';
  };
  const quiet = () => {
    clearTimeout(next);
    at = -1;
    pieces = [];
    showSpeaking();
  };
  const silence = () => {
    const was = speaking();
    quiet();
    if (was) stop();
  };
  /** Nothing on the page may offer what cannot be done: without a voice the read-aloud controls go, and the reason stays. */
  const setSilent = (silent: boolean, note = t.noVoice) => {
    voiceNote.textContent = note;
    voiceNote.hidden = !silent;
    root.toggleAttribute('data-silent', silent);
    all.disabled = silent;
    for (const button of list.querySelectorAll<HTMLButtonElement>('[data-app-read-say]')) button.disabled = silent;
  };
  const cannotSpeak = () => {
    quiet();
    if (voicesState() !== 'laedt') return setSilent(true);
    voiceNote.textContent = pageTexts().t.voiceChecks;
    voiceNote.hidden = false;
  };
  const sayNext = () => {
    at += 1;
    if (at >= pieces.length) return quiet();
    const { text, item } = pieces[at]!;
    if (!speak(text, language)) return cannotSpeak();
    showSpeaking();
    if (whole) item.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const say = (items: HTMLElement[], everything: boolean) => {
    silence();
    voiceNote.hidden = true;
    whole = everything;
    pieces = items.flatMap((item) => speechPieces(item.querySelector('[data-app-read-words]')!.textContent ?? '', languageTag(language)).map((text) => ({ text, item })));
    sayNext();
  };
  document.addEventListener(
    SPEAK_EVENT,
    () => {
      if (!speaking()) return;
      if (speaksCurrent(pieces[at]!.text)) return showSpeaking();
      // Later than the failure report of the same moment, which ends the sequence.
      clearTimeout(next);
      next = window.setTimeout(sayNext, PAUSE_MS);
    },
    { signal },
  );
  document.addEventListener(
    SOUND_ERROR_EVENT,
    () => {
      if (!speaking()) return;
      quiet();
      // Until the text is opened again or its language changes (showVoice): a second tap would fail the same way.
      setSilent(true, pageTexts().t.soundError);
    },
    { signal },
  );
  /** A text in the language of the page may use the chosen voice of the app; any other language needs a voice of the device. */
  const canRead = () => (language === page ? canSpeakFreely() || hasVoice(language) : hasVoice(language));
  let voiceCheck = 0;
  const showVoice = () => {
    clearTimeout(voiceCheck);
    const state = voicesState();
    if (state === 'laedt') voiceCheck = window.setTimeout(showVoice, 1000);
    const silent = state === 'keine' || (state === 'bereit' && !canRead());
    setSilent(silent);
  };

  /* Views. */
  const show = (to: View, focus = true) => {
    if (to !== 'text') silence();
    view = to;
    root.dataset.view = to;
    for (const [name, element] of Object.entries(views)) element.hidden = name !== to;
    languageRow.hidden = to === 'busy' || to === 'edit';
    if (!focus) return;
    if (to === 'text') list.focus({ preventScroll: true });
    if (to === 'edit') field.focus();
    if (to === 'start') (back ?? views.start).focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  };
  const report = (message: string, retry: boolean) => {
    problemText.textContent = message;
    again.hidden = !retry;
    problem.hidden = false;
    show('start');
  };
  const dropPicture = () => {
    if (pictureAddress) URL.revokeObjectURL(pictureAddress);
    picture = null;
    pictureAddress = '';
    preview.removeAttribute('src');
    originalImage.removeAttribute('src');
  };
  const dropAll = () => {
    attempt += 1;
    recognition?.abort();
    recognition = null;
    paragraphs = [];
    list.replaceChildren();
    field.value = '';
    dropPicture();
  };
  const showText = (text: ReadText, fromPicture: boolean) => {
    paragraphs = text.paragraphs;
    untouched = fromPicture;
    list.replaceChildren(
      ...paragraphs.map((paragraph) => {
        const item = (template.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLElement;
        item.querySelector('[data-app-read-words]')!.textContent = paragraph;
        return item;
      }),
    );
    // Measured: the engine's own confidence does not tell a wrong word or number from a right one, so every text from a picture says so.
    unsureNote.hidden = !fromPicture;
    cutNote.hidden = !text.cut;
    originalButton.hidden = !picture;
    if (explainNote) explainNote.hidden = true;
    showVoice();
    show('text');
    announce(t.found);
  };

  /* Recognition. */
  const recognise = async () => {
    if (!picture) return;
    const mine = ++attempt;
    recognition?.abort();
    const control = (recognition = new AbortController());
    problem.hidden = true;
    status.textContent = t.recognising;
    progress.hidden = true;
    show('busy');
    try {
      const { recogniseText, ModelOffline } = await import('./read-ocr');
      try {
        const lines = await recogniseText(picture, language, {
          signal: control.signal,
          loading: (share) => {
            if (mine !== attempt) return;
            status.textContent = t.loadingOnce;
            progress.hidden = false;
            progress.value = share;
          },
          working: () => {
            if (mine !== attempt) return;
            status.textContent = t.recognising;
            progress.hidden = true;
          },
        });
        if (mine !== attempt) return;
        const text = textOfLines(lines);
        if (text.paragraphs.length === 0) return report(t.noText, false);
        showText(text, true);
      } catch (error) {
        if (mine !== attempt || control.signal.aborted) return;
        report(error instanceof ModelOffline ? t.offlineFirst : t.failed, true);
      }
    } catch {
      if (mine === attempt) report(navigator.onLine === false ? t.offlineFirst : t.failed, true);
    }
  };
  const take = async (file: File | undefined) => {
    if (!file) return;
    problem.hidden = true;
    if (!file.type.startsWith('image/') || file.type === 'image/svg+xml' || file.size > FILE_MAX_BYTES) return report(pageTexts().t.photoBroken, false);
    const mine = ++attempt;
    dropPicture();
    status.textContent = t.photoLoads;
    progress.hidden = true;
    show('busy');
    let small: Blob;
    try {
      small = await shrink(file, READ_EDGE);
    } catch {
      if (mine === attempt) report(pageTexts().t.photoBroken, false);
      return;
    }
    if (mine !== attempt || signal.aborted) return;
    picture = small;
    pictureAddress = URL.createObjectURL(small);
    preview.src = pictureAddress;
    originalImage.src = pictureAddress;
    void recognise();
  };

  /* Ways back: one step at a time, the visible link and the back gesture alike. */
  const stepBack = (): (() => void) | null => {
    if (originalView.open) return () => originalView.close();
    if (view === 'busy') return () => (attempt++, recognition?.abort(), show('start'));
    if (view === 'edit') return () => (paragraphs.length > 0 ? show('text') : show('start'));
    if (view === 'text') return () => (dropAll(), show('start'));
    return null;
  };
  const guard = historyGuard(signal, stepBack);
  const goBack = () => {
    const step = stepBack();
    if (!step) return false;
    if (guard.steps()) history.back();
    else step();
    return true;
  };
  back?.addEventListener(
    'click',
    (e) => {
      if (!stepBack()) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      goBack();
    },
    { capture: true, signal },
  );

  /* Start. */
  cameraRow.hidden = !matchMedia('(pointer: coarse)').matches;
  const pick = (input: HTMLInputElement) => {
    guard.arm();
    input.value = '';
    input.click();
  };
  one('camera').addEventListener('click', () => pick(cameraInput), { signal });
  one('choose').addEventListener('click', () => pick(fileInput), { signal });
  for (const input of [cameraInput, fileInput]) input.addEventListener('change', () => void take(input.files?.[0]), { signal });
  again.addEventListener('click', () => (guard.arm(), void recognise()), { signal });
  one('cancel').addEventListener('click', () => goBack(), { signal });
  one('paste').addEventListener(
    'click',
    () => {
      guard.arm();
      problem.hidden = true;
      dropAll();
      editNote.hidden = true;
      show('edit');
    },
    { signal },
  );

  /* Text. */
  list.addEventListener(
    'click',
    (e) => {
      const button = (e.target as Element).closest<HTMLElement>('[data-app-read-say]');
      const item = button?.closest<HTMLElement>('.app-read-paragraph');
      if (!button || !item || root.hasAttribute('data-silent')) return;
      // The paragraph being read shows “stop”, also while everything is read: a tap on it ends the reading.
      if (speaking() && pieces[at]!.item === item) {
        if (stopMeant(e)) silence();
        return;
      }
      say([item], false);
    },
    { signal },
  );
  all.addEventListener(
    'click',
    (e) => {
      if (speaking() && whole) {
        if (stopMeant(e)) silence();
        return;
      }
      say([...list.children] as HTMLElement[], true);
    },
    { signal },
  );
  one('change').addEventListener(
    'click',
    () => {
      guard.arm();
      field.value = textOfParagraphs(paragraphs);
      editNote.hidden = true;
      show('edit');
    },
    { signal },
  );
  originalButton.addEventListener(
    'click',
    () => {
      guard.arm();
      silence();
      originalView.showModal();
    },
    { signal },
  );
  one('original-close', appRoot).addEventListener('click', () => goBack(), { signal });
  originalView.addEventListener('cancel', (e) => (e.preventDefault(), goBack()), { signal });

  /* Typing, pasting, correcting. */
  clipboardButton.hidden = typeof navigator.clipboard?.readText !== 'function';
  clipboardButton.addEventListener(
    'click',
    async () => {
      editNote.hidden = true;
      try {
        const pasted = await navigator.clipboard.readText();
        if (!pasted.trim()) throw new Error('empty');
        field.setRangeText(pasted, field.selectionStart, field.selectionEnd, 'end');
        field.focus();
      } catch {
        editNote.textContent = t.pasteFailed;
        editNote.hidden = false;
      }
    },
    { signal },
  );
  one('done').addEventListener(
    'click',
    () => {
      const text = textOfInput(field.value);
      if (text.paragraphs.length === 0) {
        editNote.textContent = t.empty;
        editNote.hidden = false;
        field.focus();
        return;
      }
      const same = untouched && textOfParagraphs(text.paragraphs) === textOfParagraphs(paragraphs);
      showText({ ...text, unsure: same && !unsureNote.hidden }, same);
    },
    { signal },
  );

  /* The language of the text decides what is recognised and which voice reads. */
  languageChoice.addEventListener(
    'change',
    () => {
      language = languageChoice.value as Language;
      try {
        sessionStorage.setItem(LANGUAGE_KEY, language);
      } catch {
        /* see above */
      }
      applyLanguage();
      silence();
      if (view === 'text' && untouched && picture) void recognise();
      else if (view === 'text') showVoice();
    },
    { signal },
  );

  /* “Einfacher erklären”, the way 'clipboard': the tap copies the request and opens the service empty. Nothing is sent before the person pastes it there. */
  explain?.addEventListener(
    'click',
    (e) => {
      const tell = (message: string) => {
        if (!explainNote) return;
        explainNote.textContent = message;
        explainNote.hidden = false;
      };
      silence();
      if (navigator.onLine === false) {
        e.preventDefault();
        return tell(t.explainOffline);
      }
      // Started inside the tap, which the clipboard requires; the link itself opens the service, so no pop-up blocker interferes.
      void copyText(t.prompts[language].replace('{text}', () => textOfParagraphs(paragraphs))).then((copied) => tell(copied ? t.explainCopied : t.explainNotCopied));
    },
    { signal },
  );

  window.addEventListener('pagehide', silence, { signal });
  signal.addEventListener('abort', () => {
    clearTimeout(voiceCheck);
    silence();
    dropAll();
  });
}

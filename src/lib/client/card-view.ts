import { announce } from './announcement';
import { trackUmami } from '../umami-track';
import { CARD_ANSWERS } from '../card-answers';
import type { CardContent } from '../card';
import { cardAnswers } from './card-answers';
import { cardInLanguage, cardLanguage, cardLanguageChoice, onOtherChange } from './card';
import { haptics } from './haptics';
import { canShareText, copyText, partsText } from './share';
import { SPEAK_EVENT, SOUND_ERROR_EVENT, hasVoice, showPlayback, soundRunning, speak, speaksCurrent, stop, stopMeant, storeRecordings, voicesState } from './speak';
import { pageTexts } from './texts';

/** The page that shows the card: language of the card, reading aloud, recommending the tool. */
export function cardView(root: HTMLElement, signal: AbortSignal): { voiceChanged: () => void } | null {
  const view = root.querySelector<HTMLElement>('[data-app-card-view]');
  const box = view?.querySelector<HTMLElement>('[data-app-card-preview]');
  const button = view?.querySelector<HTMLButtonElement>('[data-app-card-read]');
  const hint = view?.querySelector<HTMLElement>('[data-app-card-no-voice]');
  const { language: page, t, karte } = pageTexts();
  if (!view || !box || !button || !hint || !karte) return null;
  const noVoiceText = hint.textContent ?? '';
  let content: Pick<CardContent, 'spoken' | 'parts'> = { spoken: '', parts: [] };
  /** Tapped before the voice search ended: spoken as soon as a voice is there. */
  let waiting = false;

  const showHint = (text: string) => {
    if (text && (hint.hidden || hint.textContent !== text)) announce(text);
    hint.hidden = !text;
    if (text) hint.textContent = text;
  };
  const foreign = () => (cardLanguage() === page ? undefined : cardLanguage());
  const showVoice = () => {
    const state = voicesState();
    const other = foreign();
    const none = state === 'keine';
    const missing = !none && state !== 'laedt' && other !== undefined && !hasVoice(other);
    button.hidden = none || missing;
    showHint(none ? noVoiceText : missing ? noVoiceText : '');
  };
  const answers = CARD_ANSWERS ? cardAnswers(root, (text, language) => void (speak(text, language) || showHint(t.voiceMissingSentence)), announce, signal) : null;
  const show = () => {
    content = cardInLanguage(box, cardLanguage());
    answers?.show(cardLanguage());
  };
  const read = () => {
    const speaks = speak(content.spoken, foreign(), content.parts);
    waiting = !speaks && voicesState() === 'laedt';
    if (!speaks && !waiting) showHint(voicesState() === 'keine' ? noVoiceText : t.voiceMissingSentence);
  };

  cardLanguageChoice(root, signal, () => {
    stop();
    waiting = false;
    show();
    showVoice();
    // While there is a connection: the card is often held out where there is none.
    if (foreign()) storeRecordings(foreign());
    const notice = box.querySelector<HTMLElement>('[data-app-freetext-hint]');
    if (notice && !notice.hidden) announce(notice.textContent ?? '');
  });

  button.addEventListener(
    'click',
    (e) => {
      if (soundRunning()) {
        if (!stopMeant(e)) return;
        haptics('mittel');
        stop();
        trackUmami('sprechhilfe-stopp', { quelle: 'gross' });
      } else if (!speaksCurrent()) {
        haptics('leicht');
        showHint('');
        read();
      }
    },
    { signal },
  );
  document.addEventListener(
    SPEAK_EVENT,
    () => {
      showPlayback(button);
      button.setAttribute('aria-disabled', String(speaksCurrent() && !soundRunning()));
    },
    { signal },
  );
  document.addEventListener(SOUND_ERROR_EVENT, () => showHint(t.soundError), { signal });

  const recommend = view.querySelector<HTMLButtonElement>('[data-app-recommend]');
  const status = view.querySelector<HTMLElement>('[data-app-recommend-status]');
  recommend?.addEventListener(
    'click',
    async () => {
      const text = recommend.dataset.appRecommend!;
      if (status) status.textContent = '';
      if (canShareText() && (await partsText(text)) !== 'fehler') return;
      if ((await copyText(text)) && status) status.textContent = status.dataset.copied ?? '';
    },
    { signal },
  );

  // On small phones and with large text three buttons would leave no room for the card.
  const actions = view.querySelector<HTMLElement>('[data-app-card-actions]')!;
  if (typeof ResizeObserver === 'function') {
    const parts = [...actions.children] as HTMLElement[];
    const place = new ResizeObserver(() => actions.toggleAttribute('data-low', parts.reduce((sum, part) => sum + part.offsetHeight, 32) > innerHeight * 0.27));
    [document.documentElement, ...parts].forEach((part) => place.observe(part));
    signal.addEventListener('abort', () => place.disconnect());
  }

  onOtherChange(show, signal);
  show();
  return {
    voiceChanged: () => {
      showVoice();
      if (waiting && voicesState() !== 'laedt') read();
    },
  };
}

import type { Language } from '../bases';

type Answers = Partial<Record<Language, { word: string; text: string }[]>>;

/**
 * Prototype: speaks and marks one answer while the card stays. Nothing is stored, counted or preselected, and a mark says
 * only which button was tapped, never that something was understood or agreed to.
 */
export function cardAnswers(root: HTMLElement, say: (text: string, language: Language) => void, announce: (text: string) => void, signal: AbortSignal) {
  const box = root.querySelector<HTMLElement>('[data-app-card-answers]');
  if (!box) return null;
  const all = JSON.parse(box.querySelector('script')?.textContent ?? '{}') as Answers;
  const buttons = [...box.querySelectorAll<HTMLButtonElement>('button')];
  let current: Language | undefined;
  const clear = () => buttons.forEach((b) => b.setAttribute('aria-pressed', 'false'));
  buttons.forEach((button, i) =>
    button.addEventListener(
      'click',
      () => {
        const answer = current && all[current]?.[i];
        if (!answer || !current) return;
        clear();
        button.setAttribute('aria-pressed', 'true');
        say(answer.text, current);
        announce(answer.word);
      },
      { signal },
    ),
  );
  return {
    show(language: Language | null) {
      clear();
      const texts = language && all[language];
      box.hidden = !texts;
      if (!texts || !language) return;
      current = language;
      box.lang = language;
      buttons.forEach((b, i) => (b.querySelector('span')!.textContent = texts[i].word));
    },
  };
}

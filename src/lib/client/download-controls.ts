import { fill } from './texts';
import { activeVoice, isOnDevice, checkLoaded } from './speak';
import { directory } from './audio';
import { cleanOrphans, remove, loadVoice } from './download';
import type { Gender } from '../voice';

interface Texts {
  fest: string;
  offen: string;
  knopf: Record<Gender, string>;
  running: string;
  abbrechen: string;
  fertig: string;
  remove: string;
  fehler: string;
}

/** One sentence and one button below the voice choice; returns the function that redraws both. */
export function voiceLoad(block: HTMLElement, signal: AbortSignal): () => void {
  const field = block.querySelector<HTMLElement>('[data-app-load]');
  const sentence = field?.querySelector<HTMLElement>('[data-app-load-text]');
  const bar = field?.querySelector<HTMLProgressElement>('[data-app-load-progress]');
  const button = field?.querySelector<HTMLButtonElement>('[data-app-load-button]');
  if (!field || !sentence || !button) return () => undefined;
  const t = JSON.parse(field.dataset.texts ?? '{}') as Texts;
  let running: { art: Gender; percent: number; abort: AbortController } | null = null;
  let failed: Gender | null = null;

  const chosen = (): Gender | null => (['w', 'm'] as const).find((a) => activeVoice() === `sprechhilfe:${a}`) ?? null;

  const set = (text: string, caption: string | null, quiet = false, percent: number | null = null) => {
    if (sentence.textContent !== text) sentence.textContent = text;
    if (bar) {
      bar.hidden = percent === null;
      if (percent !== null) bar.value = percent;
    }
    button.hidden = caption === null;
    button.textContent = caption ?? '';
    button.toggleAttribute('data-quiet', quiet);
  };

  const show = () => {
    const kind = chosen();
    field.hidden = !kind && !running;
    const mb = kind ? directory()?.laden[kind] : undefined;
    if (running) set(fill(t.running, { percent: String(running.percent) }), t.abbrechen, false, running.percent);
    else if (!kind) set('', null);
    else if (mb === undefined) set(t.fest, null);
    else if (failed === kind) set(t.fehler, fill(t.knopf[kind], { mb: String(mb) }));
    else if (isOnDevice(kind)) set(t.fertig, t.remove, true);
    else set(t.offen, fill(t.knopf[kind], { mb: String(mb) }));
  };

  const load = async (kind: Gender) => {
    const language = directory()?.sprache;
    if (!language) return;
    const abort = new AbortController();
    running = { art: kind, percent: 0, abort };
    show();
    try {
      await loadVoice(language, kind, (percent) => {
        if (running) running.percent = percent;
        show();
      }, abort.signal);
    } catch {
      if (!abort.signal.aborted) failed = kind;
    }
    running = null;
    await checkLoaded();
    show();
  };

  button.addEventListener(
    'click',
    () => {
      if (running) {
        running.abort.abort();
        return;
      }
      const kind = chosen();
      const language = directory()?.sprache;
      if (!kind || !language) return;
      if (isOnDevice(kind)) {
        button.disabled = true;
        void remove(language, kind)
          .then(checkLoaded)
          .finally(() => {
            button.disabled = false;
            show();
          });
      } else {
        failed = null;
        void load(kind);
      }
    },
    { signal },
  );
  signal.addEventListener('abort', () => running?.abort.abort());
  const startLanguage = directory()?.sprache;
  void (startLanguage ? cleanOrphans(startLanguage) : Promise.resolve())
    .catch(() => {})
    .then(checkLoaded)
    .then(show);
  return () => {
    failed = null;
    show();
  };
}

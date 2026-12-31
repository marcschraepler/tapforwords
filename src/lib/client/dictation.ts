import { NATIVE } from '../native';
import { dictationLocales, failureCode, insertion, type DictationAdapter, type DictationError, type DictationEvent } from '../dictation';
import type { DictationTexts } from '../dictation-texts';
import { announce } from './announcement';
import { takeMicrophone } from './audio-session';
import { webDictation } from './dictation-web';
import './dictation-native';
import { haptics } from './haptics';
import { SPEAK_EVENT, speaksCurrent, stop as silence } from './speak';
import { pageTexts } from './texts';

type Field = HTMLInputElement | HTMLTextAreaElement;
type State = 'idle' | 'loading' | 'requesting' | 'listening' | 'stopping' | 'error';

interface Session {
  id: string;
  control: HTMLElement;
  field: Field;
  /** The field as it was when the person began; a change means that they went on by hand. */
  value: string;
  start: number;
  end: number;
  state: State;
  begunAt: number;
  text: string;
  final: boolean;
  timer?: ReturnType<typeof setTimeout>;
  giveBack?: () => void;
}

/** As for recordings: the second tap of a trembling hand must not end what the first one started. */
const LOCK_MS = 800;
/** A question about the microphone is only mentioned if there seems to be one. */
const ASKS_AFTER_MS = 800;
/** How long the last words may take after “Stop”; then what is on screen counts. */
const STOP_PATIENCE_MS = 3000;
const LONGEST_MS = 60_000;

let count = 0;

/** Visible, writable and not covered by a dialog. */
function usable(field: Field): boolean {
  if (!field.isConnected || field.disabled || field.readOnly || field.closest('[hidden]')) return false;
  const top = [...document.querySelectorAll('dialog[open]')].at(-1);
  return field.closest('dialog') ? top === field.closest('dialog') : !top;
}

/** What turned out to be missing only after a tap is explained once and not offered again until the app is restarted. */
const missingKey = (locale: string) => `sh-diktat-fehlt-${locale}`;
const isMissing = (locale: string): boolean => {
  try {
    return sessionStorage.getItem(missingKey(locale)) !== null;
  } catch {
    return false;
  }
};
const rememberMissing = (locale: string): void => {
  try {
    sessionStorage.setItem(missingKey(locale), '1');
  } catch {
    /* then it is offered again on the next page */
  }
};

/**
 * Dictation beside the fields that carry a `DictationControl`: a tap starts, a tap stops, and the words land in the field as if
 * they had been typed. Nothing is sent, saved, spoken or opened by it. Without recognition on the device the control stays
 * hidden and the page looks as if there were none.
 */
export function dictation(root: HTMLElement, signal: AbortSignal, adapter: DictationAdapter | undefined = NATIVE ? window.tfwDictation : webDictation()): void {
  const controls = [...root.querySelectorAll<HTMLElement>('[data-dictation]')];
  if (!controls.length || !adapter) return;
  const { language } = pageTexts();
  const t = JSON.parse(controls[0]!.dataset.dictationTexts ?? '{}') as DictationTexts;
  const part = <T extends HTMLElement = HTMLElement>(control: HTMLElement, name: string) => control.querySelector<T>(`[data-dictation-${name}]`)!;
  const fieldOf = (control: HTMLElement) => control.closest('[data-dictation-field]')!.querySelector<Field>('textarea, input')!;
  let locale = '';
  let installable = false;
  let loading: Promise<boolean> | null = null;
  let active: Session | null = null;
  const composing = new WeakSet<Field>();
  const visited = new WeakSet<Field>();

  const draw = (control: HTMLElement, state: State, message = '', words = '') => {
    const runs = state === 'requesting' || state === 'listening' || state === 'stopping';
    control.dataset.state = state;
    part(control, 'text').textContent = runs ? t.stop : t.dictate;
    part(control, 'toggle').setAttribute('aria-disabled', String(state === 'stopping' || state === 'loading'));
    part(control, 'cancel').hidden = !runs;
    part(control, 'status').hidden = !message;
    part(control, 'message').textContent = message;
    const partial = part(control, 'partial');
    partial.textContent = words;
    partial.hidden = !runs;
    partial.scrollTop = partial.scrollHeight;
  };
  const say = (session: Session, message: string) => {
    draw(session.control, session.state, message, session.text);
    announce(message);
  };

  /** Ends the session before anything else happens, so that nothing late can reach the field any more. */
  const close = (session: Session): void => {
    active = null;
    clearTimeout(session.timer);
    session.giveBack?.();
    watcher.disconnect();
  };
  const fail = (session: Session, code: DictationError) => {
    close(session);
    draw(session.control, 'error', t[code]);
    announce(t[code]);
    haptics('warnung');
    if (code !== 'language') return;
    // Without the language another tap would only fail again: the explanation stays, the button goes.
    rememberMissing(locale);
    const { control } = session;
    if (control.contains(document.activeElement)) part(control, 'status').focus();
    part(control, 'buttons').hidden = true;
  };
  const cancel = async (session: Session | null = active): Promise<void> => {
    if (!session || session !== active) return;
    close(session);
    draw(session.control, 'idle');
    await adapter.cancel(session.id).catch(() => undefined);
  };

  const commit = (session: Session) => {
    const { control, field, value, start, end, text } = session;
    if (!text.trim()) return fail(session, 'nothing');
    if (!usable(field) || field.value !== value || composing.has(field)) return void cancel(session);
    close(session);
    const max = field.maxLength >= 0 ? field.maxLength : Infinity;
    const added = insertion(value, start, end, text, language, max);
    const message = !added.text ? t.full : added.cut ? t.cut : '';
    draw(control, 'idle');
    if (added.text) {
      const atEnd = end === value.length;
      field.setRangeText(added.text, start, end, 'end');
      if (atEnd) field.scrollTop = field.scrollHeight;
      field.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: added.text }));
    }
    // Only now: the input event above clears an earlier message.
    if (message) draw(control, 'error', message);
    announce(message || t.inserted);
    haptics(message ? 'warnung' : 'erfolg');
  };

  const stop = (session: Session) => {
    if (session.state !== 'listening') return;
    session.state = 'stopping';
    clearTimeout(session.timer);
    draw(session.control, 'stopping', t.moment, session.text);
    session.timer = setTimeout(() => {
      if (session !== active) return;
      commit(session);
      void adapter.cancel(session.id).catch(() => undefined);
    }, STOP_PATIENCE_MS);
    adapter.stop(session.id).catch(() => session === active && commit(session));
  };

  const receive = (session: Session, e: DictationEvent) => {
    if (session !== active || e.sessionId !== session.id) return;
    if (e.kind === 'error') {
      // Some services report “nothing recognised” although words had already arrived.
      if (session.final || (e.code === 'nothing' && session.text)) return commit(session);
      return fail(session, e.code);
    }
    if (e.kind === 'ended') return commit(session);
    if (session.state === 'requesting') {
      session.state = 'listening';
      clearTimeout(session.timer);
      session.timer = setTimeout(() => stop(session), LONGEST_MS);
      say(session, t.speak);
    }
    if (!('text' in e)) return;
    session.text = e.text;
    session.final = e.kind === 'final';
    // Not announced: a screen reader would talk into the microphone with every word.
    draw(session.control, session.state, session.state === 'stopping' ? t.moment : t.speak, e.text);
  };

  /** No session: the person can go on typing meanwhile. Listening waits for another tap, so the microphone never opens unexpectedly. */
  const load = async (control: HTMLElement) => {
    if (control.dataset.state === 'loading') return;
    haptics('leicht');
    draw(control, 'loading', t.loading);
    announce(t.loading);
    loading ??= adapter.install!(locale).catch(() => false);
    const loaded = await loading;
    loading = null;
    if (loaded) installable = false;
    if (signal.aborted) return;
    const message = loaded ? t.ready : t.notLoaded;
    draw(control, loaded ? 'idle' : 'error', message);
    announce(message);
    haptics(loaded ? 'erfolg' : 'warnung');
  };

  const begin = async (control: HTMLElement) => {
    const field = fieldOf(control);
    // An unfinished word of the keyboard (Chinese, for example) is taken over by leaving the field.
    if (composing.has(field)) field.blur();
    if (composing.has(field) || !usable(field)) return;
    void cancel();
    if (installable) return load(control);
    controls.forEach((c) => c !== control && ['error', 'idle'].includes(c.dataset.state!) && !part(c, 'buttons').hidden && draw(c, 'idle'));
    silence();
    const { value } = field;
    const known = visited.has(field);
    const session: Session = {
      id: `d${++count}-${Date.now().toString(36)}`,
      control,
      field,
      value,
      start: known ? (field.selectionStart ?? value.length) : value.length,
      end: known ? (field.selectionEnd ?? value.length) : value.length,
      state: 'requesting',
      begunAt: performance.now(),
      text: '',
      final: false,
    };
    active = session;
    if (field.maxLength >= 0 && !insertion(value, session.start, session.end, 'a', language, field.maxLength).text) {
      close(session);
      draw(control, 'error', t.full);
      return announce(t.full);
    }
    haptics('leicht');
    draw(control, 'requesting', t.moment);
    session.timer = setTimeout(() => say(session, t.allow), ASKS_AFTER_MS);
    watcher.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'open', 'disabled', 'readonly'] });
    const giveBack = await takeMicrophone(() => cancel(session));
    if (session !== active) return giveBack();
    session.giveBack = giveBack;
    try {
      await adapter.start({ sessionId: session.id, locale }, (e) => receive(session, e));
    } catch (error) {
      if (session === active) fail(session, failureCode(error));
    }
  };

  /** Whatever else the person does with the field or the page counts more than what is being recognised. */
  const check = () => {
    if (active && (!usable(active.field) || active.field.value !== active.value)) void cancel();
  };
  const watcher = new MutationObserver(check);

  for (const control of controls) {
    const field = fieldOf(control);
    const label = field.labels?.[0];
    if (label) {
      // Two of these buttons can stand in one sheet: the label says which field is meant.
      label.id ||= `${field.id}-label`;
      part(control, 'toggle').setAttribute('aria-describedby', label.id);
    }
    field.addEventListener('focus', () => visited.add(field), { signal });
    field.addEventListener('compositionstart', () => (composing.add(field), active?.field === field && void cancel()), { signal });
    field.addEventListener('compositionend', () => void composing.delete(field), { signal });
    field.addEventListener(
      'input',
      () => {
        if (active?.field === field) void cancel();
        else if (['error', 'idle'].includes(control.dataset.state!) && !part(control, 'buttons').hidden) draw(control, 'idle');
      },
      { signal },
    );
    part(control, 'toggle').addEventListener(
      'click',
      (e) => {
        if (active?.control !== control) return void begin(control);
        // Keyboard, switch control and screen readers (`detail` 0) stop at any time.
        if (e.detail !== 0 && performance.now() - active.begunAt < LOCK_MS) return;
        if (active.state === 'requesting') void cancel();
        else stop(active);
      },
      { signal },
    );
    part(control, 'cancel').addEventListener(
      'click',
      () => {
        void cancel();
        part(control, 'toggle').focus();
      },
      { signal },
    );
  }

  // The large keys and “Clear” change the field without an input event.
  root.addEventListener('click', check, { signal });
  document.addEventListener('focusin', (e) => active && e.target instanceof Element && e.target !== active.field && e.target.matches('input, textarea') && void cancel(), { signal });
  document.addEventListener(SPEAK_EVENT, () => speaksCurrent() && void cancel(), { signal });
  for (const name of ['pagehide', 'hashchange', 'popstate']) window.addEventListener(name, () => void cancel(), { signal });
  signal.addEventListener('abort', () => void cancel());

  const show = (offered: string) => {
    locale = offered;
    for (const control of controls) {
      control.hidden = false;
      control.closest('[data-dictation-field]')!.toggleAttribute('data-ready', true);
    }
  };
  const offer = async () => {
    let toInstall = '';
    for (const candidate of dictationLocales(language, navigator.languages)) {
      const state = isMissing(candidate) ? 'missing-language' : await adapter.availability(candidate).catch(() => 'unavailable' as const);
      if (signal.aborted) return;
      // Refused earlier: the button stays, because a tap explains where the microphone can be allowed again.
      if (state === 'installable') toInstall ||= candidate;
      if (state !== 'available' && state !== 'permission-denied') continue;
      return show(candidate);
    }
    if (!toInstall) return;
    installable = true;
    show(toInstall);
  };
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.visibilityState === 'hidden') void cancel();
      // Back from the settings of the device, where the language may have been added.
      else if (!locale) void offer();
    },
    { signal },
  );
  void offer();
}

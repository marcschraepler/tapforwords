/** What settings and “About the app” show of the update state (`update.ts`). */
import { announce } from './announcement';
import { sheets } from './card';
import { hasUnsavedDraft } from './drawing-draft';
import { copyText } from './share';
import { checkForUpdate, environment, finishUpdate, knownLatest, onUpdateState, performUpdate, postpone, runningRelease, updateState, verifyRestart, workerInfo, type UpdateState } from './update';

/** Looks on opening, on returning after a while and when the network is back; `update.ts` skips what is still fresh. */
function lookNowAndThen(signal: AbortSignal): void {
  void checkForUpdate();
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void checkForUpdate(), { signal });
  window.addEventListener('online', () => void checkForUpdate(), { signal });
}

/** Title and message as one text; Chinese has its own full stop and no space. */
function sentences(title: string, text = ''): string {
  if (!title || !text) return title || text;
  const chinese = document.documentElement.lang.startsWith('zh');
  return title + (/…$/.test(title) ? '' : chinese ? '。' : '.') + (chinese ? '' : ' ') + text;
}

export function updateNote(note: HTMLElement, signal: AbortSignal): void {
  onUpdateState((s) => (note.hidden = !('latest' in s)), signal);
  lookNowAndThen(signal);
}

export function updateArea(root: HTMLElement, signal: AbortSignal): void {
  const part = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-app-update-${name}]`)!;
  const t = JSON.parse(root.dataset.texts!) as Record<'version' | 'upToDate' | 'available' | 'checking' | 'running' | 'ready' | 'completed' | 'offline' | 'checkFailed' | 'failed' | 'failedOffline' | 'wait' | 'readyText' | 'drawing' | 'copied' | 'copyError' | 'production' | 'preview' | 'local' | 'active' | 'inactive' | 'online' | 'noConnection' | 'unknown', string>;
  const base = root.dataset.base!;
  const own = runningRelease();
  const title = part('title');
  const buttons = { check: part<HTMLButtonElement>('check'), now: part<HTMLButtonElement>('now'), restart: part<HTMLButtonElement>('restart'), later: part<HTMLButtonElement>('later') };

  const view = (s: UpdateState): { title: string; text?: string; offers: (keyof typeof buttons)[] } => {
    switch (s.kind) {
      case 'checking': return { title: t.checking, offers: ['check'] };
      case 'up-to-date': return { title: t.upToDate, text: s.completed ? t.completed : '', offers: ['check'] };
      case 'available': return { title: t.available, offers: ['now'] };
      case 'updating': return { title: t.running, text: t.wait, offers: [] };
      case 'ready': return { title: t.ready, text: `${t.drawing} ${t.readyText}`, offers: ['restart', 'later'] };
      case 'update-failed': return { title: t.available, text: navigator.onLine ? t.failed : t.failedOffline, offers: ['now'] };
      case 'offline': return { title: t.version, text: t.offline, offers: ['check'] };
      case 'check-failed': return { title: t.version, text: t.checkFailed, offers: ['check'] };
      default: return { title: t.version, offers: ['check'] };
    }
  };

  const mayCheck = (s: UpdateState) => s.kind !== 'checking' && view(s).offers.includes('check');

  /** Someone pressed a button and waits for the answer; what is found in the background stays silent. */
  let asked = false;
  let shown: UpdateState['kind'] | null = null;
  const show = (s: UpdateState) => {
    const v = view(s);
    const focused = Object.values(buttons).find((b) => b === document.activeElement);
    root.dataset.state = s.kind;
    title.textContent = v.title;
    part('text').textContent = v.text ?? '';
    part('details-state').textContent = sentences(v.title === t.version ? '' : v.title, v.text);
    // Two equal numbers side by side would only confuse: a preview changes without a new version.
    const other = 'latest' in s && s.latest.version !== own.version ? s.latest.version : '';
    part('versions').hidden = !other;
    part('newer').textContent = other;
    part('version').hidden = v.title === t.version || Boolean(other);
    part('kept').hidden = !['available', 'updating', 'update-failed'].includes(s.kind);
    part('progress').hidden = s.kind !== 'updating';
    for (const [name, button] of Object.entries(buttons)) button.hidden = !v.offers.includes(name as keyof typeof buttons);
    for (const button of [buttons.check, part('details-check')]) button.setAttribute('aria-disabled', String(!mayCheck(s)));
    if (focused?.hidden) title.focus();
    else if (asked && shown !== s.kind) announce(sentences(v.title, v.text));
    if (s.kind !== 'checking' && s.kind !== 'updating') asked = false;
    shown = s.kind;
    fillDetails();
  };

  const value = (name: string) => part(`value-${name}`);
  let worker: Awaited<ReturnType<typeof workerInfo>> | null = null;
  const facts = () => {
    const latest = knownLatest();
    const place = environment(location.hostname);
    return { latest, place, online: navigator.onLine };
  };
  function fillDetails(): void {
    const { latest, place, online } = facts();
    value('version').textContent = own.version || t.unknown;
    value('build').textContent = own.build || t.unknown;
    value('latest-version').textContent = latest?.version ?? t.unknown;
    value('latest-build').textContent = latest?.build ?? t.unknown;
    value('environment').textContent = t[place];
    value('worker').textContent = !worker ? t.unknown : worker.active ? t.active + (worker.build && ` (${worker.build})`) : t.inactive;
    value('connection').textContent = online ? t.online : t.noConnection;
  }
  /** For support, therefore in English everywhere; only technical facts, nothing a person has entered. */
  const report = () => {
    const { latest, place, online } = facts();
    return [
      'Tap for Words',
      `Running version: ${own.version || 'unknown'}`,
      `Running build: ${own.build || 'unknown'}`,
      `Latest version: ${latest?.version ?? 'unknown'}`,
      `Latest build: ${latest?.build ?? 'unknown'}`,
      `Environment: ${place}`,
      `Service worker: ${!worker ? 'unknown' : worker.active ? `active${worker.build && ` (${worker.build})`}` : 'not active'}`,
      `Language: ${document.documentElement.lang}`,
      `Connection: ${online ? 'online' : 'offline'}`,
    ].join('\n');
  };

  const check = () => {
    if (updateState().kind === 'checking') asked = true;
    if (!mayCheck(updateState())) return;
    asked = true;
    void checkForUpdate({ manual: true });
  };
  buttons.check.addEventListener('click', check, { signal });
  buttons.now.addEventListener('click', () => {
    // Safari does not focus a tapped button; without focus nothing would lead to the title once it is gone.
    buttons.now.focus();
    asked = true;
    void performUpdate(base, signal, () => !hasUnsavedDraft());
  }, { signal });
  buttons.restart.addEventListener('click', () => finishUpdate(), { signal });
  buttons.later.addEventListener('click', () => {
    buttons.later.focus();
    postpone();
  }, { signal });

  // From the tap on, not only once the next page is there: a reload in between would swallow the tap.
  document.addEventListener('astro:before-preparation', () => {
    asked = false;
    if (['updating', 'ready'].includes(updateState().kind)) postpone();
  }, { signal });

  const status = part('copy-status');
  const copyButton = part('copy');
  copyButton.addEventListener('click', async () => {
    const done = await copyText(report());
    status.textContent = '';
    requestAnimationFrame(() => (status.textContent = done ? t.copied : t.copyError));
  }, { signal });
  part('details-check').addEventListener('click', check, { signal });
  sheets(root, signal, () => {
    status.textContent = '';
    void workerInfo(base).then((info) => {
      worker = info;
      if (!signal.aborted) fillDetails();
    });
    return true;
  });
  for (const kind of ['online', 'offline']) window.addEventListener(kind, fillDetails, { signal });

  const restarted = verifyRestart();
  onUpdateState(show, signal);
  // The page was just reloaded: the result is where the person was looking before.
  if (restarted) {
    title.focus();
    asked = updateState().kind === 'checking';
  }
  lookNowAndThen(signal);
}

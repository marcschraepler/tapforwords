import { perPage, checkSize, type TileSize } from '../tile-size';
import { haptics } from './haptics';
import { announce, clearAnnouncement } from './announcement';
import { fill } from './texts';
import { keepInView, swapping } from './drag';
import type { HistoryGuard } from './history-guard';
import type { SuggestionDraft } from '../suggestions';

export const ARRANGE = '#kacheln-anordnen';
const TILE = '.app-arrange-tile';

interface Visible {
  uid: string;
  wort: string;
  li: HTMLElement;
}

type Step = { paar: [string, string] } | { groesse: TileSize } | { vorschlagen: boolean } | { dazu: Visible } | { nicht: Visible };

interface Services {
  grid: HTMLElement;
  /** Without loaded photos the order and gap would be wrong. */
  bereit: () => Promise<void>;
  /** Size the board is currently showing. */
  groesse: () => TileSize;
  /** Visible tiles and behind them the added ones, split as on the board in this size. */
  pages: (size: TileSize, added: readonly string[]) => Visible[][];
  /** Takes all or nothing; `false` if the browser refuses to save. Without `groesse` it stays untouched. */
  save: (pairs: [string, string][], size?: TileSize, suggestions?: SuggestionDraft) => boolean;
  suggestionsOn: () => boolean;
  /** Next tile to suggest, without those already answered in this draft. */
  suggested: (decided: readonly string[]) => Visible | undefined;
  swapped: string;
  /** Number of tiles that can be brought back. */
  ausgeblendet: () => number;
  /** The home page shows exactly the tiles of a first visit, in that order; own tiles do not count. */
  wieNeu: () => boolean;
  highlight: (uid: string) => void;
  closeBar: () => void;
  guard: HistoryGuard;
  /** Asks before the draft is discarded; `yes` only follows after the losing action. */
  ask: (yes: () => void) => void;
}

interface Arrange {
  start: (uid?: string) => void;
  draw: (updated?: boolean) => void;
  /** The question “back” has to ask first; `null` without unsaved changes. */
  held: () => (() => void) | null;
}

/** Where tile management was opened from, kept in its history entry so that reloading and going forward still know it. */
type Parent = 'tafel' | 'einstellungen';
const parentOf = () => (history.state as { appParent?: Parent } | null)?.appParent;

/** “Meine Startseite”: choose the size and see all tiles at a glance; drag or tap two to swap. Saved only with “Fertig”; every other way out asks first if something changed. */
export function arrange(root: HTMLElement, signal: AbortSignal, d: Services): Arrange {
  const field = root.querySelector<HTMLElement>('[data-app-arrange]');
  const overview = root.querySelector<HTMLElement>('[data-app-overview]');
  const title = root.querySelector<HTMLElement>('.app-title');
  if (!field || !overview || !title) return { start: () => undefined, draw: () => undefined, held: () => null };
  const text = root.querySelector<HTMLElement>('[data-app-arrange-text]')!;
  const notice = text.parentElement!;
  const intro = root.querySelector<HTMLElement>('[data-app-arrange-intro]');
  const hidden = root.querySelector<HTMLElement>('[data-app-arrange-hidden]')!;
  const resetHome = root.querySelector<HTMLElement>('[data-app-reset-home]');
  const leaveLink = root.querySelector<HTMLAnchorElement>('[data-app-arrange-leave]')!;
  const header = title.closest('header')!;
  const updated = root.querySelector<HTMLElement>('.app-arrange-new[data-app-tile-new]');
  const choice = root.querySelector<HTMLElement>('[data-app-customize-size]')!;
  const levels = [...choice.querySelectorAll<HTMLElement>('[data-app-size-choice]')];
  const back = field.querySelector<HTMLElement>('[data-app-arrange-back]')!;
  const handle = field.querySelector<HTMLTemplateElement>('[data-app-arrange-handle]')!.content.firstElementChild!;
  const mainTitle = title.textContent ?? '';
  const path = location.pathname;
  let active = false;
  let starts = false;
  let fallbackValue: string | undefined;
  let fromBoard = false;
  /** Way out that still waits for the guard entry to be removed. */
  let pending: (() => void) | null = null;
  /** The browser goes back with a delay: a second tap must not skip another level. */
  let leaving = false;
  let passing = false;
  let fromSheet: string | undefined;
  let steps: Step[] = [];
  let drawn = '';

  const tileFrom = (k: string) => overview.querySelector<HTMLElement>(`${TILE}[data-uid="${CSS.escape(k)}"]`);

  const pictureOf = (li: HTMLElement) => [...li.querySelectorAll<HTMLElement | SVGElement>('.app-image, .app-scale-field, img')].find((b) => b.style.display !== 'none');

  const buildTile = ({ uid, wort: word, li }: Visible) => {
    const el = Object.assign(document.createElement('button'), { type: 'button', className: TILE.slice(1) });
    el.dataset.uid = el.dataset.swap = uid;
    el.dataset.swapItem = '';
    const image = pictureOf(li);
    el.append(handle.cloneNode(true));
    if (image) el.append(image.cloneNode(true));
    el.append(Object.assign(document.createElement('span'), { className: 'app-arrange-word', textContent: word }));
    const point = document.createElement('li');
    point.append(el);
    return point;
  };

  const pairs = () => steps.flatMap((s) => ('paar' in s ? [s.paar] : []));
  const newSize = () => steps.flatMap((s) => ('groesse' in s ? [s.groesse] : [])).at(-1);
  const size = () => newSize() ?? d.groesse();
  const added = () => steps.flatMap((s) => ('dazu' in s ? [s.dazu.uid] : []));
  const declined = () => steps.flatMap((s) => ('nicht' in s ? [s.nicht.uid] : []));
  const suggesting = () => steps.flatMap((s) => ('vorschlagen' in s ? [s.vorschlagen] : [])).at(-1) ?? d.suggestionsOn();
  const suggestionsChanged = () => suggesting() !== d.suggestionsOn() || added().length + declined().length > 0;

  const draft = (): Visible[][] => {
    const pages = d.pages(size(), added()).map((s) => [...s]);
    for (const pair of pairs()) {
      const [a, b] = pair.map((k) => {
        const page = pages.find((s) => s.some((x) => x.uid === k));
        return page && { seite: page, i: page.findIndex((x) => x.uid === k) };
      });
      if (a && b) [a.seite[a.i], b.seite[b.i]] = [b.seite[b.i], a.seite[a.i]];
    }
    return pages;
  };

  const sequence = (pages: Visible[][]) => pages.flat().map((k) => k.uid).join();
  /** Compares the result, not the steps: swapping two tiles back is no change. */
  const changed = () => size() !== d.groesse() || suggestionsChanged() || (pairs().length > 0 && sequence(draft()) !== sequence(d.pages(d.groesse(), [])));

  const suggestBox = root.querySelector<HTMLElement>('[data-app-suggest]');
  const suggestSwitch = suggestBox?.querySelector<HTMLElement>('[data-app-suggest-switch]');
  const suggestTile = suggestBox?.querySelector<HTMLElement>('[data-app-suggest-tile]');
  let suggestion: Visible | undefined;
  /** One tile at a time: one question, two answers. */
  const drawSuggestion = () => {
    if (!suggestBox || !suggestSwitch || !suggestTile) return;
    suggestSwitch.setAttribute('aria-checked', String(suggesting()));
    suggestion = suggesting() ? d.suggested([...added(), ...declined()]) : undefined;
    suggestTile.hidden = !suggestion;
    if (!suggestion) return;
    const { wort: word, li } = suggestion;
    const image = pictureOf(li);
    suggestTile.querySelector('[data-app-suggest-word]')!.replaceChildren(...(image ? [image.cloneNode(true)] : []), Object.assign(document.createElement('span'), { textContent: word }));
    for (const button of suggestTile.querySelectorAll<HTMLElement>('[data-label]')) button.setAttribute('aria-label', `${button.dataset.label}: ${word}`);
  };
  const answer = (step: Step, text: string) => {
    steps = [...steps, step];
    draw();
    haptics('leicht');
    announce(text);
  };
  suggestSwitch?.addEventListener('click', () => answer({ vorschlagen: !suggesting() }, ''), { signal });
  suggestBox?.querySelector('[data-app-suggest-add]')?.addEventListener(
    'click',
    () => {
      if (!suggestion) return;
      const { uid, wort: word } = suggestion;
      answer({ dazu: suggestion }, `${word}: ${suggestBox.dataset.added}`);
      // Shows where it went, and from there it can be swapped.
      tileFrom(uid)?.focus({ preventScroll: true });
      tileFrom(uid)?.scrollIntoView?.({ block: 'center' });
    },
    { signal },
  );
  suggestBox?.querySelector('[data-app-suggest-decline]')?.addEventListener(
    'click',
    () => {
      if (!suggestion) return;
      answer({ nicht: suggestion }, '');
      (suggestion ? suggestTile : suggestSwitch)?.focus({ preventScroll: true });
    },
    { signal },
  );

  const draw = (updated = false) => {
    const pages = draft();
    const hiddenCount = d.ausgeblendet();
    if (!active) return;
    hidden.hidden = hiddenCount === 0;
    if (resetHome) resetHome.hidden = d.wieNeu();
    hidden.querySelector('[data-app-number]')!.textContent = `(${hiddenCount})`;
    const state = JSON.stringify(pages.map((s) => s.map((k) => [k.uid, k.wort])));
    if (updated || state !== drawn) {
      drawn = state;
      order.cancel();
      const focus = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>(TILE)?.dataset.uid;
      overview.replaceChildren(
        ...pages.map((s, i) => {
          const head = Object.assign(document.createElement('h2'), { textContent: i === 0 ? overview.dataset.startpage : fill(overview.dataset.page ?? '', { n: String(i + 1) }) });
          const list = document.createElement('ul');
          list.setAttribute('role', 'list');
          list.append(...s.map(buildTile));
          const group = document.createElement('section');
          group.append(head, list);
          return group;
        }),
      );
      if (focus) tileFrom(focus)?.focus({ preventScroll: true });
    }
    order.mark();
    drawSuggestion();
    for (const el of levels) el.setAttribute('aria-checked', String(el.dataset.appSizeChoice === size()));
    back.setAttribute('aria-disabled', String(steps.length === 0));
    if (changed()) d.guard.arm();
  };

  const setUpColumns = () => {
    if (!active) return;
    // With strongly enlarged text, a fixed header would leave almost no room for the tiles.
    const tall = header.offsetHeight > window.innerHeight / 3;
    header.toggleAttribute('data-app-tall', tall);
    keepInView(header, notice);
    overview.style.setProperty('--app-arrange-cover', `${header.offsetHeight + notice.offsetHeight}px`);
    // The default size is always measured: otherwise the width of the tiles here would change with the level too.
    const shown = d.grid.dataset.appSize;
    delete d.grid.dataset.appSize;
    const columns = getComputedStyle(d.grid).gridTemplateColumns.split(' ').length;
    if (shown) d.grid.dataset.appSize = shown;
    overview.style.setProperty('--app-columns', String(size() === 'standard' ? columns : Math.min(2, columns)));
  };

  const setSize = (updated: Step[]) => {
    steps = updated;
    setUpColumns();
    draw();
    haptics('leicht');
  };
  const moveUp = () => {
    root.scrollTop = 0;
    window.scrollTo(0, 0);
  };

  const order = swapping({
    signal,
    container: overview,
    notice,
    swapped: d.swapped,
    nameOf: (k) => tileFrom(k)?.querySelector('.app-arrange-word')?.textContent ?? '',
    strip: () => {
      const head = title.closest('header')?.getBoundingClientRect();
      const frame = root.getBoundingClientRect();
      return { top: Math.max(0, frame.top, head?.bottom ?? 0, notice.getBoundingClientRect().bottom), bottom: Math.min(window.innerHeight, frame.bottom, field.getBoundingClientRect().top) };
    },
    swap: (a, b) => {
      steps = [...steps, { paar: [a, b] }];
      draw();
    },
  });

  const withoutAnchor = () => history.replaceState(history.state, '', `${location.pathname}${location.search}`);

  const cameFromSettings = () => {
    try {
      return history.length > 1 && sessionStorage.getItem('sh-seite-vorher') === leaveLink.pathname;
    } catch {
      return false;
    }
  };

  const begin = async () => {
    starts = true;
    await d.bereit();
    starts = false;
    if (signal.aborted || active || location.pathname !== path || location.hash !== ARRANGE) return;
    active = true;
    const preselected = (fromSheet = fallbackValue);
    fallbackValue = undefined;
    steps = [];
    drawn = '';
    const parent = parentOf() ?? (fromBoard ? 'tafel' : cameFromSettings() ? 'einstellungen' : undefined);
    if (parent && !parentOf()) history.replaceState({ ...(history.state as object | null), appParent: parent }, '');
    root.dataset.appMode = 'anordnen';
    field.hidden = notice.hidden = leaveLink.hidden = choice.hidden = overview.hidden = false;
    if (updated) updated.hidden = false;
    if (suggestBox) suggestBox.hidden = false;
    if (intro) intro.hidden = false;
    header.classList.add('app-bar-below');
    title.textContent = field.dataset.title ?? '';
    title.tabIndex = -1;
    d.closeBar();
    setUpColumns();
    draw();
    order.choose(preselected);
    moveUp();
    title.focus({ preventScroll: true });
    if (preselected) tileFrom(preselected)?.scrollIntoView?.({ block: 'center' });
    announce(text.textContent ?? '');
    root.dispatchEvent(new Event('app-mode'));
  };

  const end = () => {
    order.cancel();
    const target = fromSheet;
    active = fromBoard = leaving = false;
    order.choose(undefined);
    fromSheet = undefined;
    steps = [];
    delete root.dataset.appMode;
    field.hidden = notice.hidden = leaveLink.hidden = choice.hidden = overview.hidden = hidden.hidden = true;
    if (updated) updated.hidden = true;
    if (suggestBox) suggestBox.hidden = true;
    if (resetHome) resetHome.hidden = true;
    if (intro) intro.hidden = true;
    overview.replaceChildren();
    header.classList.remove('app-bar-below');
    header.removeAttribute('data-app-tall');
    title.textContent = mainTitle;
    text.textContent = '';
    clearAnnouncement();
    moveUp();
    if (target) d.highlight(target);
    else root.querySelector<HTMLElement>('[data-app-settings-link]')?.focus({ preventScroll: true });
    root.dispatchEvent(new Event('app-mode'));
  };

  const follow = () => {
    if (location.pathname !== path) return;
    const should = location.hash === ARRANGE;
    if (should && !active && !starts) void begin();
    else if (!should && active) end();
  };

  /** Opened directly, there is no parent behind this entry. Without the anchor, “Zurück” in the settings then leads to the board. */
  const toSettings = () => {
    withoutAnchor();
    pending = null;
    passing = true;
    leaveLink.click();
    passing = false;
  };
  /** To the view tile management was opened from: the settings, or the board after “Position ändern”. */
  const exit = () => {
    leaving = true;
    setTimeout(() => (leaving = false), 2000);
    order.choose(undefined);
    steps = [];
    draw();
    if (parentOf()) return history.go(-1 - d.guard.steps());
    if (!d.guard.steps()) return toSettings();
    pending = toSettings;
    history.back();
  };
  const leave = () => {
    if (!active || leaving) return;
    if (changed()) d.ask(exit);
    else exit();
  };

  back.addEventListener(
    'click',
    () => {
      const last = steps.at(-1);
      if (!last) return;
      const rest = steps.slice(0, -1);
      if ('paar' in last) {
        order.show(...last.paar, () => {
          steps = rest;
          draw();
        });
        tileFrom(last.paar[0])?.scrollIntoView?.({ block: 'nearest' });
        return;
      }
      if (!('groesse' in last)) {
        steps = rest;
        draw();
        haptics('leicht');
        // What comes back is above the tiles; the page may be scrolled down to them.
        suggestBox?.scrollIntoView?.({ block: 'center' });
        // Focus on the switch itself reads its name and new state aloud, without words of its own for “on” and “off”.
        if ('vorschlagen' in last) suggestSwitch?.focus({ preventScroll: true });
        else announce(suggestion?.wort ?? '');
        return;
      }
      setSize(rest);
      moveUp();
      announce(`${choice.dataset.title}: ${perPage(size())}`);
    },
    { signal },
  );
  field.querySelector('[data-app-arrange-done]')!.addEventListener(
    'click',
    () => {
      // A second click before the page has changed would go back one more level, out of the app.
      if (!active || leaving) return;
      if (!d.save(pairs(), newSize(), suggestionsChanged() ? { on: suggesting(), added: added(), declined: declined() } : undefined)) {
        root.querySelector('[data-app-saveerror]:not([hidden])')?.scrollIntoView?.({ block: 'center' });
        return;
      }
      exit();
    },
    { signal },
  );
  leaveLink.addEventListener(
    'click',
    (e) => {
      if (passing) return;
      e.preventDefault();
      leave();
    },
    { signal },
  );
  // On wide screens the website header stays above: its links would discard the draft without a word.
  document.addEventListener(
    'click',
    (e) => {
      const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]');
      if (!link || passing || !active || root.contains(link) || link.target || e.metaKey || e.ctrlKey || e.shiftKey || !changed()) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      d.ask(() => {
        steps = [];
        passing = true;
        link.click();
        passing = false;
      });
    },
    { capture: true, signal },
  );
  for (const el of levels)
    el.addEventListener(
      'click',
      () => {
        const updated = checkSize(el.dataset.appSizeChoice);
        if (updated !== size()) setSize([...steps, { groesse: updated }]);
      },
      { signal },
    );
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || !active || root.querySelector('dialog[open]') || order.cancel()) return;
      // Otherwise the same key press would close the question again.
      e.preventDefault();
      leave();
    },
    { signal },
  );
  window.addEventListener('hashchange', follow, { signal });
  window.addEventListener('popstate', follow, { signal });
  window.addEventListener('resize', setUpColumns, { signal });
  // A changed text size resizes the header without a resize event.
  const measured = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(setUpColumns);
  measured?.observe(header);
  measured?.observe(notice);
  signal.addEventListener('abort', () => measured?.disconnect());
  root.addEventListener('app-page-shown', () => draw(), { signal });
  setTimeout(() => !signal.aborted && follow(), 0);

  return {
    draw,
    held: () => pending ?? (active && changed() ? leave : null),
    start: (uid) => {
      fallbackValue = uid;
      fromBoard = true;
      // Astro's router knows the anchor only via a real link; otherwise Back reloads the board.
      const link = Object.assign(document.createElement('a'), { href: `${location.pathname}${location.search}${ARRANGE}` });
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(follow, 0);
    },
  };
}

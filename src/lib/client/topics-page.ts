/**
 * “My topics”: one page with several views on top of each other. Everything happens in a draft: “Übernehmen” takes the
 * changes of a view over into it, only “Fertig” on the list stores it, and every way out with changes asks first. Tiles are never copied: their picture and word
 * are taken from the hidden board on this page, which the home page code keeps up to date.
 */
import {
  addTiles, allTopics, applySelection, deleteTopic, moveTile, moveTopic, newTopicId, OWN_TOPICS_MAX, OWN_TOPIC_SYMBOL, ownTopics, TOPIC_PHOTO_EDGE, rebase, removeTile, resetTopic, sameTopics, setOwnTopic, setVisible, shownTiles, swapTopics, toggleTile, topicOf,
  type TemplateId, type Topic, type TopicConfig,
} from '../topics';
import { buildPages, isCustomUid } from '../board';
import { perPage } from '../tile-size';
import type { TopicTexts } from '../topic-texts';
import { announce } from './announcement';
import { drag } from './drag';
import { asDataUrl } from './files';
import { haptics } from './haptics';
import { historyGuard } from './history-guard';
import { lockAfterOpen } from './lock';
import { showTopicPicture } from './own-tiles';
import { shrink } from './shrink-image';
import { observeInventory, staysStored, STORAGE_KEYS } from './storage';
import { fill, pageTexts } from './texts';
import { readSize } from './tile-size';
import { saveTopics, storedTopics } from './topic-store';

type Texts = Omit<TopicTexts, 'names' | 'presets'> & {
  names: Record<TemplateId, string>;
  symbols: Record<TemplateId, string>;
  presets: Record<string, { name: string; note: string; topics: TemplateId[] }>;
  categories: { id: string; titel: string }[];
  mineTiles: string;
  back: string;
  done: string;
  page: string;
  imageChange: string;
  symbolChoose: string;
  alarm: Record<'changes' | 'delete', [string, string, string, string]>;
};
type ViewName = 'list' | 'sort' | 'topic' | 'add' | 'group' | 'image' | 'symbol' | 'sets' | 'preset';
interface View {
  name: ViewName;
  title: string;
  /** What had the focus here before the next view opened. */
  from?: string;
}

/** Search without accents and upper case, so that “cafe” finds “Café”. */
const plain = (text: string) => text.replace(/\u00ad/g, '').normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();

export function topicsPage(root: HTMLElement, signal: AbortSignal): void {
  const page = root.querySelector<HTMLElement>('[data-app-topics-page]');
  const grid = page?.querySelector<HTMLElement>('[data-app-start] [data-app-tiles]');
  const title = root.querySelector<HTMLElement>('.app-title');
  const backLink = root.querySelector<HTMLAnchorElement>('[data-app-back]');
  const footer = root.querySelector<HTMLElement>('[data-topics-footer]');
  const alarm = root.querySelector<HTMLDialogElement>('[data-topic-alarm]');
  if (!page || !grid || !title || !backLink || !footer || !alarm) return;
  const t = JSON.parse(page.querySelector('[data-app-topics-texts]')!.textContent!) as Texts;
  const categories = JSON.parse(page.dataset.categories!) as Record<string, string[]>;
  const el = <T extends HTMLElement = HTMLElement>(s: string) => page.querySelector<T>(s)!;
  const main = footer.querySelector<HTMLElement>('[data-topics-main]')!;
  const undo = footer.querySelector<HTMLElement>('[data-topics-undo]')!;
  const error = footer.querySelector<HTMLElement>('[data-topics-error]')!;
  const sortList = el('[data-sort-list]');
  const sortHint = el('[data-sort-hint]');
  const header = title.closest('header')!;
  const intro = root.querySelector<HTMLElement>('.app-intro');
  const nameField = el<HTMLInputElement>('#app-topic-name');
  const search = el<HTMLInputElement>('#app-topic-search');
  const cameraFile = el<HTMLInputElement>('[data-topic-camera-file]');
  const galleryFile = el<HTMLInputElement>('[data-topic-gallery-file]');
  const backText = backLink.querySelector('span')!;

  /** What was stored when the draft began; another window may have stored something since. */
  let base = storedTopics();
  let draft = base;
  /** Drafts before each step in the view that is open, for “Rückgängig”. What a view takes over is one step in the list. */
  let steps: TopicConfig[] = [];
  let listSteps: TopicConfig[] = [];
  /** Draft to return to when an open topic or the sorting is left without “Übernehmen”. */
  let entered = draft;
  /** The same, but with the empty new topic: without any input nothing would be lost. */
  let began = draft;
  /** Topic tapped first while sorting. */
  let picked: string | undefined;
  let open = '';
  let isNew = false;
  let opened: string | undefined;
  let selected: string[] = [];
  let group = '';
  let preset = '';
  let chosen: string[] = [];
  /** Counts the chosen photos: one that is still being prepared must not appear after another choice. */
  let photoNr = 0;
  let photoLoading = false;
  let views: View[] = [{ name: 'list', title: t.title }];
  let pending: (() => void) | null = null;
  let passing = false;
  let leaving = false;
  const view = () => views.at(-1)!;

  const show = (target: HTMLElement, text: string) => {
    target.textContent = text;
    target.hidden = !text;
  };
  const icon = (name: string) => page.querySelector<HTMLTemplateElement>(`template[data-icon="${name}"]`)!.content.firstElementChild!.cloneNode(true);
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cssClass = '', ...children: (Node | string)[]) => {
    const node = document.createElement(tag);
    if (cssClass) node.className = cssClass;
    node.append(...children);
    if (node instanceof HTMLButtonElement) node.type = 'button';
    return node;
  };
  const picture = (...children: Node[]) => {
    const box = make('span', 'app-topic-image', ...children);
    box.setAttribute('aria-hidden', 'true');
    return box;
  };
  const symbolPicture = (symbol: string, photo?: string) => {
    const svg = el<HTMLTemplateElement & HTMLElement>('template[data-image]').content.firstElementChild!.cloneNode(true) as Element;
    showTopicPicture(svg, symbol, photo);
    return svg;
  };
  const switchButton = (label: string, on: boolean, caption = '') => {
    const track = make('span', 'app-switch-track', make('span', 'app-switch-thumb'));
    track.setAttribute('aria-hidden', 'true');
    const button = make('button', 'app-topic-switch', ...(caption ? [make('span', '', caption)] : []), track);
    button.setAttribute('role', 'switch');
    button.setAttribute('aria-checked', String(on));
    button.setAttribute('aria-label', label);
    return button;
  };

  /* Tiles: whatever the hidden board shows. */
  const tileOf = (uid: string) => {
    const li = grid.querySelector<HTMLElement>(`:scope > li[data-app-id="${CSS.escape(uid)}"]`);
    if (!li) return null;
    const image = [...li.querySelectorAll<HTMLElement | SVGElement>('.app-image, .app-scale-field, img')].find((b) => b.style.display !== 'none');
    const word = li.querySelector('.app-word, .app-sentencetext, .app-phototext')?.textContent?.trim() || li.querySelector('.app-tile')?.getAttribute('aria-label') || '';
    const sentence = li.querySelector<HTMLElement>('.app-tile')?.dataset.sentence ?? '';
    return { uid, word, sentence, image: () => (image ? picture(image.cloneNode(true)) : picture()) };
  };
  const there = (uid: string) => tileOf(uid) !== null;
  const allTiles = () => ([...grid.children] as HTMLElement[]).sort((a, b) => Number(a.dataset.appNr) - Number(b.dataset.appNr)).map((li) => li.dataset.appId!);
  const nameOf = (topic: Topic) => (topic.own ? topic.name || t.unnamed : t.names[topic.id as TemplateId]);
  const imageOf = (topic: Topic) => symbolPicture(topic.own ? (topic.symbol ?? OWN_TOPIC_SYMBOL) : t.symbols[topic.id as TemplateId], topic.photo);

  const changed = () => !sameTopics(draft, base);
  /** Only what would be lost by leaving the view that is open. */
  const loses = () => {
    if (view().name === 'topic' || view().name === 'sort') return !sameTopics(draft, began) || photoLoading;
    if (view().name === 'add') return selected.length > 0;
    if (view().name === 'list') return changed();
    return false;
  };

  /* Drawing: each view from the draft. */
  const drawList = () => {
    const row = (topic: Topic) => {
      const label = make('span', 'app-topic-label', nameOf(topic));
      if (shownTiles(topic, (uid) => there(uid) || uid.startsWith('f:')).length === 0) label.append(make('span', 'app-topic-below', t.noTiles));
      const edit = make('button', 'app-topic-open', picture(imageOf(topic)), label, icon('open'));
      edit.dataset.topic = topic.id;
      const toggle = switchButton(`${nameOf(topic)}: ${t.showIn}`, topic.visible);
      toggle.dataset.topicSwitch = topic.id;
      return make('li', '', make('div', 'app-topic-row', edit, toggle));
    };
    el('[data-topics]').replaceChildren(...allTopics(draft).map(row));
  };

  const drawSort = () => {
    sortList.replaceChildren(
      ...allTopics(draft).map((topic) => {
        const on = picked === topic.id;
        const grip = make('span', 'app-topic-grip', icon(on ? 'check' : 'handle'));
        grip.dataset.grip = '';
        const row = make('button', 'app-topic-sort', picture(imageOf(topic)), make('span', 'app-topic-label', nameOf(topic)), grip);
        row.dataset.sortTopic = topic.id;
        row.setAttribute('aria-pressed', String(on));
        return make('li', '', row);
      }),
    );
    sortHint.firstElementChild!.textContent = picked ? t.sortSecond : t.sortHint;
  };
  /** Nothing fixed may leave too little room for the topics: buttons that need two lines then stand below the content, and the hint scrolls along. */
  const fitBars = () => {
    footer.toggleAttribute('data-app-tall', main.parentElement!.offsetHeight > window.innerHeight / 5);
    if (view().name !== 'sort') return;
    sortHint.toggleAttribute('data-app-fixed', getComputedStyle(header).position === 'sticky' && header.offsetHeight + sortHint.offsetHeight <= window.innerHeight / 3);
    sortHint.style.setProperty('--app-arrange-top', `${header.offsetHeight}px`);
  };

  const tileRow = (topic: Topic, uid: string, known: string[]) => {
    const tile = tileOf(uid)!;
    const off = topic.off.includes(uid);
    const head = make('button', 'app-topic-open', icon('handle'), tile.image(), make('span', 'app-topic-label', tile.word));
    head.dataset.tile = uid;
    head.setAttribute('aria-expanded', String(opened === uid));
    const toggle = switchButton(`${tile.word}: ${t.show}`, !off, t.show);
    toggle.dataset.tileSwitch = uid;
    const li = make('li', '', make('div', 'app-topic-row', head, toggle));
    li.toggleAttribute('data-off', off);
    if (opened !== uid) return li;
    li.setAttribute('data-open', '');
    const action = (name: 'up' | 'down' | 'remove', label: string, blocked = false) => {
      const button = make('button', 'app-button', icon(name), make('span', '', label));
      button.dataset.action = name;
      button.setAttribute('aria-label', `${label}: ${tile.word}`);
      button.setAttribute('aria-disabled', String(blocked));
      return button;
    };
    li.append(make('div', 'app-topic-actions', action('up', t.up, known[0] === uid), action('down', t.down, known.at(-1) === uid), action('remove', t.remove)));
    return li;
  };

  const drawTopic = () => {
    const topic = topicOf(draft, open);
    if (!topic) return;
    el('[data-own-fields]').hidden = !topic.own;
    if (topic.own) el('[data-topic-image]').replaceChildren(imageOf(topic));
    el('[data-photo-loading]').hidden = !photoLoading;
    const known = topic.tiles.filter(there);
    // The same distribution as on the board: hidden tiles take no place there, so they stay with the tile before them.
    const pages = buildPages(shownTiles(topic, there), perPage(readSize()));
    const startsPage = new Map(pages.map((p, i) => [p[0], i]));
    const parts: HTMLElement[] = [];
    let list = make('ul', 'app-list-group app-topic-tiles');
    for (const uid of known) {
      const n = startsPage.get(uid);
      if (n !== undefined && pages.length > 1) {
        const before = list;
        list = n === 0 && before.children.length ? before : make('ul', 'app-list-group app-topic-tiles');
        const head = make('h3', 'app-topic-page', fill(t.page, { n: n + 1 }));
        if (list === before) parts.splice(parts.indexOf(before), 0, head);
        else parts.push(head);
      }
      if (!parts.includes(list)) parts.push(list);
      list.setAttribute('role', 'list');
      list.append(tileRow(topic, uid, known));
    }
    el('[data-tiles]').replaceChildren(...parts);
    el('[data-tiles-hint]').hidden = known.length === 0;
    el('[data-no-tiles]').hidden = known.length > 0;
    el('[data-topic-reset]').hidden = topic.own || !topic.edited;
    el('[data-topic-delete]').hidden = !topic.own || isNew;
  };

  const chooseRow = (label: string, below: string, image: Node, on: boolean, present: boolean) => {
    const box = make('input');
    box.type = 'checkbox';
    box.checked = on || present;
    box.disabled = present;
    const text = make('span', 'app-choose-text', label);
    if (below && plain(below) !== plain(label)) text.append(make('small', '', below));
    if (present) text.append(make('strong', '', t.present));
    return { box, li: make('li', '', make('label', '', box, image, text)) };
  };
  const tileChoice = (uid: string) => {
    const tile = tileOf(uid)!;
    const row = chooseRow(tile.word, tile.sentence, tile.image(), selected.includes(uid), Boolean(topicOf(draft, open)?.tiles.includes(uid)));
    row.box.dataset.choose = uid;
    return row.li;
  };
  const drawAdd = () => {
    const query = plain(search.value.trim());
    const found = query ? allTiles().filter((uid) => [tileOf(uid)!.word, tileOf(uid)!.sentence].some((x) => plain(x).includes(query))) : [];
    el('[data-results]').replaceChildren(...found.map(tileChoice));
    el('[data-results]').hidden = found.length === 0;
    el('[data-nothing]').hidden = !query || found.length > 0;
    el('[data-found]').textContent = query ? (found.length ? `${t.tiles}: ${found.length}` : t.nothingFound) : '';
    el('[data-groups]').hidden = Boolean(query);
  };
  const drawGroup = () => {
    const uids = allTiles().filter((uid) => (group === 'own' ? isCustomUid(uid) : categories[uid]?.includes(group)));
    el('[data-group-list]').replaceChildren(...uids.map(tileChoice));
    el('[data-no-own]').hidden = group !== 'own' || uids.length > 0;
  };
  const drawPreset = () => {
    // The order of “More words”; ticking does not move a row.
    el('[data-preset-list]').replaceChildren(
      ...allTopics(draft).filter((x) => !x.own).map((topic) => {
        const id = topic.id as TemplateId;
        const row = chooseRow(t.names[id], '', picture(symbolPicture(t.symbols[id])), chosen.includes(id), false);
        row.box.dataset.chooseTopic = id;
        return row.li;
      }),
    );
  };
  const drawImage = () => {
    const box = el('[data-image-sources]');
    if (box.children.length) return;
    // The same three ways as in the editor of the tiles, with the same words.
    const list = root.querySelector<HTMLElement>('[data-app-mine] [data-app-imagesources] > ul')!.cloneNode(true) as HTMLElement;
    const take = (from: string, to: string) => {
      const node = list.querySelector<HTMLElement>(`[${from}]`)!;
      node.removeAttribute(from);
      node.setAttribute(to, '');
      return node;
    };
    // On a computer without touch, the camera would only open the same file dialog.
    take('data-app-camera-row', 'data-topic-camera-row').hidden = window.matchMedia?.('(pointer: coarse)').matches !== true;
    take('data-app-photo-camera-button', 'data-topic-camera');
    take('data-app-photo-new', 'data-topic-gallery');
    take('data-app-symbol-choice', 'data-open-symbol');
    box.append(list);
  };
  const drawSymbols = () => {
    const box = el('[data-symbols]');
    if (!box.children.length) {
      // The same pictures as in the editor of the tiles.
      const bar = root.querySelector<HTMLElement>('[data-app-mine] [data-app-imagechoice-bar]')!.cloneNode(true) as HTMLElement;
      bar.removeAttribute('data-app-imagechoice-bar');
      for (const button of bar.querySelectorAll<HTMLElement>('[data-app-symbol]')) {
        button.dataset.topicSymbol = button.dataset.appSymbol;
        delete button.dataset.appSymbol;
        button.hidden = false;
      }
      box.append(bar);
    }
    const topic = topicOf(draft, open);
    for (const button of box.querySelectorAll<HTMLElement>('[data-topic-symbol]')) button.setAttribute('aria-pressed', String(!topic?.photo && button.dataset.topicSymbol === topic?.symbol));
  };

  const drawFooter = () => {
    const { name } = view();
    const adds = name === 'add' || name === 'group';
    footer.hidden = name === 'image' || name === 'symbol' || name === 'sets';
    undo.hidden = name !== 'list' && name !== 'topic' && name !== 'sort';
    undo.setAttribute('aria-disabled', String(steps.length === 0));
    main.textContent = adds ? `${t.addTiles} (${selected.length})` : name === 'list' ? t.done : t.apply;
    main.setAttribute('aria-disabled', String((adds && selected.length === 0) || (name === 'topic' && photoLoading)));
  };
  const drawers: Record<ViewName, () => void> = { list: drawList, sort: drawSort, topic: drawTopic, add: drawAdd, group: drawGroup, image: drawImage, symbol: drawSymbols, sets: () => undefined, preset: drawPreset };
  /** Rebuilding must not take the focus away from the control that was just used. */
  const focusKeys = ['topic', 'topicSwitch', 'sortTopic', 'openSort', 'tile', 'tileSwitch', 'action', 'choose', 'chooseTopic', 'group', 'preset', 'openSets', 'openAdd', 'openImage', 'openSymbol', 'create'];
  const markOf = (node: Element | null) => {
    const data = node instanceof HTMLElement ? node.dataset : {};
    const k = focusKeys.find((x) => data[x] !== undefined);
    return k && `[data-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}${data[k] ? `="${CSS.escape(data[k])}"` : ''}]`;
  };
  const draw = (focus = markOf(document.activeElement)) => {
    drawers[view().name]();
    drawFooter();
    if (focus) el(`[data-view="${view().name}"]`).querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
    if (views.length > 1 || changed()) guard.arm();
  };

  const showView = (focus?: string) => {
    const now = view();
    page.querySelectorAll<HTMLElement>('[data-view]').forEach((s) => (s.hidden = s.dataset.view !== now.name));
    if (intro) intro.hidden = now.name !== 'list';
    title.textContent = now.title;
    backText.textContent = views.length > 1 ? (['sort', 'add', 'image', 'symbol'].includes(now.name) ? t.back : views.at(-2)!.title) : t.mineTiles;
    show(error, '');
    draw('');
    fitBars();
    const target = focus ? el(`[data-view="${now.name}"]`).querySelector<HTMLElement>(focus) : null;
    if (!target) {
      root.scrollTop = 0;
      window.scrollTo(0, 0);
    }
    title.tabIndex = -1;
    (target ?? title).focus({ preventScroll: true });
    target?.scrollIntoView?.({ block: 'center' });
  };
  const push = (name: ViewName, heading: string) => {
    view().from = markOf(document.activeElement);
    views.push({ name, title: heading });
    showView();
  };
  const pop = (focus?: string, levels = 1) => {
    views = views.slice(0, -levels);
    showView(focus ?? view().from);
  };

  /* The question before something is lost. */
  let atYes: (() => void) | null = null;
  let alarmFrom: HTMLElement | null = null;
  const lock = lockAfterOpen(alarm, signal);
  const closeAlarm = () => {
    atYes = null;
    if (alarm.open) alarm.close();
  };
  const stay = () => {
    closeAlarm();
    (alarmFrom?.isConnected ? alarmFrom : title).focus({ preventScroll: true });
  };
  const ask = (occasion: 'changes' | 'delete', yes: () => void) => {
    if (alarm.open) return;
    const [heading, text, keep, go] = t.alarm[occasion];
    const button = (s: string) => alarm.querySelector<HTMLElement>(s)!;
    button('h2').textContent = heading;
    button('p').textContent = text;
    button('[data-alarm-stay]').textContent = keep;
    button('[data-alarm-yes]').textContent = go;
    const from = document.activeElement;
    alarmFrom = from instanceof HTMLElement && root.contains(from) && !from.matches('input') ? from : null;
    atYes = yes;
    lock();
    alarm.showModal();
    button('[data-alarm-stay]').focus({ preventScroll: true });
    alarm.scrollTop = 0;
  };
  alarm.addEventListener('cancel', (e) => (e.preventDefault(), stay()), { signal });
  alarm.addEventListener('close', () => atYes && !alarm.open && stay(), { signal });
  alarm.addEventListener(
    'click',
    (e) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-alarm-stay]')) return stay();
      if (!target.closest('[data-alarm-yes]')) return;
      const yes = atYes;
      closeAlarm();
      yes?.();
    },
    { signal },
  );

  const discardPhoto = () => {
    photoNr++;
    photoLoading = false;
  };

  /* Ways out. */
  const clickBack = () => {
    pending = null;
    passing = true;
    backLink.click();
    passing = false;
  };
  const exit = () => {
    if (leaving) return;
    leaving = true;
    setTimeout(() => (leaving = false), 2000);
    draft = base;
    if (!guard.steps()) return clickBack();
    // The extra history entry goes first; then the link leads back like on every page.
    pending = clickBack;
    history.back();
  };
  const goBack = () => {
    if (alarm.open || leaving) return;
    const now = view();
    if (now.name === 'list') return changed() ? ask('changes', exit) : exit();
    const leave = () => {
      if (now.name === 'topic') discardPhoto();
      if (now.name === 'topic' || now.name === 'sort') {
        draft = entered;
        steps = listSteps;
      }
      if (now.name === 'add') selected = [];
      pop();
    };
    if (loses()) ask('changes', leave);
    else leave();
  };
  const guard = historyGuard(signal, () => {
    // An open sheet or question is closed first; its owner takes care of that.
    if (root.querySelector('dialog[open]:not([data-topic-alarm])')) return null;
    if (pending) return pending;
    if (alarm.open) return stay;
    return views.length > 1 || changed() ? goBack : null;
  });

  /* Saving. */
  /** `false`: nothing was stored and the reason is on the screen. */
  const store = (next: TopicConfig): boolean => {
    const latest = storedTopics();
    const { config, conflict } = rebase(base, next, latest);
    if (conflict) {
      // From here on the draft contains what the other window changed elsewhere; tapping again means these topics are wanted.
      // “Rückgängig” must not take that away either.
      steps = steps.map((x) => rebase(base, x, latest).config);
      base = latest;
      draft = config;
      draw();
      show(error, t.conflict);
      haptics('warnung');
      return false;
    }
    if (!saveTopics(config)) {
      show(error, t.notSaved);
      haptics('warnung');
      return false;
    }
    base = draft = config;
    staysStored();
    inventory.adopt();
    haptics('erfolg');
    return true;
  };

  /** Opens a view whose changes are taken over or dropped as a whole. */
  const enter = () => {
    listSteps = steps;
    steps = [];
    entered = began = draft;
  };
  /** Back to the list with what the open view has changed; there it is one step. */
  const takeOver = (focus: string) => {
    steps = sameTopics(draft, entered) ? listSteps : [...listSteps, entered];
    views = views.slice(0, 1);
    showView(focus);
  };
  const topicRow = (id?: string) => (id ? `[data-topic="${CSS.escape(id)}"]` : '[data-create]');

  const openTopicView = (id: string, fresh = false) => {
    enter();
    open = id;
    isNew = fresh;
    opened = undefined;
    if (fresh) began = draft = setOwnTopic(draft, id, { name: '', symbol: OWN_TOPIC_SYMBOL });
    show(el('[data-name-error]'), '');
    show(el('[data-photo-error]'), '');
    const topic = topicOf(draft, id)!;
    nameField.value = topic.name ?? '';
    push('topic', fresh ? t.newTopic : nameOf(topic));
  };
  const step = (next: TopicConfig) => {
    if (sameTopics(next, draft)) return;
    steps.push(draft);
    draft = next;
    haptics('leicht');
  };
  /** Shows the new order; rows glide to their place unless the device asks for less motion. `from`: where a released row is hovering. */
  const reorder = (next: TopicConfig, focus: string, from?: DOMRect) => {
    const rows = () => [...sortList.querySelectorAll<HTMLElement>('[data-sort-topic]')];
    const before = new Map(rows().map((r) => [r.dataset.sortTopic, r.getBoundingClientRect().top]));
    if (from) before.set(focus, from.top);
    picked = undefined;
    step(next);
    draw(`[data-sort-topic="${CSS.escape(focus)}"]`);
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    for (const r of rows()) {
      const way = before.get(r.dataset.sortTopic)! - r.getBoundingClientRect().top;
      if (way) r.animate?.([{ transform: `translateY(${way}px)` }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
    }
  };
  const nameById = (id: string) => nameOf(topicOf(draft, id)!);
  const pick = (row: HTMLElement) => {
    const id = row.dataset.sortTopic!;
    if (picked && picked !== id) {
      const first = picked;
      reorder(swapTopics(draft, first, id), first);
      return announce(fill(t.swapped, { a: nameById(first), b: nameById(id) }));
    }
    picked = picked ? undefined : id;
    haptics('leicht');
    draw();
    announce(picked ? t.sortSecond : t.sortHint);
  };
  const gesture = drag({
    signal,
    container: sortList,
    selection: '.app-topic-sort',
    strip: () => ({ top: Math.max(0, header.getBoundingClientRect().bottom, sortHint.getBoundingClientRect().bottom), bottom: Math.min(window.innerHeight, footer.getBoundingClientRect().top) }),
    atStore: (from, on, rect) => {
      const id = from.dataset.sortTopic!;
      reorder(moveTopic(draft, id, on.dataset.sortTopic!), id, rect);
      const ids = allTopics(draft).map((x) => x.id);
      announce(`${nameById(id)}: ${ids.indexOf(id) + 1} / ${ids.length}`);
    },
    atTip: pick,
  });
  const takePhoto = async (file: File) => {
    discardPhoto();
    const nr = photoNr;
    photoLoading = true;
    show(el('[data-photo-error]'), '');
    // Back to the topic at once: there one can see that something is happening.
    pop('[data-open-image]');
    try {
      const photo = await asDataUrl(await shrink(file, TOPIC_PHOTO_EDGE));
      if (nr === photoNr) step(setOwnTopic(draft, open, { photo }));
    } catch {
      if (nr === photoNr) show(el('[data-photo-error]'), pageTexts().t.photoBroken);
    }
    if (nr !== photoNr || signal.aborted) return;
    photoLoading = false;
    draw();
  };
  const addSelected = (more: string[] = []) => {
    const present = topicOf(draft, open)!.tiles;
    const uids = [...new Set([...selected, ...more])].filter((k) => !present.includes(k));
    selected = [];
    step(addTiles(draft, open, uids));
    pop(uids.length ? `[data-tile="${CSS.escape(uids[0])}"]` : undefined, view().name === 'group' ? 2 : 1);
    if (uids.length) announce(uids.map((k) => tileOf(k)?.word).join(', '));
  };

  const finish = () => {
    const { name } = view();
    if (main.getAttribute('aria-disabled') === 'true' || leaving) return;
    if (name === 'list') {
      if (changed() && !store(draft)) return;
      return exit();
    }
    if (name === 'add' || name === 'group') return addSelected();
    if (name === 'preset') {
      enter();
      draft = applySelection(draft, chosen);
      haptics('leicht');
      takeOver('[data-open-sets]');
      return announce(fill(t.setApplied, { set: t.presets[preset].name }));
    }
    if (name === 'sort') return takeOver('[data-open-sort]');
    if (name !== 'topic') return;
    const topic = topicOf(draft, open)!;
    if (topic.own && !topic.name) {
      show(el('[data-name-error]'), t.nameMissing);
      nameField.setAttribute('aria-invalid', 'true');
      nameField.focus();
      return haptics('warnung');
    }
    takeOver(topicRow(open));
  };

  root.addEventListener(
    'click',
    (e) => {
      const target = e.target as HTMLElement;
      const at = (s: string) => target.closest<HTMLElement>(s);
      if (at('[data-topics-main]')) return finish();
      if (at('[data-topics-undo]')) {
        const before = steps.pop();
        if (!before) return;
        // A name that was typed is no step of its own and stays.
        const topic = view().name === 'topic' ? topicOf(draft, open) : undefined;
        draft = topic?.own ? setOwnTopic(before, open, { name: topic.name }) : before;
        picked = undefined;
        show(error, '');
        haptics('leicht');
        draw();
        return announce(t.undone);
      }
      if (at('[data-open-sort]')) {
        enter();
        picked = undefined;
        return push('sort', t.title);
      }
      const row = at('[data-sort-topic]');
      if (row) return pick(row);
      if (at('[data-open-sets]')) return push('sets', t.sets);
      const set = at('[data-preset]');
      if (set) {
        preset = set.dataset.preset!;
        chosen = [...t.presets[preset].topics];
        return push('preset', t.presets[preset].name);
      }
      const edit = at('[data-topic]');
      if (edit) return openTopicView(edit.dataset.topic!);
      const toggle = at('[data-topic-switch]');
      if (toggle) {
        const id = toggle.dataset.topicSwitch!;
        step(setVisible(draft, id, toggle.getAttribute('aria-checked') !== 'true'));
        return draw();
      }
      if (at('[data-create]')) {
        const full = ownTopics(draft).length >= OWN_TOPICS_MAX;
        show(el('[data-create-error]'), full ? t.tooMany : '');
        return full ? haptics('warnung') : openTopicView(newTopicId(), true);
      }
      const tile = at('[data-tile]');
      if (tile) {
        opened = opened === tile.dataset.tile ? undefined : tile.dataset.tile;
        return draw();
      }
      const tileSwitch = at('[data-tile-switch]');
      if (tileSwitch) {
        step(toggleTile(draft, open, tileSwitch.dataset.tileSwitch!));
        return draw();
      }
      const action = at('[data-action]');
      if (action && opened) {
        if (action.getAttribute('aria-disabled') === 'true') return;
        const uid = opened;
        const kind = action.dataset.action;
        if (kind === 'remove') {
          const known = topicOf(draft, open)!.tiles.filter(there);
          const next = known[known.indexOf(uid) + 1] ?? known[known.indexOf(uid) - 1];
          step(removeTile(draft, open, uid));
          opened = undefined;
          return draw(next ? `[data-tile="${CSS.escape(next)}"]` : '[data-open-add]');
        }
        step(moveTile(draft, open, uid, kind === 'up' ? -1 : 1, there));
        draw();
        const known = topicOf(draft, open)!.tiles.filter(there);
        announce(`${tileOf(uid)!.word}: ${known.indexOf(uid) + 1} / ${known.length}`);
        return el(`[data-tile="${CSS.escape(uid)}"]`).closest('li')!.scrollIntoView?.({ block: 'nearest' });
      }
      if (at('[data-topic-reset]')) {
        step(resetTopic(draft, open));
        opened = undefined;
        draw('');
        return undo.focus({ preventScroll: true });
      }
      if (at('[data-topic-delete]'))
        return ask('delete', () => {
          discardPhoto();
          const ids = allTopics(draft).map((x) => x.id);
          const i = ids.indexOf(open);
          draft = deleteTopic(draft, open);
          haptics('leicht');
          takeOver(topicRow(ids[i + 1] ?? ids[i - 1]));
          announce(t.deleted);
        });
      if (at('[data-open-image]')) return push('image', t.imageChange);
      if (at('[data-topic-camera]')) return cameraFile.click();
      if (at('[data-topic-gallery]')) return galleryFile.click();
      if (at('[data-open-symbol]')) return push('symbol', t.symbolChoose);
      const symbol = at('[data-topic-symbol]');
      if (symbol) {
        discardPhoto();
        show(el('[data-photo-error]'), '');
        step(setOwnTopic(draft, open, { symbol: symbol.dataset.topicSymbol!, photo: undefined }));
        return pop('[data-open-image]', 2);
      }
      if (at('[data-open-add]')) {
        selected = [];
        search.value = '';
        return push('add', t.addTiles);
      }
      const category = at('[data-group]');
      if (category) {
        group = category.dataset.group!;
        return push('group', group === 'own' ? t.ownTiles : t.categories.find((c) => c.id === group)!.titel);
      }
    },
    { signal },
  );
  page.addEventListener(
    'change',
    (e) => {
      const box = e.target as HTMLInputElement;
      const { choose, chooseTopic } = box.dataset;
      if (choose) selected = box.checked ? [...selected, choose] : selected.filter((k) => k !== choose);
      else if (chooseTopic) chosen = box.checked ? [...chosen, chooseTopic] : chosen.filter((k) => k !== chooseTopic);
      else return;
      drawFooter();
    },
    { signal },
  );
  for (const field of [cameraFile, galleryFile])
    field.addEventListener(
      'change',
      () => {
        const file = field.files?.[0];
        if (file && view().name === 'image') void takePhoto(file);
        // The same photo can be chosen again.
        field.value = '';
      },
      { signal },
    );
  search.addEventListener('input', () => draw(''), { signal });
  nameField.addEventListener(
    'input',
    () => {
      draft = setOwnTopic(draft, open, { name: nameField.value });
      nameField.removeAttribute('aria-invalid');
      show(el('[data-name-error]'), '');
      guard.arm();
    },
    { signal },
  );
  for (const field of [nameField, search]) field.addEventListener('keydown', (e) => e.key === 'Enter' && field.blur(), { signal });

  // Before every other listener: the way back first leads through the views, and no link may discard the draft without a word.
  document.addEventListener(
    'click',
    (e) => {
      const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]');
      if (!link || passing || link.target || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const stop = () => (e.preventDefault(), e.stopImmediatePropagation());
      if (link === backLink) return stop(), goBack();
      if (!changed()) return;
      stop();
      ask('changes', () => {
        draft = entered = base;
        passing = true;
        link.click();
        passing = false;
      });
    },
    { capture: true, signal },
  );
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || root.querySelector('dialog[open]') || gesture.abbrechen()) return;
      e.preventDefault();
      goBack();
    },
    { signal },
  );

  // A new tile from the editor belongs into the open topic, together with everything already ticked.
  root.addEventListener(
    'app-tile-saved',
    (e) => {
      const { uid, neu } = (e as CustomEvent<{ uid: string; neu: boolean }>).detail;
      if (neu && view().name === 'add') requestAnimationFrame(() => addSelected([uid]));
    },
    { signal },
  );
  // Own sentences and photos reach the hidden board a little later.
  // The rows for sorting show no tiles; drawing them anew would end a drag.
  const watcher = new MutationObserver(() => view().name !== 'sort' && draw());
  watcher.observe(grid, { childList: true });
  signal.addEventListener('abort', () => watcher.disconnect());

  const inventory = observeInventory(
    signal,
    () => {
      // With unsaved changes the comparison follows when saving.
      if (changed() || views.length > 1) return;
      base = draft = storedTopics();
      steps = [];
      draw();
    },
    [STORAGE_KEYS.TOPICS],
  );
  window.addEventListener('pageshow', (e) => e.persisted && inventory.check(), { signal });
  const heights = new ResizeObserver(fitBars);
  for (const box of [root, header, sortHint, main]) heights.observe(box);
  signal.addEventListener('abort', () => heights.disconnect());

  // Left with a view open and come back with “forward”: the page starts with the list, and the extra entry is still there.
  draw('');
}

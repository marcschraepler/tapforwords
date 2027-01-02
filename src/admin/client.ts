/** Internal administration: four views behind #/, #/new, #/<key>, #/<key>/preview and #/<key>/share. What is allowed is decided by the server. */
import QRCode from 'qrcode';
import type { Language } from '../lib/bases';
import type { Channel } from '../lib/campaign';
import { FIXED_LINKS, isDemo, linkProblems, needsConsent, PARTNER_LIMITS, partnerLink, partnerProblems, partnerSlug, readContent, type PartnerContent, type PartnerLink, type PartnerLinks, type PartnerProblem, type PartnerRecord } from '../lib/partners';
import type { AdminData } from './data';
import sheetCss from './handout.css?raw';
import { CHANNEL_NAMES, embed, kitFile, sharingText, sheetFile } from './kit';
import { logoFrom } from './logo';

const data = JSON.parse(document.getElementById('admin-data')!.textContent!) as AdminData;
const view = document.getElementById('view')!;
const headBack = document.getElementById('head-back')!;
const headPage = document.getElementById('head-page')!;
/** The address on *.pages.dev shows the same website, but must not be passed on. */
const ORIGIN = location.hostname === 'tapforwords.pages.dev' ? 'https://tapforwords.app' : location.origin;
/** Links made here lead to a test version: everything that could be passed on says so. */
const PREVIEW = ORIGIN !== 'https://tapforwords.app';
/** 12 mm on the page to print at 300 dpi. */
const LOGO_PRINT_PIXELS = 142;
const STATUS = { draft: 'Draft', active: 'Active', inactive: 'Inactive' } as const;

type Child = Node | string | null | false | undefined;
type Props = Record<string, string | number | boolean | undefined | ((e: Event) => unknown)>;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (typeof value === 'function') el.addEventListener(name, value);
    else if (value === true) el.setAttribute(name, '');
    else if (value !== false && value !== undefined) el.setAttribute(name, String(value));
  }
  el.append(...children.filter((c): c is Node | string => c !== null && c !== false && c !== undefined));
  return el;
}

class ApiError extends Error {
  constructor(message: string, public problems: PartnerProblem[] = []) {
    super(message);
  }
}

async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/intern/api/${path}`, { method, ...(body !== undefined && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) });
  } catch {
    // An expired sign-in answers with a redirect to another address, which the browser reports like a missing network.
    throw new ApiError('No connection, or your sign-in has expired. Open this page in a new tab, then try again here.');
  }
  const answer = (await response.json().catch(() => null)) as (T & { error?: string; problems?: PartnerProblem[] }) | null;
  if (!response.ok || !answer) throw new ApiError(answer?.error ?? 'The answer from the server cannot be read.', answer?.problems);
  return answer;
}

let hint = 0;
function say(text: string) {
  const el = document.getElementById('message')!;
  el.textContent = text;
  clearTimeout(hint);
  hint = window.setTimeout(() => (el.textContent = ''), 5000);
}

/** As text, whatever order the languages were filled in. */
const plainly = (content: unknown) => JSON.stringify(content, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
const pending = (p: PartnerRecord) => p.status === 'active' && plainly(p.draft) !== plainly(p.published);
const status = (p: PartnerRecord) => h('span', { class: `status status-${p.status}` }, STATUS[p.status] + (pending(p) ? ', unpublished changes' : ''));
const logo = (content: PartnerContent) => (content.logo ? h('img', { class: 'logo', src: content.logo, alt: '' }) : h('span', { class: 'logo logo-empty' }));
const option = (value: string, text: string, selected: boolean) => h('option', { value, selected }, text);
const languageName = (id: string) => data.languages.find((l) => l.id === id)?.name ?? id;
const back = (href: string, text: string) => h('a', { class: 'back', href }, `‹ ${text}`);

/** The preview has one tab of its own beside the editor. The two tell each other what was saved or published. */
const PREVIEW_TAB = 'tfw-partner-preview';
/** What a view puts into the one header of the administration, and what stands below it. */
interface View {
  head: { title: string | HTMLHeadingElement; back?: HTMLElement; about?: string; state?: HTMLElement; actions?: HTMLElement[] };
  body: Child[];
  /** Told by the other tab. */
  news?: (news: News) => void;
}
let onNews: View['news'];
function show({ head, body, news }: View) {
  const title = typeof head.title === 'string' ? h('h1', { title: head.title }, head.title) : head.title;
  title.tabIndex = -1;
  headBack.replaceChildren(...(head.back ? [head.back] : []));
  headPage.replaceChildren(
    h('div', { class: 'head-words' }, title, (head.about || head.state) && h('div', { class: 'head-state' }, head.about && h('span', { class: 'quiet' }, head.about), head.state)),
    ...(head.actions ? [h('div', { class: 'head-actions' }, ...head.actions)] : []),
  );
  view.replaceChildren(...body.filter((c): c is Node => c instanceof Node));
  onNews = news;
  document.title = `${title.textContent}: Tap for Words internal`;
}

type News = { key: number; event: 'saved' | 'not-saved' } | { key: number; event: 'status'; from: number; partner: PartnerRecord };
const channel = new BroadcastChannel('tfw-partners');
const tell = (news: News) => channel.postMessage(news);
channel.onmessage = ({ data: news }: MessageEvent<News>) => {
  if (onNews) onNews(news);
  // A preview that could not be loaded gets another chance.
  else if (location.hash === `#/${news.key}/preview`) void render();
};
/** Leads to the editor: back to its tab where it is still open, so that there are not two of them. */
const toEditor = (key: number, props: Props, text: string) => h('a', { ...props, href: `#/${key}`, click: (e) => {
  try {
    const editor = window.name === PREVIEW_TAB ? (window.opener as Window | null) : null;
    if (!editor || editor.closed || editor.location.pathname !== location.pathname || editor.location.hash !== `#/${key}`) return;
    e.preventDefault();
    editor.focus();
    window.close();
  } catch {
    // The other tab shows another website by now.
  }
} }, text);

/** A button that waits for its work, so that nothing is sent twice, and shows what went wrong beside it. */
function work(text: string, props: Props, run: () => Promise<unknown>, failed: (e: Error) => void = (e) => say(e.message)) {
  const button = h('button', { type: 'button', class: 'button', ...props }, text);
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      await run();
    } catch (error) {
      failed(error as Error);
    } finally {
      button.disabled = false;
      // Some browsers drop the focus of a button that is switched off.
      if (button.isConnected && document.activeElement === document.body) button.focus({ preventScroll: true });
    }
  });
  return button;
}

/** Overview */
let filter: 'all' | PartnerRecord['status'] = 'all';
async function overview(): Promise<View> {
  const all = await api<PartnerRecord[]>('partners');
  const list = h('div');
  const fill = () => {
    const shown = all.filter((p) => filter === 'all' || p.status === filter);
    list.replaceChildren(
      shown.length
        ? h('ul', { class: 'list' }, ...shown.map((p) =>
            h('li', {}, logo(p.draft),
              h('div', { class: 'list-words' }, h('strong', {}, p.draft.name), h('span', { class: 'quiet' }, p.id), h('br'), status(p)),
              h('div', { class: 'list-actions' },
                p.status === 'active' && h('a', { class: 'button', href: `#/${p.key}/share`, 'aria-label': `Sharing kit: ${p.draft.name}` }, 'Sharing kit'),
                h('a', { class: 'button', href: `#/${p.key}`, 'aria-label': `Edit ${p.draft.name}` }, 'Edit')))))
        : h('p', { class: 'card quiet', style: 'margin-top:1.25rem' }, all.length ? 'No partner with this status.' : 'No partners yet.'),
    );
  };
  const filters = ([['all', 'All'], ['active', 'Active'], ['draft', 'Drafts'], ['inactive', 'Inactive']] as const).map(([id, text]) =>
    h('button', { type: 'button', 'aria-pressed': String(filter === id), click: (e) => {
      filter = id;
      for (const b of filters) b.setAttribute('aria-pressed', String(b === e.currentTarget));
      fill();
    } }, text));
  fill();
  return { head: { title: 'Manage partners', actions: [h('a', { class: 'button button-main', href: '#/new' }, 'New partner')] }, body: [
    h('div', { class: 'segments', role: 'group', 'aria-label': 'Filter by status' }, ...filters),
    list,
    all.length > 0 && h('div', { class: 'actions' }, h('a', { class: 'button', href: '/intern/api/export', download: true }, 'Download backup')),
  ] };
}

/**
 * One text in the languages of the app: all of them as tabs, and one field for the open one. No language is the source of the others.
 * `texts` is changed while typing. `hints` are the ids of what describes the field.
 */
function translated({ id, what, field, limit, texts, first, hints = '', labelled = languageName, changed }: {
  id: string; what: string; field: HTMLInputElement | HTMLTextAreaElement; limit: number; texts: Partial<Record<Language, string>>; first: Language;
  hints?: string; labelled?: (language: Language) => string; changed?: () => void;
}) {
  const wrong = new Map<Language, string>();
  let tab = first;
  const has = (l: Language) => Boolean(texts[l]?.trim());
  const label = h('label', { for: id });
  const count = h('span', { class: 'count' });
  const foot = h('div', { class: 'intro-foot' }, count);
  const error = h('p', { class: 'error', id: `error-${id}`, hidden: true });
  field.id = id;
  field.maxLength = limit;
  field.setAttribute('aria-describedby', `${hints} error-${id}`.trim());
  const panel = h('div', { class: 'translated', role: 'tabpanel', id: `${id}-panel` }, label, field, foot, error);
  const tabs = data.languages.map(({ id: l }, at) =>
    h('button', { type: 'button', role: 'tab', id: `${id}-tab-${l}`, 'aria-controls': `${id}-panel`, click: () => open(l), keydown: (e) => {
      const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: -1 }[(e as KeyboardEvent).key];
      if (to === undefined) return;
      e.preventDefault();
      const next = to % data.languages.length;
      open(data.languages.at(next)!.id);
      tabs.at(next)!.focus();
    } }, l.toUpperCase()));
  const mark = () => {
    data.languages.forEach(({ id: l, name }, i) => {
      const button = tabs[i]!;
      button.setAttribute('aria-selected', String(l === tab));
      button.tabIndex = l === tab ? 0 : -1;
      button.classList.toggle('has-text', has(l));
      button.classList.toggle('has-error', wrong.has(l));
      button.setAttribute('aria-label', `${l.toUpperCase()}, ${name}${has(l) ? ', text available' : ''}${wrong.has(l) ? ', needs correction' : ''}`);
    });
    count.textContent = `${field.value.length} of ${limit} characters`;
    changed?.();
  };
  const open = (l: Language) => {
    tab = l;
    label.textContent = labelled(l);
    field.lang = l;
    field.value = texts[l] ?? '';
    error.textContent = wrong.get(l) ?? '';
    error.hidden = !wrong.has(l);
    if (wrong.has(l)) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
    panel.setAttribute('aria-labelledby', `${id}-tab-${l}`);
    mark();
  };
  field.addEventListener('input', () => {
    texts[tab] = field.value;
    mark();
  });
  open(tab);
  return {
    list: h('div', { class: 'tabs', role: 'tablist', 'aria-label': what }, ...tabs),
    panel, foot,
    language: () => tab,
    filled: () => data.languages.filter((l) => has(l.id)).length,
    /** The open language stays open if it has a mistake itself. */
    fail(problems: PartnerProblem[]) {
      wrong.clear();
      for (const p of problems) wrong.set((data.languages.find((l) => l.id === p.language)?.id ?? tab), p.text);
      open(wrong.size && !wrong.has(tab) ? [...wrong.keys()][0]! : tab);
    },
    /** What is sent: one line each, and no language without a text. */
    clean: () => Object.fromEntries(Object.entries(texts).map(([l, t]) => [l, t.replace(/\s+/g, ' ').trim()]).filter(([, t]) => t)),
  };
}

/** The links of the organisation as a list. Each is changed in one dialog, on a copy: only “Apply” brings it back into the form. */
const FIXED_NAMES = { website: 'Website', legalNotice: 'Legal notice', privacyPolicy: 'Privacy policy' } as const;
interface LinkEntry extends PartnerLink { problems: PartnerProblem[] }
function linkManager(saved: PartnerLinks, language: () => Language, touched: () => void) {
  const entry = (link: PartnerLink): LinkEntry => ({ url: link.url, label: link.label, labels: { ...link.labels }, problems: [] });
  const fixed = FIXED_LINKS.map((field) => ({ field, ...entry({ url: saved[field] ?? '', labels: {} }) }));
  const more = (saved.additional ?? []).map(entry);
  const fixedRows = h('ul', { class: 'link-rows', role: 'list' });
  const moreRows = h('ul', { class: 'link-rows', role: 'list' });
  const amount = h('span', { class: 'count', role: 'status' });
  const add: HTMLButtonElement = h('button', { type: 'button', class: 'button button-wide', click: () => edit(null, add) }, '+ Add link');
  const dialog: HTMLDialogElement = h('dialog', { 'aria-labelledby': 'link-title' });

  /** Links from before there was a label for all languages: the one that is shown in the others. */
  const general = (e: LinkEntry) => (['en' as const, ...data.languages.map((l) => l.id)]).find((l) => e.labels[l]);
  const row = (id: string, e: LinkEntry, name: string, run: () => void, lang = '', move: HTMLElement | null = null) => {
    const wrong = e.problems.map((p) => `${data.languages.find((l) => l.id === p.language)?.name ?? ''}: ${p.text}`.replace(/^: /, '')).join(' ');
    const button = h('button', { type: 'button', class: `button${wrong ? ' needs-correction' : ''}`, id, 'aria-label': `${e.url ? 'Edit' : 'Add'} ${name}`, 'aria-describedby': `${id}-more`, click: run }, e.url ? 'Edit' : 'Add');
    return h('li', {}, move, h('div', { class: 'link-words' }, h('strong', lang ? { lang } : {}, name),
      h('span', { class: 'link-url', id: `${id}-more` }, e.url.replace(/^https:\/\//, '') || 'Not set', wrong && h('span', { class: 'problem' }, wrong))), button);
  };
  const draw = () => {
    fixedRows.replaceChildren(...fixed.map((e) => row(`edit-${e.field}`, e, FIXED_NAMES[e.field], () => edit(e, () => document.getElementById(`edit-${e.field}`)))));
    moreRows.replaceChildren(...more.map((e, i) => {
      const shown = e.label ? undefined : general(e);
      const name = e.label || (shown && e.labels[shown]) || `Link ${i + 1}`;
      const arrow = (by: 1 | -1) => h('button', { type: 'button', id: `move-${i}-${by}`, disabled: !more[i + by], 'aria-label': `Move ${name} ${by < 0 ? 'up' : 'down'}`, click: () => move(i, by) }, by < 0 ? '↑' : '↓');
      return row(`edit-${i}`, e, name, () => edit(e, () => document.getElementById(`edit-${Math.min(more.includes(e) ? more.indexOf(e) : i, more.length - 1)}`) ?? add), shown, h('div', { class: 'link-move' }, arrow(-1), arrow(1)));
    }));
    amount.textContent = `${more.length} of ${PARTNER_LIMITS.links}`;
    add.disabled = more.length >= PARTNER_LIMITS.links;
  };
  const move = (at: number, by: 1 | -1) => {
    const to = at + by;
    [more[at], more[to]] = [more[to]!, more[at]!];
    touched();
    draw();
    const arrow = (d: number) => document.getElementById(`move-${to}-${d}`) as HTMLButtonElement;
    (arrow(by).disabled ? arrow(-by) : arrow(by)).focus();
    say(`Now link ${to + 1} of ${more.length}.`);
  };

  /** `opener` is asked after closing, because the rows are drawn anew. */
  const edit = (e: (LinkEntry & { field?: (typeof FIXED_LINKS)[number] }) | null, opener: HTMLElement | (() => HTMLElement | null)) => {
    const field = e?.field;
    const url = h('input', { type: 'text', inputmode: 'url', id: 'link-url', value: e?.url ?? '', maxlength: PARTNER_LIMITS.url, placeholder: 'https://', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'aria-describedby': 'error-link-url' });
    const error = h('p', { class: 'error', id: 'error-link-url', hidden: true });
    const texts = { ...e?.labels };
    const old = e && !e.label ? general(e) : undefined;
    const label = h('input', { type: 'text', id: 'link-name', value: e?.label ?? (old && texts[old]) ?? '', maxlength: PARTNER_LIMITS.linkLabel, autocomplete: 'off', 'aria-describedby': 'hint-link-name error-link-name' });
    if (old) delete texts[old];
    const labelError = h('p', { class: 'error', id: 'error-link-name', hidden: true });
    const labels = field ? null : translated({ id: 'link-label', what: 'Language of the link label', field: h('input', { type: 'text', autocomplete: 'off' }), limit: PARTNER_LIMITS.linkLabel, texts, first: language(), labelled: (l) => `Label: ${languageName(l)}` });
    const byLanguage = labels && h('details', { open: labels.filled() > 0 }, h('summary', {}, 'Different labels by language (optional)'),
      h('p', { class: 'hint', style: 'margin:0 0 .75rem' }, 'A label here replaces the one above in that language.'), labels.list, labels.panel);
    const mark = (input: HTMLInputElement, place: HTMLElement, text = '') => {
      place.textContent = text;
      place.hidden = !text;
      if (text) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    };
    const show = (problems: PartnerProblem[]) => {
      mark(url, error, problems.find((p) => p.field !== 'linkLabel')?.text);
      mark(label, labelError, problems.find((p) => p.field === 'linkLabel' && !p.language)?.text);
      const inLanguages = problems.filter((p) => p.field === 'linkLabel' && p.language);
      labels?.fail(inLanguages);
      if (byLanguage && inLanguages.length) byLanguage.open = true;
    };
    // At once and not on the event “close”: that one comes later and would take the focus from whatever was reached by then.
    const leave = () => {
      dialog.close();
      (typeof opener === 'function' ? opener() : opener.hasAttribute('disabled') ? document.getElementById(`edit-${more.length - 1}`) : opener)?.focus();
    };
    const close = (message: string) => {
      draw();
      leave();
      if (message) say(message);
    };
    const apply = () => {
      const link = { url: url.value.trim(), label: label.value.replace(/\s+/g, ' ').trim() || undefined, labels: labels?.clean() ?? {} };
      const problems = linkProblems(field ? { [field]: link.url } : { additional: [link] });
      show(problems);
      if (problems.length) return dialog.querySelector<HTMLElement>('[aria-invalid]')?.focus();
      if (!e) more.push(entry(link));
      else if (e.url !== link.url || (!field && e.label !== link.label) || JSON.stringify(e.labels) !== JSON.stringify(link.labels) || e.problems.length) Object.assign(e, link, { problems: [] });
      else return close('');
      touched();
      close('Applied. Not saved yet.');
    };
    const remove = () => {
      if (field) Object.assign(e!, { url: '', problems: [] });
      else more.splice(more.indexOf(e!), 1);
      touched();
      close('Link removed. Not saved yet.');
    };
    dialog.replaceChildren(h('form', { novalidate: true, submit: (event) => { event.preventDefault(); apply(); } },
      h('h2', { id: 'link-title' }, field ? FIXED_NAMES[field] : e ? 'Edit link' : 'Add link'),
      h('div', { class: 'field' }, h('label', { for: 'link-url' }, 'URL'), url, error),
      labels && h('div', { class: 'field' }, h('label', { for: 'link-name' }, 'Label'), label, h('p', { class: 'hint', id: 'hint-link-name' }, 'Displayed in every language.'), labelError),
      byLanguage,
      h('div', { class: 'actions' },
        e?.url && h('button', { type: 'button', class: 'button button-danger link-remove', click: remove }, 'Remove link'),
        h('button', { type: 'button', class: 'button', click: leave }, 'Cancel'),
        h('button', { type: 'submit', class: 'button button-main' }, 'Apply'))));
    dialog.oncancel = (event) => { event.preventDefault(); leave(); };
    dialog.showModal();
    if (e) show(e.problems);
    (dialog.querySelector<HTMLElement>('[aria-invalid]') ?? url).focus();
  };
  draw();
  return {
    fixedRows, moreRows, amount, add, dialog, draw,
    read: () => ({ ...Object.fromEntries(fixed.map((e) => [e.field, e.url])), additional: more.map(({ url, label, labels }) => ({ url, label, labels })) }),
    fail(problems: PartnerProblem[]) {
      for (const e of fixed) e.problems = problems.filter((p) => p.field === e.field);
      more.forEach((e, i) => (e.problems = problems.filter((p) => p.index === i)));
      draw();
    },
  };
}

/** Form */
let unsaved = false;
async function editor(key: number | null) {
  let partner = key === null ? null : await api<PartnerRecord>(`partners/${key}`);
  const content: PartnerContent = partner ? structuredClone(partner.draft) : { name: '', language: 'en', logo: '', introductions: {}, board: null, publicPrint: true };
  let ownId = Boolean(partner);
  // The editor that was opened in the tab of the preview gets a preview of its own.
  if (window.name === PREVIEW_TAB) window.name = '';
  unsaved = false;
  let edits = 0;
  const title = h('h1');
  const state = h('span', { role: 'status' });
  /** One line says it all: what is not saved comes before what is not published. */
  const draw = () => {
    title.textContent = title.title = name.value.trim() || partner?.draft.name || 'New partner';
    const active = partner?.status === 'active';
    const open = unsaved || (partner !== null && pending(partner));
    const text = (active ? 'Active' : '') + (unsaved ? (active ? ', unsaved changes' : 'Unsaved changes') : active ? (open ? ', unpublished changes' : '') : !partner ? 'Not saved yet' : partner.status === 'draft' ? 'Draft saved' : STATUS[partner.status]);
    if (state.textContent !== text) state.textContent = text;
    state.className = `status${open ? ' status-open' : partner ? ` status-${partner.status}` : ''}`;
    remove.hidden = !partner || active;
    activeHint.hidden = !active;
    if (partner) activeHint.querySelector('a')!.setAttribute('href', `#/${partner.key}/share`);
  };
  /** Only what the public cannot see can be deleted; an active partner is deactivated first. */
  const removeProblem = h('p', { class: 'problem', role: 'alert' });
  const removeTitle = h('h2', { id: 'remove-title' });
  const removeText = h('p');
  const removeDialog: HTMLDialogElement = h('dialog', { 'aria-labelledby': 'remove-title' }, removeTitle, removeText, removeProblem,
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'button', click: () => removeDialog.close() }, 'Cancel'),
      work('Delete', { class: 'button button-danger' }, async () => {
        await api<PartnerRecord>(`partners/${partner!.key}/delete`, 'POST', { version: partner!.version });
        removeDialog.close();
        unsaved = false;
        say('Partner deleted.');
        location.hash = '#/';
      }, (e) => (removeProblem.textContent = e.message))));
  const remove = h('button', { type: 'button', class: 'button button-danger', click: () => {
    removeTitle.textContent = `Delete ${partner!.draft.name}?`;
    removeText.textContent = `Name, logo, texts and links are deleted for good.${partner!.publishedAt ? ' So is the date of the written consent. Links and QR codes already shared keep leading to the neutral app. If you use this partner ID again, they will lead to the new partner.' : ''}`;
    removeProblem.textContent = '';
    removeDialog.showModal();
  } }, 'Delete partner');
  const activeHint = h('p', { class: 'quiet' }, 'To delete this partner, deactivate it first in the ', h('a', { href: '#/' }, 'sharing kit'), '.');
  const touched = () => {
    edits++;
    unsaved = true;
    draw();
  };

  const errors = new Map<string, { box: HTMLElement; control: () => HTMLElement | null }>();
  const error = (name: string, control: () => HTMLElement | null) => {
    const box = h('p', { class: 'error', id: `error-${name}`, hidden: true });
    errors.set(name, { box, control });
    return box;
  };
  const alert = h('p', { class: 'note note-danger', role: 'alert', hidden: true });
  const blocked = h('p', { class: 'note', role: 'status', hidden: true });
  const clear = () => {
    alert.hidden = true;
    blocked.hidden = true;
    intro.fail([]);
    links.fail([]);
    for (const { box, control } of errors.values()) {
      box.hidden = true;
      control()?.removeAttribute('aria-invalid');
    }
  };
  const failed = (e: Error) => {
    clear();
    alert.textContent = e.message;
    alert.hidden = false;
    const problems = e instanceof ApiError ? e.problems : [];
    intro.fail(problems.filter((p) => p.field === 'introductions'));
    links.fail(problems);
    for (const p of problems) {
      const place = errors.get(p.field);
      if (!place) continue;
      place.box.textContent = p.text;
      place.box.hidden = false;
      place.control()?.setAttribute('aria-invalid', 'true');
    }
    const first = view.querySelector<HTMLElement>('[aria-invalid], .needs-correction');
    (first ?? alert).scrollIntoView({ block: 'center' });
    first?.focus();
  };

  const count = (field: HTMLInputElement | HTMLTextAreaElement, limit: number) => {
    const el = h('span', { class: 'count' });
    const fill = () => (el.textContent = `${field.value.length} of ${limit} characters`);
    field.addEventListener('input', fill);
    fill();
    return el;
  };
  const name = h('input', { type: 'text', id: 'name', value: content.name, maxlength: PARTNER_LIMITS.name, autocomplete: 'off', 'aria-describedby': 'error-name' });
  const id = h('input', { type: 'text', id: 'id', value: partner?.id ?? '', maxlength: PARTNER_LIMITS.id, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'aria-describedby': 'hint-id error-id' });
  const idHint = h('p', { class: 'hint', id: 'hint-id' });
  const lock = () => {
    const fixed = Boolean(partner?.publishedAt);
    id.readOnly = fixed;
    idHint.textContent = fixed ? 'Fixed, so that links and QR codes already shared keep working.' : 'Part of the link. Cannot be changed after the first publication.';
  };
  lock();
  name.addEventListener('input', () => {
    if (!ownId) id.value = partnerSlug(name.value);
  });
  id.addEventListener('input', () => (ownId = id.value !== ''));

  const file = h('input', { type: 'file', id: 'logo', accept: 'image/png,image/jpeg,image/webp,image/svg+xml', 'aria-describedby': 'hint-logo error-logo' });
  const shown = h('span', {}, logo(content));
  const small = h('p', { class: 'hint hint-warning', role: 'status', hidden: true }, `This logo is small and may look blurred in print. If possible, use an SVG or a picture with at least ${PARTNER_LIMITS.logoPixels} pixels.`);
  const measure = async () => {
    const image = new Image();
    image.src = content.logo;
    await image.decode().catch(() => undefined);
    small.hidden = !image.naturalWidth || Math.max(image.naturalWidth, image.naturalHeight) >= LOGO_PRINT_PIXELS;
  };
  if (content.logo) void measure();
  file.addEventListener('change', async () => {
    if (!file.files?.[0]) return;
    clear();
    try {
      content.logo = await logoFrom(file.files[0]);
      shown.replaceChildren(logo(content));
      void measure();
      touched();
    } catch (e) {
      failed(new ApiError('The logo was not added.', [{ field: 'logo', text: (e as Error).message }]));
    }
    file.value = '';
  });

  const language = h('select', { id: 'language', 'aria-describedby': 'hint-language error-language' }, ...data.languages.map((l) => option(l.id, l.id === 'en' ? 'International: language of the device' : `Always ${l.name}`, l.id === content.language)));
  const done = h('span', { class: 'count', role: 'status' });
  const intro = translated({
    id: 'intro', what: 'Language of the introduction text', field: h('textarea', { rows: 3 }), limit: PARTNER_LIMITS.introduction, texts: content.introductions, first: content.language, hints: 'hint-intro',
    changed: () => {
      const now = `${data.languages.filter((l) => content.introductions[l.id]?.trim()).length} of ${data.languages.length} languages completed`;
      if (done.textContent !== now) done.textContent = now;
    },
  });
  intro.foot.append(done);

  const links = linkManager(content.links ?? {}, () => language.value as Language, touched);
  language.addEventListener('change', links.draw);

  const board = h('select', { id: 'board', 'aria-describedby': 'hint-board error-board' }, option('', 'None', !content.board), ...data.boards.map((b) => option(b.id, b.name, b.id === content.board)));
  const print = h('input', { type: 'checkbox', id: 'print', checked: content.publicPrint });

  /** What the form holds. Mistakes are named before anything is sent or opened; the server checks again. */
  const read = () => {
    clear();
    const sent = {
      id: id.value.trim(),
      content: readContent({
        ...content, name: name.value.trim(), language: language.value, board: board.value || null, publicPrint: print.checked,
        introductions: intro.clean(),
        links: links.read(),
      }),
    };
    const problems = partnerProblems(sent.id, sent.content, { demos: true });
    if (problems.length) throw new ApiError('Please check the marked fields.', problems);
    return sent;
  };
  let saving = false;
  const save = async (sent: ReturnType<typeof read>) => {
    const at = edits;
    saving = true;
    try {
      partner = partner ? await api<PartnerRecord>(`partners/${partner.key}`, 'PUT', { version: partner.version, ...sent }) : await api<PartnerRecord>('partners', 'POST', sent);
    } finally {
      saving = false;
    }
    // What was typed while the draft was on its way is not part of it. The page stays as it is, with its place and the open language.
    unsaved = edits !== at;
    // From the first saving on, a new name no longer changes the ID.
    ownId = true;
    if (title.isConnected && location.hash === '#/new') {
      history.replaceState(null, '', `#/${partner.key}`);
      shownHash = location.hash;
    }
    draw();
    tell({ key: partner.key, event: 'saved' });
    return partner;
  };
  /** The tab is opened within the click, otherwise the browser blocks it, and filled once the draft is saved. */
  const look = async () => {
    if (saving) return;
    const sent = read();
    const tab = window.open('', PREVIEW_TAB);
    let fresh = false;
    try {
      fresh = tab?.location.href === 'about:blank';
      if (fresh) tab!.document.body.textContent = tab!.document.title = 'Saving the draft …';
    } catch {
      // The tab shows another website by now.
    }
    try {
      if (unsaved || !partner) await save(sent);
      else tell({ key: partner.key, event: 'saved' });
    } catch (e) {
      if (fresh) tab!.close();
      else if (partner) tell({ key: partner.key, event: 'not-saved' });
      throw e;
    }
    const address = `${location.pathname}#/${partner!.key}/preview`;
    if (!tab) {
      blocked.replaceChildren('Your browser has blocked the new tab. ', h('a', { href: address, target: PREVIEW_TAB }, 'Open the preview'));
      blocked.hidden = false;
      blocked.scrollIntoView({ block: 'center' });
      return;
    }
    let there = false;
    try {
      there = tab.location.pathname + tab.location.hash === address;
    } catch {
      // As above.
    }
    if (!there) tab.location.replace(location.origin + address);
  };
  draw();

  return { head: {
    title, state, back: back('#/', 'Partners'),
    actions: [
      work('Save draft', {}, async () => {
        if (!saving) await save(read());
      }, failed),
      work('Open preview', { class: 'button button-main' }, look, failed),
    ],
  }, news: (news: News) => {
    // Published or deactivated in the other tab: this one goes on from there, unless it was behind already.
    if (news.event !== 'status' || news.key !== partner?.key || news.from !== partner.version) return;
    partner = news.partner;
    lock();
    draw();
  }, body: [
    alert, blocked,
    h('form', { novalidate: true, input: touched, submit: (e) => e.preventDefault() },
      h('section', { class: 'card' }, h('h2', {}, 'Organisation'),
        h('div', { class: 'field' }, h('label', { for: 'name' }, 'Organisation name'), name, count(name, PARTNER_LIMITS.name), error('name', () => name)),
        h('div', { class: 'field' }, h('span', { class: 'label' }, 'Logo'),
          h('div', { class: 'upload' }, shown, file, h('label', { class: 'button', for: 'logo' }, 'Choose file')),
          h('p', { class: 'hint', id: 'hint-logo' }, 'PNG, JPEG, WebP or SVG. An empty margin around it is cut off.'), small, error('logo', () => file)),
        h('div', { class: 'field' }, h('label', { for: 'id' }, 'Partner ID'), id, idHint, error('id', () => id))),
      h('section', { class: 'card' },
        h('fieldset', { class: 'field' }, h('legend', { class: 'legend-title' }, 'Introduction text (optional)'),
          h('p', { class: 'hint', id: 'hint-intro', style: 'margin:0 0 .75rem' }, 'A short message from the organisation, displayed under “About the app”. Add text in any language.'),
          intro.list, intro.panel,
          h('div', { class: 'intro-key' }, h('p', {}, h('span', { class: 'dot', 'aria-hidden': 'true' }), 'Text available'), h('p', {}, 'If no text is available in the app language, the introduction is not displayed.')))),
      h('section', { class: 'card' }, h('h2', {}, 'Organisation links'),
        h('p', { class: 'hint', style: 'margin:0 0 1rem' }, 'Optional links to the organisation’s own website and services.'),
        h('h3', {}, 'Standard links'), links.fixedRows,
        h('div', { class: 'link-head' }, h('h3', {}, 'Additional links'), links.amount), links.moreRows,
        links.add, error('links', () => links.add)),
      h('section', { class: 'card' }, h('h2', {}, 'Links and printouts'),
        h('div', { class: 'field' }, h('label', { for: 'language' }, 'Language of the app link'), language,
          h('p', { class: 'hint', id: 'hint-language' }, 'International works in every country: the link opens the app in the language of the device, otherwise in English. A fixed language suits regional partners.'), error('language', () => language)),
        h('div', { class: 'field' }, h('label', { for: 'board' }, 'Communication board in the sharing kit'), board, h('p', { class: 'hint', id: 'hint-board' }, 'Gets its own link and QR code. The app itself does not change.'), error('board', () => board)),
        h('div', { class: 'field' }, h('label', { class: 'check', for: 'print' }, print, 'Show the partner logo on public printouts'))),
    ),
    h('div', { class: 'actions' }, remove, activeHint),
    links.dialog, removeDialog,
  ] };
}

/** Preview and release */
const VIEWS = { desktop: [1280, 800, 'Desktop'], mobile: [390, 844, 'Mobile'], print: [794, 1123, 'Print'] } as const;
/** What was looked at last, so that a preview that is brought up to date shows the same again. */
let seen: { key: number; shape: keyof typeof VIEWS; language: string; page: string } | null = null;
async function preview(key: number): Promise<View> {
  const p = await api<PartnerRecord>(`partners/${key}`);
  const before = seen?.key === key ? seen : null;
  let shape: keyof typeof VIEWS = before?.shape ?? 'desktop';
  const frame = h('iframe', { title: 'Preview of the web app' });
  const stage = h('div', { class: 'stage' }, frame);
  const tab = h('a', { class: 'button', target: '_blank' }, 'Open in new tab');
  const language = h('select', { id: 'preview-language', change: () => load() }, ...data.languages.map((l) => option(l.id, l.name, l.id === (before?.language ?? p.draft.language))));
  const page = h('select', { id: 'preview-page', change: () => load() }, option('', 'Home', true), option('help/about/', 'About the app', false), ...data.boards.map((b) => option(`boards/${b.id}/`, `Board: ${b.name}`, false)));
  const board = `boards/${p.draft.board ?? 'hospital'}/`;
  const note = h('p', { class: 'note', hidden: true });
  const fit = () => {
    const [width, height] = VIEWS[shape];
    stage.classList.toggle('stage-narrow', shape !== 'desktop');
    const scale = Math.min(1, (stage.parentElement?.clientWidth ?? width) / width);
    frame.style.cssText = `width:${width}px;height:${height}px;transform:scale(${scale});margin:0 ${-width * (1 - scale)}px ${-height * (1 - scale)}px 0`;
  };
  const allow = () => {
    for (const o of page.options) o.disabled = shape === 'print' && !o.value.startsWith('boards/');
  };
  if (before) page.value = before.page;
  allow();
  const load = () => {
    seen = { key, shape, language: language.value, page: page.value };
    const base = data.languages.find((l) => l.id === language.value)!.base;
    note.hidden = shape !== 'print' || p.draft.publicPrint;
    frame.src = tab.href = `/intern/partner/preview/${p.key}${base}${page.value}?v=${p.version}${shape === 'print' ? '&print' : ''}${page.value === 'help/about/' ? '#partner' : ''}`;
    fit();
  };
  note.textContent = 'The logo on public printouts is switched off; the board stays neutral.';
  const shapes = (Object.keys(VIEWS) as (keyof typeof VIEWS)[]).map((id) =>
    h('button', { type: 'button', 'aria-pressed': String(id === shape), click: (e) => {
      shape = id;
      for (const b of shapes) b.setAttribute('aria-pressed', String(b === e.currentTarget));
      // On the phone the partner stands under “About the app” only, and only boards can be printed with one.
      page.value = { desktop: '', mobile: 'help/about/', print: board }[id];
      allow();
      load();
    } }, VIEWS[id][2]));
  new ResizeObserver(fit).observe(view);
  const problem = h('p', { class: 'note note-danger', role: 'alert', hidden: true });
  const same = p.status === 'active' && !pending(p);
  const consent = needsConsent(p) ? h('input', { type: 'checkbox', id: 'consent' }) : null;
  const refused = (text: string) => {
    problem.textContent = text;
    problem.hidden = false;
  };
  const old = h('p', { class: 'note note-danger', role: 'alert', hidden: true }, 'The latest changes could not be saved. This preview shows the draft saved before.');
  queueMicrotask(load);
  return { head: { title: `Preview: ${p.draft.name}`, back: toEditor(key, { class: 'back' }, '‹ Edit partner'), state: status(p) }, news: (news: News) => {
    if (news.key !== key) return;
    if (news.event === 'not-saved') old.hidden = false;
    else void render();
  }, body: [
    old,
    h('div', { class: 'controls' }, h('div', { class: 'segments', role: 'group', 'aria-label': 'View' }, ...shapes), h('label', {}, 'Language', language), h('label', {}, 'Page', page), tab),
    note,
    h('div', {}, stage),
    h('div', { style: 'margin-top:1.25rem' }, problem),
    !p.publishedAt && h('p', { class: 'quiet' }, `Once published, the link works at once and the partner ID “${p.id}” can no longer be changed.`),
    consent && h('div', { class: 'field' }, h('label', { class: 'check', for: 'consent' }, consent, 'The organisation has agreed in writing to the use of its name, logo, introduction text and links.')),
    h('div', { class: 'actions actions-apart' },
      toEditor(key, { class: 'button' }, 'Back to editing'),
      same
        ? h('a', { class: 'button button-main', href: `#/${key}/share` }, 'Open sharing kit')
        : work(p.status === 'active' ? 'Publish changes' : 'Publish', { class: 'button button-main' }, async () => {
            if (consent && !consent.checked) {
              refused('Please confirm the written consent of the organisation first.');
              return consent.focus();
            }
            tell({ key, event: 'status', from: p.version, partner: await api<PartnerRecord>(`partners/${key}/publish`, 'POST', { version: p.version, consent: consent?.checked }) });
            say('Published.');
            location.hash = `#/${key}/share`;
          }, (e) => {
            refused([e.message, ...(e instanceof ApiError ? e.problems.map((x) => x.text) : [])].join(' '));
          })),
  ] };
}

/** Sharing kit */
const QR = { errorCorrectionLevel: 'M', margin: 4 } as const;
async function code(address: string): Promise<{ svg: SVGElement; png: string }> {
  const canvas = document.createElement('canvas');
  const [svg] = await Promise.all([QRCode.toString(address, { ...QR, type: 'svg' }), QRCode.toCanvas(canvas, address, { ...QR, width: 1200 })]);
  let picture = canvas;
  if (PREVIEW) {
    picture = h('canvas', { width: canvas.width, height: canvas.height + 90 });
    const context = picture.getContext('2d')!;
    context.fillStyle = '#fff';
    context.fillRect(0, 0, picture.width, picture.height);
    context.drawImage(canvas, 0, 0);
    context.fillStyle = '#a32932';
    context.font = '600 52px system-ui, sans-serif';
    context.textAlign = 'center';
    context.fillText('PREVIEW: do not pass on', picture.width / 2, canvas.height + 40);
  }
  const { default: jsQR } = await import('jsqr');
  const { data: pixels, width, height } = picture.getContext('2d')!.getImageData(0, 0, picture.width, picture.height);
  if (jsQR(pixels, width, height)?.data !== address) throw new ApiError('The QR code could not be read back, so it is not offered.');
  const el = document.importNode(new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement as unknown as SVGElement, true);
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', `${PREVIEW ? 'Preview QR code' : 'QR code'}: ${address}`);
  return { svg: el, png: picture.toDataURL('image/png') };
}
const bytes = (png: string) => Uint8Array.from(atob(png.split(',')[1]!), (c) => c.charCodeAt(0));
async function copy(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    say(done);
  } catch {
    say('Copying is not possible here. Please select the text and copy it.');
  }
}

async function distribution(key: number): Promise<View | null> {
  const p = await api<PartnerRecord>(`partners/${key}`);
  if (p.status !== 'active' || !p.published) {
    location.replace(`#/${key}`);
    return null;
  }
  const partner = p.published;
  const fileName = (language: Language, what: string) => `${PREVIEW ? 'preview-' : ''}tap-for-words-${p.id}-${language === 'en' ? 'international' : language}-${what}`;
  const language = h('select', { id: 'share-language' }, ...data.languages.map((l) => option(l.id, l.id === 'en' ? 'International (texts in English)' : l.name, l.id === partner.language)));
  const channel = h('select', { id: 'share-channel' }, ...Object.entries(CHANNEL_NAMES).map(([id, text]) => option(id, text, id === 'website')));
  const main = h('div');
  const materials = h('div');

  const fill = async () => {
    const [id, way] = [language.value as Language, channel.value as Channel];
    const { base, card } = data.languages.find((l) => l.id === id)!;
    const texts = data.kit[id];
    const cardPath = card.slice(base.length);
    const link = (path = '', by?: Channel) => partnerLink(ORIGIN, id, p.id, path, by);
    const address = link('', way);
    const { svg, png } = await code(address);
    // The choice may have changed while the code was made.
    if (language.value !== id || channel.value !== way) return;
    main.replaceChildren(
      h('p', { class: 'label' }, PREVIEW ? 'Preview link' : 'App link'), h('p', { class: 'address', id: 'share-address' }, address),
      h('button', { type: 'button', class: 'button button-wide', click: () => copy(address, 'Link copied.') }, PREVIEW ? 'Copy preview link' : 'Copy app link'),
      h('div', { class: 'share' },
        h('figure', { class: 'share-code' }, svg, h('figcaption', { class: 'hint' }, PREVIEW ? 'Preview QR code. Do not pass it on.' : 'Print at least 3 cm wide.')),
        h('div', { class: 'share-actions' },
          h('a', { class: 'button', href: png, download: fileName(id, `${way}-qr-code.png`) }, PREVIEW ? 'Download preview QR code' : 'Download QR code'),
          h('button', { type: 'button', class: 'button', click: () => copy(sharingText(texts, way, address), 'Sharing text copied.') }, 'Copy sharing text'),
          h('p', { class: 'address', id: 'share-text', lang: id }, texts.text[way]))),
    );
    const page = (name: string, path: string) => h('li', {}, h('strong', { class: 'list-words' }, name), h('div', { class: 'list-actions' },
      h('button', { type: 'button', class: 'button', 'aria-label': `Copy link: ${name}`, click: () => copy(link(path, way), 'Link copied.') }, 'Copy link'),
      // Without the channel: opened from here, it was not passed on.
      h('a', { class: 'button', href: link(path), target: '_blank', rel: 'noopener', 'aria-label': `Open: ${name}` }, 'Open')));
    const snippet = embed(texts, id, link('', 'website'));
    materials.replaceChildren(h('ul', { class: 'list list-plain' },
      ...[partner.board && page('Communication board', `boards/${partner.board}/`), page('Aphasia card', cardPath)].filter((e) => e instanceof Node),
      h('li', {}, h('strong', { class: 'list-words' }, 'Printable sharing sheet'), h('div', { class: 'list-actions' }, work('Open', { 'aria-label': 'Open: Printable sharing sheet' }, () => handout(p, id)))),
      h('li', {}, h('strong', { class: 'list-words' }, 'Website embed'), h('div', { class: 'list-actions' }, h('button', { type: 'button', class: 'button', 'aria-label': 'Copy code: Website embed', click: () => copy(snippet, 'Code copied.') }, 'Copy code')),
        h('details', { class: 'list-more' }, h('summary', {}, 'Show code'), h('code', { class: 'address', id: 'share-embed' }, snippet)))));
  };
  const change = () => void fill().catch((e: Error) => say(e.message));
  language.addEventListener('change', change);
  channel.addEventListener('change', change);
  await fill();

  const zip = work('Download sharing kit (.zip)', { class: 'button button-main button-wide' }, async () => {
    const id = language.value as Language;
    const { base, card } = data.languages.find((l) => l.id === id)!;
    const board = partner.board;
    const [icon, sheet, app, boardCode] = await Promise.all([
      fetch('/favicon.svg').then(async (r) => new Uint8Array(await r.arrayBuffer())),
      fillHandout(p, id),
      code(partnerLink(ORIGIN, id, p.id, '', 'print')),
      board && code(partnerLink(ORIGIN, id, p.id, `boards/${board}/`, 'print')),
    ]);
    const markup = sheet.innerHTML.replace('src="/favicon.svg"', `src="data:image/svg+xml;base64,${btoa(Array.from(icon, (b) => String.fromCharCode(b)).join(''))}"`);
    const file = kitFile({ origin: ORIGIN, id: p.id, name: partner.name, language: id, texts: data.kit[id], card: card.slice(base.length), board, sheet: sheetFile(markup, sheetCss, id), icon, code: bytes(app.png), boardCode: boardCode ? bytes(boardCode.png) : null, preview: PREVIEW });
    const address = URL.createObjectURL(new Blob([file as BlobPart], { type: 'application/zip' }));
    h('a', { href: address, download: fileName(id, 'sharing-kit.zip') }).click();
    setTimeout(() => URL.revokeObjectURL(address), 60_000);
    say('Sharing kit created.');
  });

  const problem = h('p', { class: 'problem', role: 'alert' });
  const dialog: HTMLDialogElement = h('dialog', { 'aria-labelledby': 'end-title' },
    h('h2', { id: 'end-title' }, `Deactivate ${partner.name}?`),
    h('p', {}, 'Links and QR codes already shared then lead to the neutral app. On devices that already show the partner, the notice disappears the next time they check with the server. People’s own content is kept.'),
    problem,
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'button', click: () => dialog.close() }, 'Cancel'),
      work('Deactivate', { class: 'button button-danger' }, async () => {
        tell({ key, event: 'status', from: p.version, partner: await api<PartnerRecord>(`partners/${key}/deactivate`, 'POST', { version: p.version }) });
        dialog.close();
        say('Partner deactivated.');
        location.hash = '#/';
      }, (e) => (problem.textContent = e.message))));
  return { head: { title: partner.name, back: back('#/', 'Partners'), about: 'Sharing kit', state: status(p) }, body: [
    PREVIEW && h('p', { class: 'note' }, h('strong', {}, 'Preview. '), 'These links and QR codes lead to a test version. Do not pass them on.'),
    pending(p) && h('p', { class: 'note' }, 'There are saved changes that are not published yet. ', h('a', { href: `#/${key}/preview` }, 'Review and publish')),
    h('section', { class: 'card' }, h('h2', {}, 'Sharing preferences'), h('div', { class: 'controls controls-two' }, h('label', {}, 'Language', language), h('label', {}, 'Distribution channel', channel)), main),
    h('section', { class: 'card' }, h('h2', {}, 'Additional materials'), materials),
    h('div', { class: 'actions' }, zip),
    h('p', { class: 'quiet', style: 'margin-top:.75rem' }, 'Contains the links, QR codes, texts, sharing sheet and website link in the chosen language, each with its own channel.'),
    h('div', { class: 'actions actions-apart' }, toEditor(key, { class: 'button' }, 'Edit'), h('button', { type: 'button', class: 'button button-danger', click: () => dialog.showModal() }, 'Deactivate partner')),
    dialog,
  ] };
}

/** Fills the page to print. Its code always counts as printed, whatever channel is chosen. */
async function fillHandout(p: PartnerRecord, language: Language): Promise<HTMLElement> {
  const t = data.kit[language];
  const partner = p.published!;
  const sheet = document.getElementById('handout')!;
  const icon = h('img', { src: '/favicon.svg', alt: '' });
  const mark = h('img', { src: partner.logo, alt: '' });
  const { svg } = await code(partnerLink(ORIGIN, language, p.id, '', 'print'));
  sheet.lang = language;
  sheet.replaceChildren(
    ...(PREVIEW ? [h('p', { class: 'handout-preview', lang: 'en' }, 'PREVIEW: do not pass on')] : []),
    h('div', { class: 'handout-brand' }, icon, 'Tap for Words'), h('h1', {}, t.title), h('p', {}, t.lead), h('p', {}, t.free),
    // The short address, for typing it in.
    h('div', { class: 'handout-code' }, svg, h('strong', {}, t.scan), h('span', {}, partnerLink(ORIGIN, language, p.id).replace(/^https?:\/\//, ''))),
    h('div', { class: 'handout-foot' }, mark, h('div', {}, `${t.by} `, h('b', {}, partner.name), isDemo(p.id) && h('span', {}, t.demo))),
  );
  await Promise.all([icon, mark].map((i) => i.decode().catch(() => undefined)));
  return sheet;
}
async function handout(p: PartnerRecord, language: Language) {
  await fillHandout(p, language);
  const title = document.title;
  document.title = `${PREVIEW ? 'preview-' : ''}tap-for-words-${p.id}-${language}`;
  window.print();
  document.title = title;
}

let turn = 0;
async function render() {
  const mine = ++turn;
  const [key, what] = location.hash.replace(/^#\/?/, '').split('/');
  let next: View | null;
  try {
    if (!key) next = await overview();
    else if (key === 'new') next = await editor(null);
    else if (!/^\d+$/.test(key)) next = { head: { title: 'Partners', back: back('#/', 'Partners') }, body: [h('p', {}, 'This view does not exist.')] };
    else next = await (what === 'preview' ? preview : what === 'share' ? distribution : editor)(Number(key));
  } catch (error) {
    next = { head: { title: 'Partners', back: key ? back('#/', 'Partners') : undefined }, body: [h('p', { class: 'note note-danger', role: 'alert' }, (error as Error).message), h('button', { type: 'button', class: 'button', click: () => void render() }, 'Try again')] };
  }
  if (mine !== turn || !next) return;
  unsaved = false;
  show(next);
}

let shownHash = location.hash;
window.addEventListener('hashchange', () => {
  if (location.hash === shownHash) return;
  if (unsaved && !window.confirm('Your changes are not saved. Leave this page anyway?')) return history.replaceState(null, '', shownHash || '#/');
  shownHash = location.hash;
  void render().then(() => {
    window.scrollTo(0, 0);
    headPage.querySelector('h1')?.focus({ preventScroll: true });
  });
});
window.addEventListener('beforeunload', (e) => unsaved && e.preventDefault());
void render();

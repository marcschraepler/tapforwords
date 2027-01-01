/** Internal administration: four views behind #/, #/new, #/<key>, #/<key>/preview and #/<key>/share. What is allowed is decided by the server. */
import QRCode from 'qrcode';
import type { Language } from '../lib/bases';
import { isDemo, PARTNER_LIMITS, partnerLink, partnerSlug, type PartnerContent, type PartnerProblem, type PartnerRecord } from '../lib/partners';
import type { KitLanguage } from '../lib/partner-kit';
import type { AdminData } from './data';
import { logoFrom } from './logo';

const data = JSON.parse(document.getElementById('admin-data')!.textContent!) as AdminData;
const view = document.getElementById('view')!;
/** The address on *.pages.dev shows the same website, but must not be passed on. */
const ORIGIN = location.hostname === 'tapforwords.pages.dev' ? 'https://tapforwords.app' : location.origin;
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

const pending = (p: PartnerRecord) => p.status === 'active' && JSON.stringify(p.draft) !== JSON.stringify(p.published);
const status = (p: PartnerRecord) => h('span', { class: `status status-${p.status}` }, STATUS[p.status] + (pending(p) ? ', unpublished changes' : ''));
const logo = (content: PartnerContent) => (content.logo ? h('img', { class: 'logo', src: content.logo, alt: '' }) : h('span', { class: 'logo logo-empty' }));
const option = (value: string, text: string, selected: boolean) => h('option', { value, selected }, text);
const languageName = (id: string) => data.languages.find((l) => l.id === id)?.name ?? id;
const back = (href: string, text: string) => h('a', { class: 'back', href }, `‹ ${text}`);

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
    }
  });
  return button;
}

/** Overview */
let filter: 'all' | PartnerRecord['status'] = 'all';
async function overview() {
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
                p.status === 'active' && h('a', { class: 'button', href: `#/${p.key}/share`, 'aria-label': `Share: ${p.draft.name}` }, 'Share'),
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
  return [
    h('div', { class: 'head' }, h('h1', {}, 'Manage partners'), h('a', { class: 'button button-main', href: '#/new' }, 'New partner')),
    h('div', { class: 'segments', role: 'group', 'aria-label': 'Filter by status' }, ...filters),
    list,
    all.length > 0 && h('div', { class: 'actions' }, h('a', { class: 'button', href: '/intern/api/export', download: true }, 'Download backup')),
  ];
}

/** Form */
let unsaved = false;
async function editor(key: number | null) {
  let partner = key === null ? null : await api<PartnerRecord>(`partners/${key}`);
  const content: PartnerContent = partner ? structuredClone(partner.draft) : { name: '', language: 'en', logo: '', introductions: {}, board: null, publicPrint: true };
  const fixed = Boolean(partner?.publishedAt);
  let ownId = Boolean(partner);

  const errors = new Map<string, { box: HTMLElement; control: () => HTMLElement | null }>();
  const error = (name: string, control: () => HTMLElement | null) => {
    const box = h('p', { class: 'error', id: `error-${name}`, hidden: true });
    errors.set(name, { box, control });
    return box;
  };
  const alert = h('p', { class: 'note note-danger', role: 'alert', hidden: true });
  const clear = () => {
    alert.hidden = true;
    for (const { box, control } of errors.values()) {
      box.hidden = true;
      control()?.removeAttribute('aria-invalid');
    }
  };
  const failed = (e: Error) => {
    clear();
    alert.textContent = e.message;
    alert.hidden = false;
    for (const p of e instanceof ApiError ? e.problems : []) {
      const place = errors.get(p.language ? `introductions-${p.language}` : p.field) ?? errors.get(p.field);
      if (!place) continue;
      place.box.textContent = p.text;
      place.box.hidden = false;
      place.control()?.setAttribute('aria-invalid', 'true');
      place.control()?.closest('details')?.setAttribute('open', '');
    }
    const first = view.querySelector<HTMLElement>('[aria-invalid]');
    (first ?? alert).scrollIntoView({ block: 'center' });
    first?.focus();
  };

  const name = h('input', { type: 'text', id: 'name', value: content.name, maxlength: PARTNER_LIMITS.name, autocomplete: 'off', 'aria-describedby': 'error-name' });
  const id = h('input', { type: 'text', id: 'id', value: partner?.id ?? '', maxlength: PARTNER_LIMITS.id, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', readonly: fixed, 'aria-describedby': 'hint-id error-id' });
  name.addEventListener('input', () => {
    if (!ownId) id.value = partnerSlug(name.value);
  });
  id.addEventListener('input', () => (ownId = id.value !== ''));

  const file = h('input', { type: 'file', id: 'logo', accept: 'image/png,image/jpeg,image/webp,image/svg+xml', 'aria-describedby': 'hint-logo error-logo' });
  const shown = h('span', {}, logo(content));
  file.addEventListener('change', async () => {
    if (!file.files?.[0]) return;
    clear();
    try {
      content.logo = await logoFrom(file.files[0]);
      shown.replaceChildren(logo(content));
      unsaved = true;
    } catch (e) {
      failed(new ApiError('The logo was not added.', [{ field: 'logo', text: (e as Error).message }]));
    }
    file.value = '';
  });

  const language = h('select', { id: 'language', 'aria-describedby': 'hint-language error-language' }, ...data.languages.map((l) => option(l.id, l.id === 'en' ? 'International: language of the device' : `Always ${l.name}`, l.id === content.language)));
  const english = h('div');
  const translations = h('div');
  const summary = h('summary');
  const more = h('select', { id: 'more' });
  const fillIntroductions = (focus?: string) => {
    for (const k of [...errors.keys()]) if (k.startsWith('introductions-')) errors.delete(k);
    const used = data.languages.map((l) => l.id).filter((l) => l !== 'en' && Object.hasOwn(content.introductions, l));
    const field = (l: Language) => {
      const text = h('textarea', { id: `intro-${l}`, rows: 2, maxlength: PARTNER_LIMITS.introduction, lang: l, 'aria-describedby': `hint-intro error-introductions-${l}` });
      text.value = content.introductions[l] ?? '';
      text.addEventListener('input', () => (content.introductions[l] = text.value));
      return h('div', { class: 'intro' },
        h('div', { class: 'intro-head' }, h('label', { for: `intro-${l}` }, languageName(l)), l !== 'en' && h('button', { type: 'button', class: 'link', 'aria-label': `Remove ${languageName(l)}`, click: () => {
          delete content.introductions[l];
          unsaved = true;
          fillIntroductions();
          more.focus();
        } }, 'Remove')),
        text, error(`introductions-${l}`, () => text));
    };
    english.replaceChildren(field('en'));
    translations.replaceChildren(...used.map(field));
    summary.textContent = used.length ? `Translations (${used.length}): ${used.map(languageName).join(', ')}` : 'Translations: none yet';
    more.replaceChildren(option('', 'Add a language …', true), ...data.languages.filter((l) => l.id !== 'en' && !used.includes(l.id)).map((l) => option(l.id, l.name, false)));
    more.disabled = used.length === data.languages.length - 1;
    if (focus) document.getElementById(`intro-${focus}`)?.focus();
  };
  more.addEventListener('change', () => {
    const added = more.value as Language;
    content.introductions[added] = '';
    fillIntroductions(added);
  });
  fillIntroductions();

  const board = h('select', { id: 'board', 'aria-describedby': 'hint-board error-board' }, option('', 'None', !content.board), ...data.boards.map((b) => option(b.id, b.name, b.id === content.board)));
  const print = h('input', { type: 'checkbox', id: 'print', checked: content.publicPrint });

  const save = async () => {
    clear();
    const sent = {
      id: id.value.trim(),
      content: {
        ...content, name: name.value.trim(), language: language.value, board: board.value || null, publicPrint: print.checked,
        introductions: Object.fromEntries(Object.entries(content.introductions).map(([l, t]) => [l, t.replace(/\s+/g, ' ').trim()]).filter(([, t]) => t)),
      },
    };
    partner = partner ? await api<PartnerRecord>(`partners/${partner.key}`, 'PUT', { version: partner.version, ...sent }) : await api<PartnerRecord>('partners', 'POST', sent);
    unsaved = false;
    return partner;
  };

  return [
    back('#/', 'Partners'),
    h('div', { class: 'head' }, h('h1', {}, partner ? 'Edit partner' : 'New partner'), partner ? status(partner) : h('span', { class: 'status' }, 'Draft')),
    alert,
    partner?.status === 'active' && h('p', { class: 'note' }, 'This partner is published. Changes become visible only when you publish again.'),
    h('form', { class: 'card', novalidate: true, input: () => (unsaved = true), submit: (e) => e.preventDefault() },
      h('div', { class: 'field' }, h('label', { for: 'name' }, 'Organisation name'), name, error('name', () => name)),
      h('div', { class: 'field' }, h('label', { for: 'id' }, 'Partner ID'), id,
        h('p', { class: 'hint', id: 'hint-id' }, fixed ? 'Fixed, so that links and QR codes already shared keep working.' : 'Part of the link. Cannot be changed after the first publication.'), error('id', () => id)),
      h('div', { class: 'field' }, h('span', { class: 'label' }, 'Logo'),
        h('div', { class: 'upload' }, shown, file, h('label', { class: 'button', for: 'logo' }, 'Choose file')),
        h('p', { class: 'hint', id: 'hint-logo' }, 'PNG, JPEG, WebP or SVG. Best square and without a margin; it is reduced to 256 pixels.'), error('logo', () => file)),
      h('fieldset', { class: 'field' }, h('legend', {}, 'Introduction (optional)'),
        h('p', { class: 'hint', id: 'hint-intro', style: 'margin:0 0 .75rem' }, `One sentence under “About the app”, up to ${PARTNER_LIMITS.introduction} characters. In a language without a text it is left out.`),
        english,
        h('details', {}, summary, translations, error('introductions', () => more), h('label', { for: 'more', class: 'label' }, 'Another language'), more)),
      h('div', { class: 'field' }, h('label', { for: 'language' }, 'Link to share'), language,
        h('p', { class: 'hint', id: 'hint-language' }, 'International works in every country: the link opens the app in the language of the device, otherwise in English. A fixed language suits regional partners.'), error('language', () => language)),
      h('div', { class: 'field' }, h('label', { for: 'board' }, 'Public communication board'), board, h('p', { class: 'hint', id: 'hint-board' }, 'Gets its own link under “Share”.'), error('board', () => board)),
      h('div', { class: 'field' }, h('label', { class: 'check', for: 'print' }, print, 'Show the partner logo on public printouts')),
    ),
    h('div', { class: 'actions actions-apart' },
      work('Save draft', {}, async () => {
        const saved = await save();
        say('Draft saved.');
        if (key === null) location.replace(`#/${saved.key}`);
        else void render();
      }, failed),
      work('Open preview', { class: 'button button-main' }, async () => {
        const saved = await save();
        if (key === null) history.replaceState(null, '', `#/${saved.key}`);
        location.hash = `#/${saved.key}/preview`;
      }, failed),
    ),
  ];
}

/** Preview and release */
const VIEWS = { desktop: [1280, 800, 'Desktop'], mobile: [390, 844, 'Mobile'], print: [794, 1123, 'Print'] } as const;
async function preview(key: number) {
  const p = await api<PartnerRecord>(`partners/${key}`);
  let shape: keyof typeof VIEWS = 'desktop';
  const frame = h('iframe', { title: 'Preview of the web app' });
  const stage = h('div', { class: 'stage' }, frame);
  const language = h('select', { id: 'preview-language', change: () => load() }, ...data.languages.map((l) => option(l.id, l.name, l.id === p.draft.language)));
  const page = h('select', { id: 'preview-page', change: () => load() }, option('', 'Home', true), option('help/about/', 'About the app', false), ...data.boards.map((b) => option(`boards/${b.id}/`, `Board: ${b.name}`, false)));
  const board = `boards/${p.draft.board ?? 'hospital'}/`;
  const note = h('p', { class: 'note', hidden: true });
  const fit = () => {
    const [width, height] = VIEWS[shape];
    stage.classList.toggle('stage-narrow', shape !== 'desktop');
    const scale = Math.min(1, (stage.parentElement?.clientWidth ?? width) / width);
    frame.style.cssText = `width:${width}px;height:${height}px;transform:scale(${scale});margin:0 ${-width * (1 - scale)}px ${-height * (1 - scale)}px 0`;
  };
  const load = () => {
    const base = data.languages.find((l) => l.id === language.value)!.base;
    note.hidden = shape !== 'print' || p.draft.publicPrint;
    frame.src = `/intern/partner/preview/${p.key}${base}${page.value}?v=${p.version}${shape === 'print' ? '&print' : ''}${page.value === 'help/about/' ? '#partner' : ''}`;
    fit();
  };
  note.textContent = 'The logo on public printouts is switched off; the board stays neutral.';
  const shapes = (Object.keys(VIEWS) as (keyof typeof VIEWS)[]).map((id) =>
    h('button', { type: 'button', 'aria-pressed': String(id === shape), click: (e) => {
      shape = id;
      for (const b of shapes) b.setAttribute('aria-pressed', String(b === e.currentTarget));
      // On the phone the partner stands under “About the app” only, and only boards can be printed with one.
      page.value = { desktop: '', mobile: 'help/about/', print: board }[id];
      for (const o of page.options) o.disabled = id === 'print' && !o.value.startsWith('boards/');
      load();
    } }, VIEWS[id][2]));
  new ResizeObserver(fit).observe(view);
  const problem = h('p', { class: 'note note-danger', role: 'alert', hidden: true });
  const same = p.status === 'active' && !pending(p);
  queueMicrotask(load);
  return [
    back(`#/${key}`, 'Edit partner'),
    h('div', { class: 'head' }, h('h1', {}, `Preview: ${p.draft.name}`), status(p)),
    h('div', { class: 'controls' }, h('div', { class: 'segments', role: 'group', 'aria-label': 'View' }, ...shapes), h('label', {}, 'Language', language), h('label', {}, 'Page', page)),
    note,
    h('div', {}, stage),
    h('div', { style: 'margin-top:1.25rem' }, problem),
    !p.publishedAt && h('p', { class: 'quiet' }, `Once published, the link works at once and the partner ID “${p.id}” can no longer be changed.`),
    h('div', { class: 'actions actions-apart' },
      h('a', { class: 'button', href: `#/${key}` }, 'Back to editing'),
      same
        ? h('a', { class: 'button button-main', href: `#/${key}/share` }, 'Go to sharing')
        : work(p.status === 'active' ? 'Publish changes' : 'Publish', { class: 'button button-main' }, async () => {
            await api(`partners/${key}/publish`, 'POST', { version: p.version });
            say('Published.');
            location.hash = `#/${key}/share`;
          }, (e) => {
            problem.textContent = [e.message, ...(e instanceof ApiError ? e.problems.map((x) => x.text) : [])].join(' ');
            problem.hidden = false;
          })),
  ];
}

/** Passing on */
const QR = { errorCorrectionLevel: 'M', margin: 4 } as const;
async function code(address: string): Promise<{ svg: SVGElement; png: string }> {
  const canvas = document.createElement('canvas');
  const [svg] = await Promise.all([QRCode.toString(address, { ...QR, type: 'svg' }), QRCode.toCanvas(canvas, address, { ...QR, width: 1200 })]);
  const { default: jsQR } = await import('jsqr');
  const { data: pixels, width, height } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
  if (jsQR(pixels, width, height)?.data !== address) throw new ApiError('The QR code could not be read back, so it is not offered.');
  const el = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement as unknown as SVGElement;
  return { svg: document.importNode(el, true), png: canvas.toDataURL('image/png') };
}
async function copy(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    say(done);
  } catch {
    say('Copying is not possible here. Please select the text and copy it.');
  }
}

async function distribution(key: number) {
  const p = await api<PartnerRecord>(`partners/${key}`);
  if (p.status !== 'active' || !p.published) {
    location.replace(`#/${key}`);
    return [];
  }
  const partner = p.published;
  const line = (text: string, href: string) => h('div', { class: 'row', style: 'margin-top:.75rem' }, h('p', { class: 'address' }, h('strong', {}, `${text}: `), href.replace('https://', '')), h('button', { type: 'button', class: 'button', 'aria-label': `Copy link: ${text}`, click: () => copy(href, 'Link copied.') }, 'Copy'));
  const picture = async (address: string) => {
    const { svg, png } = await code(address);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `QR code: ${address}`);
    return { svg, png };
  };
  const download = (png: string, name: string) => h('a', { class: 'button', href: png, download: `tap-for-words-${name}.png` }, 'Download QR code');

  const worldwide = partnerLink(ORIGIN, 'en', p.id);
  const world = await picture(worldwide);
  const international = h('section', { class: 'card', id: 'international' }, h('h2', {}, 'International link'),
    h('p', { class: 'quiet' }, 'One link and one QR code for every country. The app opens in the language of the device, otherwise in English.'),
    line('App', worldwide),
    h('div', { class: 'share', style: 'margin-top:1.25rem' }, h('div', { class: 'share-code' }, world.svg), h('div', { class: 'share-actions' }, download(world.png, p.id))));

  const body = h('div');
  const fill = async (id: Language) => {
    const { base, card } = data.languages.find((l) => l.id === id)!;
    const link = (path = '') => partnerLink(ORIGIN, id, p.id, path);
    const address = link();
    const kit = data.kit[id as KitLanguage] as AdminData['kit'][KitLanguage] | undefined;
    const { svg, png } = id === 'en' ? world : await picture(address);
    // The choice may have changed while the code was made.
    if (language.value !== id) return;
    body.replaceChildren(
      ...[id !== 'en' && line('App', address), partner.board && line('Communication board', link(`boards/${partner.board}/`)), line('Aphasia card', link(card.slice(base.length)))].filter((e) => e instanceof Node),
      h('div', { class: 'share', style: 'margin-top:1.25rem' }, id !== 'en' && h('div', { class: 'share-code' }, svg),
        h('div', { class: 'share-actions' },
          id !== 'en' && download(png, `${p.id}-${id}`),
          partner.board && h('a', { class: 'button', href: link(`boards/${partner.board}/`), target: '_blank', rel: 'noopener' }, 'Open communication board'),
          kit && h('button', { type: 'button', class: 'button', click: () => handout(p, id as KitLanguage, address, svg) }, 'Open print template'),
          kit && h('button', { type: 'button', class: 'button', click: () => copy(`${kit.text}\n\n${address}`, 'Sharing text copied.') }, 'Copy sharing text'),
          !kit && h('p', { class: 'quiet' }, `The print template and sharing text are not available in this language yet, only in: ${Object.keys(data.kit).map(languageName).join(', ')}.`))),
    );
  };
  const language = h('select', { id: 'share-language', change: () => void fill(language.value as Language).catch((e: Error) => say(e.message)) }, ...data.languages.map((l) => option(l.id, l.name, l.id === partner.language)));
  await fill(partner.language);
  const single = h('section', { class: 'card', id: 'single' }, h('h2', {}, 'In a specific language'), h('div', { class: 'controls' }, h('label', {}, 'Language', language)), body);

  const problem = h('p', { class: 'problem', role: 'alert' });
  const dialog: HTMLDialogElement = h('dialog', { 'aria-labelledby': 'end-title' },
    h('h2', { id: 'end-title' }, `Deactivate ${partner.name}?`),
    h('p', {}, 'Links and QR codes already shared then lead to the neutral app. On devices that already show the partner, the notice disappears the next time they check with the server. People’s own content is kept.'),
    problem,
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'button', click: () => dialog.close() }, 'Cancel'),
      work('Deactivate', { class: 'button button-danger' }, async () => {
        await api(`partners/${key}/deactivate`, 'POST', { version: p.version });
        dialog.close();
        say('Partner deactivated.');
        location.hash = '#/';
      }, (e) => (problem.textContent = e.message))));
  return [
    back('#/', 'Partners'),
    h('div', { class: 'head' }, h('div', { class: 'head-partner' }, logo(partner), h('h1', {}, partner.name)), status(p)),
    pending(p) && h('p', { class: 'note' }, 'There are saved changes that are not published yet. ', h('a', { href: `#/${key}/preview` }, 'Review and publish')),
    ...(partner.language === 'en' ? [international, single] : [single, international]),
    h('div', { class: 'actions actions-apart' }, h('a', { class: 'button', href: `#/${key}` }, 'Edit'), h('button', { type: 'button', class: 'button button-danger', click: () => dialog.showModal() }, 'Deactivate partner')),
    dialog,
  ];
}

async function handout(p: PartnerRecord, language: KitLanguage, address: string, svg: SVGElement) {
  const t = data.kit[language];
  const partner = p.published!;
  const sheet = document.getElementById('handout')!;
  const icon = h('img', { src: '/favicon.svg', alt: '' });
  const mark = h('img', { src: partner.logo, alt: '' });
  sheet.lang = language;
  sheet.replaceChildren(
    h('div', { class: 'handout-brand' }, icon, 'Tap for Words'), h('h1', {}, t.title.replace(/\u00ad/g, '')), h('p', {}, t.lead), h('p', {}, t.free),
    h('div', { class: 'handout-code' }, svg.cloneNode(true), h('strong', {}, t.scan), h('span', {}, address)),
    h('div', { class: 'handout-foot' }, mark, h('div', {}, `${t.by} `, h('b', {}, partner.name), isDemo(p.id) && h('span', {}, t.demo))),
  );
  await Promise.all([icon, mark].map((i) => i.decode().catch(() => undefined)));
  const title = document.title;
  document.title = `tap-for-words-${p.id}-${language}`;
  window.print();
  document.title = title;
}

let turn = 0;
async function render() {
  const mine = ++turn;
  const [key, what] = location.hash.replace(/^#\/?/, '').split('/');
  let children: Child[];
  try {
    if (!key) children = await overview();
    else if (key === 'new') children = await editor(null);
    else if (!/^\d+$/.test(key)) children = [back('#/', 'Partners'), h('p', {}, 'This view does not exist.')];
    else children = await (what === 'preview' ? preview : what === 'share' ? distribution : editor)(Number(key));
  } catch (error) {
    children = [back('#/', 'Partners'), h('p', { class: 'note note-danger', role: 'alert' }, (error as Error).message), h('button', { type: 'button', class: 'button', click: () => void render() }, 'Try again')];
  }
  if (mine !== turn) return;
  unsaved = false;
  view.replaceChildren(...children.filter((c): c is Node => c instanceof Node));
  const title = view.querySelector('h1')?.textContent;
  document.title = `${title ?? 'Partners'}: Tap for Words internal`;
}

let shownHash = location.hash;
window.addEventListener('hashchange', () => {
  if (location.hash === shownHash) return;
  if (unsaved && !window.confirm('Your changes are not saved. Leave this page anyway?')) return history.replaceState(null, '', shownHash || '#/');
  shownHash = location.hash;
  void render().then(() => {
    window.scrollTo(0, 0);
    view.focus({ preventScroll: true });
  });
});
window.addEventListener('beforeunload', (e) => unsaved && e.preventDefault());
void render();

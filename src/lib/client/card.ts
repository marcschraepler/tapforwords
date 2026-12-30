import { appAddress } from './address';
import { historyGuard } from './history-guard';
import { announce } from './announcement';
import { trackUmami } from '../umami-track';
import { tileImage } from '../images';
import { loadCustom } from '../sentences';
import { saveNewSentence } from './custom-save';
import { DEFAULT_CARD, cardOrder, fromOldCard, cleanCard, isDefault, cardContent, loadCard, emergencyText, hasContact, lockAfterEdit, lockChoice, lockContent, lockItem, lockSorted, lockWithoutLast, swapOnCard, withoutContact, type Card, type CardOrder, type CardContent, type LockId } from '../card';
import { remove, read, write, staysStored, STORAGE_KEYS } from './storage';
import { inApp, inTime, iphone, partsOrLoad } from './files';
import { makeSheetClosable, alignSheet } from './sheet';
import { lockScreenMeasure, drawLockScreen, type LockScreenDetails } from './lock-screen';
import { languageTag, type Language } from '../bases';
import type { AppTexts } from '../texts/de';
import { pageTexts } from './texts';
import { keepInView, swapping } from './drag';

export const customCard = (): Card => loadCard(read(STORAGE_KEYS.APP_CARD));

/** The default card is not stored: that way "key present" always means "customised". */
export function saveCard(card: Card): boolean {
  if (!isDefault(card)) return write(STORAGE_KEYS.APP_CARD, JSON.stringify(card));
  remove(STORAGE_KEYS.APP_CARD);
  return true;
}

/** Input from the former page /kommunikationskarte/ moves over once; an already customised card stays. Requests without room on the card become own sentences. */
export function adoptOldCard(): void {
  const alt = fromOldCard(read(STORAGE_KEYS.COMMUNICATION_CARD));
  if (!alt) return;
  if (read(STORAGE_KEYS.APP_CARD) === null && !alt.waiting && !saveCard(alt.card)) return;
  // Requests that find no room now, because all own sentences are taken, wait for a later start.
  const waiting = alt.rest.filter((text) => !['gespeichert', 'schon-da'].includes(saveNewSentence(text, loadCustom(read(STORAGE_KEYS.SENTENCES)))));
  if (!waiting.length) return remove(STORAGE_KEYS.COMMUNICATION_CARD);
  write(STORAGE_KEYS.COMMUNICATION_CARD, JSON.stringify({ waiting }));
}

/** `ownLanguage`: set when the card is shown in another language; what the person wrote keeps its own. */
export function fillCard(box: ParentNode, k: CardContent, ownLanguage?: Language): void {
  const mark = (el: HTMLElement, own: boolean) => (own && ownLanguage ? el.setAttribute('lang', languageTag(ownLanguage)) : el.removeAttribute('lang'));
  const set = (name: string, value: string) =>
    box.querySelectorAll<HTMLElement>(`[data-sk="${name}"]`).forEach((el) => {
      el.textContent = value;
      el.hidden = !value;
    });
  set('ausweis-titel', k.aphasiaCardTitle);
  set('titel', k.titel);
  box.querySelectorAll<HTMLElement>('[data-sk="titel"]').forEach((el) => mark(el, k.titleOwn));
  set('kurz', k.kurz);
  set('schwer-titel', k.schwer.length ? k.difficultTitle : '');
  set('schwer', k.schwer.join(' · '));
  box.querySelectorAll<HTMLElement>('[data-sk-difficulty-wrap]').forEach((el) => (el.hidden = !k.schwer.length));
  box.querySelectorAll<HTMLElement>('[data-sk="schwer-pills"]').forEach((el) =>
    el.replaceChildren(...k.schwer.map((text) => Object.assign(document.createElement('li'), { className: 'sk-difficulty-pill', textContent: text }))),
  );
  set('bitte', k.bitten.length ? k.bitte : '');
  set('dank', k.dank);
  set('name-label', k.name ? k.nameLabel : '');
  set('name', k.name);
  box.querySelectorAll<HTMLElement>('[data-sk-name-wrap]').forEach((el) => (el.hidden = !k.name));
  const contact = Boolean(k.kontaktName || k.kontaktTelefon);
  set('kontakt-label', contact ? k.contactLabel : '');
  set('kontakt-name', k.kontaktName);
  set('kontakt-telefon', k.kontaktTelefon);
  set('anrufen', k.anrufen);
  box.querySelectorAll<HTMLElement>('[data-sk-contact-wrap]').forEach((el) => (el.hidden = !contact));
  box.querySelectorAll<HTMLElement>('[data-sk="anrufen-wrap"]').forEach((el) => (el.hidden = !k.anrufen));
  box.querySelectorAll<HTMLElement>('[data-sk-footer-wrap]').forEach((el) => (el.hidden = !k.name && !contact));
  box.querySelectorAll<HTMLElement>('[data-sk-body]').forEach((el) => (el.hidden = !k.bitten.length && !k.schwer.length && !k.dank && !k.name && !contact));
  const link = box.querySelector<HTMLAnchorElement>('[data-sk-call-link]');
  if (link) {
    link.hidden = !k.tel;
    link.href = `tel:${k.tel}`;
    link.querySelector('[data-sk-call-text]')!.textContent = k.kontaktTelefon;
    link.querySelector('[data-sk-call-label]')!.textContent = `${k.callLabel} `;
    const withoutLink = box.querySelector<HTMLElement>('[data-sk-call]');
    if (withoutLink) withoutLink.hidden = Boolean(k.tel) || !k.kontaktTelefon;
  }
  box.querySelectorAll<HTMLElement>('[data-sk="bitten"]').forEach((list) => {
    list.replaceChildren(
      ...k.bitten.map((b) => {
        const li = document.createElement('li');
        if (list.hasAttribute('data-sk-images')) {
          const NS = 'http://www.w3.org/2000/svg';
          const svg = document.createElementNS(NS, 'svg');
          svg.setAttribute('class', 'app-image');
          svg.setAttribute('viewBox', '0 0 320 320');
          svg.setAttribute('aria-hidden', 'true');
          const image = document.createElementNS(NS, 'image');
          image.setAttribute('href', tileImage(b.bild));
          image.setAttribute('width', '320');
          image.setAttribute('height', '320');
          svg.append(image);
          const text = document.createElement('span');
          text.textContent = b.text;
          li.append(svg, text);
        } else li.textContent = b.text;
        // A long sentence is easier to read beside its picture than centred below it.
        li.toggleAttribute('data-long', b.text.length > 45);
        mark(li, Boolean(b.own));
        return li;
      }),
    );
  });
}

export const hasOwnText = (card: Card): boolean => (card.kopf === 'eigen' && card.eigen !== '') || card.eigeneBitte !== '';

/** The card texts of another language are embedded only on the pages that offer the choice. */
export function textsIn(language: Language): AppTexts['karte'] | undefined {
  const { language: page, karte } = pageTexts();
  if (language === page) return karte;
  return (JSON.parse(document.getElementById('app-cards')?.textContent ?? '{}') as Partial<Record<Language, AppTexts['karte']>>)[language];
}

let chosen: { page: Language; language: Language } | undefined;

/** Language of the card: stays the same from the shown card to saving and printing it, and never changes the app. */
export const cardLanguage = (): Language => {
  const { language: page } = pageTexts();
  return chosen?.page === page ? chosen.language : page;
};

/** Away from the card the choice ends: the next person it is shown to may speak another language. */
export const forgetCardLanguage = (): void => {
  chosen = undefined;
};

export function cardLanguageChoice(root: HTMLElement, signal: AbortSignal, changed: () => void): void {
  const field = root.querySelector<HTMLSelectElement>('[data-app-cardlanguage]');
  if (!field) return;
  field.value = cardLanguage();
  field.addEventListener(
    'change',
    () => {
      chosen = { page: pageTexts().language, language: field.value as Language };
      changed();
    },
    { signal },
  );
}

/** Without this a page left open shows, prints or saves the card as it was before a change in another window. */
export function onOtherChange(update: () => void, signal: AbortSignal): void {
  window.addEventListener('pageshow', (e) => e.persisted && update(), { signal });
  window.addEventListener('storage', (e) => (e.key === STORAGE_KEYS.APP_CARD || e.key === null) && update(), { signal });
}

/** Fills the card in the chosen language; returns the read-aloud text, whole and in pieces. */
export function cardInLanguage(box: HTMLElement, language: Language, card: Card = customCard()): Pick<CardContent, 'spoken' | 'parts'> {
  const { language: page } = pageTexts();
  const texts = textsIn(language);
  if (!texts) return { spoken: '', parts: [] };
  const content = cardContent(texts, card);
  fillCard(box, content, language === page ? undefined : page);
  const article = box.querySelector('article');
  article?.setAttribute('lang', languageTag(language));
  article?.setAttribute('aria-label', content.aphasiaCardTitle);
  const notice = box.querySelector<HTMLElement>('[data-app-freetext-hint]');
  if (notice) notice.hidden = language === page || !hasOwnText(card);
  return content;
}

/** Up to this many requests a card is read at a glance; more are allowed, with a hint. */
const REQUESTS_EASY = 5;

/** Page “Edit my card”: every change is saved locally right away. */
export function cardEdit(root: HTMLElement, signal: AbortSignal): void {
  const form = root.querySelector<HTMLFormElement>('[data-app-card-form]');
  const texts = pageTexts().karte;
  if (!form || !texts) return;
  const status = root.querySelector<HTMLElement>('[data-app-card-status]')!;
  const error = form.querySelector<HTMLElement>('[data-app-card-error]')!;
  const ownField = form.querySelector<HTMLElement>('[data-app-card-own]')!;
  const groups = [...form.querySelectorAll<HTMLElement>('[data-app-card-group]')];
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  const boxes = (name: string) => Array.from(form.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`));
  const TEXT_FIELDS = ['eigen', 'eigeneBitte', 'name', 'kontaktName', 'kontaktTelefon'] as const;
  const moreCount = form.querySelector<HTMLElement>('[data-app-card-more-count]')!;
  const long = form.querySelector<HTMLElement>('[data-app-card-long]')!;
  const auto = form.querySelector<HTMLElement>('[data-app-card-auto]')!;
  const bar = form.querySelector<HTMLElement>('.skb-ende')!;
  const header = root.querySelector<HTMLElement>('header.app-bar')!;
  let reported = false;
  let unsaved = false;
  let order: CardOrder | undefined;

  // “More about my card” is a second view of the same form: “Back” on the page, in the browser and by gesture leads to the first one.
  const opens = form.querySelector<HTMLButtonElement>('[data-app-card-open-more]')!;
  const intro = root.querySelector<HTMLElement>('.app-content > .app-intro');
  let more = false;
  let before = 0;
  const place = (open: boolean) => {
    more = open;
    root.querySelectorAll<HTMLElement>('[data-app-card-more]').forEach((el) => (el.hidden = !open));
    root.querySelectorAll<HTMLElement>('[data-app-card-main]').forEach((el) => (el.hidden = open));
    if (intro) intro.hidden = open;
  };
  const closeMore = () => {
    place(false);
    clearChosen();
    window.scrollTo(0, before);
    opens.focus({ preventScroll: true });
  };
  const guard = historyGuard(signal, () => (more ? closeMore : null));
  opens.addEventListener(
    'click',
    () => {
      before = window.scrollY;
      clearChosen();
      place(true);
      guard.arm();
      window.scrollTo(0, 0);
      root.querySelector<HTMLElement>('h1 [data-app-card-more]')?.focus({ preventScroll: true });
    },
    { signal },
  );

  groups.forEach((group) => {
    const button = group.querySelector<HTMLButtonElement>('button[aria-expanded]')!;
    button.addEventListener(
      'click',
      () => {
        const open = button.getAttribute('aria-expanded') !== 'true';
        button.setAttribute('aria-expanded', String(open));
        group.querySelector<HTMLElement>('[data-app-card-group-content]')!.hidden = !open;
        clearChosen();
        fit();
      },
      { signal },
    );
  });

  const sorts = [...form.querySelectorAll<HTMLElement>('[data-app-card-sort]')].map((container) => {
    const list = container.dataset.appCardSort as keyof CardOrder;
    const rowOf = (id: string) => container.querySelector<HTMLElement>(`[data-swap="${CSS.escape(id)}"]`)?.closest<HTMLElement>('[data-swap-item]');
    const notice = container.parentElement!.querySelector<HTMLElement>('[data-app-card-sort-hint]')!;
    const place = () => {
      const rows = cardOrder({ order })[list].map(rowOf).filter((row) => row != null);
      // Moved only if needed: a row that is put back in loses the focus.
      if (rows.some((row, i) => container.children[i] !== row)) container.append(...rows);
    };
    const swap = swapping({
      signal,
      container,
      notice,
      swapped: container.dataset.swapped ?? '',
      nameOf: (id) => rowOf(id)?.querySelector('label')?.textContent?.trim() ?? '',
      strip: () => ({ top: Math.max(0, header.getBoundingClientRect().bottom, notice.getBoundingClientRect().bottom), bottom: Math.min(innerHeight, bar.getBoundingClientRect().top) }),
      swap: (a, b) => {
        order = swapOnCard({ order }, list, a, b);
        place();
        swap.mark();
        adopt();
      },
    });
    swap.mark();
    // Two lists can be open at once: the first tap in one of them ends what was begun in the other.
    container.addEventListener('pointerdown', () => clearChosen(container), { signal });
    container.addEventListener('click', () => clearChosen(container), { signal });
    return { container, notice, place, swap };
  });
  const clearChosen = (but?: HTMLElement) => sorts.forEach((s) => s.container !== but && s.swap.choose(undefined));

  /** A closed group must still say that something in it is on the card. */
  const countGroups = () => {
    let all = 0;
    groups.forEach((group) => {
      const inputs = [...group.querySelectorAll<HTMLInputElement>('input')].filter((x) => x.name !== 'eigen');
      const n = inputs.filter((x) => (x.type === 'radio' ? x.checked && x.value !== DEFAULT_CARD.kopf : x.type === 'checkbox' ? x.checked : x.value.trim() !== '')).length;
      const count = group.querySelector<HTMLElement>('[data-app-card-count]')!;
      count.textContent = n ? `${count.dataset.label}: ${n}` : '';
      count.hidden = !n;
      all += n;
    });
    moreCount.textContent = all ? `${moreCount.dataset.label}: ${all}` : '';
    moreCount.hidden = !all;
  };

  let filled = false;
  const show = (card: Card) => {
    ownField.hidden = card.kopf !== 'eigen';
    const tooLong = card.bitten.length + (card.eigeneBitte ? 1 : 0) > REQUESTS_EASY;
    if (tooLong && long.hidden && filled) announce(long.textContent ?? '');
    long.hidden = !tooLong;
    filled = true;
    countGroups();
  };

  let agreed = false;
  const load = () => {
    const k = customCard();
    order = k.order;
    sorts.forEach((s) => s.place());
    // Versions before 1.16.0 could store the consent without any details: it must not cover a name typed later.
    agreed = k.aufSperrbild && hasContact(k);
    boxes('kopf').forEach((x) => (x.checked = x.value === k.kopf));
    boxes('schwer').forEach((x) => (x.checked = (k.schwer as string[]).includes(x.value)));
    boxes('bitten').forEach((x) => (x.checked = (k.bitten as string[]).includes(x.value)));
    TEXT_FIELDS.forEach((n) => (field(n).value = k[n]));
    field('dank').checked = k.dank;
    show(k);
  };

  const read = (): Card | null =>
    cleanCard({
      kopf: boxes('kopf').find((x) => x.checked)?.value,
      schwer: boxes('schwer').filter((x) => x.checked).map((x) => x.value),
      bitten: boxes('bitten').filter((x) => x.checked).map((x) => x.value),
      ...Object.fromEntries(TEXT_FIELDS.map((n) => [n, field(n).value])),
      dank: field('dank').checked,
      order,
      // As it was when the form was filled: retyping a name must not take the consent away. Decided on the page of the lock screen; without a name or phone number there is nothing to agree to any more.
      aufSperrbild: agreed && TEXT_FIELDS.slice(2).some((n) => field(n).value.trim() !== ''),
    });

  const adopt = () => {
    const card = read();
    if (!card) return;
    const sperrWahl = lockAfterEdit(customCard(), card);
    if (sperrWahl) card.sperrWahl = sperrWahl;
    const ok = saveCard(card);
    unsaved = !ok;
    error.hidden = ok;
    auto.hidden = !ok;
    // Filled only now: a status region is announced when its text changes, and once is enough while typing.
    const text = ok ? (status.dataset.text ?? '') : '';
    if (status.textContent !== text) status.textContent = text;
    show(card);
    if (!reported && !isDefault(card)) {
      reported = true;
      trackUmami('sprechhilfe-karte-angepasst');
    }
    staysStored();
  };

  // A bar that takes a quarter of the screen hides more than it helps; what has the focus must stay clear of it.
  const fit = () => {
    sorts.forEach((s) => keepInView(header, s.notice));
    const low = bar.offsetHeight > innerHeight * 0.25;
    bar.toggleAttribute('data-static', low);
    form.style.setProperty('--skb-bar', low ? '1rem' : `${bar.offsetHeight + 32}px`);
  };
  const measure = new ResizeObserver(fit);
  // In the Android app the keyboard takes its height from the page, and the bar moves up onto the field being typed in.
  let height = innerHeight;
  window.addEventListener(
    'resize',
    () => {
      fit();
      const shorter = innerHeight < height;
      height = innerHeight;
      const field = document.activeElement;
      if (shorter && field && form.contains(field) && !bar.contains(field)) field.scrollIntoView({ block: 'nearest' });
    },
    { signal },
  );
  [document.documentElement, header, bar].forEach((el) => measure.observe(el));
  signal.addEventListener('abort', () => measure.disconnect());

  form.addEventListener('input', adopt, { signal });
  form.addEventListener('submit', (e) => e.preventDefault(), { signal });
  // Before the page's own handling of “Back”.
  root.addEventListener(
    'click',
    (e) => {
      const target = e.target as Element;
      if (more && target.closest('[data-app-back]')) {
        e.preventDefault();
        e.stopPropagation();
        if (guard.steps()) history.back();
        else closeMore();
        return;
      }
      if (!target.closest('[data-app-card-done], [data-app-back]')) return;
      if (!unsaved) {
        // “Done” leaves both views at once: with nothing held, going back also passes the extra history entry.
        more = false;
        return;
      }
      // Leaving would lose the change. The second tap still leaves: nobody is held on the page.
      e.preventDefault();
      e.stopPropagation();
      unsaved = false;
      error.scrollIntoView({ block: 'nearest' });
      announce(error.textContent ?? '');
    },
    { signal, capture: true },
  );
  // Also after a change in a second window: the next letter here would write the old form over the newer details.
  onOtherChange(() => {
    // What could not be saved exists only in this form.
    if (!unsaved) load();
  }, signal);
  load();
}

/** The images for the save links: the Content Security Policy forbids `fetch` on blob: addresses. */
export const customImages = new WeakMap<HTMLAnchorElement, Blob>();

/** Lock screen page: the image is always made on the device, in the language chosen for the card. */
export function cardOutput(root: HTMLElement, signal: AbortSignal): void {
  const box = root.querySelector<HTMLElement>('[data-app-card-output]');
  const texts = pageTexts().karte;
  if (!box || !texts) return;
  const image = box.querySelector<HTMLImageElement>('[data-app-lockscreen]')!;
  const link = box.querySelector<HTMLAnchorElement>('[data-app-image-save]')!;
  const error = box.querySelector<HTMLElement>('[data-app-image-error]')!;
  const saved = box.querySelector<HTMLElement>('[data-app-image-save-status]');
  const choiceField = box.querySelector<HTMLFieldSetElement>('[data-app-lock-choice]')!;
  const choiceList = box.querySelector<HTMLElement>('[data-app-lock-list]')!;
  const full = box.querySelector<HTMLElement>('[data-app-lock-full]')!;
  const unsaved = box.querySelector<HTMLElement>('[data-app-lock-unsaved]')!;
  const loads = box.querySelector<HTMLElement>('[data-app-image-loading]')!;
  const row = box.querySelector<HTMLElement>('[data-app-lock-note]');
  const showError = (failed: boolean) => {
    loads.hidden = true;
    error.hidden = !failed;
    link.hidden = failed;
    image.closest('figure')!.hidden = failed;
  };
  image.addEventListener('load', () => (loads.hidden = true), { signal });
  image.addEventListener('error', () => showError(true), { signal });
  let address = '';
  let run = 0;

  const details = (card: Card, choice: readonly string[]): LockScreenDetails => {
    const content = cardContent(textsIn(cardLanguage()) ?? texts, card);
    return { content: lockContent(content, card, choice), withPerson: card.aufSperrbild, shortAddress: appAddress(cardLanguage()) };
  };

  const showChoice = (card: Card, choice: readonly string[]) => {
    choiceField.hidden = false;
    const content = cardContent(texts, card);
    const item: { id: LockId | 'person'; text: string }[] = lockItem(card, content);
    if (content.name || content.anrufen) item.push({ id: 'person', text: box.dataset.person ?? '' });
    choiceList.replaceChildren(
      ...item.map((p) => {
        const label = document.createElement('label');
        label.className = 'aw-choice';
        const field = Object.assign(document.createElement('input'), { type: 'checkbox', name: 'sperr', value: p.id });
        field.checked = p.id === 'person' ? card.aufSperrbild : choice.includes(p.id);
        label.append(field, Object.assign(document.createElement('span'), { textContent: p.text }));
        return label;
      }),
    );
  };

  const show = async () => {
    const mein = ++run;
    const card = customCard();
    // While the image is being made, nothing older may appear or be saved: it could still hold the name just unticked.
    if (!address) announce(loads.textContent ?? '');
    loads.hidden = false;
    link.hidden = true;
    if (saved) saved.textContent = '';
    image.removeAttribute('src');
    // Without a picture the browser shows this text, with the name just unticked in it.
    image.alt = '';
    link.removeAttribute('href');
    customImages.delete(link);
    let blob: Blob | null = null;
    // The short version is easier to read from a distance; everything else can be ticked.
    let choice = lockChoice(card);
    let leftOut = false;
    const fits = await lockScreenMeasure().catch(() => null);
    while (fits && choice.length && !fits(details(card, choice))) {
      choice = lockWithoutLast(choice);
      leftOut = true;
    }
    if (fits) blob = await drawLockScreen(details(card, choice)).catch(() => null);
    if (signal.aborted || mein !== run) return;
    showChoice(card, choice);
    if (row) row.textContent = (leftOut ? row.dataset.full : row.dataset.text) ?? '';
    if (address) URL.revokeObjectURL(address);
    address = blob ? URL.createObjectURL(blob) : '';
    if (blob) customImages.set(link, blob);
    else customImages.delete(link);
    showError(!blob);
    if (!blob) return;
    const { content, withPerson } = details(card, choice);
    image.alt = [content.titel, content.kurz, ...content.bitten.map((b) => b.text), content.schwer.length ? `${content.difficultTitle} ${content.schwer.join(', ')}` : '', withPerson ? content.name : '', withPerson ? content.anrufen : ''].filter(Boolean).join('. ').replace(/([.!?。])\./g, '$1');
    image.lang = languageTag(cardLanguage());
    image.src = address;
    link.href = address;
  };

  choiceList.addEventListener(
    'change',
    async (e) => {
      const field = e.target as HTMLInputElement;
      const card = customCard();
      // The consent to name and phone comes from the card unless this very line was tapped: the list may be older.
      const ids: string[] = lockChoice(card).filter((id) => id !== field.value && choiceList.querySelector<HTMLInputElement>(`input[value="${id}"]`)?.checked !== false);
      if (field.checked && field.value !== 'person') ids.push(field.value);
      const updated: Card = { ...card, aufSperrbild: field.value === 'person' ? field.checked : card.aufSperrbild, sperrWahl: lockSorted(card, ids) };
      const fits = await lockScreenMeasure().catch(() => null);
      if (fits && !fits(details(updated, updated.sperrWahl!))) {
        field.checked = false;
        full.hidden = false;
        announce(full.textContent ?? '');
        return;
      }
      full.hidden = true;
      const saved = saveCard(updated);
      unsaved.hidden = saved;
      if (!saved) announce(unsaved.textContent ?? '');
      choiceList.dispatchEvent(new Event('app-choice'));
      const id = field.value;
      await show();
      choiceList.querySelector<HTMLInputElement>(`input[value="${id}"]`)?.focus();
    },
    { signal },
  );

  cardLanguageChoice(root, signal, () => void show());
  onOtherChange(() => void show(), signal);
  signal.addEventListener('abort', () => address && URL.revokeObjectURL(address));
  sheets(box, signal);
  const copy = emergencyCopy(box, texts, signal);
  choiceList.addEventListener('app-choice', copy, { signal });
  void show();
}

/** `opens`: may do the work without the sheet and answer `false`. */
export function sheets(box: HTMLElement, signal: AbortSignal, opens: (button: HTMLButtonElement) => boolean = () => true): void {
  let opener: HTMLButtonElement | null = null;
  const frame = box.closest<HTMLElement>('[data-app-root]') ?? box;
  const guard = historyGuard(signal, () => {
    const open = box.querySelector<HTMLDialogElement>('dialog[open]');
    return open ? () => open.close() : null;
  });
  box.querySelectorAll<HTMLButtonElement>('[data-app-open]').forEach((button) => {
    const dialog = box.querySelector<HTMLDialogElement>(`dialog[data-app-name="${button.dataset.appOpen}"]`);
    if (!dialog) return;
    const close = () => dialog.close();
    button.addEventListener(
      'click',
      () => {
        if (!opens(button)) return;
        opener = button;
        alignSheet(dialog, frame);
        dialog.showModal();
        guard.arm();
      },
      { signal },
    );
    dialog.querySelector('[data-app-sheet-close]')?.addEventListener('click', close, { signal });
    dialog.addEventListener('close', () => opener === button && button.focus(), { signal });
    makeSheetClosable(dialog, close, signal);
    signal.addEventListener('abort', close);
  });
}

function emergencyCopy(box: HTMLElement, texts: AppTexts['karte'], signal: AbortSignal): () => void {
  const field = box.querySelector<HTMLElement>('[data-app-emergency-text]');
  const button = box.querySelector<HTMLButtonElement>('[data-app-emergency-copy]');
  const status = box.querySelector<HTMLElement>('[data-app-emergency-status]');
  const short = box.querySelector<HTMLElement>('[data-app-emergency-short]');
  if (!field || !button || !status) return () => undefined;
  const show = () => {
    const card = customCard();
    field.textContent = emergencyText(texts, card);
    status.textContent = '';
    if (short) short.hidden = card.bitten.length + (card.eigeneBitte ? 1 : 0) <= 3;
  };
  onOtherChange(show, signal);
  show();
  button.addEventListener(
    'click',
    async () => {
      status.textContent = '';
      try {
        await navigator.clipboard.writeText(field.textContent ?? '');
        status.textContent = button.dataset.copied ?? '';
      } catch {
        // Without clipboard access the text stays selected, to be copied via the device menu.
        window.getSelection()?.selectAllChildren(field);
        status.textContent = button.dataset.error ?? '';
      }
    },
    { signal },
  );
  return show;
}

/** 54 mm at 96 CSS pixels per inch. */
const HEIGHT_WALLET = (54 / 25.4) * 96;
/** The letters of the wallet card grow into free space; below 1 nothing is ever shrunk. */
const SCALES = [1.4, 1.3, 1.2, 1.1, 1];

const cardsOf = (box: HTMLElement) => [...box.querySelectorAll<HTMLElement>('.skd-card:not([hidden])')];

/** Measures every side at its real print width and returns the largest letters that fit, or null. */
export function walletScale(box: HTMLElement): number | null {
  const before = box.dataset.large;
  box.dataset.large = 'false';
  const fits = (scale: number) => {
    box.style.setProperty('--skd-scale', String(scale));
    return cardsOf(box).every((card) => {
      card.style.cssText = 'width:86mm;max-width:none;zoom:1';
      const height = card.offsetHeight;
      card.style.cssText = '';
      return height <= HEIGHT_WALLET + 1;
    });
  };
  const scale = SCALES.find(fits) ?? null;
  box.style.setProperty('--skd-scale', String(scale ?? 1));
  box.dataset.large = before;
  return scale;
}

/** “Print or save card”: the same sides serve as preview, printout and PDF. */
export function cardPrint(root: HTMLElement, signal: AbortSignal): void {
  const box = root.querySelector<HTMLElement>('[data-app-card-print]');
  const page = pageTexts();
  if (!box || !page.karte) return;
  const formats = [...box.querySelectorAll<HTMLInputElement>('input[name="format"]')];
  const notice = box.querySelector<HTMLElement>('[data-app-print-close-full]');
  const second = box.querySelector<HTMLSelectElement>('select[name="sprache2"]');
  const contact = box.querySelector<HTMLInputElement>('input[name="kontakt"]');
  const contactRow = box.querySelector<HTMLElement>('[data-app-print-contact]');
  const freeText = box.querySelector<HTMLElement>('[data-app-print-freetext]');
  const save = box.querySelector<HTMLButtonElement>('[data-app-card-pdf]');
  const failed = box.querySelector<HTMLElement>('[data-app-card-pdf-error]');
  const started = box.querySelector<HTMLElement>('[data-app-card-pdf-status]');
  const online = box.querySelector<HTMLElement>('[data-app-card-online]');
  /** Large was chosen by hand and stays when the card would fit the wallet again. */
  let wantsLarge = false;
  let run = 0;
  let ready: Promise<File> | null = null;
  let finished = false;

  const placeFormat = (large: boolean) => {
    box.dataset.large = String(large);
    formats.forEach((f) => (f.checked = (f.value === 'gross') === large));
  };

  /** Made ahead of the tap: the share menu of the iPhone only opens right after one. */
  const prepare = () => {
    ready = null;
    if (failed) failed.hidden = true;
    if (started) started.textContent = '';
    const mine = run;
    const file = import('./card-pdf').then(({ cardPdf }) => cardPdf(cardsOf(box), box.dataset.large === 'true', languageTag(cardLanguage()), box.dataset.file || 'card.pdf'));
    finished = false;
    file.then(() => ready === file && (finished = true), () => undefined);
    if (mine === run) ready = file;
  };

  const more = box.querySelector<HTMLButtonElement>('[data-app-print-second]');
  more?.addEventListener(
    'click',
    () => {
      const open = more.getAttribute('aria-expanded') !== 'true';
      more.setAttribute('aria-expanded', String(open));
      second!.closest('label')!.hidden = !open;
      if (!open && second!.value) {
        second!.value = '';
        show();
      }
    },
    { signal },
  );

  const show = () => {
    const mine = ++run;
    // A PDF prepared before must not be saved after the contact was unticked.
    ready = null;
    placeLink();
    const stored = customCard();
    if (contactRow) contactRow.hidden = !hasContact(stored);
    const card = contact && !contact.checked ? withoutContact(stored) : stored;
    const main = cardLanguage();
    const extra = (second?.value ?? '') as Language | '';
    const own = hasOwnText(card);
    if (freeText) {
      const same = !own || (main === page.language && (!extra || extra === page.language));
      if (!same && freeText.hidden) announce(freeText.textContent ?? '');
      freeText.hidden = same;
    }
    let sides = 0;
    box.querySelectorAll<HTMLElement>('[data-app-print-language]').forEach((part, i) => {
      const language = i === 0 ? main : extra === main ? '' : extra;
      const texts = language ? textsIn(language) : undefined;
      const [front, back] = part.querySelectorAll<HTMLElement>('.skd-card');
      front.hidden = !texts;
      back.hidden = true;
      if (!texts || !language) return;
      part.lang = languageTag(language);
      const content = cardContent(texts, card);
      fillCard(part, content, language === page.language ? undefined : page.language);
      [front, back].forEach((side) => side.setAttribute('aria-label', content.aphasiaCardTitle));
      back.hidden = !(content.schwer.length || content.name || content.anrufen || content.dank);
      sides += back.hidden ? 1 : 2;
    });
    box.dataset.sides = String(sides);
    void (document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (signal.aborted || mine !== run) return;
      // More than front and back cannot be folded into one card.
      const tooFull = sides > 2 || walletScale(box) === null;
      if (notice) {
        if (tooFull && notice.hidden) announce(notice.textContent ?? '');
        notice.hidden = !tooFull;
      }
      formats.forEach((f) => (f.disabled = tooFull && f.value === 'klein'));
      placeFormat(tooFull || wantsLarge);
      prepare();
    });
  };

  formats.forEach((f) =>
    f.addEventListener(
      'change',
      () => {
        wantsLarge = f.value === 'gross';
        placeFormat(wantsLarge);
        run++;
        prepare();
      },
      { signal },
    ),
  );
  [second, contact].forEach((field) => field?.addEventListener('change', show, { signal }));
  cardLanguageChoice(root, signal, show);

  // The ready-made file is on the website only; without internet the link would end on an error page.
  const placeLink = () => {
    if (!online) return;
    // It is the standard card: next to somebody's own card it would be taken for that one.
    online.hidden = !navigator.onLine || !isDefault(customCard());
    const link = online.querySelector('a')!;
    link.href = link.href.replace(/[a-z]+(?=\.pdf$)/, cardLanguage());
  };
  window.addEventListener('online', placeLink, { signal });
  window.addEventListener('offline', placeLink, { signal });

  save?.addEventListener(
    'click',
    async () => {
      if (save.getAttribute('aria-disabled') === 'true') return;
      save.setAttribute('aria-disabled', 'true');
      if (started) started.textContent = (ready && finished ? '' : started.dataset.text) ?? '';
      try {
        let current: Promise<File> | null;
        let file: File;
        // A contact unticked during the wait must not be in the file.
        do {
          if (!ready) prepare();
          current = ready;
          file = await inTime(current!);
        } while (current !== ready);
        const result = await partsOrLoad(file);
        if (failed) failed.hidden = true;
        // The share menu does not tell whether the file was kept; only a download or the Android dialog may be reported.
        if (started) started.textContent = (result === 'saved' ? started.dataset.started : result && inApp() && !iphone() ? started.dataset.saved : '') ?? '';
        if (result) trackUmami('sprechhilfe-karte-pdf');
      } catch {
        ready = null;
        if (started) started.textContent = '';
        if (failed) {
          failed.hidden = false;
          announce(failed.textContent ?? '');
        }
      } finally {
        save.removeAttribute('aria-disabled');
      }
    },
    { signal },
  );

  // The browser brings the page back as it was left: the tick counts for that visit only.
  window.addEventListener('pageshow', (e) => e.persisted && contact && (contact.checked = false), { signal });
  onOtherChange(show, signal);
  show();
}

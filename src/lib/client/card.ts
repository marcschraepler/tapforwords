import { historyGuard } from './history-guard';
import { announce } from './announcement';
import { trackUmami } from '../umami-track';
import { tileImage } from '../images';
import { LOCK_IDS, fromOldCard, cleanCard, isDefault, cardContent, loadCard, emergencyText, lockContent, lockItem, lockSuggestion, type Card, type CardContent, type LockId } from '../card';
import { remove, read, write, staysStored, STORAGE_KEYS } from './storage';
import { makeSheetClosable, alignSheet } from './sheet';
import { lockScreenMeasure, drawLockScreen, type LockScreenDetails } from './lock-screen';
import type { Language } from '../bases';
import type { AppTexts } from '../texts/de';
import { pageTexts } from './texts';

export const customCard = (): Card => loadCard(read(STORAGE_KEYS.APP_CARD));

/** The default card is not stored: that way "key present" always means "customised". */
export function saveCard(card: Card): boolean {
  if (!isDefault(card)) return write(STORAGE_KEYS.APP_CARD, JSON.stringify(card));
  remove(STORAGE_KEYS.APP_CARD);
  return true;
}

/** Input from the former page /kommunikationskarte/ moves over once; an already customised card stays. */
export function adoptOldCard(): void {
  const alt = fromOldCard(read(STORAGE_KEYS.COMMUNICATION_CARD));
  if (!alt) return;
  if (read(STORAGE_KEYS.APP_CARD) !== null || saveCard(alt)) remove(STORAGE_KEYS.COMMUNICATION_CARD);
}

export function fillCard(box: ParentNode, k: CardContent): void {
  const set = (name: string, value: string) =>
    box.querySelectorAll<HTMLElement>(`[data-sk="${name}"]`).forEach((el) => {
      el.textContent = value;
      el.hidden = !value;
    });
  set('ausweis-titel', k.aphasiaCardTitle);
  set('titel', k.titel);
  set('kurz', k.kurz);
  set('schwer-titel', k.schwer.length ? k.difficultTitle : '');
  set('schwer', k.schwer.join(' · '));
  box.querySelectorAll<HTMLElement>('[data-sk-difficulty-wrap]').forEach((el) => (el.hidden = !k.schwer.length));
  box.querySelectorAll<HTMLElement>('[data-sk="schwer-pills"]').forEach((el) =>
    el.replaceChildren(...k.schwer.map((text) => Object.assign(document.createElement('span'), { className: 'sk-difficulty-pill', textContent: text }))),
  );
  set('bitte', k.bitten.length ? k.bitte : '');
  set('dank', k.dank);
  set('name-label', k.name ? k.nameLabel : '');
  set('name', k.name);
  box.querySelectorAll<HTMLElement>('[data-sk-name-wrap]').forEach((el) => (el.hidden = !k.name));
  const hasContact = Boolean(k.kontaktName || k.kontaktTelefon);
  set('kontakt-label', hasContact ? k.contactLabel : '');
  set('kontakt-name', k.kontaktName);
  set('kontakt-telefon', k.kontaktTelefon);
  set('anrufen', k.anrufen);
  box.querySelectorAll<HTMLElement>('[data-sk-contact-wrap]').forEach((el) => (el.hidden = !hasContact));
  box.querySelectorAll<HTMLElement>('[data-sk="anrufen-wrap"]').forEach((el) => (el.hidden = !k.anrufen));
  box.querySelectorAll<HTMLElement>('[data-sk-footer-wrap]').forEach((el) => (el.hidden = !k.name && !hasContact));
  const link = box.querySelector<HTMLAnchorElement>('[data-sk-call-link]');
  if (link) {
    link.hidden = !k.tel;
    link.href = `tel:${k.tel}`;
    link.querySelector('[data-sk-call-text]')!.textContent = k.kontaktTelefon;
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
        return li;
      }),
    );
  });
}

/** Full-screen card in the chosen card language; returns the read-aloud text. The app language stays. */
export function cardInLanguage(box: HTMLElement, language: Language): string {
  const { language: page, karte: customTexts } = pageTexts();
  const all = JSON.parse(document.getElementById('app-cards')?.textContent ?? '{}') as Partial<Record<Language, AppTexts['karte']>>;
  const texts = language === page ? customTexts : all[language];
  if (!texts) return '';
  const card = customCard();
  const content = cardContent(texts, card);
  fillCard(box, content);
  const article = box.querySelector('article');
  article?.setAttribute('lang', language);
  article?.setAttribute('aria-label', content.aphasiaCardTitle);
  const notice = box.querySelector<HTMLElement>('[data-app-freetext-hint]');
  const freeText = (card.kopf === 'eigen' && card.eigen !== '') || card.eigeneBitte !== '';
  if (notice) notice.hidden = language === page || !freeText;
  return content.spoken;
}

/** Page „Meine Aphasiekarte“: shows the current personal card directly. */
export function cardShow(root: HTMLElement, signal: AbortSignal): void {
  const view = root.querySelector<HTMLElement>('[data-app-card-view]');
  const texts = pageTexts().karte;
  if (!view || !texts) return;
  const show = () => fillCard(view, cardContent(texts, customCard()));
  window.addEventListener('pageshow', (e) => e.persisted && show(), { signal });
  show();
}

/** Page „Meine Karte bearbeiten“: every change is saved locally right away. */
export function cardEdit(root: HTMLElement, signal: AbortSignal): void {
  const form = root.querySelector<HTMLFormElement>('[data-app-card-form]');
  const texts = pageTexts().karte;
  if (!form || !texts) return;
  const status = form.querySelector<HTMLElement>('[data-app-card-status]')!;
  const error = form.querySelector<HTMLElement>('[data-app-card-error]')!;
  const ownField = form.querySelector<HTMLElement>('[data-app-card-own]')!;
  const moreList = form.querySelector<HTMLElement>('[data-app-more-requests]');
  const moreButton = form.querySelector<HTMLButtonElement>('[data-app-more-requests-button]');
  const moreText = form.querySelector<HTMLElement>('[data-app-more-requests-text]');
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  const boxes = (name: string) => Array.from(form.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`));
  const TEXT_FIELDS = ['eigen', 'eigeneBitte', 'name', 'kontaktName', 'kontaktTelefon'] as const;
  let reported = false;

  const placeMore = (open: boolean) => {
    if (!moreList || !moreButton || !moreText) return;
    moreList.hidden = !open;
    moreButton.setAttribute('aria-expanded', String(open));
    moreText.textContent = (open ? moreButton.dataset.less : moreButton.dataset.more) ?? '';
  };

  moreButton?.addEventListener(
    'click',
    () => placeMore(moreButton.getAttribute('aria-expanded') !== 'true'),
    { signal },
  );

  const show = (card: Card) => {
    ownField.hidden = card.kopf !== 'eigen';
  };

  const load = () => {
    const k = customCard();
    boxes('kopf').forEach((x) => (x.checked = x.value === k.kopf));
    boxes('schwer').forEach((x) => (x.checked = (k.schwer as string[]).includes(x.value)));
    boxes('bitten').forEach((x) => (x.checked = (k.bitten as string[]).includes(x.value)));
    TEXT_FIELDS.forEach((n) => (field(n).value = k[n]));
    field('dank').checked = k.dank;
    field('aufSperrbild').checked = k.aufSperrbild;
    if (moreList && [...moreList.querySelectorAll<HTMLInputElement>('input[name="bitten"]')].some((x) => x.checked)) {
      placeMore(true);
    }
    show(k);
  };

  const read = (): Card | null =>
    cleanCard({
      kopf: boxes('kopf').find((x) => x.checked)?.value,
      schwer: boxes('schwer').filter((x) => x.checked).map((x) => x.value),
      bitten: boxes('bitten').filter((x) => x.checked).map((x) => x.value),
      ...Object.fromEntries(TEXT_FIELDS.map((n) => [n, field(n).value])),
      dank: field('dank').checked,
      aufSperrbild: field('aufSperrbild').checked,
      sperrWahl: customCard().sperrWahl,
    });

  const adopt = () => {
    const card = read();
    if (!card) return;
    const ok = saveCard(card);
    error.hidden = ok;
    status.hidden = !ok;
    show(card);
    if (!reported && !isDefault(card)) {
      reported = true;
      trackUmami('sprechhilfe-karte-angepasst');
    }
    staysStored();
  };

  form.addEventListener('input', adopt, { signal });
  form.addEventListener('submit', (e) => e.preventDefault(), { signal });
  window.addEventListener('pageshow', (e) => e.persisted && load(), { signal });
  // Edited in a second window: without this, the next letter here would write the old form over the newer details.
  window.addEventListener('storage', (e) => e.key === STORAGE_KEYS.APP_CARD && load(), { signal });
  load();
}

/** The images for the save links: the Content Security Policy forbids `fetch` on blob: addresses. */
export const customImages = new WeakMap<HTMLAnchorElement, Blob>();

/** ID card page: lock screen image from the own card; without customisation the fixed image stays. */
export function cardOutput(root: HTMLElement, signal: AbortSignal): void {
  const box = root.querySelector<HTMLElement>('[data-app-card-output]');
  const texts = pageTexts().karte;
  if (!box || !texts) return;
  const image = box.querySelector<HTMLImageElement>('[data-app-lockscreen]')!;
  const link = box.querySelector<HTMLAnchorElement>('[data-app-image-save]')!;
  const error = box.querySelector<HTMLElement>('[data-app-image-error]')!;
  const choiceField = box.querySelector<HTMLFieldSetElement>('[data-app-lock-choice]')!;
  const choiceList = box.querySelector<HTMLElement>('[data-app-lock-list]')!;
  const full = box.querySelector<HTMLElement>('[data-app-lock-full]')!;
  const fixed = { src: image.getAttribute('src')!, href: link.getAttribute('href')! };
  const loads = box.querySelector<HTMLElement>('[data-app-image-loading]')!;
  const customise = box.querySelector<HTMLElement>('[data-app-customize-row]')!;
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

  const details = (card: Card, choice: readonly string[] | null): LockScreenDetails => {
    const content = cardContent(texts, card);
    return { content: choice ? lockContent(content, card, choice) : content, withPerson: card.aufSperrbild, more: box.dataset.more ?? '', shortAddress: box.dataset.shorturl ?? '' };
  };

  const showChoice = (card: Card, choice: readonly string[] | null) => {
    customise.hidden = !choice;
    choiceField.hidden = !choice;
    if (!choice) return;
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
    const customised = !isDefault(card);
    // While the own image is being created, the default image must neither appear nor be saved.
    if (customised && !address) {
      loads.hidden = false;
      announce(loads.textContent ?? '');
      image.removeAttribute('src');
      link.removeAttribute('href');
    }
    let blob: Blob | null = null;
    let choice: string[] | null = null;
    if (customised) {
      const fits = await lockScreenMeasure().catch(() => null);
      if (fits && !fits(details(card, null))) {
        choice = [...(card.sperrWahl ?? lockSuggestion(card))];
        while (choice.length && !fits(details(card, choice))) choice.pop();
      }
      blob = fits ? await drawLockScreen(details(card, choice)).catch(() => null) : null;
    }
    if (signal.aborted || mein !== run) return;
    showChoice(card, choice);
    if (address) URL.revokeObjectURL(address);
    address = blob ? URL.createObjectURL(blob) : '';
    if (blob) customImages.set(link, blob);
    else customImages.delete(link);
    // If the own image fails, the default image must not be saved unnoticed.
    showError(customised && !blob);
    if (customised && !blob) return;
    image.src = address || fixed.src;
    link.href = address || fixed.href;
  };

  choiceList.addEventListener(
    'change',
    async (e) => {
      const field = e.target as HTMLInputElement;
      const card = customCard();
      const ticked = [...choiceList.querySelectorAll<HTMLInputElement>('input:checked')].map((x) => x.value);
      const updated: Card = { ...card, aufSperrbild: ticked.includes('person') || (!choiceList.querySelector('input[value="person"]') && card.aufSperrbild), sperrWahl: LOCK_IDS.filter((id) => ticked.includes(id)) };
      const fits = await lockScreenMeasure().catch(() => null);
      if (fits && !fits(details(updated, updated.sperrWahl!))) {
        field.checked = false;
        full.hidden = false;
        announce(full.textContent ?? '');
        return;
      }
      full.hidden = true;
      saveCard(updated);
      choiceList.dispatchEvent(new Event('app-choice'));
      const id = field.value;
      await show();
      choiceList.querySelector<HTMLInputElement>(`input[value="${id}"]`)?.focus();
    },
    { signal },
  );

  window.addEventListener('pageshow', (e) => e.persisted && void show(), { signal });
  signal.addEventListener('abort', () => address && URL.revokeObjectURL(address));
  sheets(box, signal);
  const copy = emergencyCopy(box, texts, signal);
  choiceList.addEventListener('app-choice', copy, { signal });
  void show();
}

function sheets(box: HTMLElement, signal: AbortSignal): void {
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
        alignSheet(dialog, frame);
        dialog.showModal();
        guard.arm();
      },
      { signal },
    );
    dialog.querySelector('[data-app-sheet-close]')?.addEventListener('click', close, { signal });
    dialog.addEventListener('close', () => button.focus(), { signal });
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
  window.addEventListener('pageshow', (e) => e.persisted && show(), { signal });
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

/** Measures each side at its real print width; nothing is shrunk to make it fit. */
export function doesNotFitWallet(box: HTMLElement): boolean {
  const before = box.dataset.large;
  box.dataset.large = 'false';
  const toFull = [...box.querySelectorAll<HTMLElement>('.skd-card:not([hidden])')].some((card) => {
    card.style.cssText = 'width:86mm;max-width:none';
    const height = card.offsetHeight;
    card.style.cssText = '';
    return height > HEIGHT_WALLET + 1;
  });
  box.dataset.large = before;
  return toFull;
}

/** Print page for the wallet: fills front and back (or large version) from the same card. */
export function cardPrint(root: HTMLElement, signal: AbortSignal): void {
  const box = root.querySelector<HTMLElement>('[data-app-card-print]');
  const texts = pageTexts().karte;
  if (!box || !texts) return;
  const backSide = box.querySelector<HTMLElement>('[data-app-print-backside]');
  const formate = [...box.querySelectorAll<HTMLInputElement>('input[name="format"]')];
  const notice = box.querySelector<HTMLElement>('[data-app-print-close-full]');
  const info = box.querySelector<HTMLElement>('[data-app-print-info]');
  const placeFormat = (large: boolean) => {
    box.dataset.large = String(large);
    if (info) info.hidden = large;
    formate.forEach((f) => (f.checked = (f.value === 'gross') === large));
  };
  const show = () => {
    const card = customCard();
    const content = cardContent(texts, card);
    fillCard(box, content);
    const brauchtBackSide = content.schwer.length > 0 || Boolean(content.name || content.anrufen || content.dank);
    if (backSide) backSide.hidden = !brauchtBackSide;
    box.dataset.twosided = String(brauchtBackSide);
    void (document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (signal.aborted) return;
      const toFull = doesNotFitWallet(box);
      if (notice) {
        if (toFull && notice.hidden) announce(notice.textContent ?? '');
        notice.hidden = !toFull;
      }
      formate.forEach((f) => (f.disabled = toFull && f.value === 'klein'));
      if (toFull) placeFormat(true);
    });
  };

  formate.forEach((f) => f.addEventListener('change', () => placeFormat(f.value === 'gross'), { signal }));

  window.addEventListener('pageshow', (e) => e.persisted && show(), { signal });
  show();
}

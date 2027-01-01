import { INSTALL_KEY, INSTALL_PARAMETER, isPublicPartner, PARTNER_KEY, PARTNER_KEYS, partnerUrl, showPartner, startPartner, type PartnerState, type StoredPartner } from '../partner-context';
import type { PublicPartner } from '../partners';
import { onPage } from './lifecycle';
import { read, remove, write } from './storage';

/** A profile on the device is asked for again after this time, in the background. */
const FRESH = 60 * 60 * 1000;
const PATIENCE = 8000;
const CHANGED = 'tfw-partner-changed';

const w = (typeof window === 'undefined' ? {} : window) as Window & { tfwPartner?: PartnerState };

export function storedPartner(): StoredPartner | null {
  try {
    const entry = JSON.parse(read(PARTNER_KEY) ?? 'null') as StoredPartner | null;
    return entry && isPublicPartner(entry.profile) ? entry : null;
  } catch {
    return null;
  }
}

/** `unknown` only if our own server said so: the sign-in page of a Wi-Fi or an error must not end a partnership. */
async function load(id: string): Promise<PublicPartner | 'unknown' | 'unreachable'> {
  try {
    const response = await fetch(`/api/partner/${id}`, { signal: AbortSignal.timeout(PATIENCE) });
    if (response.status !== 200 && response.status !== 404) return 'unreachable';
    const data: unknown = await response.json();
    if (response.status === 404) return (data as { error?: string } | null)?.error === 'unknown-partner' ? 'unknown' : 'unreachable';
    return isPublicPartner(data) && data.id === id ? data : 'unreachable';
  } catch {
    return 'unreachable';
  }
}

function cleanAddress(): void {
  const url = new URL(location.href);
  if (!url.searchParams.has('partner') && !url.searchParams.has(INSTALL_PARAMETER)) return;
  url.searchParams.delete('partner');
  url.searchParams.delete(INSTALL_PARAMETER);
  history.replaceState(history.state, '', url.pathname + url.search + url.hash);
}

let loading: string | null = null;

/** Confirms the partner of a link, or of the device when that was last done a while ago. Nobody without a partner causes a request. */
async function confirm(): Promise<void> {
  const before = w.tfwPartner;
  if (!before || before.preview) return;
  const { asked } = before;
  const id = asked ?? (before.fixed ? null : before.id);
  if (!id || loading === id) return;
  const stored = storedPartner();
  const age = Date.now() - (stored?.checked ?? 0);
  if (!asked && stored?.profile.id === id && age >= 0 && age < FRESH) return;
  loading = id;
  const answer = await load(id);
  if (loading === id) loading = null;
  const now = w.tfwPartner;
  // Removed, or another link was opened, while the server was asked.
  if (!now || (asked ? now.asked !== asked : now.asked || now.id !== id)) return;

  if (answer === 'unreachable') {
    if (!asked) return;
    // Known from an earlier visit: the link has done what it can.
    if (now.profile) {
      delete now.asked;
      cleanAddress();
    } else now.failed = true;
  } else if (answer === 'unknown') {
    if (storedPartner()?.profile.id === id) remove(PARTNER_KEY);
    w.tfwPartner = { id: null, profile: null, fixed: Boolean(asked) };
    if (now.install) {
      write(INSTALL_KEY, '1');
      cleanAddress();
      w.tfwPartner.fixed = false;
    }
  } else {
    const kept = write(PARTNER_KEY, JSON.stringify({ profile: answer, checked: Date.now() } satisfies StoredPartner));
    if (now.install) write(INSTALL_KEY, '1');
    w.tfwPartner = { id, profile: answer, fixed: !kept };
    // Without storage the address is the only place that still knows it after reloading.
    if (kept) cleanAddress();
  }
  document.dispatchEvent(new Event(CHANGED));
}

/** Partner profiles in the browser: loads what is not on the device yet, and keeps notice, link and QR codes of the page in step. */
export function partnerContext(): void {
  // Before the swap, so that the new page never appears without its notice first.
  document.addEventListener('astro:before-swap', (e) => {
    if (w.tfwPartner) showPartner((e as Event & { newDocument: Document }).newDocument);
  });
  window.addEventListener('online', () => void confirm());

  onPage<HTMLElement>('[data-app-site]', (site, signal) => {
    if (!site.querySelector('[data-app-partner], [data-app-partner-only]')) return;
    if (/[?&]partner(-install)?=/.test(location.search)) startPartner(PARTNER_KEYS);

    const copy = site.querySelector<HTMLElement>('[data-app-copy]');
    const neutralCopy = copy?.dataset.appCopy;
    const codes = [...site.querySelectorAll<HTMLElement>('[data-app-qr]')].map((el) => ({ el, neutral: el.innerHTML }));
    let run = 0;

    const show = async () => {
      const mine = ++run;
      const partner = w.tfwPartner?.profile ?? null;
      showPartner(document);
      if (copy && neutralCopy) copy.dataset.appCopy = partner ? partnerUrl(neutralCopy, partner.id, location.origin) : neutralCopy;
      for (const { el, neutral } of codes) if (!partner) el.innerHTML = neutral;
      if (!partner) return;
      const { toString } = await import('qrcode').then((m) => m.default);
      for (const { el, neutral } of codes) {
        const svg = el.closest('[data-app-board-sheet]') && !partner.publicPrint ? neutral : await toString(partnerUrl(el.dataset.appQr!, partner.id, location.origin), { type: 'svg', margin: Number(el.dataset.appQrMargin), errorCorrectionLevel: 'M' });
        if (signal.aborted || mine !== run) return;
        el.innerHTML = svg;
      }
    };
    document.addEventListener(CHANGED, () => void show(), { signal });

    const adopt = () => {
      if (!w.tfwPartner || w.tfwPartner.fixed || w.tfwPartner.asked || w.tfwPartner.preview) return;
      const profile = storedPartner()?.profile ?? null;
      if (profile?.id === w.tfwPartner.profile?.id && profile?.revision === w.tfwPartner.profile?.revision) return;
      w.tfwPartner = { id: profile?.id ?? null, profile, fixed: false };
      void show();
    };
    window.addEventListener('storage', adopt, { signal });
    window.addEventListener('pageshow', (e) => e.persisted && adopt(), { signal });

    site.addEventListener(
      'click',
      (e) => {
        const target = e.target as Element;
        if (target.closest('[data-app-partner-print]')) return window.print();
        if (!target.closest('[data-app-partner-remove]') || w.tfwPartner?.preview) return;
        remove(PARTNER_KEY);
        cleanAddress();
        w.tfwPartner = { id: null, profile: null, fixed: false };
        void show();
        const status = site.querySelector<HTMLElement>('[data-app-partner-status]');
        if (!status) return;
        status.textContent = status.dataset.removed ?? '';
        status.focus();
      },
      { signal },
    );
    void show();
    void confirm();
  });
}

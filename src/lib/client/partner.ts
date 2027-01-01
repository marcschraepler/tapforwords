import { PARTNER_KEY, partnerUrl, showPartner, startPartner, type PartnerState } from '../partner-context';
import { onPage } from './lifecycle';
import { read, remove } from './storage';

/** Partner profiles in the browser: keeps the notice, the link and the QR codes of the page in step with the partner of this visit. */
export function partnerContext(): void {
  const w = window as Window & { tfwPartner?: PartnerState };
  const known = (page: Document) => page.querySelector<HTMLElement>('[data-app-partners]')?.dataset.appPartners?.split(' ');

  // Before the swap, so that the new page never appears without its notice first.
  document.addEventListener('astro:before-swap', (e) => {
    if (w.tfwPartner) showPartner((e as Event & { newDocument: Document }).newDocument);
  });

  onPage<HTMLElement>('[data-app-site]', (site, signal) => {
    const ids = known(document);
    // The last partner was removed from the list: nothing else would forget it.
    if (!ids) return remove(PARTNER_KEY);
    if (location.search.includes('partner=')) startPartner(ids, PARTNER_KEY);

    const copy = site.querySelector<HTMLElement>('[data-app-copy]');
    const neutralCopy = copy?.dataset.appCopy;
    const codes = [...site.querySelectorAll<HTMLElement>('[data-app-qr]')].map((el) => ({ el, neutral: el.innerHTML }));
    let run = 0;

    const show = async () => {
      const mine = ++run;
      const id = w.tfwPartner?.id ?? null;
      showPartner(document);
      if (copy && neutralCopy) copy.dataset.appCopy = id ? partnerUrl(neutralCopy, id, location.origin) : neutralCopy;
      for (const { el, neutral } of codes) if (!id) el.innerHTML = neutral;
      if (!id) return;
      const { toString } = await import('qrcode').then((m) => m.default);
      for (const { el, neutral } of codes) {
        const sheet = el.closest('[data-app-board-sheet]');
        const svg = sheet && !sheet.querySelector(`[data-app-partner="${id}"]`) ? neutral : await toString(partnerUrl(el.dataset.appQr!, id, location.origin), { type: 'svg', margin: Number(el.dataset.appQrMargin), errorCorrectionLevel: 'M' });
        if (signal.aborted || mine !== run) return;
        el.innerHTML = svg;
      }
    };

    const adopt = () => {
      if (!w.tfwPartner || w.tfwPartner.fixed) return;
      const stored = read(PARTNER_KEY);
      const id = stored && ids.includes(stored) ? stored : null;
      if (id === w.tfwPartner.id) return;
      w.tfwPartner = { id, fixed: false };
      void show();
    };
    window.addEventListener('storage', adopt, { signal });
    window.addEventListener('pageshow', (e) => e.persisted && adopt(), { signal });

    site.addEventListener(
      'click',
      (e) => {
        const target = e.target as Element;
        if (target.closest('[data-app-partner-print]')) return window.print();
        if (!target.closest('[data-app-partner-remove]')) return;
        remove(PARTNER_KEY);
        const url = new URL(location.href);
        url.searchParams.delete('partner');
        history.replaceState(history.state, '', url.pathname + url.search + url.hash);
        w.tfwPartner = { id: null, fixed: false };
        void show();
        const status = site.querySelector<HTMLElement>('[data-app-partner-status]');
        if (!status) return;
        status.textContent = status.dataset.removed ?? '';
        status.focus();
      },
      { signal },
    );
    void show();
  });
}

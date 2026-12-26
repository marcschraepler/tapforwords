import { CONTACT_ENDPOINT, checkContact } from '../contact';
import { trackUmami, type Data } from '../umami-track';
import { botProtection } from './turnstile';

/** Sends without a page change; without a network, everything typed stays. */
export function feedback(form: HTMLFormElement, signal: AbortSignal): void {
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const message = form.querySelector<HTMLElement>('[data-app-report-error]')!;
  const thanks = form.parentElement!.querySelector<HTMLElement>('[data-app-report-thanks]')!;
  const label = button.textContent;
  const report = (text = '') => {
    message.textContent = text;
    message.hidden = !text;
  };
  form.noValidate = true;
  const check = botProtection(form, signal);
  const problemField = form.querySelector<HTMLFieldSetElement>('[data-app-report-problem]');
  const showProbleme = () => {
    if (!problemField) return;
    problemField.hidden = new FormData(form).get('art') !== 'problem';
    if (problemField.hidden) problemField.querySelectorAll('input').forEach((x) => (x.checked = false));
  };
  form.addEventListener('change', showProbleme, { signal });
  for (const kind of ['change', 'input']) form.addEventListener(kind, () => report(), { signal });
  showProbleme();
  const detailsButton = form.querySelector<HTMLButtonElement>('[data-app-report-details-open]');
  const details = form.querySelector<HTMLElement>('[data-app-report-details]');
  if (detailsButton && details) {
    details.hidden = true;
    detailsButton.hidden = false;
    detailsButton.addEventListener(
      'click',
      () => {
        const open = details.hidden;
        details.hidden = !open;
        detailsButton.setAttribute('aria-expanded', String(open));
        if (open) form.querySelector<HTMLTextAreaElement>('#app-report-text')?.focus();
      },
      { signal },
    );
  }
  // Without this, every feedback would only show the form page; this way it can be attributed to the page the person came from.
  const pageField = form.querySelector<HTMLInputElement>('input[name="seite"]');
  try {
    const from = new URL(document.referrer);
    if (pageField && from.origin === location.origin && from.pathname !== location.pathname) pageField.value = from.pathname;
  } catch {
    /* without an origin the form page stays */
  }
  const replayed = (text?: string) => {
    report(text);
    button.disabled = false;
    button.textContent = label;
    // Disabling it while sending took the focus away.
    button.focus();
  };
  form.addEventListener(
    'submit',
    async (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const { fehler: error } = checkContact('sprechhilfe', (field) => data.get(field));
      if (error.length) {
        if (error[0].feld === 'email' && details && detailsButton && details.hidden) {
          details.hidden = false;
          detailsButton.setAttribute('aria-expanded', 'true');
        }
        return report(error[0].feld === 'email' ? form.dataset.emailWrong : form.dataset.empty);
      }
      report();
      button.disabled = true;
      button.textContent = form.dataset.sending ?? label;
      try {
        await check(data);
        const response = await fetch(CONTACT_ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
        if (!response.ok) return replayed(form.dataset.errorServer);
        const result = (await (response.json?.().catch(() => null) ?? null)) as { ok?: boolean } | null;
        if (result !== null && result.ok === false) return replayed(form.dataset.errorServer);
        trackUmami('sprechhilfe-rueckmeldung', { art: (String(data.get('art') ?? '') || 'ohne') as Data<'sprechhilfe-rueckmeldung'>['art'] });
        form.hidden = true;
        thanks.hidden = false;
        thanks.querySelector<HTMLElement>('[role="status"]')?.focus();
      } catch {
        replayed(form.dataset.error);
      }
    },
    { signal },
  );
}

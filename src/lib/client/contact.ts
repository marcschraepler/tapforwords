import { CONTACT_ENDPOINT, checkContact } from '../contact';
import { trackUmami } from '../umami-track';
import { botProtection } from './turnstile';

/** Sends the product world's contact form without a page change. */
export function contactForm(form: HTMLFormElement, signal: AbortSignal): void {
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const message = form.querySelector<HTMLElement>('[data-app-contact-error]')!;
  const thanks = form.parentElement!.querySelector<HTMLElement>('[data-app-contact-thanks]')!;
  const label = button.textContent;
  const report = (text = '') => {
    message.textContent = text;
    message.hidden = !text;
  };
  form.noValidate = true;
  form.addEventListener('input', () => report(), { signal });
  const check = botProtection(form, signal);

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
      const { fehler: error } = checkContact('allgemein', (field) => data.get(field));
      if (error.length) {
        return report(error[0].feld === 'email' ? form.dataset.emailWrong : form.dataset.empty);
      }
      report();
      button.disabled = true;
      button.textContent = form.dataset.sending ?? label;
      try {
        await check(data);
        const response = await fetch(CONTACT_ENDPOINT, {
          method: 'POST',
          body: data,
          headers: { Accept: 'application/json' },
        });
        if (!response.ok) return replayed(form.dataset.error);
        trackUmami('sprechhilfe-kontakt-formular');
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

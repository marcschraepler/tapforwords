import { CONTACT_ENDPOINT, checkContact } from '../contact';
import { trackUmami } from '../umami-track';
import { botProtection } from './turnstile';

/** Sends the product world's contact form without a page change. */
export function contactForm(form: HTMLFormElement, signal: AbortSignal): void {
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const message = form.querySelector<HTMLElement>('[data-sh-kontakt-fehler]')!;
  const thanks = form.parentElement!.querySelector<HTMLElement>('[data-sh-kontakt-danke]')!;
  const label = button.textContent;
  const report = (text = '') => {
    message.textContent = text;
    message.hidden = !text;
  };
  form.noValidate = true;
  const check = botProtection(form, signal);

  const replayed = (text?: string) => {
    report(text);
    button.disabled = false;
    button.textContent = label;
  };

  form.addEventListener(
    'submit',
    async (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const { fehler: error } = checkContact('allgemein', (field) => data.get(field));
      if (error.length) {
        return report(error[0].feld === 'email' ? form.dataset.emailFalsch : form.dataset.leer);
      }
      report();
      button.disabled = true;
      button.textContent = form.dataset.sendet ?? label;
      try {
        await check(data);
        const response = await fetch(CONTACT_ENDPOINT, {
          method: 'POST',
          body: data,
          headers: { Accept: 'application/json' },
        });
        if (!response.ok) return replayed(form.dataset.fehler);
        trackUmami('sprechhilfe-kontakt-formular');
        form.hidden = true;
        thanks.hidden = false;
        thanks.querySelector<HTMLElement>('[role="status"]')?.focus();
      } catch {
        replayed(form.dataset.fehler);
      }
    },
    { signal },
  );
}

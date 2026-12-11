import { KONTAKT_ENDPUNKT, pruefeKontakt } from '../kontakt';
import { trackUmami } from '../umami-track';
import { botSchutz } from './turnstile';

/** Sendet das Kontaktformular der Produktwelt ohne Seitenwechsel. */
export function kontaktFormular(form: HTMLFormElement, signal: AbortSignal): void {
  const knopf = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const meldung = form.querySelector<HTMLElement>('[data-sh-kontakt-fehler]')!;
  const danke = form.parentElement!.querySelector<HTMLElement>('[data-sh-kontakt-danke]')!;
  const beschriftung = knopf.textContent;
  const melde = (text = '') => {
    meldung.textContent = text;
    meldung.hidden = !text;
  };
  form.noValidate = true;
  const pruefen = botSchutz(form, signal);

  const nochmal = (text?: string) => {
    melde(text);
    knopf.disabled = false;
    knopf.textContent = beschriftung;
  };

  form.addEventListener(
    'submit',
    async (e) => {
      e.preventDefault();
      const daten = new FormData(form);
      const { fehler } = pruefeKontakt('allgemein', (feld) => daten.get(feld));
      if (fehler.length) {
        return melde(fehler[0].feld === 'email' ? form.dataset.emailFalsch : form.dataset.leer);
      }
      melde();
      knopf.disabled = true;
      knopf.textContent = form.dataset.sendet ?? beschriftung;
      try {
        await pruefen(daten);
        const antwort = await fetch(KONTAKT_ENDPUNKT, {
          method: 'POST',
          body: daten,
          headers: { Accept: 'application/json' },
        });
        if (!antwort.ok) return nochmal(form.dataset.fehler);
        trackUmami('sprechhilfe-kontakt-formular');
        form.hidden = true;
        danke.hidden = false;
        danke.querySelector<HTMLElement>('[role="status"]')?.focus();
      } catch {
        nochmal(form.dataset.fehler);
      }
    },
    { signal },
  );
}

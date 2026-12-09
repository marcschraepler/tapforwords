import { KONTAKT_ENDPUNKT, pruefeKontakt } from '../kontakt';
import { trackUmami } from '../umami-track';

/** Sendet ohne Seitenwechsel; ohne Netz bleibt alles Getippte stehen. */
export function rueckmeldung(form: HTMLFormElement, signal: AbortSignal): void {
  const knopf = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const meldung = form.querySelector<HTMLElement>('[data-sh-melden-fehler]')!;
  const danke = form.parentElement!.querySelector<HTMLElement>('[data-sh-melden-danke]')!;
  const beschriftung = knopf.textContent;
  const melde = (text = '') => {
    meldung.textContent = text;
    meldung.hidden = !text;
  };
  form.noValidate = true;
  const problemFeld = form.querySelector<HTMLFieldSetElement>('[data-sh-melden-problem]');
  const zeigeProbleme = () => {
    if (!problemFeld) return;
    problemFeld.hidden = new FormData(form).get('art') !== 'problem';
    if (problemFeld.hidden) problemFeld.querySelectorAll('input').forEach((x) => (x.checked = false));
  };
  form.addEventListener('change', zeigeProbleme, { signal });
  zeigeProbleme();
  // Ohne das stünde bei jeder Rückmeldung nur die Formularseite; so ist sie der Seite zuzuordnen, von der die Person kam.
  const seitenFeld = form.querySelector<HTMLInputElement>('input[name="seite"]');
  try {
    const von = new URL(document.referrer);
    if (seitenFeld && von.origin === location.origin && von.pathname !== location.pathname) seitenFeld.value = von.pathname;
  } catch {
    /* ohne Herkunft bleibt die Formularseite stehen */
  }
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
      const { fehler } = pruefeKontakt('sprechhilfe', (feld) => daten.get(feld));
      if (fehler.length) return melde(fehler[0].feld === 'email' ? form.dataset.emailFalsch : form.dataset.leer);
      melde();
      knopf.disabled = true;
      knopf.textContent = form.dataset.sendet ?? beschriftung;
      try {
        const antwort = await fetch(KONTAKT_ENDPUNKT, { method: 'POST', body: daten, headers: { Accept: 'application/json' } });
        if (!antwort.ok) return nochmal(form.dataset.fehlerServer);
        trackUmami('sprechhilfe-rueckmeldung', { art: String(daten.get('art') ?? ''), problem: String(daten.get('problem') ?? '') });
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

import { KONTAKT_ENDPUNKT, pruefeKontakt } from '../kontakt';
import { trackUmami, type Daten } from '../umami-track';
import { botSchutz } from './turnstile';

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
  const pruefen = botSchutz(form, signal);
  const problemFeld = form.querySelector<HTMLFieldSetElement>('[data-sh-melden-problem]');
  const zeigeProbleme = () => {
    if (!problemFeld) return;
    problemFeld.hidden = new FormData(form).get('art') !== 'problem';
    if (problemFeld.hidden) problemFeld.querySelectorAll('input').forEach((x) => (x.checked = false));
  };
  form.addEventListener('change', zeigeProbleme, { signal });
  zeigeProbleme();
  const detailsKnopf = form.querySelector<HTMLButtonElement>('[data-sh-melden-details-auf]');
  const details = form.querySelector<HTMLElement>('[data-sh-melden-details]');
  if (detailsKnopf && details) {
    details.hidden = true;
    detailsKnopf.hidden = false;
    detailsKnopf.addEventListener(
      'click',
      () => {
        const offen = details.hidden;
        details.hidden = !offen;
        detailsKnopf.setAttribute('aria-expanded', String(offen));
        if (offen) form.querySelector<HTMLTextAreaElement>('#sh-melden-text')?.focus();
      },
      { signal },
    );
  }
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
      if (fehler.length) {
        if (fehler[0].feld === 'email' && details && detailsKnopf && details.hidden) {
          details.hidden = false;
          detailsKnopf.setAttribute('aria-expanded', 'true');
        }
        return melde(fehler[0].feld === 'email' ? form.dataset.emailFalsch : form.dataset.leer);
      }
      melde();
      knopf.disabled = true;
      knopf.textContent = form.dataset.sendet ?? beschriftung;
      try {
        await pruefen(daten);
        const antwort = await fetch(KONTAKT_ENDPUNKT, { method: 'POST', body: daten, headers: { Accept: 'application/json' } });
        if (!antwort.ok) return nochmal(form.dataset.fehlerServer);
        const ergebnis = (await (antwort.json?.().catch(() => null) ?? null)) as { ok?: boolean } | null;
        if (ergebnis !== null && ergebnis.ok === false) return nochmal(form.dataset.fehlerServer);
        trackUmami('sprechhilfe-rueckmeldung', { art: (String(daten.get('art') ?? '') || 'ohne') as Daten<'sprechhilfe-rueckmeldung'>['art'] });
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

import { trackUmami } from '../umami-track';
import { hatMitgelieferteStimme } from './sprechhilfe-audio';
import { stimmeLaden } from './sprechhilfe-laden-bedienung';
import { TEMPO_STANDARD, eigeneKennung, geschlecht, teileStimmen, tempoName } from '../sprechhilfe-stimme';
import { SPRECHEN_EREIGNIS, aktiveStimme, aktivesGeschlecht, probeMit, setzeGeschlecht, setzeStimme, sprich, sprichtGerade, stimmenStand, stoppe, verfuegbareStimmen } from './sprechhilfe-sprechen';
import { lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';
import { fuelle, seitenTexte } from './sprechhilfe-texte';
import { markiere } from './sprechhilfe-wahl';

/** Sprechtempo und Stimme in den Einstellungen. */

function probiere(): void {
  const probe = seitenTexte().t.stimmProbe;
  if (sprichtGerade(probe)) {
    stoppe();
    trackUmami('sprechhilfe-stopp', { quelle: 'probe', seite: 'hilfe-ton' });
  } else sprich(probe);
}

/** Sagt, warum eine Probe stumm bleibt; leer, wenn etwas zu hören sein müsste. */
function meldeStumm(root: HTMLElement): void {
  const el = root.querySelector<HTMLElement>('[data-sh-test-stumm]');
  if (!el) return;
  const keine = stimmenStand() === 'keine';
  el.textContent = keine ? seitenTexte().t.stimmeKeine : '';
}

/** Sprechtempo und Stimm-Test in den Einstellungen. */
export function tempoWahl(root: HTMLElement, signal: AbortSignal): void {
  // Während der Probe wird „Probesatz anhören“ zu „Stoppen“.
  document.addEventListener(
    SPRECHEN_EREIGNIS,
    () => root.querySelectorAll<HTMLElement>('[data-sh-stimme-testen]').forEach((k) => (k.dataset.stopp = String(sprichtGerade(seitenTexte().t.stimmProbe)))),
    { signal },
  );
  root.querySelector('[data-sh-stimme-testen]')?.addEventListener(
    'click',
    () => {
      meldeStumm(root);
      probiere();
    },
    { signal },
  );
  const langsamerSchalter = root.querySelector<HTMLButtonElement>('[data-sh-langsamer]');
  if (!langsamerSchalter) return;
  const sonder = root.querySelector<HTMLElement>('[data-sh-tempo-sonder]');
  const zeigeWahl = () => {
    const aktiv = tempoName(lies(STORAGE_KEYS.SPRECHHILFE_TEMPO) ?? TEMPO_STANDARD);
    langsamerSchalter.setAttribute('aria-checked', String(aktiv === 'langsam'));
    // Ein früher bewusst gewähltes Tempo „schneller“ wird nie still überschrieben, sondern benannt.
    if (sonder) sonder.hidden = aktiv !== 'schneller';
  };
  zeigeWahl();
  window.addEventListener('pageshow', (e) => e.persisted && zeigeWahl(), { signal });
  root.querySelector('[data-sh-tempo-standard]')?.addEventListener(
    'click',
    () => {
      schreibe(STORAGE_KEYS.SPRECHHILFE_TEMPO, 'normal');
      zeigeWahl();
      langsamerSchalter.focus();
    },
    { signal },
  );
  langsamerSchalter.addEventListener(
    'click',
    () => {
      const aktiv = tempoName(lies(STORAGE_KEYS.SPRECHHILFE_TEMPO) ?? TEMPO_STANDARD);
      schreibe(STORAGE_KEYS.SPRECHHILFE_TEMPO, aktiv === 'langsam' ? 'normal' : 'langsam');
      zeigeWahl();
      // Eine laufende Probe beginnt im neuen Tempo von vorn, statt nur zu enden.
      stoppe();
      meldeStumm(root);
      probiere();
    },
    { signal },
  );
}

/**
 * Stimmwahl: auf „Stimme und Tempo“ zwei Kacheln für das Geschlecht, auf „Stimme wählen“ die
 * mitgelieferten Stimmen und die des Geräts zum Anhören und Wählen.
 */
export function stimmenWahl(root: HTMLElement, signal: AbortSignal): () => void {
  const block = root.querySelector<HTMLElement>('[data-sh-stimmen]');
  if (!block) return () => undefined;
  const wahl = block.querySelector<HTMLElement>('[data-sh-geschlecht-wahl]');
  const gerade = block.querySelector<HTMLElement>('[data-sh-aktive-stimme]');
  const liste = block.querySelector<HTMLElement>('[data-sh-stimmen-liste]');
  const eigene = block.querySelector<HTMLElement>('[data-sh-eigene-liste]');
  const eigeneGruppe = block.querySelector<HTMLElement>('[data-sh-eigene-gruppe]');
  const geraet = block.querySelector<HTMLElement>('[data-sh-geraet-gruppe]');
  const zeigeLaden = stimmeLaden(block, signal);
  const nurEine = block.querySelector<HTMLElement>('[data-sh-nur-eine]');
  const weitere = block.querySelector<HTMLButtonElement>('[data-sh-weitere]');
  const weitereListe = block.querySelector<HTMLElement>('[data-sh-weitere-liste]');
  /** „Weitere Stimmen zeigen“ klappt nicht wieder zu: einmal geöffnet, bleibt die ganze Liste stehen. */
  let alleOffen = false;
  const regionen = new Intl.DisplayNames([seitenTexte().sprache], { type: 'region' });
  const regionName = (code?: string): string => {
    if (!code || !/^[A-Z]{2}$|^\d{3}$/.test(code)) return '';
    try {
      return regionen.of(code) ?? '';
    } catch {
      return '';
    }
  };

  const zeile = (uri: string, name: string, zusatz: string, anhoerenName: string): HTMLLIElement => {
    const li = document.createElement('li');
    const knopf = document.createElement('button');
    knopf.type = 'button';
    knopf.className = 'sh-tempo-knopf';
    knopf.dataset.shStimme = uri;
    knopf.setAttribute('role', 'radio');
    knopf.setAttribute('aria-checked', String(uri === aktiveStimme()));
    knopf.append(name);
    if (zusatz) knopf.append(Object.assign(document.createElement('small'), { textContent: zusatz }));
    const anhoeren = document.createElement('button');
    anhoeren.type = 'button';
    anhoeren.dataset.shAnhoeren = uri;
    anhoeren.textContent = liste?.dataset.anhoeren ?? eigene?.dataset.anhoeren ?? '';
    anhoeren.setAttribute('aria-label', fuelle(eigene?.dataset.anhoerenLabel ?? '', { name: anhoerenName }));
    li.append(knopf, anhoeren);
    return li;
  };

  const geraeteZeile = (s: SpeechSynthesisVoice, mitRegion: boolean): HTMLLIElement => {
    const art = geschlecht(s);
    const region = s.lang.split(/[-_]/)[1]?.toUpperCase();
    const zusatz = [art ? liste?.dataset[art] : '', mitRegion ? regionName(region) : ''].filter(Boolean).join(' · ');
    return zeile(s.voiceURI, s.name, zusatz, s.name);
  };

  const zeige = () => {
    const stimmen = verfuegbareStimmen();
    block.hidden = false;
    const art = aktivesGeschlecht();
    markiere([...(wahl?.querySelectorAll<HTMLElement>('[data-sh-geschlecht]') ?? [])], (k) => art === k.dataset.shGeschlecht);
    if (gerade) {
      const uri = aktiveStimme() ?? '';
      const name = uri.startsWith('sprechhilfe:') ? gerade.dataset[uri.endsWith('m') ? 'm' : 'w'] : stimmen.find((s) => s.voiceURI === uri)?.name;
      // „(premium)“ klingt nach Bezahlstimme; in der Liste aller Stimmen bleibt der Zusatz zur Unterscheidung.
      gerade.textContent = name ? fuelle(gerade.dataset.vorlage ?? '', { name: name.replace(/\s*\((premium|enhanced|erweitert|améliorée?)\)/i, '') }) : '';
    }
    zeigeLaden();
    const mitgeliefert = (['w', 'm'] as const).filter((a) => hatMitgelieferteStimme(a));
    eigene?.replaceChildren(...mitgeliefert.map((a) => zeile(eigeneKennung(a), eigene.dataset[a] ?? '', '', eigene.dataset[a] ?? '')));
    if (eigeneGruppe) eigeneGruppe.hidden = mitgeliefert.length === 0;
    const mitRegion = new Set(stimmen.map((s) => s.lang)).size > 1;
    const { vorn, rest } = weitere && weitereListe ? teileStimmen(stimmen, aktiveStimme()) : { vorn: stimmen, rest: [] };
    liste?.replaceChildren(...vorn.map((s) => geraeteZeile(s, mitRegion)));
    weitereListe?.replaceChildren(...rest.map((s) => geraeteZeile(s, mitRegion)));
    if (weitere) {
      weitere.hidden = alleOffen || rest.length === 0;
      weitere.textContent = fuelle(weitere.dataset.vorlage ?? '', { anzahl: String(rest.length) });
    }
    if (weitereListe) weitereListe.hidden = !alleOffen || rest.length === 0;
    if (geraet) geraet.hidden = stimmen.length === 0;
    if (nurEine) nurEine.hidden = stimmen.length !== 1;
  };

  // Nach einem Stimmwechsel spricht die neue Stimme sofort, auch wenn die alte Probe noch läuft.
  const hoerprobe = () => {
    stoppe();
    meldeStumm(root);
    probiere();
    zeige();
    trackUmami('sprechhilfe-stimme', { art: aktiveStimme()?.startsWith('sprechhilfe:') ? 'sprechhilfe' : 'geraet' });
  };
  block.addEventListener(
    'click',
    (e) => {
      const ziel = e.target as HTMLElement;
      const art = ziel.closest<HTMLButtonElement>('[data-sh-geschlecht]')?.dataset.shGeschlecht as 'm' | 'w' | undefined;
      if (art) {
        setzeGeschlecht(art);
        hoerprobe();
        return;
      }
      if (ziel.closest('[data-sh-weitere]')) {
        alleOffen = true;
        zeige();
        weitereListe?.querySelector<HTMLElement>('[data-sh-stimme]')?.focus();
        return;
      }
      const anhoeren = ziel.closest<HTMLButtonElement>('[data-sh-anhoeren]');
      if (anhoeren) {
        meldeStumm(root);
        probeMit(anhoeren.dataset.shAnhoeren ?? '', seitenTexte().t.stimmProbe);
        return;
      }
      const knopf = ziel.closest<HTMLButtonElement>('[data-sh-stimme]');
      if (!knopf) return;
      setzeStimme(knopf.dataset.shStimme ?? '');
      hoerprobe();
      block.querySelector<HTMLElement>(`[data-sh-stimme="${CSS.escape(knopf.dataset.shStimme ?? '')}"]`)?.focus();
    },
    { signal },
  );
  return zeige;
}

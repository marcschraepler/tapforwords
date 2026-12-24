import { trackUmami } from '../umami-track';
import { hasBundledVoice } from './audio';
import { voiceLoad } from './download-controls';
import { TEMPO_DEFAULT, customUid, gender, partsVoices, tempoName } from '../voice';
import { SPEAK_EVENT, activeVoice, activeGender, testWith, setGender, setVoice, speak, speaksCurrent, voicesState, stop, stopMeant, availableVoices } from './speak';
import { read, write, STORAGE_KEYS } from './storage';
import { fill, pageTexts } from './texts';
import { mark } from './choice';

/** Speaking rate and voice in the settings. */

function attempt(e?: MouseEvent): void {
  const test = pageTexts().t.voiceTest;
  if (speaksCurrent(test) && e && !stopMeant(e)) return;
  if (speaksCurrent(test)) {
    stop();
    trackUmami('sprechhilfe-stopp', { quelle: 'probe' });
  } else speak(test);
}

/** Says why a sample stays silent; empty if something should be audible. */
function reportMuted(root: HTMLElement): void {
  const el = root.querySelector<HTMLElement>('[data-app-test-mute]');
  if (!el) return;
  const no = voicesState() === 'keine';
  el.textContent = no ? pageTexts().t.voiceNo : '';
}

/** Speaking rate and voice test in the settings. */
export function tempoChoice(root: HTMLElement, signal: AbortSignal): void {
  // During the sample, “Probesatz anhören” turns into “Stoppen”.
  document.addEventListener(
    SPEAK_EVENT,
    () => root.querySelectorAll<HTMLElement>('[data-app-voice-test]').forEach((k) => (k.dataset.stop = String(speaksCurrent(pageTexts().t.voiceTest)))),
    { signal },
  );
  root.querySelector('[data-app-voice-test]')?.addEventListener(
    'click',
    (e) => {
      reportMuted(root);
      attempt(e as MouseEvent);
    },
    { signal },
  );
  const slowerSwitch = root.querySelector<HTMLButtonElement>('[data-app-slower]');
  if (!slowerSwitch) return;
  const special = root.querySelector<HTMLElement>('[data-app-speed-special]');
  const showChoice = () => {
    const active = tempoName(read(STORAGE_KEYS.TEMPO) ?? TEMPO_DEFAULT);
    slowerSwitch.setAttribute('aria-checked', String(active === 'langsam'));
    // A rate “schneller” that was deliberately chosen earlier is never silently overwritten, but named.
    if (special) special.hidden = active !== 'schneller';
  };
  showChoice();
  window.addEventListener('pageshow', (e) => e.persisted && showChoice(), { signal });
  root.querySelector('[data-app-speed-default]')?.addEventListener(
    'click',
    () => {
      write(STORAGE_KEYS.TEMPO, 'normal');
      showChoice();
      slowerSwitch.focus();
    },
    { signal },
  );
  slowerSwitch.addEventListener(
    'click',
    () => {
      const active = tempoName(read(STORAGE_KEYS.TEMPO) ?? TEMPO_DEFAULT);
      write(STORAGE_KEYS.TEMPO, active === 'langsam' ? 'normal' : 'langsam');
      showChoice();
      // A running sample starts over at the new rate instead of just ending.
      stop();
      reportMuted(root);
      attempt();
    },
    { signal },
  );
}

/**
 * Voice selection: on “Stimme” two rows for gender, on “Weitere Stimmen” the
 * bundled voices and those of the device to listen to and choose.
 */
export function voicesChoice(root: HTMLElement, signal: AbortSignal): () => void {
  const block = root.querySelector<HTMLElement>('[data-app-voices]');
  if (!block) return () => undefined;
  const choice = block.querySelector<HTMLElement>('[data-app-gender-choice]');
  const current = root.querySelector<HTMLElement>('[data-app-active-voice]');
  const list = block.querySelector<HTMLElement>('[data-app-voices-list]');
  const custom = block.querySelector<HTMLElement>('[data-app-custom-list]');
  const customGroup = block.querySelector<HTMLElement>('[data-app-custom-group]');
  const device = block.querySelector<HTMLElement>('[data-app-device-group]');
  const showLoad = voiceLoad(block, signal);
  const onlyOne = block.querySelector<HTMLElement>('[data-app-only-one]');
  const more = block.querySelector<HTMLButtonElement>('[data-app-more]');
  const moreList = block.querySelector<HTMLElement>('[data-app-more-list]');
  /** “Weitere Stimmen zeigen” does not collapse again: once opened, the whole list stays. */
  let allOpen = false;
  const regionen = new Intl.DisplayNames([pageTexts().language], { type: 'region' });
  const regionName = (code?: string): string => {
    if (!code || !/^[A-Z]{2}$|^\d{3}$/.test(code)) return '';
    try {
      return regionen.of(code) ?? '';
    } catch {
      return '';
    }
  };

  const line = (uri: string, name: string, extra: string, listenName: string): HTMLLIElement => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'app-speed-button';
    button.dataset.appVoice = uri;
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', String(uri === activeVoice()));
    button.append(name);
    if (extra) button.append(Object.assign(document.createElement('small'), { textContent: extra }));
    const listen = document.createElement('button');
    listen.type = 'button';
    listen.dataset.appListen = uri;
    listen.textContent = list?.dataset.listen ?? custom?.dataset.listen ?? '';
    listen.setAttribute('aria-label', fill(custom?.dataset.listenLabel ?? '', { name: listenName }));
    li.append(button, listen);
    return li;
  };

  const devicesLine = (s: SpeechSynthesisVoice, withRegion: boolean): HTMLLIElement => {
    const kind = gender(s);
    const region = s.lang.split(/[-_]/)[1]?.toUpperCase();
    const extra = [kind ? list?.dataset[kind] : '', withRegion ? regionName(region) : ''].filter(Boolean).join(' · ');
    return line(s.voiceURI, s.name, extra, s.name);
  };

  const show = () => {
    const voices = availableVoices();
    block.hidden = false;
    const kind = activeGender();
    mark([...(choice?.querySelectorAll<HTMLElement>('[data-app-gender]') ?? [])], (k) => kind === k.dataset.appGender);
    if (current) {
      const name = voices.find((s) => s.voiceURI === activeVoice())?.name ?? '';
      // “(premium)” sounds like a paid voice; in the list of all voices the suffix stays for distinction.
      current.textContent = name.replace(/\s*\((premium|enhanced|erweitert|améliorée?)\)/i, '');
    }
    showLoad();
    const bundled = (['w', 'm'] as const).filter((a) => hasBundledVoice(a));
    custom?.replaceChildren(...bundled.map((a) => line(customUid(a), custom.dataset[a] ?? '', '', custom.dataset[a] ?? '')));
    if (customGroup) customGroup.hidden = bundled.length === 0;
    const withRegion = new Set(voices.map((s) => s.lang)).size > 1;
    const { front, rest } = more && moreList ? partsVoices(voices, activeVoice()) : { front: voices, rest: [] };
    list?.replaceChildren(...front.map((s) => devicesLine(s, withRegion)));
    moreList?.replaceChildren(...rest.map((s) => devicesLine(s, withRegion)));
    if (more) {
      more.hidden = allOpen || rest.length === 0;
      more.textContent = fill(more.dataset.template ?? '', { anzahl: String(rest.length) });
    }
    if (moreList) moreList.hidden = !allOpen || rest.length === 0;
    if (device) device.hidden = voices.length === 0;
    if (onlyOne) onlyOne.hidden = voices.length !== 1;
  };

  // After a voice change, the new voice speaks immediately, even if the old sample is still running.
  const sample = () => {
    stop();
    reportMuted(root);
    attempt();
    show();
    trackUmami('sprechhilfe-stimme', { art: activeVoice()?.startsWith('sprechhilfe:') ? 'sprechhilfe' : 'geraet' });
  };
  block.addEventListener(
    'click',
    (e) => {
      const target = e.target as HTMLElement;
      const kind = target.closest<HTMLButtonElement>('[data-app-gender]')?.dataset.appGender as 'm' | 'w' | undefined;
      if (kind) {
        setGender(kind);
        sample();
        return;
      }
      if (target.closest('[data-app-more]')) {
        allOpen = true;
        show();
        moreList?.querySelector<HTMLElement>('[data-app-voice]')?.focus();
        return;
      }
      const listen = target.closest<HTMLButtonElement>('[data-app-listen]');
      if (listen) {
        reportMuted(root);
        testWith(listen.dataset.appListen ?? '', pageTexts().t.voiceTest);
        return;
      }
      const button = target.closest<HTMLButtonElement>('[data-app-voice]');
      if (!button) return;
      setVoice(button.dataset.appVoice ?? '');
      sample();
      block.querySelector<HTMLElement>(`[data-app-voice="${CSS.escape(button.dataset.appVoice ?? '')}"]`)?.focus();
    },
    { signal },
  );
  return show;
}

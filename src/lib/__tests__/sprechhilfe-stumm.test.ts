// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '../constants';
import { sprich, rechnetGerade, initStimme, stoppe } from '../client/sprechhilfe-sprechen';

const stimme = { voiceURI: 'anna', name: 'Anna', lang: 'de-DE', localService: true, default: true };
let stimmen: unknown[] = [];
let gesprochen: string[] = [];
let hoerer: (() => void)[] = [];

function fakeSynth() {
  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    value: { getVoices: () => stimmen, speak: (u: { text: string }) => gesprochen.push(u.text), cancel: () => undefined, resume: () => undefined, speaking: false, pending: false, paused: false, addEventListener: (_: string, f: () => void) => hoerer.push(f), removeEventListener: () => undefined },
  });
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: class { constructor(public text: string) {} } });
}

const seite = resolve(process.cwd(), 'dist/de/index.html');
describe.skipIf(!existsSync(seite))('Sprechhilfe: nichts bleibt ohne Rückmeldung stumm', () => {
  afterEach(() => {
    stoppe();
    vi.useRealTimers();
    document.dispatchEvent(new Event('astro:before-swap'));
    document.body.innerHTML = '';
  });

  it('spricht einen vor dem Laden der Stimmen angetippten Satz, sobald sie da sind', async () => {
    stimmen = [];
    gesprochen = [];
    hoerer = [];
    fakeSynth();
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify(['Mein ganz eigener Satz']));
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_VERLAUF, '["Alt und lang."]');
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    const dok = new DOMParser().parseFromString(readFileSync(seite, 'utf8'), 'text/html');
    document.body.innerHTML = [...dok.querySelectorAll('script[type="application/json"]')].map((s) => s.outerHTML).join('');
    document.body.append(document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true));
    vi.resetModules();
    await import('../client/sprechhilfe');
    expect(localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_VERLAUF)).toBeNull();
    const kachel = document.querySelector<HTMLElement>('li[data-sh-eigen="satz"] .sh-kachel')!;
    kachel.click();
    expect(gesprochen).toEqual([]);
    stimmen = [stimme];
    hoerer.forEach((f) => f());
    await new Promise((r) => setTimeout(r, 120));
    expect(gesprochen).toEqual(['Mein ganz eigener Satz']);
  });
});

describe('Sprechhilfe: „rechnet“ endet mit der nächsten Ansage', () => {
  it('bleibt nicht stehen', () => {
    stimmen = [stimme];
    fakeSynth();
    document.body.innerHTML = `<script type="application/json" id="sh-texte">{"sprache":"de"}</script>`;
    initStimme(new AbortController().signal, () => undefined);
    sprich('Hallo');
    expect(rechnetGerade()).toBe(false);
    stoppe();
  });
});

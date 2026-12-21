// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '../constants';
import { speak, computesCurrent, initVoice, stop } from '../client/speak';

const voice = { voiceURI: 'anna', name: 'Anna', lang: 'de-DE', localService: true, default: true };
let voices: unknown[] = [];
let spoken: string[] = [];
let listener: (() => void)[] = [];

function fakeSynth() {
  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    value: { getVoices: () => voices, speak: (u: { text: string }) => spoken.push(u.text), cancel: () => undefined, resume: () => undefined, speaking: false, pending: false, paused: false, addEventListener: (_: string, f: () => void) => listener.push(f), removeEventListener: () => undefined },
  });
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: class { constructor(public text: string) {} } });
}

const page = resolve(process.cwd(), 'dist/de/index.html');
describe.skipIf(!existsSync(page))('Sprechhilfe: nothing stays silent without feedback', () => {
  afterEach(() => {
    stop();
    vi.useRealTimers();
    document.dispatchEvent(new Event('astro:before-swap'));
    document.body.innerHTML = '';
  });

  it('speaks a phrase tapped before the voices loaded as soon as they are there', async () => {
    voices = [];
    spoken = [];
    listener = [];
    fakeSynth();
    localStorage.setItem(STORAGE_KEYS.SENTENCES, JSON.stringify(['Mein ganz eigener Satz']));
    localStorage.setItem(STORAGE_KEYS.HISTORY, '["Alt und lang."]');
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    const dok = new DOMParser().parseFromString(readFileSync(page, 'utf8'), 'text/html');
    document.body.innerHTML = [...dok.querySelectorAll('script[type="application/json"]')].map((s) => s.outerHTML).join('');
    document.body.append(document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true));
    vi.resetModules();
    await import('../client/app');
    expect(localStorage.getItem(STORAGE_KEYS.HISTORY)).toBeNull();
    const tile = document.querySelector<HTMLElement>('li[data-sh-eigen="satz"] .sh-kachel')!;
    tile.click();
    expect(spoken).toEqual([]);
    voices = [voice];
    listener.forEach((f) => f());
    await new Promise((r) => setTimeout(r, 120));
    expect(spoken).toEqual(['Mein ganz eigener Satz']);
  });
});

describe('Sprechhilfe: „rechnet“ ends with the next announcement', () => {
  it('does not get stuck', () => {
    voices = [voice];
    fakeSynth();
    document.body.innerHTML = `<script type="application/json" id="sh-texte">{"language":"de"}</script>`;
    initVoice(new AbortController().signal, () => undefined);
    speak('Hallo');
    expect(computesCurrent()).toBe(false);
    stop();
  });
});

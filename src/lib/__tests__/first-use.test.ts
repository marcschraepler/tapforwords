// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LANGUAGES } from '../bases';
import { STORAGE_KEYS } from '../constants';
import { DESKTOP } from '../desktop';
import { FIRST_USE_SCRIPT } from '../first-use';
import { FIRST_USE_TEXTS } from '../first-use-texts';
import { NEW_DEVICE_SCRIPT, NEW_STARTS } from '../new-device';

const run = (script: string) => new Function(script)() as void;
const dialog = () => document.querySelector('dialog')!;
const shown = () => vi.mocked(dialog().showModal).mock.calls.length > 0;

beforeEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('navigator', {});
  delete (window as unknown as Record<string, unknown>).appIntroSeen;
  document.body.innerHTML = '<dialog data-app-firstuse="start"></dialog>';
  dialog().showModal = vi.fn();
});

describe('who gets the introduction', () => {
  it('a new device, although its first home page is already stored', () => {
    run(NEW_DEVICE_SCRIPT);
    expect(localStorage.length).toBe(1);
    run(FIRST_USE_SCRIPT);
    expect(shown()).toBe(true);
    expect(dialog().showModal).toHaveBeenCalledTimes(1);
  });

  it.each(NEW_STARTS)('a device of an earlier version on which nothing was ever used', (order) => {
    localStorage.setItem(STORAGE_KEYS.ORDER, order);
    run(FIRST_USE_SCRIPT);
    expect(shown()).toBe(true);
  });

  it.each(Object.values(STORAGE_KEYS))('nobody with %s', (key) => {
    localStorage.setItem(STORAGE_KEYS.ORDER, NEW_STARTS[0]);
    localStorage.setItem(key, 'x');
    run(FIRST_USE_SCRIPT);
    expect(shown()).toBe(false);
  });

  it('nobody without an order: the worker knows this device', () => {
    vi.stubGlobal('navigator', { serviceWorker: { controller: {} } });
    run(NEW_DEVICE_SCRIPT);
    run(FIRST_USE_SCRIPT);
    expect(shown()).toBe(false);
  });

  it('beside the website on the computer it never opens by itself; the installed app there opens it', () => {
    run(NEW_DEVICE_SCRIPT);
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === DESKTOP }));
    run(FIRST_USE_SCRIPT);
    expect(shown()).toBe(false);
    expect(localStorage.getItem(STORAGE_KEYS.FIRST_USE)).toBeNull();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    run(FIRST_USE_SCRIPT);
    expect(dialog().showModal).toHaveBeenCalledTimes(1);
  });

  it.each([['tfw-partner', '{}'], ['tfw-partner-installed', '1']])('a partner changes nothing: %s', (key, value) => {
    run(NEW_DEVICE_SCRIPT);
    localStorage.setItem(key, value);
    run(FIRST_USE_SCRIPT);
    expect(shown()).toBe(true);
    dialog().dispatchEvent(new Event('close'));
    localStorage.removeItem(key);
    run(FIRST_USE_SCRIPT);
    expect(dialog().showModal).toHaveBeenCalledTimes(1);
  });

  it('closing is remembered and changes nothing else', () => {
    run(NEW_DEVICE_SCRIPT);
    run(FIRST_USE_SCRIPT);
    dialog().dispatchEvent(new Event('close'));
    expect(Object.keys(localStorage).sort()).toEqual([STORAGE_KEYS.FIRST_USE, STORAGE_KEYS.ORDER].sort());
    expect(localStorage.getItem(STORAGE_KEYS.ORDER)).toBe(NEW_STARTS[0]);
    run(FIRST_USE_SCRIPT);
    expect(dialog().showModal).toHaveBeenCalledTimes(1);
  });
});

it('every language has every text', () => {
  for (const language of LANGUAGES) for (const text of Object.values(FIRST_USE_TEXTS[language])) expect(text, language).toBeTruthy();
});

// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dictation } from '../client/dictation';
import { takeMicrophone } from '../client/audio-session';
import { DictationFailure, type DictationAdapter, type DictationAvailability, type DictationEvent } from '../dictation';
import { DICTATION_TEXTS } from '../dictation-texts';

const t = { ...DICTATION_TEXTS.de, stop: 'Stoppen' };
const control = `<div data-dictation data-state="idle" data-dictation-texts='${JSON.stringify(t)}' hidden>
  <div data-dictation-status tabindex="-1" hidden><span data-dictation-message></span><span data-dictation-partial hidden></span></div>
  <div data-dictation-buttons><button type="button" data-dictation-toggle><span data-dictation-text></span></button><button type="button" data-dictation-cancel hidden></button></div>
</div>`;

class Fake implements DictationAdapter {
  state: DictationAvailability = 'available';
  started: { sessionId: string; locale: string; send: (e: Record<string, unknown>) => void }[] = [];
  permission: Promise<void> = Promise.resolve();
  stop = vi.fn(async () => undefined);
  cancel = vi.fn(async () => undefined);
  asked: string[] = [];
  install = vi.fn(async (_locale: string) => true);
  async availability(locale: string) {
    this.asked.push(locale);
    return this.state;
  }
  async start({ sessionId, locale }: { sessionId: string; locale: string }, notify: (e: DictationEvent) => void) {
    this.started.push({ sessionId, locale, send: (e) => notify({ sessionId, ...e } as DictationEvent) });
    await this.permission;
  }
}

const flush = async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
};

describe('dictation: controller', () => {
  let fake: Fake;
  let page: AbortController;
  let field: HTMLTextAreaElement;
  let word: HTMLInputElement;
  let inputs: string[];
  const el = (s: string, i = 0) => document.querySelectorAll<HTMLElement>(s)[i]!;
  const box = (i = 0) => el('[data-dictation]', i);
  const message = (i = 0) => el('[data-dictation-message]', i).textContent;
  /** `detail` 1: with the finger; 0: keyboard, switch control or screen reader. */
  const tap = async (i = 0, detail = 1) => {
    el('[data-dictation-toggle]', i).dispatchEvent(new MouseEvent('click', { bubbles: true, detail }));
    await flush();
  };
  const listen = async (i = 0) => {
    await tap(i);
    const s = fake.started.at(-1)!;
    s.send({ kind: 'started' });
    return s;
  };
  const open = async () => {
    page = new AbortController();
    dictation(el('#root'), page.signal, fake);
    await flush();
  };

  beforeEach(async () => {
    page?.abort();
    await flush();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    sessionStorage.clear();
    document.body.innerHTML = `<script id="app-texts" type="application/json">{"language":"de"}</script>
      <div id="root"><p data-app-announcement></p>
        <label for="a">Satz</label><div data-dictation-field><textarea id="a" maxlength="40"></textarea>${control}</div>
        <section id="second"><label for="b">Wort</label><div data-dictation-field="single"><input id="b" maxlength="10">${control}</div></section>
      </div>`;
    field = el('#a') as HTMLTextAreaElement;
    word = el('#b') as HTMLInputElement;
    inputs = [];
    el('#root').addEventListener('input', (e) => inputs.push((e.target as HTMLInputElement).id));
    fake = new Fake();
    await open();
  });

  it('stays hidden without recognition on the device, and never listens on its own', async () => {
    page.abort();
    for (const c of document.querySelectorAll<HTMLElement>('[data-dictation]')) c.hidden = true;
    for (const state of ['unavailable', 'missing-language'] as const) {
      fake.state = state;
      await open();
      expect(box().hidden).toBe(true);
    }
    expect(fake.started).toHaveLength(0);
    expect(fake.asked.every((l) => l === 'de-DE')).toBe(true);
  });

  it('fetches a language with the first tap, right inside it, and listens only after another', async () => {
    page.abort();
    fake.state = 'installable';
    let done: (ok: boolean) => void = () => undefined;
    fake.install.mockImplementation(() => new Promise((ok) => (done = ok)));
    await open();
    expect(box().hidden).toBe(false);
    // Without waiting: browsers refuse the download outside of the tap.
    el('[data-dictation-toggle]').click();
    expect(fake.install).toHaveBeenCalledWith('de-DE');
    expect(message()).toBe(t.loading);
    await tap();
    await tap(1);
    expect(fake.install).toHaveBeenCalledOnce();
    done(false);
    await flush();
    expect([message(), box().dataset.state]).toEqual([t.notLoaded, 'error']);
    await tap();
    done(true);
    await flush();
    expect(message()).toBe(t.ready);
    expect(fake.started).toHaveLength(0);
    await listen();
    expect(box().dataset.state).toBe('listening');
  });

  it('puts what was said into the field once, with one input event, and nothing before', async () => {
    field.value = 'Ich';
    const s = await listen();
    s.send({ kind: 'partial', text: 'brauche' });
    s.send({ kind: 'partial', text: 'brauche Wasser' });
    expect(field.value).toBe('Ich');
    expect(inputs).toEqual([]);
    expect(el('[data-dictation-partial]').textContent).toBe('brauche Wasser');
    vi.advanceTimersByTime(1000);
    await tap();
    expect(fake.stop).toHaveBeenCalledOnce();
    s.send({ kind: 'final', text: 'brauche Wasser' });
    s.send({ kind: 'ended' });
    s.send({ kind: 'final', text: 'brauche Wasser' });
    s.send({ kind: 'ended' });
    s.send({ kind: 'error', code: 'busy' });
    expect(field.value).toBe('Ich brauche Wasser');
    expect(inputs).toEqual(['a']);
    expect(box().dataset.state).toBe('idle');
    expect(document.activeElement).not.toBe(field);
  });

  it('inserts at the selection the person had made', async () => {
    field.value = 'Ich brauche Tee.';
    field.focus();
    field.setSelectionRange(12, 15);
    const s = await listen();
    s.send({ kind: 'final', text: 'Wasser' });
    s.send({ kind: 'ended' });
    expect(field.value).toBe('Ich brauche Wasser.');
    expect(field.selectionStart).toBe(18);
  });

  it('a second tap right after the first does not stop; keyboard and switch control stop at once', async () => {
    const s = await listen();
    vi.advanceTimersByTime(300);
    await tap();
    expect(box().dataset.state).toBe('listening');
    await tap(0, 0);
    expect(box().dataset.state).toBe('stopping');
    s.send({ kind: 'ended' });
  });

  it('takes what is on screen if the end is never reported', async () => {
    const s = await listen();
    s.send({ kind: 'partial', text: 'Wasser' });
    await tap(0, 0);
    vi.advanceTimersByTime(3100);
    expect(field.value).toBe('Wasser');
    s.send({ kind: 'final', text: 'Wasser bitte' });
    expect(field.value).toBe('Wasser');
  });

  it('nothing understood: explains it, keeps the text and sends no event', async () => {
    field.value = 'Ich brauche';
    const s = await listen();
    s.send({ kind: 'error', code: 'nothing' });
    expect(message()).toBe(t.nothing);
    expect(field.value).toBe('Ich brauche');
    expect(inputs).toEqual([]);
    expect(el('[data-dictation-toggle]').textContent).toBe(t.dictate);
    await listen();
    expect(box().dataset.state).toBe('listening');
  });

  it('says that the microphone is silent instead of blaming how the person spoke', async () => {
    const s = await listen();
    s.send({ kind: 'error', code: 'silent' });
    s.send({ kind: 'ended' });
    expect(message()).toBe(t.silent);
    expect(el('[data-dictation-buttons]').hidden).toBe(false);
  });

  it('“Cancel” changes nothing and returns the focus to “Dictate”', async () => {
    const s = await listen();
    s.send({ kind: 'partial', text: 'Wasser' });
    el('[data-dictation-cancel]').click();
    s.send({ kind: 'final', text: 'Wasser' });
    s.send({ kind: 'ended' });
    expect(field.value).toBe('');
    expect(fake.cancel).toHaveBeenCalledWith(s.sessionId);
    expect(document.activeElement).toBe(el('[data-dictation-toggle]'));
  });

  it('can be cancelled while the question about the microphone is open; a late yes starts nothing', async () => {
    let allow: () => void = () => undefined;
    fake.permission = new Promise((ok) => (allow = ok));
    await tap();
    vi.advanceTimersByTime(900);
    expect(message()).toBe(t.allow);
    el('[data-dictation-cancel]').click();
    allow();
    await flush();
    fake.started[0]!.send({ kind: 'started' });
    fake.started[0]!.send({ kind: 'final', text: 'Wasser' });
    expect(box().dataset.state).toBe('idle');
    expect(field.value).toBe('');
  });

  it('explains a refused microphone and lets the person try again', async () => {
    fake.permission = Promise.reject(new DictationFailure('denied'));
    await tap();
    await flush();
    expect(message()).toBe(t.denied);
    expect(el('[data-dictation-buttons]').hidden).toBe(false);
  });

  it('a language missing on the device is explained once and not offered again', async () => {
    fake.permission = Promise.reject(new DictationFailure('language'));
    await tap();
    await flush();
    expect(message()).toBe(t.language);
    expect(el('[data-dictation-buttons]').hidden).toBe(true);
    page.abort();
    box().hidden = true;
    await open();
    expect(box().hidden).toBe(true);
  });

  it('what the person types meanwhile counts more', async () => {
    const s = await listen();
    s.send({ kind: 'partial', text: 'Wasser' });
    field.value = 'Tee';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    s.send({ kind: 'final', text: 'Wasser' });
    s.send({ kind: 'ended' });
    expect(field.value).toBe('Tee');
  });

  it('notices large keys, which change the field without an event', async () => {
    const s = await listen();
    field.value = 'a';
    el('#root').click();
    expect(box().dataset.state).toBe('idle');
    s.send({ kind: 'final', text: 'Wasser' });
    expect(field.value).toBe('a');
  });

  it('a new dictation in another field ends the first; late words reach neither', async () => {
    const first = await listen(0);
    first.send({ kind: 'partial', text: 'Wasser' });
    const second = await listen(1);
    first.send({ kind: 'final', text: 'Wasser' });
    first.send({ kind: 'ended' });
    second.send({ kind: 'final', text: 'Tee' });
    second.send({ kind: 'ended' });
    expect([field.value, word.value]).toEqual(['', 'Tee']);
    expect(inputs).toEqual(['b']);
  });

  it('ends when the view with the field is hidden, on another address, in the background and on leaving the page', async () => {
    const ends = [
      () => void (el('#second').hidden = true),
      () => void window.dispatchEvent(new Event('hashchange')),
      () => void window.dispatchEvent(new Event('pagehide')),
      () => page.abort(),
    ];
    for (const end of ends) {
      el('#second').hidden = false;
      const s = await listen(1);
      expect(box(1).dataset.state).toBe('listening');
      end();
      await flush();
      s.send({ kind: 'final', text: 'Tee' });
      s.send({ kind: 'ended' });
      expect(box(1).dataset.state).toBe('idle');
      expect(word.value).toBe('');
    }
  });

  it('gives the microphone to an own recording and takes it from one', async () => {
    const s = await listen();
    const back = await takeMicrophone(() => undefined);
    expect(fake.cancel).toHaveBeenCalledWith(s.sessionId);
    expect(box().dataset.state).toBe('idle');
    back();
    const recording = vi.fn();
    await takeMicrophone(recording);
    await listen();
    expect(recording).toHaveBeenCalledOnce();
  });

  it('respects the length of the field and says so', async () => {
    const s = await listen(1);
    s.send({ kind: 'final', text: 'Donaudampfschiff' });
    s.send({ kind: 'ended' });
    expect(word.value).toBe('Donaudampf');
    expect(message(1)).toBe(t.cut);
    await tap(1);
    expect(message(1)).toBe(t.full);
    expect(fake.started).toHaveLength(1);
  });

  it('does not start in a read-only or disabled field', async () => {
    field.readOnly = true;
    await tap();
    field.readOnly = false;
    field.disabled = true;
    await tap();
    expect(fake.started).toHaveLength(0);
  });

  it('names the field each button belongs to', () => {
    const names = [0, 1].map((i) => document.getElementById(el('[data-dictation-toggle]', i).getAttribute('aria-describedby')!)!.textContent);
    expect(names).toEqual(['Satz', 'Wort']);
  });
});

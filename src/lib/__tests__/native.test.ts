import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { alsInstalliert, fuerApp, RICHTLINIE, versionsNummer } from '../../../scripts/lib/nativ.mjs';
import { istWebseite } from '../../../native/web/seiten';
import { sprachausgabe, type SprachPlugin } from '../../../native/web/sprache';

describe('Nachbearbeitung für die native App', () => {
  const html =
    '<head><link rel="preconnect" href="https://stats.msvg.eu"><link rel="manifest" href="/manifest.webmanifest">' +
    '<style>@media (display-mode: standalone){a{}}</style></head>' +
    '<script type="application/json" id="sh-audio">{"stimmen":{},"laden":{"w":{"mb":60}}}</script>';

  it('setzt die Brücke an den Anfang und entfernt Statistik, Manifest und Stimmen zum Nachladen', () => {
    const app = fuerApp(html);
    expect(app.startsWith(`<head>${RICHTLINIE}<script src="/bruecke.js"></script>`)).toBe(true);
    expect(app).not.toContain('stats.msvg.eu');
    expect(app).not.toContain('manifest');
    expect(app).toContain('"laden":{}}');
  });

  it('wendet die Layouts der installierten App an', () => {
    expect(alsInstalliert('@media ( display-mode : standalone ){}')).toBe('@media (min-width:0px){}');
  });

  it('leitet aus der Version eine aufsteigende Buildnummer ab', () => {
    expect(versionsNummer('1.1.1')).toBe(1010100);
    expect(versionsNummer('1.1.1', '7')).toBe(1010107);
    expect(versionsNummer('1.2.0')).toBe(1020000);
    expect(versionsNummer('10.0.0')).toBe(10000000);
    expect(versionsNummer('2.0.0-beta.1')).toBe(2000000);
    expect(() => versionsNummer('1.1.1', '100')).toThrow();
    expect(() => versionsNummer('1.1.1', 'x')).toThrow();
  });

  it('trennt Website-Seiten von den Seiten der App', () => {
    for (const pfad of ['/privacy/', '/de/contact/', '/pl/help/feedback/']) expect(istWebseite(pfad)).toBe(true);
    for (const pfad of ['/', '/de/', '/help/licences/', '/write/']) expect(istWebseite(pfad)).toBe(false);
  });
});

describe('Sprachausgabe-Ersatz für Android', () => {
  type Meldung = { id: string; art: 'beginn' | 'ende' | 'fehler' | 'gestoppt' };
  const starte = async (sprechen: () => Promise<void> = async () => {}) => {
    const hoerer: Record<string, (d: Meldung) => void> = {};
    let stimmen = [
      { id: 'a', sprache: 'de-DE', qualitaet: 400 },
      { id: 'b', sprache: 'de-DE', qualitaet: 300 },
    ];
    const ziel = { document: { addEventListener: () => {}, visibilityState: 'visible', documentElement: { lang: 'de' } } } as unknown as Window;
    const plugin = {
      sprechen: vi.fn<SprachPlugin['sprechen']>(sprechen),
      stoppen: vi.fn(async () => {}),
      stimmen: async () => ({ bereit: true, stimmen }),
      addListener: (name: string, f: (d: Meldung) => void) => (hoerer[name] = f),
    };
    sprachausgabe(plugin, ziel);
    await vi.advanceTimersByTimeAsync(0);
    const w = ziel as unknown as { speechSynthesis: SpeechSynthesis; SpeechSynthesisUtterance: typeof SpeechSynthesisUtterance };
    const synth = w.speechSynthesis;
    const ansage = (text = 'Hallo') => {
      const a = new w.SpeechSynthesisUtterance(text);
      Object.assign(a, { onstart: vi.fn(), onend: vi.fn(), onerror: vi.fn() });
      synth.speak(a);
      return a;
    };
    const melde = (art: Meldung['art'], nr = -1) => hoerer.sprache!({ id: plugin.sprechen.mock.calls.at(nr)![0].id, art });
    const neueStimmen = (liste: typeof stimmen) => {
      stimmen = liste;
      hoerer.bereit!({} as Meldung);
    };
    return { plugin, synth, ansage, melde, neueStimmen };
  };

  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('meldet Beginn und Ende erst, wenn der Dienst sie meldet', async () => {
    const { plugin, synth, ansage, melde } = await starte();
    const a = ansage();
    await vi.advanceTimersByTimeAsync(100);
    expect([synth.pending, synth.speaking]).toEqual([true, false]);
    expect(a.onstart).not.toHaveBeenCalled();
    melde('beginn');
    expect([synth.pending, synth.speaking]).toEqual([false, true]);
    expect(a.onstart).toHaveBeenCalledOnce();
    melde('ende');
    expect(synth.speaking).toBe(false);
    expect(a.onend).toHaveBeenCalledOnce();
    expect(plugin.stoppen).not.toHaveBeenCalled();
  });

  it('meldet einen Fehler, wenn der Dienst ablehnt', async () => {
    const { synth, ansage } = await starte(async () => Promise.reject(new Error('no voice')));
    const a = ansage();
    await vi.advanceTimersByTimeAsync(0);
    expect(a.onerror).toHaveBeenCalledWith({ error: 'synthesis-failed' });
    expect([synth.pending, synth.speaking]).toEqual([false, false]);
  });

  it('gibt ohne Beginn nach 8 s auf', async () => {
    const { plugin, ansage } = await starte();
    const a = ansage();
    await vi.advanceTimersByTimeAsync(8000);
    expect(a.onerror).toHaveBeenCalledOnce();
    expect(plugin.stoppen).toHaveBeenCalledOnce();
  });

  it('beendet eine Ansage ohne gemeldetes Ende', async () => {
    const { synth, ansage, melde } = await starte();
    const a = ansage();
    melde('beginn');
    await vi.advanceTimersByTimeAsync(15_000);
    expect(a.onend).toHaveBeenCalledOnce();
    expect(synth.speaking).toBe(false);
  });

  it('überhört nach dem Abbrechen und Ersetzen alte Meldungen', async () => {
    const { synth, ansage, melde } = await starte();
    const a = ansage();
    synth.cancel();
    melde('ende');
    expect(a.onend).not.toHaveBeenCalled();
    const b = ansage('zwei');
    const c = ansage('drei');
    melde('ende', 1);
    expect(b.onend).not.toHaveBeenCalled();
    melde('gestoppt');
    expect(c.onerror).toHaveBeenCalledWith({ error: 'interrupted' });
  });

  it('benennt Stimmen eindeutig, übernimmt Wahl und lädt neu', async () => {
    const { plugin, synth, neueStimmen } = await starte();
    expect(synth.getVoices().map((s) => [s.voiceURI, s.name])).toEqual([
      ['a', 'Deutsch 1'],
      ['b', 'Deutsch 2'],
    ]);
    neueStimmen([{ id: 'c', sprache: 'fr-FR', qualitaet: 400 }]);
    await vi.advanceTimersByTimeAsync(0);
    const u = { text: 'x', rate: 0.8, voice: synth.getVoices()[0] } as SpeechSynthesisUtterance;
    synth.speak(u);
    expect(plugin.sprechen).toHaveBeenLastCalledWith(expect.objectContaining({ stimme: 'c', sprache: 'fr-FR', tempo: 0.8 }));
  });
});

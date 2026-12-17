import { describe, expect, it, vi } from 'vitest';
import { alsInstalliert, fuerApp, versionsNummer } from '../../../scripts/lib/nativ.mjs';
import { istWebseite } from '../../../native/web/seiten';
import { sprachausgabe } from '../../../native/web/sprache';

describe('Nachbearbeitung für die native App', () => {
  const html =
    '<head><link rel="preconnect" href="https://stats.msvg.eu"><link rel="manifest" href="/manifest.webmanifest">' +
    '<style>@media (display-mode: standalone){a{}}</style></head>' +
    '<script type="application/json" id="sh-audio">{"stimmen":{},"laden":{"w":{"mb":60}}}</script>';

  it('setzt die Brücke an den Anfang und entfernt Statistik, Manifest und Stimmen zum Nachladen', () => {
    const app = fuerApp(html);
    expect(app.startsWith('<head><script src="/bruecke.js"></script>')).toBe(true);
    expect(app).not.toContain('stats.msvg.eu');
    expect(app).not.toContain('manifest');
    expect(app).toContain('"laden":{}}');
  });

  it('wendet die Layouts der installierten App an', () => {
    expect(alsInstalliert('@media ( display-mode : standalone ){}')).toBe('@media (min-width:0px){}');
  });

  it('leitet aus der Version eine aufsteigende Buildnummer ab', () => {
    expect(versionsNummer('1.1.1')).toBe(10101);
    expect(versionsNummer('2.0.0-beta.1')).toBe(20000);
  });

  it('trennt Website-Seiten von den Seiten der App', () => {
    for (const pfad of ['/privacy/', '/de/contact/', '/pl/help/feedback/']) expect(istWebseite(pfad)).toBe(true);
    for (const pfad of ['/', '/de/', '/help/licences/', '/write/']) expect(istWebseite(pfad)).toBe(false);
  });
});

describe('Sprachausgabe-Ersatz für Android', () => {
  const starte = async (speak: () => Promise<void>) => {
    const ziel = { document: { addEventListener: () => {}, visibilityState: 'visible' } } as unknown as Window;
    const plugin = {
      speak: vi.fn(speak),
      stop: vi.fn(async () => {}),
      getSupportedVoices: async () => ({ voices: [{ voiceURI: 'a', lang: 'de-DE' } as SpeechSynthesisVoice] }),
    };
    sprachausgabe(plugin, ziel);
    await new Promise((fertig) => setTimeout(fertig, 0));
    const w = ziel as unknown as { speechSynthesis: SpeechSynthesis; SpeechSynthesisUtterance: typeof SpeechSynthesisUtterance };
    return { plugin, synth: w.speechSynthesis, Aeusserung: w.SpeechSynthesisUtterance };
  };

  it('spricht mit der gewählten Stimme und meldet das Ende', async () => {
    const { plugin, synth, Aeusserung } = await starte(async () => {});
    const a = new Aeusserung('Hallo');
    a.voice = synth.getVoices()[0];
    const ende = new Promise((fertig) => (a.onend = fertig));
    synth.speak(a);
    await ende;
    expect(plugin.speak).toHaveBeenCalledWith(expect.objectContaining({ text: 'Hallo', lang: 'de-DE', voice: 0 }));
    expect(synth.speaking).toBe(false);
  });

  it('meldet nach dem Abbrechen kein Ende mehr', async () => {
    let fertig = () => {};
    const { synth, Aeusserung } = await starte(() => new Promise<void>((f) => (fertig = f)));
    const a = new Aeusserung('Hallo');
    a.onend = vi.fn();
    synth.speak(a);
    synth.cancel();
    fertig();
    await new Promise((f) => setTimeout(f, 0));
    expect(a.onend).not.toHaveBeenCalled();
  });
});

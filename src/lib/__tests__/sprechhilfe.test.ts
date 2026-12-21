import { describe, expect, it } from 'vitest';
import { hintergrundTexte } from '../sprechhilfe-ueber';
import { weltTexte } from '../sprechhilfe-welt';
import { WEB_TEXTE } from '../sprechhilfe-web-texte';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { ausweisBild, hreflangPaar, SPRACHEN, satzVon, sprechhilfe, vorschaubild, type Sprache } from '../sprechhilfe';
import { DESKTOP } from '../sprechhilfe-desktop';
import { baueSicherung, leseSicherung, SICHERUNG_ART } from '../sprechhilfe-sicherung';
import { installWeg, stimmenGeraet } from '../sprechhilfe-installieren';
import { manifest, offlineBilder, offlineSeiten, workerQuelle } from '../sprechhilfe-worker';
import { EIGENE_MAX_ANZAHL, EIGENE_MAX_LAENGE } from '../sprechhilfe-grenzen';
import {
  bereinigeSatz,
  dekodiereSaetze,
  ersetzeSatz,
  fuegeHinzu,
  fuegeHinzuMitBericht,
  kodiereSaetze,
  ladeEigene,
  leseImport,
  setzeWiederEin,
} from '../sprechhilfe-saetze';
import { TEMPO, lokaleStimmen, tempoName, waehleStimme } from '../sprechhilfe-stimme';
import { FOTO_MAX_ANZAHL, FOTO_MAX_KANTE, bereinigeFotoText, skaliere } from '../sprechhilfe-fotos';
import { anhaengen, bereiteZumZeigen, FELD_MAX_LAENGE, loescheLetztes } from '../sprechhilfe-schreiben';

/**
 * Sprechhilfe (/sprechhilfe/, 02.12.2026): Werkzeug im Vollbild für Menschen
 * mit Aphasie. Discovery und Entscheidungen im Notion-Roadmap-Eintrag „Aphasie:
 * schlanke Hilfe beim Sprechen und Verstehen“. Der Test hält fest, was die
 * Bedienung trägt (Ja und Nein überall, drei Reiter, Raster ohne Scrollen, Offline für alle Seiten)
 * und was die Abgrenzung schützt (nur Sätze der Person selbst, nichts geht weg).
 */
const wurzel = resolve(__dirname, '../../..');
const dist = resolve(wurzel, 'dist');
const lies = (pfad: string) => readFileSync(resolve(wurzel, pfad), 'utf8');

const { tafel: TAFEL, situationen: SITUATIONEN, karte: KARTE_GEGENUEBER, skala: SKALA, satzanfaenge: SATZANFAENGE, gespraechshilfe: GESPRAECHSHILFE } = sprechhilfe('de');
const saetzeVon = (sprache: Sprache) => {
  const f = sprechhilfe(sprache);
  return [...f.antworten, ...f.tafel, ...f.esGehtUm, ...f.gespraechshilfe, ...f.skala, ...f.satzanfaenge.flatMap((a) => a.ergaenzungen.map((e) => ({ text: satzVon(a, e) }))), ...f.situationen.flatMap((s) => [...s.felder, ...s.saetze])].map((s) => s.text);
};
const alleSaetze = SPRACHEN.flatMap(saetzeVon);
const komponenten = () => readdirSync(resolve(wurzel, 'src/components/sprechhilfe'), { recursive: true, encoding: 'utf8' }).filter((d) => d.endsWith('.astro')).map((d) => lies(`src/components/sprechhilfe/${d}`)).join('\n');

describe('Sprechhilfe: Inhalte', () => {
  it('zeigt Dringendes ohne Ortswahl und ordnet den Rest nach sechs Orten (Fachrückmeldung, 04.12.2026)', () => {
    expect(TAFEL.map((s) => s.text)).toEqual(['Ich habe Schmerzen.', 'Ich habe Durst.', 'Ich muss auf die Toilette.', 'Ich brauche bitte Hilfe.']);
    expect(SITUATIONEN.map((s) => s.art)).toEqual(['zuhause', 'station', 'arzt', 'amt', 'einkauf', 'unterwegs']);
    for (const s of SITUATIONEN) {
      expect(s.saetze.length, s.slug).toBeGreaterThanOrEqual(6);
      expect(s.saetze.length, s.slug).toBeLessThanOrEqual(8);
      expect(s.felder.length, s.slug).toBeLessThanOrEqual(6);
      for (const feld of s.felder) expect(feld.symbol, feld.text).toBeTruthy();
    }
    for (const s of SITUATIONEN.filter((o) => ['arzt', 'amt', 'einkauf', 'unterwegs'].includes(o.art))) expect(s.saetze[0].text, s.slug).toMatch(/^Ich habe eine Aphasie\./);
  });

  it('schreibt jeden Satz als ganzen Satz, ohne Gedankenstrich und Schrägstrich-Form', () => {
    for (const satz of alleSaetze) {
      expect(satz, satz).toMatch(/[.?!]$/);
      expect(satz, satz).not.toMatch(/[—–]/);
      expect(satz, satz).not.toMatch(/\w\/\w/);
      expect(satz.length, satz).toBeLessThanOrEqual(EIGENE_MAX_LAENGE);
    }
  });

  it('fragt nie nach Befinden oder Symptomen (Abgrenzung: nur Aussagen der Person selbst)', () => {
    for (const satz of alleSaetze) expect(satz, satz).not.toMatch(/\b(haben Sie|sind Sie|wie geht es|seit wann|avez-vous|êtes-vous|comment allez|depuis quand)\b/i);
  });

  it('hat eindeutige Seitentitel und Adressen', () => {
    expect(new Set(SITUATIONEN.map((s) => s.slug)).size).toBe(SITUATIONEN.length);
    expect(new Set(SITUATIONEN.map((s) => s.seitentitel)).size).toBe(SITUATIONEN.length);
  });
});

describe('Sprechhilfe: Gespräch', () => {
  it('trägt die Karte für das Gegenüber mit den belegten Griffen und neutral für alle Aphasie-Formen', () => {
    const t = KARTE_GEGENUEBER.text;
    for (const griff of [/Aphasie/, /langsam/, /Ja oder Nein/, /Zeit/]) expect(t).toMatch(griff);
    expect(t).not.toMatch(/Ich verstehe mehr, als ich sagen kann/);
    expect(t).not.toMatch(/[—–]/);
  });

  it('zeigt die Skala ohne Zahlen, drei Stufen von wenig bis viel', () => {
    expect(SKALA.map((s) => s.stufe)).toEqual([0, 1, 2]);
    for (const s of SKALA) expect(s.wort + s.text).not.toMatch(/\d/);
  });

  it('hält zehn Hilfen für Missverständnisse bereit, darunter Verstehen sichern, je mit eigenem Symbol', () => {
    const texte = GESPRAECHSHILFE.map((s) => s.text);
    expect(texte).toContain('Ich verstehe nicht.');
    expect(texte).toContain('Das meine ich nicht.');
    expect(texte).toContain('Bitte schreiben Sie es auf.');
    const symbole = GESPRAECHSHILFE.map((s) => s.symbol).filter(Boolean);
    expect(symbole).toHaveLength(GESPRAECHSHILFE.length);
    expect(new Set(symbole).size).toBe(GESPRAECHSHILFE.length);
  });
});

describe('Sprechhilfe: eigene Sätze und Link', () => {
  it('bereinigt Leerraum und kürzt auf die Höchstlänge', () => {
    expect(bereinigeSatz('  Ich   trinke\nnur Tee.  ')).toBe('Ich trinke nur Tee.');
    expect(bereinigeSatz('x'.repeat(500))).toHaveLength(EIGENE_MAX_LAENGE);
  });

  it('übersteht kaputte Speicherstände', () => {
    expect(ladeEigene(null)).toEqual([]);
    expect(ladeEigene('kein json')).toEqual([]);
    expect(ladeEigene('{"a":1}')).toEqual([]);
    expect(ladeEigene('["Hallo.", 3, "", "  "]')).toEqual(['Hallo.']);
  });

  it('trägt Sätze mit Umlauten verlustfrei durch den Link', () => {
    const saetze = ['Ich heiße Jürgen Müller.', 'Bitte nur stilles Wasser, kein Saft!', 'Größe 42 ß'];
    const kodiert = kodiereSaetze(saetze);
    expect(kodiert).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(dekodiereSaetze(kodiert)).toEqual(saetze);
    expect(dekodiereSaetze('%%%')).toEqual([]);
  });

  it('übernimmt ohne Doppel und nie über die Höchstzahl', () => {
    expect(fuegeHinzu(['A.'], ['A.', 'B.'])).toEqual(['A.', 'B.']);
    const voll = Array.from({ length: EIGENE_MAX_ANZAHL }, (_, i) => `Satz ${i}.`);
    expect(fuegeHinzu(voll, ['Neu.'])).toHaveLength(EIGENE_MAX_ANZAHL);
  });

  it('meldet bei jedem gezeigten Satz die Herkunft als Bereich, nie den Satz', () => {
    const client = lies('src/lib/client/sprechhilfe.ts');
    expect(client).toContain("trackUmami('sprechhilfe-gross', { quelle: bereichsGruppe(quelleVon(von)), app: alsApp() })");
    const seiten = komponenten() + '\n' + lies('src/lib/sprechhilfe-bibliothek.ts');
    const bereiche = [...seiten.matchAll(/(?:data-sh-bereich="|bereich: ')([\w-]+)/g)].map((m) => m[1]);
    for (const b of ['dringend', 'gegenueber', 'gespraechshilfe', 'es-geht-um', 'skala', 'satzanfang', 'geschrieben', 'arzt', 'amt', 'einkauf', 'unterwegs']) expect(bereiche, b).toContain(b);
    expect(lies('src/lib/client/sprechhilfe-eigene-kacheln.ts')).toContain("art === 'satz' ? 'eigene' : 'foto'");
  });
});

describe('Sprechhilfe: Import, Änderung, Rückgängig', () => {
  it('meldet gekürzte und überzählige Sätze im Link', () => {
    const lang = 'x'.repeat(EIGENE_MAX_LAENGE + 10);
    const viele = [lang, ...Array.from({ length: EIGENE_MAX_ANZAHL + 1 }, (_, i) => `S${i}.`)];
    const e = leseImport(kodiereSaetze(viele));
    expect(e.gesamt).toBe(EIGENE_MAX_ANZAHL + 2);
    expect(e.saetze).toHaveLength(EIGENE_MAX_ANZAHL);
    expect(e.gekuerzt).toBe(1);
    expect(leseImport('%%%')).toEqual({ saetze: [], gesamt: 0, gekuerzt: 0 });
  });

  it('zählt beim Übernehmen, was nicht dazukommt', () => {
    const voll = Array.from({ length: EIGENE_MAX_ANZAHL - 1 }, (_, i) => `Satz ${i}.`);
    const b = fuegeHinzuMitBericht(voll, ['Satz 0.', 'Neu.', 'Noch einer.']);
    expect(b).toMatchObject({ uebernommen: 1, schonDa: 1, keinPlatz: 1 });
    expect(b.liste).toHaveLength(EIGENE_MAX_ANZAHL);
  });

  it('ersetzt einen Satz, aber nie durch ein Doppel', () => {
    expect(ersetzeSatz(['A.', 'B.'], 0, ' Neu. ')).toEqual(['Neu.', 'B.']);
    expect(ersetzeSatz(['A.', 'B.'], 0, 'B.')).toBeNull();
    expect(ersetzeSatz(['A.'], 3, 'X.')).toBeNull();
  });

  it('setzt einen gelöschten Satz an seine Stelle zurück', () => {
    expect(setzeWiederEin(['A.', 'C.'], 'B.', 1)).toEqual(['A.', 'B.', 'C.']);
    expect(setzeWiederEin(['A.'], 'A.', 0)).toEqual(['A.']);
  });
});

describe('Sprechhilfe: Schreiben', () => {
  it('schreibt von der Tafel klein, am Satzanfang groß, ohne doppelte Leerzeichen', () => {
    let t = '';
    for (const z of 'ich ') t = anhaengen(t, z);
    expect(t).toBe('Ich ');
    t = anhaengen(t, ' ');
    expect(t).toBe('Ich ');
    t = anhaengen(anhaengen(t, 'W'), 'o');
    expect(t).toBe('Ich wo');
    expect(anhaengen('Hallo. ', 'i')).toBe('Hallo. I');
    expect(anhaengen('x'.repeat(FELD_MAX_LAENGE), 'a')).toHaveLength(FELD_MAX_LAENGE);
  });

  it('löscht den letzten Buchstaben samt Umlaut', () => {
    expect(loescheLetztes('Gäste')).toBe('Gäst');
    expect(loescheLetztes('')).toBe('');
  });

  it('macht aus Großbuchstaben normalen Text, ohne Wörter sonst zu ändern', () => {
    expect(bereiteZumZeigen('  ICH   HABE DURST ')).toBe('Ich habe durst');
    expect(bereiteZumZeigen('ich möchte Tee')).toBe('Ich möchte Tee');
    expect(bereiteZumZeigen('   ')).toBe('');
    expect(bereiteZumZeigen('112')).toBe('112');
  });

  it('bietet Satzanfänge, deren Ergänzungen je einen ganzen Satz ergeben', () => {
    expect(SATZANFAENGE.length).toBeGreaterThanOrEqual(6);
    for (const a of SATZANFAENGE) {
      expect(a.ergaenzungen.length, a.label).toBeGreaterThanOrEqual(6);
      expect(a.ergaenzungen.length, a.label).toBeLessThanOrEqual(8);
      for (const e of a.ergaenzungen) expect(satzVon(a, e), a.label).toMatch(/^[A-ZÄÖÜ].*[.?]$/);
    }
  });
});

describe('Sprechhilfe: Fotos', () => {
  it('verkleinert große Fotos auf die längste Kante und lässt kleine unberührt', () => {
    expect(skaliere(4000, 3000)).toEqual({ breite: FOTO_MAX_KANTE, hoehe: 900 });
    expect(skaliere(3000, 4000)).toEqual({ breite: 900, hoehe: FOTO_MAX_KANTE });
    expect(skaliere(800, 600)).toEqual({ breite: 800, hoehe: 600 });
    expect(skaliere(0, 0)).toEqual({ breite: 1, hoehe: 1 });
  });

  it('bereinigt die Unterschrift und begrenzt die Anzahl', () => {
    expect(bereinigeFotoText('  Unser   Garten \n')).toBe('Unser Garten');
    expect(bereinigeFotoText('x'.repeat(300))).toHaveLength(200);
    expect(FOTO_MAX_ANZAHL).toBeGreaterThanOrEqual(10);
  });

  it('schickt kein Foto in einen Link und nicht an die Statistik', () => {
    const fotos = lies('src/lib/client/sprechhilfe-fotos.ts');
    expect(fotos).not.toMatch(/fetch\(|sendBeacon|XMLHttpRequest|navigator\.share|clipboard/);
    const aufrufe = [...fotos.matchAll(/trackUmami\(([^)]*\))/g)].map((m) => m[1]);
    expect(aufrufe).toEqual(["'sprechhilfe-foto-neu')"]);
    expect(fotos).not.toMatch(/kodiere/);
  });
});

describe('Sprechhilfe: Stimme', () => {
  const stimme = (lang: string, localService: boolean) => ({ lang, localService, name: `${lang}-${localService}` });

  it('nimmt nur Stimmen des Geräts, nie eine über das Netz', () => {
    expect(waehleStimme([stimme('de-DE', false)])).toBeNull();
    expect(waehleStimme([stimme('en-US', true), stimme('de-DE', false)])).toBeNull();
    expect(waehleStimme([])).toBeNull();
  });

  it('bevorzugt de-DE vor anderen deutschen Stimmen und kennt Android-Schreibweise', () => {
    expect(waehleStimme([stimme('de-AT', true), stimme('de-DE', true)])?.lang).toBe('de-DE');
    expect(waehleStimme([stimme('de_DE', true)])?.lang).toBe('de_DE');
    expect(waehleStimme([stimme('de-CH', true)])?.lang).toBe('de-CH');
  });

  it('blendet Apples Scherzstimmen aus, auch mit deutschen Namen', () => {
    const stimmen = ['Samantha', 'Bahh', 'Boing', 'Cellos', 'Zarvox', 'Gute Neuigkeiten', 'Spaßvogel'].map((name) => ({ lang: 'en-US', localService: true, name }));
    expect(lokaleStimmen(stimmen, 'en').map((x) => x.name)).toEqual(['Samantha']);
  });

  it('nimmt die gewählte Stimme, fällt ohne sie zurück und lässt Kunststimmen weg', () => {
    const mit = (voiceURI: string, lang = 'de-DE', localService = true) => ({ voiceURI, lang, localService });
    const alle = [mit('com.apple.eloquence.de-DE.Eddy'), mit('anna'), mit('petra'), mit('netz', 'de-DE', false)];
    expect(lokaleStimmen(alle).map((s) => s.voiceURI)).toEqual(['anna', 'petra']);
    expect(waehleStimme(alle, 'de', 'petra')?.voiceURI).toBe('petra');
    expect(waehleStimme(alle, 'de', 'netz')?.voiceURI).toBe('anna');
    expect(lokaleStimmen([alle[0]])).toHaveLength(1);
    const chrome = ['Anna', 'Eddy (Deutsch (Deutschland))'].map((name) => ({ ...mit(name), name }));
    expect(lokaleStimmen(chrome).map((s) => s.name)).toEqual(['Anna']);
  });

  it('kennt drei Tempi und fällt bei Unsinn auf normal zurück', () => {
    expect(TEMPO.normal).toBe(0.85);
    expect(tempoName('langsam')).toBe('langsam');
    expect(tempoName('wuppdich')).toBe('normal');
    expect(tempoName(null)).toBe('normal');
  });

  it('spricht nur über die Geräte-Stimme (kein Aufruf ohne gewählte Stimme)', () => {
    const quelle = lies('src/lib/client/sprechhilfe-sprechen.ts');
    expect(quelle).toContain('waehleStimme');
    expect(quelle).toContain('return wahl ? ansage(text, wahl) : false');
    expect(quelle).toContain('aeusserung.voice = wahl');
  });
});

describe('Sprechhilfe: weitere Sprachen', () => {
  const d = sprechhilfe('de');
  const andere = SPRACHEN.filter((s) => s !== 'de');

  it.each(andere)('hat in jeder Liste so viele Einträge wie die deutsche Fassung (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    for (const k of ['antworten', 'tafel', 'esGehtUm', 'gespraechshilfe', 'skala', 'situationen', 'satzanfaenge'] as const) {
      expect(f[k].length, k).toBe(d[k].length);
    }
    f.situationen.forEach((s, i) => {
      expect(s.art).toBe(d.situationen[i].art);
      expect(s.saetze.length, s.slug).toBe(d.situationen[i].saetze.length);
      expect(s.felder.length, s.slug).toBe(d.situationen[i].felder.length);
    });
    const ohneMehrzahl = (o: object) => Object.keys(o).filter((k) => !['saetzeEinige', 'fotosEinige'].includes(k));
    expect(ohneMehrzahl(f.client)).toEqual(ohneMehrzahl(d.client));
  });

  it.each(andere)('behält die Platzhalter jeder Meldung (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const platzhalter = (t: string) => [...t.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();
    for (const [k, v] of Object.entries(d.client)) expect(platzhalter(f.client[k as keyof typeof f.client] ?? ''), k).toEqual(platzhalter(v));
  });

  it.each(andere)('trägt kein deutsches Wort, keinen Gedankenstrich und kein Gendern mit Zeichen (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const { reiter, situationen, ...alle } = f;
    const rest = Object.fromEntries(Object.entries(alle).filter(([k]) => !['buchstaben', 'url', 'basis', 'pfade'].includes(k)));
    const texte = JSON.stringify([rest, situationen, reiter]);
    expect(texte).not.toMatch(sprache === 'sv' ? /[üÜß—–]/ : /[äöüÄÖÜß—–]/);
    expect(texte).not.toMatch(/\w[·]\w|\(e\)/);
  });

  it('nimmt für Französisch nur lokale Stimmen, fr-CH vor fr-FR', () => {
    const stimme = (lang: string, localService = true) => ({ lang, localService });
    expect(waehleStimme([stimme('fr-FR'), stimme('fr_CH')], 'fr')?.lang).toBe('fr_CH');
    expect(waehleStimme([stimme('fr-CA'), stimme('fr-FR')], 'fr')?.lang).toBe('fr-CA');
    expect(waehleStimme([stimme('fr-CA')], 'fr')?.lang).toBe('fr-CA');
    expect(waehleStimme([stimme('fr-FR', false), stimme('de-DE')], 'fr')).toBeNull();
  });
});

describe('Sprechhilfe: offline', () => {
  it.each(SPRACHEN)('hält jede Seite offline vor und bleibt im eigenen Bereich (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const seiten = offlineSeiten(sprache);
    for (const pfad of [...Object.values(f.pfade), f.pfade.tafel]) {
      expect(seiten, pfad).toContain(pfad);
    }
    const m = manifest(sprache);
    expect(m.scope).toBe(f.basis);
    expect(m.start_url.startsWith(f.basis)).toBe(true);
    expect(m.lang).toBe(sprache);
    const worker = workerQuelle(sprache);
    expect(worker).toContain(`const BASIS = "${f.basis}";`);
    expect(worker).toContain('url.pathname.startsWith(BASIS)');
    expect(worker).toMatch(/const WARTEZEIT = \d+;/);
    expect(() => new Function(worker)).not.toThrow();
  });

  it('gibt jedem Bereich einen Cache-Namen, den der andere Worker nicht löscht', () => {
    const praefix = SPRACHEN.map((s) => workerQuelle(s).match(/const PRAEFIX = "([^"]+)"/)![1]);
    for (const a of praefix) expect(praefix.filter((b) => b.startsWith(a)), a).toEqual([a]);
    // Die geladene Stimme übersteht jeden neuen Worker.
    for (const a of praefix) expect('sh-stimmen-'.startsWith(a), a).toBe(false);
  });
});

// Eigenes Vorschaubild beim Teilen (Marc, 04.12.2026): Die Sprechhilfe wird per WhatsApp und Mail an Gruppen
// und Verbände weitergegeben; jede Seite zeigt im Handy denselben Satz von der Startseite.
describe('Vorschaubild der Sprechhilfe', () => {
  it.each(SPRACHEN)('liefert beim Teilen Texte und Bild der eigenen Sprache (%s)', async (sprache) => {
    const f = sprechhilfe(sprache);
    const { bild } = vorschaubild(sprache);
    const html = readFileSync(resolve(wurzel, 'dist', f.pfade.tafel.slice(1), 'index.html'), 'utf8');
    const meta = (name: string) => html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`))?.[1];
    expect(meta('og:title')).toBe(f.vorschaubild.ogTitel);
    expect(meta('og:description')).toBe(f.vorschaubild.ogBeschreibung);
    expect(meta('og:image')).toBe(`https://tapforwords.app${bild}`);
    expect(meta('twitter:image')).toBe(meta('og:image'));
    expect(meta('og:image:alt')).toContain(f.vorschaubild.fuss);
    const { width, height } = await sharp(resolve(wurzel, 'public', bild.split('?')[0].slice(1))).metadata();
    expect([width, height]).toEqual([1200, 630]);
  });

  it.each(SPRACHEN)('hat für jede Seite ein Bild und einen Satz von der Seite (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const { bild, alt } = vorschaubild(sprache);
    expect(existsSync(resolve(wurzel, 'public', bild.split('?')[0].replace(/^\//, ''))), bild).toBe(true);
    expect(alt).not.toContain('{satz}');
    for (const s of f.situationen) expect([...s.saetze, ...s.felder].map((x) => x.text), s.slug).toContain(s.bildSatz);
  });
});

// Paket „griffbereit“ (Marc, 04.12.2026): Wer die Sprechhilfe nicht auf dem Startbildschirm hat, findet sie im
// Ernstfall nicht und verliert auf dem iPhone nach sieben Tagen die eigenen Sätze.
describe('Sprechhilfe auf dem Startbildschirm', () => {
  const IPHONE_SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
  const ANDROID_CHROME = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
  const INSTAGRAM = `${IPHONE_SAFARI} Instagram 350.0.0`;
  const ANDROID_WEBVIEW = 'Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36';
  const COMPUTER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

  it('nennt für weitere Stimmen den Weg des erkannten Geräts', () => {
    const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
    expect(stimmenGeraet(IPHONE_SAFARI)).toBe('iphone');
    expect(stimmenGeraet(ANDROID_CHROME)).toBe('android');
    expect(stimmenGeraet(MAC)).toBe('mac');
    expect(stimmenGeraet(MAC, true)).toBe('iphone');
    expect(stimmenGeraet(COMPUTER)).toBe('windows');
    expect(stimmenGeraet('Mozilla/5.0 (X11; Linux x86_64)')).toBeNull();
  });

  it('zeigt je Gerät genau einen Weg und nichts in der installierten App', () => {
    const ohne = { alsApp: false, angebot: false };
    expect(installWeg(IPHONE_SAFARI, ohne)).toBe('iphone');
    expect(installWeg(ANDROID_CHROME, ohne)).toBe('android');
    expect(installWeg(ANDROID_CHROME, { alsApp: false, angebot: true })).toBe('knopf');
    expect(installWeg(INSTAGRAM, ohne)).toBe('app');
    expect(installWeg(ANDROID_WEBVIEW, ohne)).toBe('app');
    expect(installWeg(COMPUTER, ohne)).toBe('computer');
    expect(installWeg(IPHONE_SAFARI, { alsApp: true, angebot: false })).toBeNull();
    expect(installWeg(COMPUTER, { alsApp: false, angebot: false, touchMac: true })).toBe('iphone');
    expect(installWeg(ANDROID_CHROME, { alsApp: false, angebot: false, touchMac: true })).toBe('android');
  });

  it.each(SPRACHEN)('hat im Manifest ein eigenes App-Symbol statt des Navigator-Kompasses (%s)', (sprache) => {
    for (const i of manifest(sprache).icons) {
      expect(i.src).toMatch(/^\/sprechhilfe-bilder\/app-icon-/);
      expect(existsSync(resolve(wurzel, 'public', i.src.slice(1))), i.src).toBe(true);
    }
  });

  it.each(SPRACHEN)('zeigt beim Installieren drei eigene Bildschirmfotos in der angegebenen Größe (%s)', async (sprache) => {
    const { screenshots } = manifest(sprache);
    expect(screenshots).toHaveLength(3);
    for (const b of screenshots) {
      expect(b.src).toContain(`/bildschirme/${sprache}-`);
      const { width, height } = await sharp(resolve(wurzel, 'public', b.src.slice(1))).metadata();
      expect(`${width}x${height}`, b.src).toBe(b.sizes);
    }
  });

  it.each(SPRACHEN)('bietet im Manifest Schnellzugriffe innerhalb des eigenen Bereichs, mit Symbol (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const m = manifest(sprache);
    expect(m.shortcuts.map((k) => k.name)).toEqual([f.schreibseite.nachrichtSchreiben]);
    for (const k of m.shortcuts) {
      expect(k.url.startsWith(m.scope), k.url).toBe(true);
      for (const i of k.icons) expect(existsSync(resolve(wurzel, 'public', i.src.replace(/^\//, ''))), i.src).toBe(true);
    }
  });

  it('stellt Sätze und Fotos aus einer Sicherung wieder her und nimmt nur, was die Sprechhilfe selbst anlegt', () => {
    const foto = { id: 'a1', text: '  Meine   Tochter ', erstellt: 1, bild: 'data:image/jpeg;base64,/9j/4AAQ' };
    const datei = JSON.stringify(baueSicherung(['Ich heiße Marc.', 'Ich heiße Marc.'], [foto]));
    expect(leseSicherung(datei)).toEqual({ saetze: ['Ich heiße Marc.', 'Ich heiße Marc.'], fotos: [{ ...foto, text: 'Meine Tochter' }], ordnung: {} });

    expect(leseSicherung('kein JSON')).toBeNull();
    expect(leseSicherung(JSON.stringify({ art: 'etwas anderes', version: 1 }))).toBeNull();
    expect(leseSicherung(JSON.stringify({ art: SICHERUNG_ART, version: 2 }))).toBeNull();

    const fremd = [
      { ...foto, bild: 'https://example.org/bild.jpg' },
      { ...foto, bild: 'data:image/svg+xml;base64,PHN2Zz4=' },
      { ...foto, id: '' },
      { ...foto, erstellt: 'gestern' },
    ];
    const zuViel = Array.from({ length: EIGENE_MAX_ANZAHL + 5 }, (_, i) => `Satz ${i}.`);
    const gelesen = leseSicherung(JSON.stringify({ ...baueSicherung(zuViel, []), fotos: fremd }))!;
    expect(gelesen.fotos).toEqual([]);
    expect(gelesen.saetze).toHaveLength(EIGENE_MAX_ANZAHL);
  });

  it('trägt Reihenfolge und Ausblendung mit, liest alte Dateien ohne Ordnung und übergeht kaputte', () => {
    const ordnung = { arzt: { r: ['rezept', 'ausweis'], aus: ['langsamer'] } };
    expect(leseSicherung(JSON.stringify(baueSicherung([], [], ordnung)))!.ordnung).toEqual({
      arzt: { r: ['rezept-neu', 'ausweis'], aus: ['arzt-langsamer'] },
    });
    const alt = { art: SICHERUNG_ART, version: 1, erstellt: '2026-12-01', saetze: ['A.'], fotos: [] };
    expect(leseSicherung(JSON.stringify(alt))).toEqual({ saetze: ['A.'], fotos: [], ordnung: {} });
    for (const kaputt of [null, 'x', [], { arzt: 3 }]) {
      expect(leseSicherung(JSON.stringify({ ...alt, ordnung: kaputt }))).toEqual({ saetze: ['A.'], fotos: [], ordnung: {} });
    }
    const kacheln = { 't:hilfe': { w: 'Notfall', s: 'Bitte helfen!', b: 'schmerz' } };
    expect(leseSicherung(JSON.stringify(baueSicherung([], [], {}, new Date(), undefined, {}, kacheln)))?.kacheln).toEqual(kacheln);
  });

  it.each(SPRACHEN)('hat einen Sperrbildschirm mit dem Ausweis mit drei Bitten, je mit Piktogramm (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    expect(existsSync(resolve(wurzel, 'public', ausweisBild(sprache).src.split('?')[0].replace(/^\//, '')))).toBe(true);
    expect(f.karte.hinweise).toHaveLength(3);
  });
});

describe.skipIf(!existsSync(resolve(dist, 'index.html')))('Sprechhilfe im Build', () => {
  const seite = (pfad: string) => readFileSync(resolve(dist, pfad.replace(/^\//, ''), 'index.html'), 'utf8');
  const pfadeVon = (sprache: Sprache) => {
    const f = sprechhilfe(sprache);
    return [f.pfade.tafel, f.pfade.schreiben];
  };

  it.each(SPRACHEN)('verlinkt eindeutig zwischen Website, App-Seiten und Werkzeug (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const w = weltTexte(sprache);
    const ueber = seite(w.pfade.ueber);
    const info = seite(f.pfade.info);
    const hintergrund = seite(w.pfade.forschung);
    expect(ueber).toContain(`href="${w.pfade.forschung}"`);
    expect(seite(f.pfade.fachkraefte)).toContain(`href="${f.pfade.forschung}"`);
    expect(info).not.toContain(`href="${f.pfade.forschung}"`);
    expect(seite(f.pfade.technik)).toContain(`href="${f.pfade.lizenzen}"`);
    expect(info).not.toContain('eSpeak NG');
    expect(seite(f.pfade.lizenzen)).toContain('eSpeak NG');
    expect(hintergrund).toContain(`href="${f.basis}"`);
  });

  it.each(SPRACHEN)('hält die App-Seiten aus dem Index, die Website-Seiten darin (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const w = weltTexte(sprache);
    for (const pfad of [f.pfade.info, f.pfade.fachkraefte, f.pfade.grundlagen, f.pfade.forschung, f.pfade.einsatz, f.pfade.technik, f.pfade.entstehung, f.pfade.kontakt, f.pfade.rueckmeldung]) {
      expect(seite(pfad), pfad).toContain('content="noindex, follow"');
    }
    for (const pfad of [w.pfade.ueber, w.pfade.forschung, w.pfade.kontakt]) {
      expect(seite(pfad), pfad).not.toContain('noindex');
      expect(seite(pfad), pfad).toContain('hreflang="x-default"');
    }
  });

  it.each(SPRACHEN)('leitet entfernte Seiten um (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const regeln = readFileSync(resolve(process.cwd(), 'public/_redirects'), 'utf8').split('\n');
    const ziele: [string, string][] = [
      ...['conversation', 'ask', 'topic', 'how-much', ...sprechhilfe('en').situationen.map((o) => o.slug)].map((x): [string, string] => [x, f.pfade.schreiben]),
      ['help/print', f.pfade.hilfe],
      ['help/display', f.pfade.hilfe],
      ['poster', f.basis],
    ];
    for (const [alt, nach] of ziele) {
      expect(regeln, alt).toContain(`${f.basis}${alt}/ ${nach} 301`);
      expect(existsSync(resolve(dist, `${f.basis}${alt}`.slice(1), 'index.html')), alt).toBe(false);
    }
  });

  it.each(SPRACHEN)('leitet die früheren Hilfeseiten um (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const regeln = readFileSync(resolve(process.cwd(), 'public/_redirects'), 'utf8').split('\n');
    const alt = `${f.basis}help/information/`;
    for (const [von, nach] of [[alt, f.pfade.hilfe], [`${f.basis}help/how-to/`, f.pfade.hilfe], [`${f.basis}help/how-it-works/`, f.basis], [`${f.basis}help/board/`, f.pfade.hilfe], [`${f.basis}help/tile-size/`, f.basis]]) {
      expect(regeln).toContain(`${von} ${nach} 301`);
      expect(regeln).toContain(`${von.slice(0, -1)} ${nach} 301`);
    }
    expect(regeln.filter((r) => /\/help\/(information|how-to|how-it-works|board|tile-size)/.test(r.split(' ')[1] ?? ''))).toEqual([]);
    for (const weg of ['help/board', 'help/tile-size']) expect(existsSync(resolve(dist, `${f.basis}${weg}`.slice(1), 'index.html')), weg).toBe(false);
    for (const pfad of offlineSeiten(sprache)) expect(existsSync(resolve(dist, `.${pfad}index.html`)), pfad).toBe(true);
    expect(offlineSeiten(sprache)).not.toContain(alt);
    expect(offlineSeiten(sprache)).toEqual(expect.arrayContaining([f.pfade.info, f.pfade.fachkraefte, f.pfade.grundlagen, f.pfade.forschung, f.pfade.einsatz, f.pfade.technik, f.pfade.entstehung, f.pfade.kontakt]));
  });

  it.each(SPRACHEN)('zeigt die drei Antworten nur auf Start (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const tafeln = new Set([f.pfade.tafel]);
    for (const pfad of pfadeVon(sprache)) expect(seite(pfad).includes('class="sh-jn"'), pfad).toBe(tafeln.has(pfad));
    for (const a of f.antworten) expect(seite(f.pfade.tafel)).toContain(`data-satz="${a.text}"`);
  });

  it('leitet die früheren /sprechhilfe/- und /en/-Adressen per 301 weiter', () => {
    const regeln = readFileSync(resolve(dist, '_redirects'), 'utf8');
    expect(regeln).toContain('/en/* /:splat 301');
    expect(regeln).toContain('/sprechhilfe/* /de/:splat 301');
    expect(regeln).toContain('/fr/aide-a-la-communication/* /fr/:splat 301');
  });

  it.each(SPRACHEN)('zeigt die Fußleiste nur auf der Tafel und keine Kopfzeile des Navigators (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    for (const pfad of pfadeVon(sprache)) {
      const html = seite(pfad);
      const aktionen = html.match(/<nav\b[^>]*class="[^"]*\bsh-aktionen\b[^"]*"[\s\S]*?<\/nav>/)?.[0] ?? '';
      expect(html, pfad).not.toContain('class="sh-reiter"');
      if (pfad === f.pfade.tafel) {
        expect([...aktionen.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]), pfad).toEqual([f.pfade.schreiben, f.pfade.zeichnen]);
        expect(html, pfad).toMatch(new RegExp(`<header[^>]*sh-leiste[\\s\\S]*?<a[^>]*href="${f.pfade.hilfe}"[^>]*data-sh-einstellungen-link[\\s\\S]*?</header>`));
        // „Neue Kachel“ steht seit 21.12.2026 in der Kachelverwaltung, nicht mehr in der Leiste.
        expect(aktionen, pfad).not.toContain('data-sh-kachel-neu');
        expect(html, pfad).toMatch(/<button[^>]*sh-anordnen-neu[^>]*data-sh-kachel-neu[^>]*hidden/);
        expect(html, pfad).toMatch(/<button[^>]*data-sh-gross-bearbeiten[^>]*hidden/);
      } else {
        expect(aktionen, pfad).toBe('');
        expect(html, pfad).not.toContain('data-sh-gross-bearbeiten');
      }
      const karteLink = html.match(/<a[^>]*data-sh-gross-karte-bearbeiten[^>]*>/)?.[0];
      if (pfad === f.pfade.tafel || pfad === f.pfade.karte) {
        // Von der Tafel zur Kartenseite (Bearbeiten, Sperrbildschirm, Drucken), von der Kartenseite direkt ins Formular.
        expect(karteLink, pfad).toContain(`href="${pfad === f.pfade.tafel ? f.pfade.karte : f.pfade.karteBearbeiten}"`);
        expect(karteLink, pfad).toContain('hidden');
      } else expect(karteLink, pfad).toBeUndefined();
      expect(html, pfad).not.toContain('id="werkzeugzeile"');
      expect(html, pfad).toContain(`href="${f.basis}manifest.webmanifest"`);
      expect(html, pfad).toContain('<link rel="apple-touch-icon" href="/sprechhilfe-bilder/app-icon-180.png"');
      expect(html, pfad).toContain(`<meta name="apple-mobile-web-app-title" content="${f.appKurzname}"`);
      expect(html, pfad).toContain('<meta name="theme-color" content="#F2F2F7"');
      // Kein Installationsangebot von Chrome beim ersten Aufruf (Marc, 05.12.2026): Abfangen vor dem ersten Modul.
      const kopf = html.slice(0, html.indexOf('</head>'));
      expect(kopf, pfad).toContain('beforeinstallprompt');
      expect(kopf.indexOf('beforeinstallprompt'), pfad).toBeLessThan(kopf.search(/<script type="module"/) === -1 ? Infinity : kopf.search(/<script type="module"/));
      expect(html, pfad).toContain(`<html lang="${sprache}"`);
    }
  });

  // Offline fehlte am 05.12.2026 das Sperrbildschirm-Bild: Es lag außerhalb der Kacheln und nicht im Vorrat des Workers.
  it.each(SPRACHEN)('hat jedes Bild der Offline-Seiten im Vorrat des Workers (%s)', (sprache) => {
    const vorrat = new Set(offlineBilder(sprache));
    for (const pfad of offlineSeiten(sprache)) {
      const bilder = [...seite(pfad).matchAll(/<img[^>]*\ssrc="(\/sprechhilfe-bilder\/[^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
      expect(bilder.filter((b) => !vorrat.has(b)), pfad).toEqual([]);
    }
  });

  it.each(SPRACHEN)('führt aus der Leiste nicht aus dem Werkzeug hinaus (Marc, 02.12.2026) (%s)', (sprache) => {
    const { basis, pfade } = sprechhilfe(sprache);
    for (const pfad of [...pfadeVon(sprache), pfade.karte, pfade.ton, pfade.info]) {
      const leiste = seite(pfad).match(/<header\b[^>]*class="[^"]*\bsh-leiste\b[^"]*"[\s\S]*?<\/header>/)?.[0] ?? '';
      const ziele = [...leiste.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]);
      if ([pfade.karte, pfade.ton, pfade.info].includes(pfad)) expect(ziele.length, pfad).toBeGreaterThan(0);
      for (const ziel of ziele) expect(ziel.startsWith(basis), `${pfad} ${ziel}`).toBe(true);
    }
  });

  it('nutzt den ClientRouter und fängt HTML-Fetches im Offline-Worker ab', () => {
    for (const pfad of SPRACHEN.flatMap(pfadeVon)) expect(seite(pfad), pfad).toContain('astro-view-transitions-enabled');
    const sw = workerQuelle('de');
    expect(sw).toContain("accept')?.includes('text/html')");
  });

  it('verbindet alle Fassungen wechselseitig per hreflang', () => {
    const schluessel = ['tafel', 'schreiben', 'hilfe', 'fachkraefte', 'grundlagen', 'einsatz', 'technik', 'entstehung', 'forschung', 'kontakt', 'ton', 'stimme', 'tonhilfe', 'install', 'sicherung', 'wortFinden', 'info', 'geschichte', 'lizenzen', 'rueckmeldung', 'ausweis'] as const;
    for (const k of schluessel) {
      const paar = hreflangPaar(k);
      for (const { href } of paar) {
        const html = seite(new URL(href).pathname);
        for (const p of paar) expect(html, href).toContain(`hreflang="${p.hreflang}" href="${p.href}"`);
      }
    }
  });

  it('benennt Start, Über und Forschung in jeder Sprache mit UK/AAC, eindeutig und indexierbar', () => {
    const KUERZEL: Record<Sprache, string> = { de: 'Unterstützt|UK', en: 'AAC', fr: 'CAA', it: 'CAA', es: 'CAA', pt: 'CAA', nl: 'OC', sv: 'AKK', pl: 'AAC' };
    const titel: string[] = [];
    const beschreibungen: string[] = [];
    for (const sprache of SPRACHEN) {
      const basis = sprechhilfe(sprache).pfade.tafel;
      for (const pfad of [basis, `${basis}about/`, `${basis}background/`]) {
        const html = seite(pfad);
        const t = html.match(/<title>([^<]*)<\/title>/)![1]!;
        const d = html.match(/<meta name="description" content="([^"]*)"/)![1]!;
        expect(`${t} ${d}`, pfad).toMatch(new RegExp(KUERZEL[sprache]));
        expect(t, pfad).toContain('Tap for Words');
        expect(d, pfad).not.toContain('…');
        expect(html, pfad).toContain(`<link rel="canonical" href="https://tapforwords.app${pfad}"`);
        expect(html, pfad).not.toContain('noindex');
        titel.push(t);
        beschreibungen.push(d);
      }
    }
    expect(new Set(titel).size).toBe(titel.length);
    expect(new Set(beschreibungen).size).toBe(beschreibungen.length);
  });

  it('hält App-Ansichten aus Suche und Sitemap heraus, die Landingpages nicht', () => {
    const sitemap = readFileSync(resolve(dist, 'sitemap-0.xml'), 'utf8');
    for (const sprache of SPRACHEN) {
      const basis = sprechhilfe(sprache).pfade.tafel;
      for (const [ansicht, indexiert] of [['', true], ['about/', true], ['background/', true], ['contact/', true], ['write/', false], ['my-card/', false], ['aphasia-card/', false], ['help/', false]] as const) {
        const pfad = `${basis}${ansicht}`;
        expect(seite(pfad).includes('content="noindex'), pfad).toBe(!indexiert);
        expect(sitemap.includes(`<loc>https://tapforwords.app${pfad}</loc>`), pfad).toBe(indexiert);
      }
    }
  });

  it.each(SPRACHEN)('zeigt die UK/AAC-Unterzeile nur auf dem Kommunikationsbildschirm (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const zeile = `class="sh-unterzeile"`;
    const start = seite(f.pfade.tafel);
    expect(start).toMatch(new RegExp(`</h1>[\\s\\S]*?</header>\\s*<p class="sh-unterzeile"[^>]*>`));
    expect(start).toContain(`>${f.tafelseite.untertitel}</p>`);
    expect(start.split(zeile)).toHaveLength(2);
    expect(start.split('<h1')).toHaveLength(2);
    for (const pfad of [f.pfade.schreiben, f.pfade.hilfe, f.pfade.karte, f.pfade.karteBearbeiten, f.pfade.ausweis, f.pfade.info]) expect(seite(pfad), pfad).not.toContain(zeile);
  });

  it.each(SPRACHEN)('lädt auf „Forschung & Gestaltung“ Logopädie und UK-Fachkräfte ein (%s)', (sprache) => {
    const html = seite(`${sprechhilfe(sprache).pfade.tafel}background/`);
    const abschnitt = html.match(/<section class="uh-austausch"[\s\S]*?<\/section>/)![0];
    for (const text of [hintergrundTexte(sprache).austauschTitel, ...WEB_TEXTE[sprache].forschung.austausch, hintergrundTexte(sprache).kontaktLink]) expect(abschnitt).toContain(text);
    expect(abschnitt).toContain(`href="${weltTexte(sprache).pfade.kontakt}"`);
  });

  it('behält den englischen Startseitentitel', () => {
    expect(seite('/')).toContain('<title>Free AAC App for Aphasia | Tap for Words</title>');
  });

  it('verweist in den französischen Einstellungen auf keine deutschen Inhalte, nur auf Rechtliches mit Hinweis', () => {
    const f = sprechhilfe('fr');
    // Die Begleitspalte am Rechner verlinkt bewusst die anderen Sprachen; sie hat einen eigenen Test.
    const inhalt = [f.pfade.hilfe, f.pfade.rueckmeldung, f.pfade.info]
      .map((p) =>
        seite(p)
          .match(/<main[\s\S]*<\/main>/)![0]
          .replace(/<header class="sh-welt-kopf[\s\S]*?<\/header>/, '')
          .replace(/<aside class="sh-spalte"[\s\S]*?<\/aside>/, '')
          .replace(/<footer class="sh-welt-fuss[\s\S]*?<\/footer>/, ''),
      )
      .join('');
    const hinaus = [...inhalt.matchAll(/<a href="([^"#]+)[^"]*"/g)].map((m) => m[1]).filter((z) => z.startsWith('/') && !z.startsWith(f.basis) && !SPRACHEN.some((s) => [sprechhilfe(s).pfade.hilfe, sprechhilfe(s).pfade.rueckmeldung, sprechhilfe(s).pfade.info].includes(z)));
    // Datenschutz und Impressum gibt es seit 10.12.2026 auch auf Französisch.
    expect(hinaus).toEqual([]);
    expect(inhalt).toContain('href="/fr/privacy/"');
    expect(inhalt).toContain('href="/fr/legal-notice/"');
    expect(inhalt).not.toContain('(en anglais)');
    expect(inhalt).toContain(`href="${f.pfade.rueckmeldung}"`);
  });

  // Marc, 08.12.2026: Die Begleitspalte am Rechner beantwortet, was Fachleute zuerst wissen wollen.
  it.each(SPRACHEN)('nennt in der Begleitspalte Zweck, Merkmale und QR-Code (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const spalte = seite(f.pfade.tafel).match(/<aside class="sh-spalte"[\s\S]*?<\/aside>/)![0];
    for (const text of [f.desktop.titel, ...f.desktop.merkmale.split(' · ')]) expect(spalte).toContain(text);
    expect(spalte).toContain(f.desktop.beschreibung);
    expect(spalte.indexOf(f.desktop.aac)).toBeGreaterThan(spalte.indexOf(f.desktop.beschreibung));
    expect(spalte.indexOf(f.desktop.aac)).toBeLessThan(spalte.indexOf('sh-spalte-ausprobieren'));
    expect(spalte).toContain('data-sh-kopieren');
  });

  // Marc, 05.12.2026: „Ausweis und Druckvorlagen“ bis zum Besuchertest ausgeblendet, die Seite bleibt. Die Sicherung ist seit 07.12.2026 wieder da (Marc).
  // Marc, 08.12.2026: zwei Gruppen nach Skizze, der Startbildschirm ist eine Zeile; ohne Dock und Zahnrad.
  it.each(SPRACHEN)('führt aus den Einstellungen in genau diese Unterseiten und zurück (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const uebersicht = seite(f.pfade.hilfe);
    const alleWege = [...uebersicht.matchAll(/<a href="([^"]+)" class="sh-einstieg sh-weg-link[^"]*"/g)].map((m) => m[1]);
    const wege = alleWege;
    // Sieben Einträge; „Meine Kacheln“ öffnet die Kachelverwaltung der Tafel, Karte liegt auf der Tafel, Tafeldruck unter „Meine Daten“, Installieren unter „Hilfe“.
    expect(wege).toEqual([`${f.pfade.tafel}#kacheln-anordnen`, f.pfade.ton, f.pfade.sprache, f.pfade.darstellung, f.pfade.sicherung, f.pfade.anleitung, f.pfade.info]);
    for (const pfad of wege.slice(1)) expect(seite(pfad), pfad).toContain(`href="${f.pfade.hilfe}" class="sh-zurueck"`);
    const infoWege = [...seite(f.pfade.info).matchAll(/<a href="([^"]+)" class="sh-einstieg sh-weg-link[^"]*"/g)].map((m) => m[1]);
    expect(infoWege.slice(0, 3)).toEqual([f.pfade.rueckmeldung, f.pfade.geschichte, f.pfade.fachkraefte]);
    for (const pfad of infoWege.slice(0, 3)) expect(seite(pfad), pfad).toContain(`href="${f.pfade.info}" class="sh-zurueck"`);
    const hilfeWege = [...seite(f.pfade.anleitung).matchAll(/<a href="([^"]+)" class="sh-einstieg sh-weg-link[^"]*"/g)].map((m) => m[1]);
    expect(hilfeWege).toEqual([f.pfade.hilfeKacheln, f.pfade.hilfeEigene, f.pfade.hilfeAnordnen, f.pfade.hilfeSchreiben, f.pfade.hilfeZeichnen, f.pfade.wortFinden, f.pfade.hilfeKarte, f.pfade.tonhilfe, f.pfade.install, f.pfade.angehoerige]);
    for (const pfad of hilfeWege.filter((w) => w !== f.pfade.tonhilfe)) expect(seite(pfad), pfad).toContain(`href="${f.pfade.anleitung}" class="sh-zurueck"`);
    // „Kein Ton?“ hat drei Herkünfte: ohne Verlauf zur Ton-Seite, sonst dorthin zurück, woher man kam.
    const tonZurueck = seite(f.pfade.tonhilfe).match(/<a href="([^"]+)" class="sh-zurueck"[^>]*data-sh-zurueck-auch="([^"]*)"/)!;
    expect(tonZurueck[1]).toBe(f.pfade.ton);
    expect(JSON.parse(tonZurueck[2]!.replaceAll('&quot;', '"'))).toEqual([f.pfade.stimme, f.pfade.anleitung]);
    expect(seite(f.pfade.tafelDrucken)).toContain(`href="${f.pfade.sicherung}" class="sh-zurueck"`);
    expect(seite(f.pfade.karte)).toContain(`href="${f.pfade.tafel}" class="sh-zurueck"`);
    const fachWege = [...seite(f.pfade.fachkraefte).matchAll(/<a href="([^"]+)" class="sh-einstieg sh-weg-link[^"]*"/g)].map((m) => m[1]);
    expect(fachWege).toEqual([f.pfade.grundlagen, f.pfade.forschung, f.pfade.einsatz, f.pfade.technik, f.pfade.entstehung, f.pfade.kontakt]);
    for (const pfad of fachWege) expect(seite(pfad), pfad).toContain(`href="${f.pfade.fachkraefte}" class="sh-zurueck"`);
    expect(seite(f.pfade.lizenzen)).toContain(`href="${f.pfade.technik}" class="sh-zurueck"`);
    expect(uebersicht).not.toContain('class="sh-reiter"');
    expect(uebersicht).toContain(`href="${f.pfade.tafel}" class="sh-zurueck"`);
    expect(uebersicht).not.toContain('class="sh-zahnrad"');
    for (const pfad of [...wege.slice(1), f.pfade.karte, f.pfade.tafelDrucken, f.pfade.install, f.pfade.fachkraefte, f.pfade.wortFinden, f.pfade.tonhilfe, f.pfade.kontakt]) {
      expect(seite(pfad), pfad).not.toContain('class="sh-reiter"');
      expect(seite(pfad), pfad).not.toContain('class="sh-zahnrad"');
    }
    expect(uebersicht).not.toContain('data-sh-install-direkt');
    expect(seite(f.pfade.install)).toContain('data-sh-install-knopf');
    // Marc, 08.12.2026: Der Sperrbildschirm gehört zur Aphasiekarte, „Zurück“ führt dorthin.
    expect(seite(f.pfade.ausweis)).toContain(`href="${f.pfade.karte}" class="sh-zurueck"`);
  });

  // 08.12.2026: gleiches Bild und Wort tut überall dasselbe; Ordner tragen einen Pfeil.
  it.each(SPRACHEN)('öffnet die Aphasiekarte auf jeder Seite mit ihrer Kachel und kennzeichnet Ordner (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    for (const pfad of [f.pfade.tafel, f.pfade.schreiben]) {
      const html = seite(pfad);
      const kacheln = [...html.matchAll(/<(?:button|a)[^>]*class="(?:sh-kachel|sh-ausweis-banner)[^"]*"[^>]*>(?:(?!<\/(?:button|a)>)[\s\S])*ausweis[\s\S]*?<\/(?:button|a)>/g)];
      for (const [kachel] of kacheln) expect(kachel, pfad).toContain('data-sh-karte');
      if (kacheln.length) expect(html, pfad).toContain('data-sh-gross-karte');
    }
    expect(seite(f.pfade.tafel)).not.toContain('class="sh-ordnerzeichen"');
  });

  it.each(SPRACHEN)('trennt Ton, Stimmwahl und Tonhilfe auf eigene Seiten (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    expect(seite(f.pfade.tonhilfe), f.pfade.stimme).toContain(`href="${f.pfade.stimme}"`);
    expect(seite(f.pfade.stimme), f.pfade.stimme).toContain(`href="${f.pfade.ton}" class="sh-zurueck"`);
    expect(seite(f.pfade.ton), f.pfade.ton).toContain(`href="${f.pfade.stimme}"`);
    expect(seite(f.pfade.stimme), f.pfade.stimme).toContain(`href="${f.pfade.stimmenNeu}"`);
    // Stimmen hinzufügen ist nur noch über die Stimmwahl erreichbar (Auftrag 15.12.2026), nicht mehr direkt aus der Tonhilfe.
    expect(seite(f.pfade.tonhilfe), f.pfade.tonhilfe).not.toContain(`href="${f.pfade.stimmenNeu}"`);
    expect(seite(f.pfade.stimmenNeu), f.pfade.stimmenNeu).toContain(`href="${f.pfade.stimme}" class="sh-zurueck"`);
    expect(seite(f.pfade.tonhilfe), f.pfade.tonhilfe).not.toContain('sh-stimmen-weg');
    expect(seite(f.pfade.stimme), f.pfade.stimme).not.toContain('class="sh-zahnrad"');
    expect(seite(f.pfade.ton), f.pfade.tonhilfe).toContain(`href="${f.pfade.tonhilfe}"`);
    expect(seite(f.pfade.tonhilfe), f.pfade.tonhilfe).toContain(`href="${f.pfade.ton}" class="sh-zurueck"`);
    expect(seite(f.pfade.tonhilfe), f.pfade.tonhilfe).not.toContain('class="sh-zahnrad"');
  });

  /** Keine Akkordeons (Marc, 07.12.2026): Navigation, Auswahl, Aktion und Zurück sind die einzigen Muster.
   *  Ausnahme: der Karteneditor (Marc, 07.12.2026). */
  it.each(SPRACHEN)('klappt nirgends etwas auf und lässt keine Platzhalter stehen (%s)', (sprache) => {
    for (const pfad of offlineSeiten(sprache)) {
      const inhalt = seite(pfad).match(/<main[\s\S]*<\/main>/)![0];
      const { karte } = sprechhilfe(sprache).pfade;
      if (pfad !== karte) expect(inhalt, pfad).not.toMatch(/<details/);
      expect(inhalt.replace(/<(script|style)[\s\S]*?<\/\1>/g, ''), pfad).not.toMatch(/>[^<]*\{(mehr|reiter|ton|an|name)\}/);
    }
  });

  it('dreht in der Großanzeige Bild und Text gemeinsam und schützt Safe Areas', () => {
    const tafel = seite('/');
    expect(tafel).toContain('data-sh-gross-buehne');
    const cssLinks = [...tafel.matchAll(/href="(\/_astro\/[^"]+\.css)"/g)].map((m) => readFileSync(resolve(dist, m[1].replace(/^\//, '')), 'utf8')).join('\n');
    expect(cssLinks).toContain('env(safe-area-inset-top');
    expect(cssLinks).toContain('env(safe-area-inset-bottom');
  });
});

describe('Sprechhilfe: Großanzeige', () => {
  it('hat keinen Knopf zum Umdrehen; das Handy dreht man selbst (Entscheidung 04.12.2026)', () => {
    expect(lies('src/components/SprechhilfeRahmen.astro')).not.toMatch(/umdrehen/i);
    expect(lies('src/lib/client/sprechhilfe.ts')).not.toMatch(/umdrehen/i);
  });
});

describe('Sprechhilfe: Kachelbilder', () => {
  it('jede Sprache lädt nur Bilder, die es gibt', () => {
    for (const sprache of SPRACHEN) {
      const fehlend = offlineBilder(sprache).filter((pfad) => !existsSync(`public${pfad.split('?')[0]}`));
      expect(fehlend, sprache).toEqual([]);
    }
  });
});

describe.skipIf(!existsSync(resolve(dist, 'index.html')))('Tap for Words: Direktstart ohne blockierendes Erstinfo-Popup', () => {
  it.each(SPRACHEN)('%s: Startseite verzichtet auf den Claim im Header und auf ein Erstinfo-Modal', (sprache) => {
    const html = readFileSync(resolve(dist, `.${sprechhilfe(sprache).basis}index.html`), 'utf8');
    expect(html).not.toContain('data-sh-walkthrough');
    expect(html).not.toContain('data-sh-erstinfo');
  });
});

describe.skipIf(!existsSync(dist))('Stimme auf dem Gerät', () => {
  it('speichert genau die Rechendateien, die ihr Worker lädt', () => {
    const astro = resolve(dist, '_astro');
    const skripte = readdirSync(astro).filter((n) => n.endsWith('.js'));
    const wasm = (name: string) => [...readFileSync(resolve(astro, name), 'utf8').matchAll(/\/_astro\/(?:ort-wasm|espeak-ng)[\w.-]*\.wasm/g)].map((t) => t[0]);
    const worker = skripte.filter((n) => n.startsWith('sprechhilfe-tts-worker')).flatMap(wasm);
    const seite = new Set(skripte.filter((n) => !n.startsWith('sprechhilfe-tts-worker')).flatMap(wasm));
    expect(worker.length).toBeGreaterThanOrEqual(2);
    for (const pfad of worker) expect(seite, pfad).toContain(pfad);
  });

  it('setzt Cache-Control: no-cache für alle 9 sw.js und verlinkt in datenschutz.astro korrekt', () => {
    const headers = lies('public/_headers');
    for (const s of SPRACHEN) {
      const sw = `${sprechhilfe(s).basis}sw.js`;
      expect(headers, sw).toContain(`${sw}\n  Cache-Control: no-cache`);
    }
    const ds = readFileSync(resolve(dist, 'de/privacy/index.html'), 'utf8');
    expect(ds).toContain('href="/de/help/feedback/"');
    expect(ds).not.toContain('href="/rueckmeldung/"');
  });

  it('verwendet in Navigation, Über-, Forschungs- und Kontaktseiten konsistent Tap for Words', () => {
    for (const s of SPRACHEN) {
      const ueber = readFileSync(resolve(dist, weltTexte(s).pfade.ueber.slice(1), 'index.html'), 'utf8');
      expect(ueber, s).toContain('Tap for Words');
      expect(ueber, s).not.toContain('Über die Sprechhilfe');
      expect(ueber, s).not.toContain('Was die Sprechhilfe kann');
      expect(ueber, s).not.toContain('Forschung und Entwicklungsstand');
    }
    for (const s of ['de', 'fr', 'en'] as const) {
      const f = readFileSync(resolve(dist, hintergrundTexte(s).pfad.slice(1), 'index.html'), 'utf8');
      expect(f, s).toContain('Tap for Words');
      expect(f, s).not.toContain('Angebot von Schlaganfall Navigator');
      expect(f, s).not.toContain('service de Schlaganfall Navigator');
      expect(f, s).not.toContain('provided by Schlaganfall Navigator');
    }
  });

  it.each(SPRACHEN)('zeigt die V2-Aphasiekarte im Home-Banner, in der Desktop-Spalte und in den Einstellungen (%s)', (sprache) => {
    const seite = (pfad: string) => readFileSync(resolve(dist, pfad.replace(/^\//, ''), 'index.html'), 'utf8');
    const f = sprechhilfe(sprache);
    const tafel = seite(f.pfade.tafel);
    expect(tafel).toContain('class="sh-ausweis-banner"');
    expect(tafel).toContain(f.tafelseite.karteTitel);
    expect(tafel).toContain('class="sh-spalte-karte"');
    expect(tafel).not.toContain('#uh-aphasia-card');
    const karte = seite(f.pfade.karte);
    expect(karte).not.toContain('Card preview');
    expect(karte).not.toContain('Kartenvorschau');
    expect(karte).toContain(`href="${f.pfade.karteBearbeiten}"`);
    expect(karte).toContain(`href="${f.pfade.ausweis}"`);
    expect(karte).toContain(`href="${f.pfade.karteDrucken}"`);
    const bearbeiten = seite(f.pfade.karteBearbeiten);
    expect(bearbeiten).not.toContain('<details');
    expect(bearbeiten).toContain(`href="${f.pfade.karte}"`);
    const drucken = seite(f.pfade.karteDrucken);
    expect(drucken).toContain('data-sh-karte-druck');
    expect(drucken).toContain('data-sh-drucken');
  });

  it.each(['de', 'fr', 'en'] as const)('verankert #uh-aphasia-card und separate Simmons-Mackie-Quellen auf Research & evaluation (%s)', (sprache) => {
    const seite = (pfad: string) => readFileSync(resolve(dist, pfad.replace(/^\//, ''), 'index.html'), 'utf8');
    const html = seite(hintergrundTexte(sprache).pfad);
    expect(html).toContain('id="uh-aphasia-card"');
    expect(html).toContain('https://pubmed.ncbi.nlm.nih.gov/21112422/');
    expect(html).toContain('https://pubmed.ncbi.nlm.nih.gov/27117383/');
    expect(html).toContain('https://aphasia.org/aphasia-id-card-and-other-identification/');
    expect(html).toContain('https://aphasia.org.au/get-a-free-printable-aphasia-id-card/');
    expect(html).toContain('https://www.aphasia.ca/');
    expect(html).toContain('https://www.asha.org/practice-portal/clinical-topics/aphasia/');
  });

  it('trennt Tablet-App und Desktop-Landingpage konsistent über 80rem + hover + pointer + not (any-pointer: coarse)', () => {
    expect(DESKTOP).toContain('(min-width: 80rem)');
    expect(DESKTOP).toContain('(hover: hover)');
    expect(DESKTOP).toContain('(pointer: fine)');
    expect(DESKTOP).toContain('(not (any-pointer: coarse))');
    const erwarteteQuery = '@media screen and (min-width: 80rem) and (min-height: 40rem) and (hover: hover) and (pointer: fine) and (not (any-pointer: coarse)) and (not (display-mode: standalone))';
    for (const datei of [
      'src/components/SprechhilfeRahmen.astro',
      'src/components/sprechhilfe/DesktopSpalte.astro',
      'src/components/sprechhilfe/SprechhilfeKopf.astro',
      'src/components/sprechhilfe/Installieren.astro',
    ]) {
      const quelle = lies(datei);
      expect(quelle, datei).toContain(erwarteteQuery);
      expect(quelle, datei).not.toMatch(/@media screen and \(min-width: 64rem\) and \(min-height: 40rem\) and \(pointer: fine\)/);
      expect(quelle, datei).not.toMatch(/@media screen and \(min-width: 64rem\) and \(min-height: 40rem\) and \(hover: hover\)/);
    }
    const startseiteTs = lies('src/lib/client/sprechhilfe-blatt.ts');
    expect(startseiteTs).toContain("from '../sprechhilfe-desktop'");
    expect(startseiteTs).not.toContain('const DESKTOP =');
    const rahmen = lies('src/components/SprechhilfeRahmen.astro');
    expect(rahmen).toContain('--sh-tablet-max:');
    expect(rahmen).toContain('--sh-tablet-lese:');
  });
});

describe('Stimmen nach Region des Geräts', () => {
  it('zieht die Region des Geräts der festen Reihenfolge vor', async () => {
    const { lokaleStimmen: lokal, setzeGeraeteSprachen } = await import('../sprechhilfe-stimme');
    const stimmen = [
      { lang: 'en-GB', localService: true, name: 'Daniel', voiceURI: 'daniel' },
      { lang: 'en-US', localService: true, name: 'Samantha', voiceURI: 'samantha' },
    ];
    expect(lokal(stimmen, 'en')[0].voiceURI).toBe('samantha');
    setzeGeraeteSprachen(['en-GB', 'en']);
    expect(lokal(stimmen, 'en')[0].voiceURI).toBe('daniel');
    setzeGeraeteSprachen([]);
  });
});

describe('Sprechhilfe: brasilianisches Portugiesisch', () => {
  it('enthält keine europäischen Formen', () => {
    const ohnePrompts = JSON.stringify(sprechhilfe('pt'), (k, v) => (k.startsWith('prompt') ? undefined : v));
    expect(ohnePrompts).not.toMatch(/ecrã|telemóvel|[Dd]efinições|[Gg]uard(ar|ada|e)\b|ligações|moradas/);
  });
});

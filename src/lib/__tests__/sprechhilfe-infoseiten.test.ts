// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sprechhilfe, SPRACHEN } from '../sprechhilfe';
import { rechtlichePfade } from '../rechtliches';
import { versionsText } from '../version';
import { hintergrundTexte, ueberAppTexte, ueberWeltTexte, STUDIEN, PRAXIS, quelleNachId } from '../sprechhilfe-ueber';

/** Informationsseiten in der App (Auftrag 15.12.2026): Über Tap for Words ist kurz, die Fachinformationen liegen unter „Für Fachkräfte“. */
const seite = (pfad: string) => readFileSync(resolve(process.cwd(), `dist${pfad}index.html`), 'utf8');
const hauptteil = (pfad: string) => new DOMParser().parseFromString(seite(pfad), 'text/html').querySelector('.sh-inhalt')!;
const wegeVon = (pfad: string) => [...hauptteil(pfad).querySelectorAll('.sh-wege a')].map((a) => a.getAttribute('href'));

describe('Sprechhilfe: Informationsseiten in der App', () => {
  it.each(SPRACHEN)('zeigt unter „Über“ nur zwei Absätze, zwei Gruppen und die Version (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const u = ueberAppTexte(sprache);
    const recht = rechtlichePfade(sprache);
    const info = hauptteil(f.pfade.info);
    expect([...info.querySelectorAll('p.sh-info-text')].map((p) => p.textContent)).toEqual([u.absatz1, u.absatz2]);
    expect(info.textContent).toContain(versionsText(sprache));
    expect(info.querySelectorAll('details, h2, h3, img')).toHaveLength(0);
    expect(info.querySelectorAll('.sh-wege')).toHaveLength(2);
    expect(wegeVon(f.pfade.info)).toEqual([f.pfade.rueckmeldung, f.pfade.geschichte, f.pfade.fachkraefte, f.pfade.wortFinden, recht.datenschutz, recht.impressum, f.pfade.install]);
    // Installieren ist der einzige Eintrag, der in der installierten App verschwindet.
    expect([...info.querySelectorAll('[data-sh-nur-browser] a')].map((a) => a.getAttribute('href'))).toEqual([f.pfade.install]);
    expect([...info.querySelectorAll('.sh-wege a')].map((a) => a.textContent!.trim()).slice(0, 1)).toEqual([u.nav.rueckmeldung]);
  });

  it.each(SPRACHEN)('zeigt unter „Für Fachkräfte“ genau sechs Zeilen ohne weiteren Text (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const n = ueberAppTexte(sprache).nav;
    const fach = hauptteil(f.pfade.fachkraefte);
    expect(wegeVon(f.pfade.fachkraefte)).toEqual([f.pfade.grundlagen, f.pfade.forschung, f.pfade.einsatz, f.pfade.technik, f.pfade.entstehung, f.pfade.kontakt]);
    expect([...fach.querySelectorAll('.sh-wege a')].map((a) => a.textContent!.trim())).toEqual([n.grundlagen, n.prinzipien, n.einsatz, n.technik, n.entstehung, n.austausch]);
    expect(fach.querySelectorAll('p:not(.einschub), h2, details, button')).toHaveLength(0);
    expect(new Set(Object.values(n)).size).toBe(Object.values(n).length);
  });

  it.each(SPRACHEN)('führt „Wissenschaftliche Grundlagen“ in fester Reihenfolge mit allen Quellen (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const h = hintergrundTexte(sprache);
    const grundlagen = hauptteil(f.pfade.grundlagen);
    const text = grundlagen.textContent!;
    const reihenfolge = [h.einleitungKurz, h.evaluierungHinweis, h.quellenStudien, h.quellenPraxis];
    expect(reihenfolge.map((t) => text.indexOf(t)).every((i, k, a) => i >= 0 && (k === 0 || i > a[k - 1]!))).toBe(true);
    expect(grundlagen.querySelector('.sh-fach-fett')!.textContent).toBe(h.evaluierungHinweis);
    expect(grundlagen.querySelectorAll('details')).toHaveLength(0);
    const links = [...grundlagen.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    for (const q of [...STUDIEN, ...PRAXIS]) expect(links, q.zitat).toContain(q.href);
  });

  it.each(SPRACHEN)('zeigt unter „Gestaltungsprinzipien“ alle Prinzipien mit Text und Belegen (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const h = hintergrundTexte(sprache);
    const seite_ = hauptteil(f.pfade.forschung);
    expect(h.prinzipien).toHaveLength(7);
    expect(ueberWeltTexte(sprache).funktionen).toHaveLength(5);
    expect(seite_.querySelectorAll('details, .sh-aufklapp')).toHaveLength(0);
    expect(seite_.querySelectorAll('section')).toHaveLength(h.prinzipien.length);
    for (const p of h.prinzipien) {
      for (const text of [p.bereich, p.titel, ...p.text]) expect(seite_.textContent).toContain(text);
      if (p.id) expect(seite_.querySelector(`section#${p.id}`), p.id).not.toBeNull();
    }
    const links = [...seite_.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    for (const id of h.prinzipien.flatMap((p) => p.belege)) expect(links, id).toContain(quelleNachId(id)!.href);
  });

  it.each(SPRACHEN)('trägt Einsatz, Technik und Entstehung aus den gemeinsamen Inhaltsdaten (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const u = ueberWeltTexte(sprache);
    const n = ueberAppTexte(sprache).nav;
    const recht = rechtlichePfade(sprache);
    const einsatz = [...hauptteil(f.pfade.einsatz).querySelectorAll('p:not(.einschub)')].map((p) => p.textContent).join(' ');
    expect(einsatz).toContain(u.zweckText);
    const technik = hauptteil(f.pfade.technik);
    for (const text of [u.zugangKurz, u.stimmeHinweis]) expect(technik.textContent).toContain(text);
    expect(wegeVon(f.pfade.technik)).toEqual(['https://github.com/marcschraepler/tapforwords', f.pfade.lizenzen, recht.datenschutz]);
    expect(technik.querySelectorAll('.sh-wege a')[2]!.textContent).toContain(n.datenschutzerklaerung);
    const entstehung = hauptteil(f.pfade.entstehung);
    entstehung.querySelectorAll('.sr-only').forEach((e) => e.remove());
    expect(entstehung.textContent).toContain(u.entstehungText);
    expect([...entstehung.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toContain(u.navigatorPfad);
  });

  it.each(SPRACHEN)('legt den fachlichen Austausch hinter „Für Fachkräfte“ und lässt ihn aus der Rückmeldung (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    expect(seite(f.pfade.kontakt)).toContain(`href="${f.pfade.fachkraefte}" class="sh-zurueck"`);
    expect(hauptteil(f.pfade.kontakt).querySelector('form')).not.toBeNull();
    const rueck = hauptteil(f.pfade.rueckmeldung);
    expect(rueck.querySelector('form [name="art"]')).not.toBeNull();
    expect(rueck.querySelectorAll('input[name="art"]')).toHaveLength(3);
    expect(rueck.querySelector('.sh-fach')).toBeNull();
    expect([...rueck.querySelectorAll('a')].map((a) => a.getAttribute('href'))).not.toContain(f.pfade.kontakt);
  });
});

describe('_redirects', () => {
  it('hat alle festen Regeln vor den Platzhalter-Regeln, sonst wertet Cloudflare sie nicht aus', () => {
    const regeln = readFileSync('public/_redirects', 'utf8').split('\n').filter((z) => z && !z.startsWith('#')).map((z) => z.split(/\s+/)[0]);
    const platzhalter = regeln.map((q) => /\*|\/:/.test(q));
    expect(platzhalter.slice(platzhalter.indexOf(true)).every(Boolean)).toBe(true);
  });
});

describe('Gestaltungsprinzipien: nennen nur, was die App anbietet', () => {
  it.each(Object.entries({
    de: 'Jede Kachel lässt sich dort bearbeiten, wo sie groß erscheint.',
    en: 'Each tile can be edited where it is shown large.',
    fr: 'Chaque case se modifie là où elle s’affiche en grand.',
    it: 'Ogni casella si modifica dove appare in grande.',
    sv: 'Varje ruta kan redigeras där den visas stort.',
    es: 'Cada casilla se edita donde aparece en grande.',
    pt: 'Cada bloco pode ser editado onde aparece em tamanho grande.',
    nl: 'Elke tegel is te bewerken waar hij groot verschijnt.',
    pl: 'Każdy kafelek można edytować tam, gdzie wyświetla się w powiększeniu.',
  }))('%s: Bearbeiten in der Großanzeige', (sprache, satz) => {
    const prinzip = hintergrundTexte(sprache as Parameters<typeof hintergrundTexte>[0]).prinzipien.find((p) => p.belege.includes('ireadmore2022'))!;
    expect(prinzip.text[1]).toBe(satz);
  });
});

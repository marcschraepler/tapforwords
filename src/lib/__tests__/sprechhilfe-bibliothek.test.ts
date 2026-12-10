// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { KATEGORIE_IDS, SKALA_IDS, STANDARD_START_IDS, THEMA_IDS } from '../sprechhilfe-bibliothek';
import { migriereStartOrdnung } from '../sprechhilfe-ordnung';
import { leseSicherung, SICHERUNG_ART } from '../sprechhilfe-sicherung';
import { SPRACHEN, sprechhilfe } from '../sprechhilfe';
import { kachelRaster } from '../client/sprechhilfe-kacheln';
import { startseite } from '../client/sprechhilfe-startseite';
import { STORAGE_KEYS } from '../constants';

const dist = resolve(process.cwd(), 'dist');

describe('Zentrale Aussagenbibliothek & Datenmodell', () => {
  it.each(SPRACHEN)('stellt 107 eindeutige Aussagen (inkl. Thema, Intensität & Satzvorlagen) und alle 10 Kategorien bereit (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    expect(f.bibliothek.aussagen).toHaveLength(107);
    expect(f.bibliothek.kategorien.map((k) => k.id)).toEqual([...KATEGORIE_IDS]);
    const ids = f.bibliothek.aussagen.map((a) => a.id);
    expect(new Set(ids).size).toBe(107);
    for (const stdId of STANDARD_START_IDS) {
      expect(f.bibliothek.nachId.get(stdId)?.standardAufStart).toBe(true);
    }
    for (const themaId of THEMA_IDS) {
      const eintrag = f.bibliothek.nachId.get(themaId);
      expect(eintrag?.bereich).toBe('es-geht-um');
      expect(eintrag?.symbol).toMatch(/^bild:/);
    }
    for (const skalaId of SKALA_IDS) {
      const eintrag = f.bibliothek.nachId.get(skalaId);
      expect(eintrag?.bereich).toBe('skala');
      expect(eintrag?.stufe).toBeTypeOf('number');
    }
    // Jede Vorlage hat ein kurzes Stichwort (<= 16 Zeichen) und einen vollständigen Satz
    for (const a of f.bibliothek.aussagen.filter((x) => x.bereich === 'satzanfang')) {
      expect(a.wort.length, `${sprache} ${a.id}: ${a.wort}`).toBeLessThanOrEqual(16);
      expect(a.text.length, `${sprache} ${a.id}`).toBeGreaterThan(5);
    }
    // Kollisionsauflösung prüfen: unterschiedliche Aussagen haben unterschiedliche IDs
    expect(f.bibliothek.nachId.get('danke-familie')?.text).not.toBe(f.bibliothek.nachId.get('danke-geduld')?.text);
    expect(f.bibliothek.nachId.get('rezept-neu')?.text).not.toBe(f.bibliothek.nachId.get('rezept-haben')?.text);
    expect(f.bibliothek.nachId.get('langsamer')?.text).not.toBe(f.bibliothek.nachId.get('arzt-langsamer')?.text);
    expect(f.bibliothek.nachId.get('toilette')?.text).not.toBe(f.bibliothek.nachId.get('wo-toilette')?.text);
    // Dedup: danke-geduld trägt beide Kategorien einkaufen & unterwegs
    expect(f.bibliothek.nachId.get('danke-geduld')?.kategorien).toEqual(expect.arrayContaining(['einkaufen', 'unterwegs']));
  });
});

describe('Migration & ältere Sicherungen', () => {
  it('migriert v2-Startkonfigurationen idempotent und bewahrt sichtbare v2-Aussagen (langsamer, aufschreiben, nicht-das)', () => {
    const altV2 = {
      start: {
        r: ['hilfe', 'toilette', 'durst', 'schmerzen', 'verstehe', 'noch-einmal', 'zeit', 'langsamer', 'aufschreiben', 'nicht-das', 'thema', 'wie-sehr', 's:eigen'],
        aus: ['nicht-das'],
      },
    };
    const res = migriereStartOrdnung(altV2, { thema: { w: 'Thema' } });
    expect(res.geaendert).toBe(true);
    expect(res.kachelnGeaendert).toBe(true);
    expect(res.ordnung.start.r).not.toContain('thema');
    expect(res.ordnung.start.r).not.toContain('wie-sehr');
    expect(res.ordnung.start.r).toContain('s:eigen');
    expect(res.ordnung.start.ein).toEqual(['langsamer', 'aufschreiben']);
    // Idempotenz
    expect(migriereStartOrdnung(res.ordnung).geaendert).toBe(false);
  });

  it('migriert ältere Sicherungsdateien (version: 1) mit Ordnern und kollidierenden Situations-IDs', () => {
    const altBackup = JSON.stringify({
      art: SICHERUNG_ART,
      version: 1,
      erstellt: '2026-12-08T10:00:00.000Z',
      saetze: ['Mein eigener Satz.'],
      fotos: [],
      ordnung: {
        start: { r: ['hilfe', 'zuhause', 'gespraech', 's:eigen'], aus: ['schmerzen'] },
        einkauf: { r: ['rezept', 'danke'], aus: [] },
        unterwegs: { r: ['toilette', 'zuhause', 'danke'], aus: [] },
      },
      kacheln: { gespraech: { w: 'Talk' }, hilfe: { w: 'Hilfe!' } },
    });
    const geladen = leseSicherung(altBackup)!;
    expect(geladen.saetze).toEqual(['Mein eigener Satz.']);
    expect(geladen.ordnung.start.r).toEqual(['hilfe', 's:eigen']);
    expect(geladen.ordnung.start.aus).toEqual(['schmerzen']);
    expect(geladen.ordnung.einkauf.r).toEqual(['rezept-haben', 'danke-geduld']);
    expect(geladen.ordnung.unterwegs.r).toEqual(['wo-toilette', 'nach-hause', 'danke-geduld']);
    expect(geladen.kacheln).toEqual({ hilfe: { w: 'Hilfe!' } });
  });
});

describe.skipIf(!existsSync(resolve(dist, 'index.html')))('Neue Startseite, Personalisierung & Mehr sagen im Build', () => {
  let abbruch: AbortController;

  afterEach(() => {
    abbruch?.abort();
    localStorage.clear();
    document.body.innerHTML = '';
  });

  it.each(SPRACHEN)('zeigt auf Start exakt 12 direkte Standardaussagen ohne Ordner oder Werkzeuge (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const dok = new DOMParser().parseFromString(readFileSync(resolve(dist, `.${f.basis}index.html`), 'utf8'), 'text/html');
    const items = [...dok.querySelectorAll<HTMLElement>('[data-sh-start] [data-sh-ordnung="start"] > li')];
    const sichtbar = items.filter((li) => !li.hasAttribute('data-sh-standard-aus'));
    expect(sichtbar.map((li) => li.dataset.shId)).toEqual([...STANDARD_START_IDS]);
    for (const li of items) {
      expect(li.querySelector('a.sh-ordner')).toBeNull();
      expect(li.querySelector('button.sh-kachel[data-satz]')).not.toBeNull();
    }
    expect(dok.querySelector('.sh-ausweis-banner')).not.toBeNull();
    expect(dok.querySelectorAll('.sh-jn-knopf')).toHaveLength(3);
  });

  it('filtert in „Weitere Aussagen auswählen“ nach Suche und Kategorie und schützt vor Duplikaten', () => {
    const dok = new DOMParser().parseFromString(readFileSync(resolve(dist, 'de/index.html'), 'utf8'), 'text/html');
    const root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    abbruch = new AbortController();
    startseite(root, abbruch.signal, () => {});
    history.replaceState(null, '', '#aussagen-hinzufuegen');
    window.dispatchEvent(new Event('hashchange'));
    const dialog = root.querySelector<HTMLElement>('[data-sh-weitere-seite]')!;
    // Suche nach „Taxi“
    const suche = dialog.querySelector<HTMLInputElement>('[data-sh-weitere-suche]')!;
    suche.value = 'Taxi';
    suche.dispatchEvent(new Event('input', { bubbles: true }));
    const zeilen = [...dialog.querySelectorAll<HTMLElement>('.sh-weitere-zeile')];
    expect(zeilen).toHaveLength(1);
    expect(zeilen[0].dataset.id).toBe('taxi');

    zeilen[0].querySelector('button')!.click();
    // Kategorie „Unterwegs“ zeigt „Taxi“ als bereits in der Sammlung
    suche.value = '';
    suche.dispatchEvent(new Event('input', { bubbles: true }));
    const kat = dialog.querySelector<HTMLSelectElement>('[data-sh-weitere-kategorie]')!;
    kat.value = 'unterwegs';
    kat.dispatchEvent(new Event('change', { bubbles: true }));
    const schonDa = [...dialog.querySelectorAll<HTMLElement>('[data-sh-hinzufuegen][aria-disabled=true]')].map((el) => el.closest('li')?.getAttribute('data-id'));
    expect(schonDa).toContain('taxi');
    history.replaceState(null, '', '/');
  });

  it('blendet die Blätternavigation aus, wenn höchstens 6 Kacheln sichtbar sind', () => {
    localStorage.setItem(
      STORAGE_KEYS.SPRECHHILFE_ORDNUNG,
      JSON.stringify({
        start: {
          r: [...STANDARD_START_IDS],
          aus: STANDARD_START_IDS.slice(6),
        },
      }),
    );
    const dok = new DOMParser().parseFromString(readFileSync(resolve(dist, 'de/index.html'), 'utf8'), 'text/html');
    const root = document.importNode(dok.querySelector<HTMLElement>('[data-sprechhilfe]')!, true);
    document.body.append(root);
    abbruch = new AbortController();
    startseite(root, abbruch.signal, () => {});
    kachelRaster(root, abbruch.signal);
    const leiste = root.querySelector<HTMLElement>('[data-sh-blaettern]')!;
    expect(leiste.hidden).toBe(true);
  });
});

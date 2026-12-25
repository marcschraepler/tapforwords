// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { CATEGORY_IDS, SCALE_IDS, DEFAULT_START_IDS, TOPIC_IDS } from '../library';
import { migrateStartOrder } from '../order';
import { readBackup, BACKUP_KIND } from '../backup';
import { LANGUAGES, appContent } from '../app';
import { tileGrid } from '../client/tiles';
import { homePage } from '../client/home';
import { STORAGE_KEYS } from '../constants';

const dist = resolve(process.cwd(), 'dist');

describe('Central statement library & data model', () => {
  it.each(LANGUAGES)('provides 111 unique statements (incl. topic, intensity & sentence templates) and all 10 categories (%s)', (language) => {
    const f = appContent(language);
    expect(f.library.phrases).toHaveLength(111);
    expect(f.library.categories.map((k) => k.id)).toEqual([...CATEGORY_IDS]);
    const ids = f.library.phrases.map((a) => a.id);
    expect(new Set(ids).size).toBe(111);
    for (const stdId of DEFAULT_START_IDS) {
      expect(f.library.byId.get(stdId)?.defaultOnStartPage).toBe(true);
    }
    for (const topicId of TOPIC_IDS) {
      const entry = f.library.byId.get(topicId);
      expect(entry?.area).toBe('es-geht-um');
      expect(entry?.symbol).toMatch(/^bild:/);
    }
    for (const scaleId of SCALE_IDS) {
      const entry = f.library.byId.get(scaleId);
      expect(entry?.area).toBe('skala');
      expect(entry?.level).toBeTypeOf('number');
    }
    // Every template has a short keyword (<= 16 characters) and a full sentence
    for (const a of f.library.phrases.filter((x) => x.area === 'satzanfang')) {
      expect(a.wort.length, `${language} ${a.id}: ${a.wort}`).toBeLessThanOrEqual(16);
      // Chinese needs fewer characters for a whole sentence.
      expect(a.text.length, `${language} ${a.id}`).toBeGreaterThan(language === 'zh' ? 3 : 5);
    }
    // Check collision resolution: different statements have different IDs
    expect(f.library.byId.get('danke-familie')?.text).not.toBe(f.library.byId.get('danke-geduld')?.text);
    expect(f.library.byId.get('rezept-neu')?.text).not.toBe(f.library.byId.get('rezept-haben')?.text);
    expect(f.library.byId.get('langsamer')?.text).not.toBe(f.library.byId.get('arzt-langsamer')?.text);
    expect(f.library.byId.get('toilette')?.text).not.toBe(f.library.byId.get('wo-toilette')?.text);
    // Dedup: danke-geduld carries both categories einkaufen & unterwegs
    expect(f.library.byId.get('danke-geduld')?.categories).toEqual(expect.arrayContaining(['einkaufen', 'unterwegs']));
  });
});

describe('Migration & older backups', () => {
  it('migrates v2 start configurations idempotently and keeps visible v2 statements (langsamer, aufschreiben, nicht-das)', () => {
    const altV2 = {
      start: {
        r: ['hilfe', 'toilette', 'durst', 'schmerzen', 'verstehe', 'noch-einmal', 'zeit', 'langsamer', 'aufschreiben', 'nicht-das', 'thema', 'wie-sehr', 's:eigen'],
        aus: ['nicht-das'],
      },
    };
    const res = migrateStartOrder(altV2, { thema: { w: 'Thema' } });
    expect(res.changed).toBe(true);
    expect(res.tilesChanged).toBe(true);
    expect(res.ordnung.start.r).not.toContain('thema');
    expect(res.ordnung.start.r).not.toContain('wie-sehr');
    expect(res.ordnung.start.r).toContain('s:eigen');
    expect(res.ordnung.start.ein).toEqual(['langsamer', 'aufschreiben']);
    // Idempotency
    expect(migrateStartOrder(res.ordnung).changed).toBe(false);
  });

  it('migrates older backup files (version: 1) with folders and colliding situation IDs', () => {
    const altBackup = JSON.stringify({
      art: BACKUP_KIND,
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
    const loaded = readBackup(altBackup)!;
    expect(loaded.saetze).toEqual(['Mein eigener Satz.']);
    expect(loaded.ordnung.start.r).toEqual(['hilfe', 's:eigen']);
    expect(loaded.ordnung.start.aus).toEqual(['schmerzen']);
    expect(loaded.ordnung.einkauf.r).toEqual(['rezept-haben', 'danke-geduld']);
    expect(loaded.ordnung.unterwegs.r).toEqual(['wo-toilette', 'nach-hause', 'danke-geduld']);
    expect(loaded.kacheln).toEqual({ hilfe: { w: 'Hilfe!' } });
  });
});

describe.skipIf(!existsSync(resolve(dist, 'index.html')))('New start page, personalisation & say more in the build', () => {
  let abort: AbortController;

  afterEach(() => {
    abort?.abort();
    localStorage.clear();
    document.body.innerHTML = '';
  });

  it.each(LANGUAGES)('shows the 18 direct default statements on the board without folders or tools (%s)', (language) => {
    const f = appContent(language);
    const dok = new DOMParser().parseFromString(readFileSync(resolve(dist, `.${f.basis}index.html`), 'utf8'), 'text/html');
    const items = [...dok.querySelectorAll<HTMLElement>('[data-app-start] [data-app-order="tafel"] > li')];
    const visible = items.filter((li) => !li.hasAttribute('data-app-default-off'));
    expect(visible.map((li) => li.dataset.appId)).toEqual([...DEFAULT_START_IDS]);
    for (const li of items) {
      expect(li.querySelector('a.app-folder')).toBeNull();
      expect(li.querySelector('button.app-tile[data-sentence]')).not.toBeNull();
    }
    expect(dok.querySelector('.app-idcard-banner')).not.toBeNull();
    expect(dok.querySelectorAll('.app-yn-button')).toHaveLength(3);
  });

  it('no longer contains a regular template library in management', () => {
    const dok = new DOMParser().parseFromString(readFileSync(resolve(dist, 'de/index.html'), 'utf8'), 'text/html');
    const root = document.importNode(dok.querySelector<HTMLElement>('[data-app-root]')!, true);
    document.body.append(root);
    abort = new AbortController();
    homePage(root, abort.signal, () => {});
    expect(root.querySelector('[data-app-more-page]')).toBeNull();
    expect(root.querySelector('[data-app-more-search]')).toBeNull();
    expect(root.querySelector('[data-app-more-category]')).toBeNull();
  });

  it('hides the paging buttons when at most 6 tiles are visible; “Anpassen” stays', () => {
    localStorage.setItem(
      STORAGE_KEYS.ORDER,
      JSON.stringify({
        tafel: {
          r: [...DEFAULT_START_IDS],
          aus: DEFAULT_START_IDS.slice(6),
        },
      }),
    );
    const dok = new DOMParser().parseFromString(readFileSync(resolve(dist, 'de/index.html'), 'utf8'), 'text/html');
    const root = document.importNode(dok.querySelector<HTMLElement>('[data-app-root]')!, true);
    document.body.append(root);
    abort = new AbortController();
    homePage(root, abort.signal, () => {});
    tileGrid(root, abort.signal);
    const bar = root.querySelector<HTMLElement>('[data-app-paging]')!;
    expect(bar.hasAttribute('data-one')).toBe(true);
    expect([...bar.querySelectorAll<HTMLButtonElement>('[data-app-page]')].every((k) => k.disabled)).toBe(true);
    expect(bar.hidden).toBe(true);
  });
});

// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { ausgeblendeteWeg } from '../client/sprechhilfe-bestand';
import { STORAGE_KEYS } from '../constants';
import { STANDARD_START_IDS } from '../sprechhilfe-bibliothek';

const baue = () => {
  document.body.innerHTML = `<ul><li hidden data-sh-ausgeblendete-weg='${JSON.stringify(STANDARD_START_IDS)}'><a><span class="sh-weg-wert"></span></a></li></ul>`;
  ausgeblendeteWeg(document.body);
  return document.querySelector('li')!;
};

describe('Einstellungen: „Ausgeblendete Kacheln“', () => {
  beforeEach(() => localStorage.clear());

  it('bleibt ohne ausgeblendete Kacheln verborgen', () => {
    expect(baue().hidden).toBe(true);
  });

  it('erscheint mit der Zahl und zählt nur mitgelieferte Kacheln', () => {
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify({ tafel: { r: [...STANDARD_START_IDS], aus: ['durst', 'hunger', 'gibt-es-nicht-mehr'] } }));
    const weg = baue();
    expect(weg.hidden).toBe(false);
    expect(weg.querySelector('.sh-weg-wert')!.textContent).toBe('2');
  });
});

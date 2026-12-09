import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // 'node', nicht 'jsdom'. Keine der 34 Testdateien nutzt DOM-APIs,
    // aber 20+ importieren node:fs / node:path. Unter 'jsdom' werden diese
    // Builtins "for browser compatibility" externalisiert, der Import bricht
    // ab und die Datei wird uebersprungen: 21 Dateien liefen dadurch nie,
    // waehrend die Suite 132 gruene Tests meldete. Korrigiert 04.09.2026.
    // Falls spaeter ein Test doch DOM braucht: Docblock in der Datei setzen
    // (// @vitest-environment jsdom), nicht global umstellen.
    environment: 'node',
    // Auf dem ausgelasteten Runner reißen datenlastige Tests die 5 s und stoppen den Deploy.
    testTimeout: 30_000,
    exclude: ['**/node_modules/**', '**/dist/**', '**/.claude/**'],
  },
});

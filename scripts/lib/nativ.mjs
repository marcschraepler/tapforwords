/** Nachbearbeitung des Web-Builds für die native App; rein, damit testbar. */

// Im nativen Fenster trifft `display-mode: standalone` nicht zu; die Layouts der installierten App sollen trotzdem gelten.
export const alsInstalliert = (css) => css.replace(/\(\s*display-mode\s*:\s*standalone\s*\)/g, '(min-width:0px)');

export function fuerApp(html) {
  return (
    html
      .replace('<head>', '<head><script src="/bruecke.js"></script>')
      // Keine Stimmen zum Nachladen im Paket (Größe, eSpeak NG unter GPL): der Knopf erscheint ohne Größenangabe nicht.
      .replace(/(<script type="application\/json" id="sh-audio">[^<]*?"laden":)\{[^}]*\}/, '$1{}')
      .replace(/<link rel="(?:preconnect|dns-prefetch)" href="https:\/\/stats\.msvg\.eu"\s*\/?>/g, '')
      .replace(/<link rel="manifest" href="[^"]*"\s*\/?>/g, '')
      .replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (_, a, css, z) => a + alsInstalliert(css) + z)
  );
}

export function versionsNummer(version) {
  const [haupt, neben, fehler] = version.split('-')[0].split('.').map(Number);
  return haupt * 10000 + neben * 100 + fehler;
}

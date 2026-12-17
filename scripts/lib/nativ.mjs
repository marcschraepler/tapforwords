/** Nachbearbeitung des Web-Builds für die native App; rein, damit testbar. */

// Im nativen Fenster trifft `display-mode: standalone` nicht zu; die Layouts der installierten App sollen trotzdem gelten.
export const alsInstalliert = (css) => css.replace(/\(\s*display-mode\s*:\s*standalone\s*\)/g, '(min-width:0px)');

// In der App fehlen die Kopfzeilen der Website. Diese Regel verhindert, dass etwas das Gerät verlässt.
const EIGEN = "'self' capacitor://localhost https://localhost";
export const RICHTLINIE = `<meta http-equiv="Content-Security-Policy" content="default-src ${EIGEN}; script-src ${EIGEN} 'unsafe-inline'; style-src ${EIGEN} 'unsafe-inline'; img-src ${EIGEN} data: blob:; media-src ${EIGEN} data: blob:; connect-src ${EIGEN} data: blob:; object-src 'none'; base-uri 'self'; form-action 'none'">`;

export function fuerApp(html) {
  return (
    html
      .replace('<head>', `<head>${RICHTLINIE}<script src="/bruecke.js"></script>`)
      // Keine Stimmen zum Nachladen im Paket (Größe, eSpeak NG unter GPL): der Knopf erscheint ohne Größenangabe nicht.
      .replace(/(<script type="application\/json" id="sh-audio">[^<]*?"laden":)\{[^}]*\}/, '$1{}')
      .replace(/<link rel="(?:preconnect|dns-prefetch)" href="https:\/\/stats\.msvg\.eu"\s*\/?>/g, '')
      .replace(/<link rel="manifest" href="[^"]*"\s*\/?>/g, '')
      .replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (_, a, css, z) => a + alsInstalliert(css) + z)
  );
}

/** Die letzten zwei Stellen zählen weitere Uploads derselben Version (`TFW_BUILD`). Gleiche Formel in android/app/build.gradle. */
export function versionsNummer(version, build = '0') {
  if (!/^\d{1,2}$/.test(build)) throw new Error(`TFW_BUILD muss zwischen 0 und 99 liegen, nicht „${build}“.`);
  const [haupt, neben, fehler] = version.split('-')[0].split('.').map(Number);
  return haupt * 1000000 + neben * 10000 + fehler * 100 + Number(build);
}

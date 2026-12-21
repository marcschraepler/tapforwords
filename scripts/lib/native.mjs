/** Post-processing of the web build for the native app; pure, therefore testable. */

// `display-mode: standalone` does not match in the native window; the layouts of the installed app should still apply.
export const asInstalled = (css) => css.replace(/\(\s*display-mode\s*:\s*standalone\s*\)/g, '(min-width:0px)');

// The website's headers are missing in the app. This rule prevents anything from leaving the device.
const OWN = "'self' capacitor://localhost https://localhost";
export const POLICY = `<meta http-equiv="Content-Security-Policy" content="default-src ${OWN}; script-src ${OWN} 'unsafe-inline'; style-src ${OWN} 'unsafe-inline'; img-src ${OWN} data: blob:; media-src ${OWN} data: blob:; connect-src ${OWN} data: blob:; object-src 'none'; base-uri 'self'; form-action 'none'">`;

export function forApp(html) {
  return (
    html
      .replace('<head>', `<head>${POLICY}<script src="/bridge.js"></script>`)
      // No voices to download in the package (size, eSpeak NG under GPL): the button does not appear without a size.
      .replace(/(<script type="application\/json" id="app-audio">[^<]*?"laden":)\{[^}]*\}/, '$1{}')
      .replace(/<link rel="(?:preconnect|dns-prefetch)" href="https:\/\/stats\.msvg\.eu"\s*\/?>/g, '')
      .replace(/<link rel="manifest" href="[^"]*"\s*\/?>/g, '')
      .replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (_, a, css, z) => a + asInstalled(css) + z)
  );
}

/** The last two digits count further uploads of the same version (`TFW_BUILD`). Same formula in android/app/build.gradle. */
export function versionsNumber(version, build = '0') {
  if (!/^\d{1,2}$/.test(build)) throw new Error(`TFW_BUILD must be between 0 and 99, not “${build}”.`);
  const [main, beside, error] = version.split('-')[0].split('.').map(Number);
  return main * 1000000 + beside * 10000 + error * 100 + Number(build);
}

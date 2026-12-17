import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import icon from 'astro-icon';
import { execSync } from 'node:child_process';
import { ICON_INCLUDE } from './icon.config.mjs';

// Die Versionsnummer ändert sich nicht mit jedem Deployment; der Commit schon, ein unsauberer Stand bekommt zusätzlich die Bauzeit.
function buildId() {
  const git = (befehl) => execSync(`git ${befehl}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  try {
    const commit = git('rev-parse --short HEAD');
    return git('status --porcelain') ? `${commit}-${Date.now().toString(36)}` : commit;
  } catch {
    return Date.now().toString(36);
  }
}

export default defineConfig({
  output: 'static',
  site: 'https://tapforwords.app',
  trailingSlash: 'always',
  vite: {
    define: { __BUILD_ID__: JSON.stringify(buildId()) },
    plugins: [tailwindcss()],
    // Werbeblocker sperren Dateien mit „umami“ oder „track“ im Namen; die Kacheln importieren dieses Modul und blieben sonst ohne Funktion.
    environments: { client: { build: { rolldownOptions: { output: { chunkFileNames: ({ name }) => (name === 'umami-track' ? '_astro/ereignisse.[hash].js' : '_astro/[name].[hash].js') } } } } },
    // Gleiche Dateinamen wie im Hauptbuild: sonst speichert die Sprechhilfe fürs Offline-Sprechen andere Dateien, als ihr Worker lädt.
    worker: { format: 'es', rollupOptions: { output: { assetFileNames: '_astro/[name].[hash][extname]' } } },
  },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404') && !page.endsWith('/legal-notice/') && !/\/(help|write|my-card|aphasia-card)\//.test(page),
    }),
    icon({ include: ICON_INCLUDE }),
  ],
});

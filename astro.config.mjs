import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import icon from 'astro-icon';
import { execSync } from 'node:child_process';
import { ICON_INCLUDE } from './icon.config.mjs';
import { APP_SCREENS } from './seo.config.mjs';
import { partnerAdmin } from './scripts/lib/partner-admin.mjs';
import { readingModels } from './scripts/lib/reading-models.mjs';

// The version number does not change with every deployment; the commit does, and a dirty state additionally gets the build time.
function buildId() {
  const git = (command) => execSync(`git ${command}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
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
    // Ad blockers block files with “umami” or “track” in their name; the tiles import this module and would otherwise stop working.
    environments: { client: { build: { rolldownOptions: { output: { chunkFileNames: ({ name }) => (name === 'umami-track' ? '_astro/ereignisse.[hash].js' : '_astro/[name].[hash].js') } } } } },
    // Same file names as in the main build: otherwise the Sprechhilfe stores different files for offline speech than its worker loads.
    worker: { format: 'es', rollupOptions: { output: { assetFileNames: '_astro/[name].[hash][extname]' } } },
  },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404') && !page.includes('/intern/') && !page.endsWith('/legal-notice/') && !/\/(?!de\/|fr\/)[a-z]{2}\/privacy\/$/.test(page) && !APP_SCREENS.test(page),
    }),
    icon({ include: ICON_INCLUDE }),
    // In the web build only: “Read” with its recognition models (docs/reading.md), and the internal administration.
    ...(process.env.PUBLIC_TFW_NATIVE !== '1' ? [readingModels(), partnerAdmin()] : []),
  ],
});

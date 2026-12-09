import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import icon from 'astro-icon';
import { ICON_INCLUDE } from './icon.config.mjs';

export default defineConfig({
  output: 'static',
  site: 'https://tapforwords.app',
  trailingSlash: 'always',
  vite: {
    plugins: [tailwindcss()],
    // Gleiche Dateinamen wie im Hauptbuild: sonst speichert die Sprechhilfe fürs Offline-Sprechen andere Dateien, als ihr Worker lädt.
    worker: { format: 'es', rollupOptions: { output: { assetFileNames: '_astro/[name].[hash][extname]' } } },
  },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404') && !page.endsWith('/impressum/') && !page.endsWith('/en/legal-notice/'),
    }),
    icon({ include: ICON_INCLUDE }),
  ],
});

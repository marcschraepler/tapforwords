/**
 * Builds the site with the preview experiment “Read” into `dist-read`, for its browser tests. The build for production
 * (`dist`) and the one for the apps (`dist-native`) never contain it; `docs/reading.md` has the reasons.
 */
import { spawnSync } from 'node:child_process';

const { status } = spawnSync('npx', ['astro', 'build', '--outDir', 'dist-read'], { stdio: 'inherit', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', PUBLIC_TFW_READING_EXPERIMENT: '1' } });
process.exit(status ?? 1);

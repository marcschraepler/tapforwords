import { READING } from '../lib/reading-experiment';
import { APP_VERSION } from '../lib/version';

// A build with a preview experiment names it, so that the upload to production and the app packages can refuse it.
export const GET = () => new Response(JSON.stringify({ build: __BUILD_ID__, version: APP_VERSION, ...(READING ? { experiments: ['reading'] } : {}) }), { headers: { 'Content-Type': 'application/json' } });

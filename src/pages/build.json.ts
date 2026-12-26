import { APP_VERSION } from '../lib/version';

export const GET = () => new Response(JSON.stringify({ build: __BUILD_ID__, version: APP_VERSION }), { headers: { 'Content-Type': 'application/json' } });

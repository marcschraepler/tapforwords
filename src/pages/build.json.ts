export const GET = () => new Response(JSON.stringify({ build: __BUILD_ID__ }), { headers: { 'Content-Type': 'application/json' } });

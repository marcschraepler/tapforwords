/** Logos of the partners this build has; in `public/` they would be in every build. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LOGO_SOURCE, PARTNERS } from '../../../lib/partners';

export const getStaticPaths = () => PARTNERS.map(({ logo }) => ({ params: { logo } }));

export const GET = ({ params }: { params: { logo: string } }) => new Response(readFileSync(join(LOGO_SOURCE, params.logo)), { headers: { 'Content-Type': params.logo.endsWith('.png') ? 'image/png' : 'image/svg+xml' } });

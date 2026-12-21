import { basePaths, manifest } from '../../lib/worker';
import type { Language } from '../../lib/app';

export const getStaticPaths = basePaths;

export const GET = ({ props }: { props: { sprache: Language } }) =>
  new Response(JSON.stringify(manifest(props.sprache), null, 2), { headers: { 'Content-Type': 'application/manifest+json' } });

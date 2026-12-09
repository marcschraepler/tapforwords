import { basisPfade, manifest } from '../../lib/sprechhilfe-worker';
import type { Sprache } from '../../lib/sprechhilfe';

export const getStaticPaths = basisPfade;

export const GET = ({ props }: { props: { sprache: Sprache } }) =>
  new Response(JSON.stringify(manifest(props.sprache), null, 2), { headers: { 'Content-Type': 'application/manifest+json' } });

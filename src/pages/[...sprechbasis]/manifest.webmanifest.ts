import { basisPfade, manifest } from '../../lib/worker';
import type { Sprache } from '../../lib/app';

export const getStaticPaths = basisPfade;

export const GET = ({ props }: { props: { sprache: Sprache } }) =>
  new Response(JSON.stringify(manifest(props.sprache), null, 2), { headers: { 'Content-Type': 'application/manifest+json' } });

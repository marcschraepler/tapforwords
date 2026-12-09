import { basisPfade, workerQuelle } from '../../lib/sprechhilfe-worker';
import type { Sprache } from '../../lib/sprechhilfe';

export const getStaticPaths = basisPfade;

export const GET = ({ props }: { props: { sprache: Sprache } }) =>
  new Response(workerQuelle(props.sprache), { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });

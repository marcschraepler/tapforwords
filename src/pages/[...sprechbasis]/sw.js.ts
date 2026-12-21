import { basisPfade, workerQuelle } from '../../lib/worker';
import type { Sprache } from '../../lib/app';

export const getStaticPaths = basisPfade;

export const GET = ({ props }: { props: { sprache: Sprache } }) =>
  new Response(workerQuelle(props.sprache), { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });

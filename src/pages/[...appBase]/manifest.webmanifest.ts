import { basePaths, manifest } from '../../lib/worker';
import type { Language } from '../../lib/app';

export const getStaticPaths = basePaths;

export const GET = ({ props }: { props: { language: Language } }) =>
  new Response(JSON.stringify(manifest(props.language), null, 2), { headers: { 'Content-Type': 'application/manifest+json' } });

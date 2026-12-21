import { basePaths, workerSource } from '../../lib/worker';
import type { Language } from '../../lib/app';

export const getStaticPaths = basePaths;

export const GET = ({ props }: { props: { language: Language } }) =>
  new Response(workerSource(props.language), { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });

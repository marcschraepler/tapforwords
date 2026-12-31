import { basePaths, workerSource } from '../../lib/worker';
import type { Language } from '../../lib/app';
import { READING } from '../../lib/reading-experiment';

export const getStaticPaths = basePaths;

export const GET = ({ props }: { props: { language: Language } }) =>
  new Response(workerSource(props.language, READING), { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });

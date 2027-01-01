import { basePaths, workerSource } from '../../lib/worker';
import type { Language } from '../../lib/app';
import { logoPath, PARTNERS } from '../../lib/partners';
import { READING } from '../../lib/reading-flag';

export const getStaticPaths = basePaths;

export const GET = ({ props }: { props: { language: Language } }) =>
  new Response(workerSource(props.language, READING, PARTNERS.map(logoPath)), { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });

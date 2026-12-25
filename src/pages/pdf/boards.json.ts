/** List of all printed boards for scripts/generate-board-pdfs.mjs and the deploy check, so that no script needs its own list. */
import { boardSheets } from '../../lib/board-templates';

export const GET = () => new Response(JSON.stringify(boardSheets()), { headers: { 'Content-Type': 'application/json' } });

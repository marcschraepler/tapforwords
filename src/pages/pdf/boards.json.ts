/** List of all printed boards and ready-made cards for scripts/generate-board-pdfs.mjs and the deploy check, so that no script needs its own list. */
import { boardSheets, cardSheets } from '../../lib/board-templates';

export const GET = () => new Response(JSON.stringify([...boardSheets(), ...cardSheets()]), { headers: { 'Content-Type': 'application/json' } });

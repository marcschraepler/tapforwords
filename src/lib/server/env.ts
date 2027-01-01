import type { AccessEnv } from './access';
import type { Database } from './partner-store';

/** Settings of the partner functions on Cloudflare Pages (docs/partners/management.md). Each may be missing: the app then stays neutral and the internal area closed. */
export interface PartnerEnv extends AccessEnv {
  PARTNERS_DB?: Database;
  /** “1” allows invented organisations (`demo-…`). Only in the preview and in tests. */
  TFW_DEMO_PARTNERS?: string;
  ASSETS?: { fetch(request: Request | URL | string): Promise<Response> };
}

export interface PartnerContext {
  request: Request;
  env: PartnerEnv;
  params: Record<string, string | string[] | undefined>;
  next: () => Promise<Response>;
}

export const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers } });

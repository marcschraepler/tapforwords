/**
 * Who may use the internal area. Cloudflare Access signs people in before a request arrives; this checks its signed note again,
 * because the same functions also answer on *.pages.dev and on every preview, where Access may not stand in front.
 * Without both settings nobody gets in.
 */
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';

export interface AccessEnv {
  /** https://<team>.cloudflareaccess.com */
  ACCESS_TEAM_DOMAIN?: string;
  /** “Application Audience (AUD) Tag” of the Access application for /intern. */
  ACCESS_AUD?: string;
}

const keys = new Map<string, JWTVerifyGetKey>();

export async function allowed(request: Request, { ACCESS_TEAM_DOMAIN: team, ACCESS_AUD: audience }: AccessEnv): Promise<boolean> {
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!team || !audience || !token) return false;
  let key = keys.get(team);
  if (!key) keys.set(team, (key = createRemoteJWKSet(new URL('/cdn-cgi/access/certs', team))));
  try {
    await jwtVerify(token, key, { issuer: team, audience, algorithms: ['RS256'], requiredClaims: ['exp'] });
    return true;
  } catch (error) {
    console.error('Access:', (error as Error).message);
    return false;
  }
}

/** Another website can make a signed-in browser send something, but not with this origin and as JSON. */
export function sameOrigin(request: Request): boolean {
  return request.headers.get('Origin') === new URL(request.url).origin && /^application\/json\b/.test(request.headers.get('Content-Type') ?? '');
}

/**
 * The internal area in a spelling such as /%69ntern/. Pages finds functions by the address as it is written but files by the decoded one,
 * so the page (without data) would come past the gate in functions/intern/_middleware.ts.
 */
export function hiddenInternal(path: string): boolean {
  let decoded = path;
  try {
    decoded = decodeURIComponent(path);
  } catch {}
  return decoded !== path && /^\/+intern(\/|$)/i.test(decoded);
}

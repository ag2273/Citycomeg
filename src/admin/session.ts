import type { Context } from 'hono';
import { deleteCookie, getCookie, getSignedCookie, setCookie, setSignedCookie } from 'hono/cookie';
import type { Env } from '../env.ts';

type AdminContext = Context<{ Bindings: Env }>;

const SESSION = 'citycom_admin';
const STATE = 'citycom_state';
const SESSION_DAYS = 14;

export type SignInProblem = 'refused' | 'failed' | 'unavailable';

const isAdmin = (env: Env, email: string): boolean =>
  (env.ADMIN_EMAILS ?? '').split(',').map((entry) => entry.trim().toLowerCase()).filter(Boolean).includes(email.toLowerCase());

const cookieOptions = (c: AdminContext, maxAge: number) =>
  ({ path: '/admin', httpOnly: true, sameSite: 'Lax', secure: new URL(c.req.url).protocol === 'https:', maxAge }) as const;

/** The signed-in Admin's address, or null. The allowlist is checked every time, so removing an address takes effect at once. */
export async function signedInAdmin(c: AdminContext): Promise<string | null> {
  if (!c.env.SESSION_SECRET) return null;
  const value = await getSignedCookie(c, c.env.SESSION_SECRET, SESSION);
  if (!value) return null;
  try {
    const { email, expires } = JSON.parse(value) as { email: string; expires: number };
    return expires > Date.now() && isAdmin(c.env, email) ? email : null;
  } catch {
    return null;
  }
}

async function startSession(c: AdminContext, email: string) {
  const maxAge = SESSION_DAYS * 86400;
  await setSignedCookie(c, SESSION, JSON.stringify({ email, expires: Date.now() + maxAge * 1000 }), c.env.SESSION_SECRET!, cookieOptions(c, maxAge));
  return c.redirect('/admin');
}

export const endSession = (c: AdminContext) => deleteCookie(c, SESSION, { path: '/admin' });

const problem = (c: AdminContext, reason: SignInProblem) => c.redirect(`/admin?problem=${reason}`);

export async function beginSignIn(c: AdminContext) {
  const { SESSION_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, DEV_LOGIN_EMAIL } = c.env;
  const url = new URL(c.req.url);
  if (!SESSION_SECRET) return problem(c, 'unavailable');
  if (DEV_LOGIN_EMAIL && ['localhost', '127.0.0.1'].includes(url.hostname)) {
    return isAdmin(c.env, DEV_LOGIN_EMAIL) ? startSession(c, DEV_LOGIN_EMAIL) : problem(c, 'refused');
  }
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) return problem(c, 'unavailable');
  const state = crypto.randomUUID();
  setCookie(c, STATE, state, cookieOptions(c, 600));
  const google = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  google.search = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: `${url.origin}/admin/callback`,
    response_type: 'code',
    scope: 'openid email',
    prompt: 'select_account',
    state,
  }).toString();
  return c.redirect(google.href);
}

export async function finishSignIn(c: AdminContext) {
  const { SESSION_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = c.env;
  if (!SESSION_SECRET || !GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) return problem(c, 'unavailable');
  const state = getCookie(c, STATE);
  deleteCookie(c, STATE, { path: '/admin' });
  const code = c.req.query('code');
  if (!code || !state || state !== c.req.query('state')) return problem(c, 'failed');

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      code,
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      redirect_uri: `${new URL(c.req.url).origin}/admin/callback`,
      grant_type: 'authorization_code',
    }),
  });
  if (!response.ok) return problem(c, 'failed');
  const claims = readClaims(((await response.json()) as { id_token?: string }).id_token);
  const trusted =
    claims !== null &&
    claims.aud === GOOGLE_CLIENT_ID &&
    ['https://accounts.google.com', 'accounts.google.com'].includes(claims.iss) &&
    claims.exp * 1000 > Date.now() &&
    claims.email_verified === true;
  if (!trusted) return problem(c, 'failed');
  return isAdmin(c.env, claims.email) ? startSession(c, claims.email) : problem(c, 'refused');
}

interface Claims {
  aud: string;
  iss: string;
  exp: number;
  email: string;
  email_verified: boolean;
}

/** The token came straight from Google over HTTPS, so Google's documentation allows reading it without checking its signature. */
function readClaims(token: string | undefined): Claims | null {
  try {
    const payload = token!.split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(payload), (char) => char.charCodeAt(0)))) as Claims;
  } catch {
    return null;
  }
}

import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { verifyMessage, type Hex } from 'viem';
import { EnvSchema } from '@bathom/shared';

const NONCE_TTL_MS = 5 * 60_000;
const MAX_NONCES = 1000; // bounds the used-nonce memory
const SESSION_TTL_S = 8 * 3600;
export const COOKIE = 'bathom_op';

export class Unauthorized extends Error {}

// The nonce carries its own expiry under an HMAC, so any instance (old or new, mid-deploy) can check it.
// shortcut: single use is per process; a captured signature could be replayed on another instance within the TTL
const used = new Map<string, number>();

// Parsed per call so `next build` works without env.
const env = () =>
  EnvSchema.pick({ OPERATOR_CONSOLE_ADDRESS: true, SESSION_SECRET: true }).parse(process.env);

const messageFor = (nonce: string, expiresAt: number) =>
  `Bathom operator sign-in\nDomain: bathom-operator-console\nNonce: ${nonce}\nExpires: ${new Date(expiresAt).toISOString()}`;

const nonceMac = (body: string) => mac(`nonce:${body}`);

export function issueNonce() {
  const expiresAt = Date.now() + NONCE_TTL_MS;
  const body = `${expiresAt}.${randomBytes(16).toString('hex')}`;
  const nonce = `${body}.${nonceMac(body)}`;
  return { nonce, message: messageFor(nonce, expiresAt), expiresAt };
}

/** The nonce's expiry if this server issued it and it is unused and unexpired; null otherwise. */
function redeem(nonce: string): number | null {
  const [exp, rand, tag = ''] = nonce.split('.');
  const want = Buffer.from(nonceMac(`${exp}.${rand}`));
  const got = Buffer.from(tag);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  const expiresAt = Number(exp);
  const now = Date.now();
  if (!(expiresAt >= now) || used.has(nonce)) return null;
  for (const [n, e] of used) if (e < now) used.delete(n);
  // Map keeps insertion order, so the first key is the oldest nonce.
  if (used.size >= MAX_NONCES) used.delete(used.keys().next().value as string);
  used.set(nonce, expiresAt); // single use, whatever the outcome
  return expiresAt;
}

export async function verifyOperator(sig: Hex, nonce: string): Promise<boolean> {
  const expiresAt = redeem(nonce);
  if (expiresAt === null) return false;
  try {
    return await verifyMessage({
      address: env().OPERATOR_CONSOLE_ADDRESS,
      message: messageFor(nonce, expiresAt),
      signature: sig,
    });
  } catch {
    return false; // malformed signature
  }
}

const mac = (payload: string) =>
  createHmac('sha256', env().SESSION_SECRET).update(payload).digest('base64url');

export function sessionCookie(): string {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + SESSION_TTL_S * 1000 })).toString(
    'base64url',
  );
  return `${COOKIE}=${payload}.${mac(payload)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_S}`;
}

/** The operator session cookie's value, or '' when absent. */
export const sessionToken = (req: Request): string =>
  req.headers
    .get('cookie')
    ?.split(/;\s*/)
    .find((c) => c.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1) ?? '';

export function requireOperator(req: Request): void {
  const [payload, sig] = sessionToken(req).split('.');
  if (!payload || !sig) throw new Unauthorized('no session');
  const want = Buffer.from(mac(payload));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got))
    throw new Unauthorized('bad session');
  const { exp } = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { exp?: number };
  if (typeof exp !== 'number' || exp < Date.now()) throw new Unauthorized('session expired');
}

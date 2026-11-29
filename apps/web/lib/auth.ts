import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { verifyMessage, type Hex } from 'viem';
import { EnvSchema } from '@bathom/shared';

const NONCE_TTL_MS = 5 * 60_000;
const MAX_NONCES = 1000; // the nonce route is public; bound its memory
const SESSION_TTL_S = 8 * 3600;
export const COOKIE = 'bathom_op';

export class Unauthorized extends Error {}

// shortcut: single-instance store; move to Supabase if web scales past one instance
const nonces = new Map<string, number>();

// Parsed per call so `next build` works without env.
const env = () =>
  EnvSchema.pick({ OPERATOR_CONSOLE_ADDRESS: true, SESSION_SECRET: true }).parse(process.env);

const messageFor = (nonce: string, expiresAt: number) =>
  `Bathom operator sign-in\nDomain: bathom-operator-console\nNonce: ${nonce}\nExpires: ${new Date(expiresAt).toISOString()}`;

export function issueNonce() {
  const now = Date.now();
  for (const [n, exp] of nonces) if (exp < now) nonces.delete(n);
  // Map keeps insertion order, so the first key is the oldest nonce.
  if (nonces.size >= MAX_NONCES) nonces.delete(nonces.keys().next().value as string);
  const nonce = randomBytes(16).toString('hex');
  const expiresAt = now + NONCE_TTL_MS;
  nonces.set(nonce, expiresAt);
  return { nonce, message: messageFor(nonce, expiresAt), expiresAt };
}

export async function verifyOperator(sig: Hex, nonce: string): Promise<boolean> {
  const expiresAt = nonces.get(nonce);
  nonces.delete(nonce); // single use, whatever the outcome
  if (expiresAt === undefined || expiresAt < Date.now()) return false;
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

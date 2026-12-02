import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { createHmac } from 'node:crypto';
import { GET as nonceRoute } from '../app/api/auth/nonce/route';
import { POST as verifyRoute } from '../app/api/auth/verify/route';
import { Unauthorized, issueNonce, requireOperator } from '../lib/auth';

const operator = privateKeyToAccount(generatePrivateKey());
const secret = 's'.repeat(40);

const verify = (body: unknown) =>
  verifyRoute(
    new Request('http://x/api/auth/verify', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
const login = async (signer = operator) => {
  const { nonce, message } = issueNonce();
  const res = await verify({ nonce, signature: await signer.signMessage({ message }) });
  return { res, nonce };
};
const cookieOf = (res: Response) => (res.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
const req = (cookie: string) => new Request('http://x/', { headers: { cookie } });
const flip = (c: string) => c.slice(0, -1) + (c.endsWith('A') ? 'B' : 'A');

beforeEach(() => {
  vi.stubEnv('OPERATOR_CONSOLE_ADDRESS', operator.address);
  vi.stubEnv('SESSION_SECRET', secret);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('nonce route', () => {
  it('returns a nonce and the message to sign', async () => {
    const { nonce, message } = await nonceRoute().json();
    expect(nonce).toMatch(/^\d+\.[0-9a-f]{32}\.[\w-]{43}$/); // expiry.random.hmac
    expect(message).toContain(`Nonce: ${nonce}`);
  });
});

describe('verify route', () => {
  it('sets a hardened session cookie for the operator', async () => {
    const { res } = await login();
    expect(res.status).toBe(204);
    const c = res.headers.get('set-cookie') ?? '';
    expect(c).toMatch(/HttpOnly/i);
    expect(c).toMatch(/Secure/i);
    expect(c).toMatch(/SameSite=Strict/i);
    expect(c).toMatch(/Max-Age=28800/);
  });

  it('rejects another signer', async () => {
    expect((await login(privateKeyToAccount(generatePrivateKey()))).res.status).toBe(401);
  });

  it('rejects an expired nonce', async () => {
    vi.useFakeTimers();
    const { nonce, message } = issueNonce();
    const signature = await operator.signMessage({ message });
    vi.advanceTimersByTime(5 * 60_000 + 1);
    expect((await verify({ nonce, signature })).status).toBe(401);
  });

  it('accepts a nonce once, even after a failed attempt', async () => {
    const { nonce, message } = issueNonce();
    const signature = await operator.signMessage({ message });
    expect((await verify({ nonce, signature })).status).toBe(204);
    expect((await verify({ nonce, signature })).status).toBe(401);

    const second = issueNonce();
    await verify({ nonce: second.nonce, signature: '0x1234' });
    const good = await operator.signMessage({ message: second.message });
    expect((await verify({ nonce: second.nonce, signature: good })).status).toBe(401);
  });

  it('accepts a nonce issued by another server instance (a deploy in between)', async () => {
    const { nonce, message } = issueNonce();
    const signature = await operator.signMessage({ message });
    vi.resetModules(); // a fresh process: nothing in memory from the one that issued the nonce
    const fresh = await import('../app/api/auth/verify/route');
    const res = await fresh.POST(
      new Request('http://x/api/auth/verify', {
        method: 'POST',
        body: JSON.stringify({ nonce, signature }),
      }),
    );
    expect(res.status).toBe(204);
  });

  it('rejects a nonce the server did not issue, even when signed by the operator', async () => {
    const { nonce } = issueNonce();
    const [exp, rand] = nonce.split('.');
    const later = `${Number(exp) + 3_600_000}.${rand}.${nonce.split('.')[2]}`; // stretched expiry, old mac
    const forged = `${Date.now() + 60_000}.${'ab'.repeat(16)}.${'0'.repeat(43)}`;
    vi.stubEnv('SESSION_SECRET', 't'.repeat(40));
    const foreign = issueNonce().nonce; // issued under another secret
    vi.stubEnv('SESSION_SECRET', secret);
    for (const n of [later, forged, foreign]) {
      const message = `Bathom operator sign-in\nDomain: bathom-operator-console\nNonce: ${n}\nExpires: ${new Date(Number(n.split('.')[0])).toISOString()}`;
      const signature = await operator.signMessage({ message });
      expect((await verify({ nonce: n, signature })).status).toBe(401);
    }
  });

  it('answers malformed input without throwing', async () => {
    expect((await verify('not json')).status).toBe(400);
    expect((await verify({ nonce: 1 })).status).toBe(400);
    expect((await verify({ nonce: 'nope', signature: '0xzz' })).status).toBe(400);
    expect((await verify({ nonce: 'nope', signature: '0x1234' })).status).toBe(401);
  });
});

describe('requireOperator', () => {
  it('accepts the issued cookie', async () => {
    const { res } = await login();
    expect(() => requireOperator(req(cookieOf(res)))).not.toThrow();
  });

  it('rejects missing, tampered, expired and foreign-secret cookies', async () => {
    const c = cookieOf((await login()).res);
    expect(() => requireOperator(new Request('http://x/'))).toThrow(Unauthorized);
    expect(() => requireOperator(req(flip(c)))).toThrow(Unauthorized);

    const forged = (key: string, exp: number) => {
      const p = Buffer.from(JSON.stringify({ exp })).toString('base64url');
      const sig = createHmac('sha256', key).update(p).digest('base64url');
      return `${c.split('=')[0]}=${p}.${sig}`;
    };
    expect(() => requireOperator(req(forged(secret, Date.now() + 60_000)))).not.toThrow();
    expect(() => requireOperator(req(forged(secret, Date.now() - 1)))).toThrow(Unauthorized);
    expect(() => requireOperator(req(forged('o'.repeat(40), Date.now() + 60_000)))).toThrow(
      Unauthorized,
    );
  });
});

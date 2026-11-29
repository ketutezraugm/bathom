import { privateKeyToAccount } from 'viem/accounts';
import { describe, expect, it } from 'vitest';
import { canonicalize, POOL, signTerms, termsHash, verifyTerms, type Terms } from '../src';

const operator = privateKeyToAccount(
  '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d',
);
const other = privateKeyToAccount(
  '0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a',
);
const now = new Date('2026-12-01T00:00:00Z');

const unsigned = {
  version: 1,
  merchant_name: 'Bathom',
  pool: POOL,
  chain_id: 177,
  band_bps: 200,
  l_min_usd_micros: 100_000000,
  price_usd_micros_per_hour: 1_000000,
  reference: 'pool-twap-1800s',
  pay_to: '0x000000000000000000000000000000000000dEaD',
  valid_from: '2026-11-30T00:00:00Z',
  valid_until: '2026-12-07T00:00:00Z',
  meter_version: '1.0.0',
  signer: operator.address,
} as const;

const sign = async (t: Omit<Terms, 'signature'>, account = operator) => ({
  ...t,
  signature: await signTerms(t, account),
});
const allow = { allowSigner: operator.address, now };

describe('verifyTerms', () => {
  it('accepts valid terms and returns the hash', async () => {
    const t = await sign(unsigned);
    expect(await verifyTerms(t, allow)).toEqual({
      ok: true,
      termsHash: termsHash(t),
      terms: t,
    });
  });

  it('canonical form is sorted, compact and excludes the signature', async () => {
    const c = canonicalize(await sign(unsigned));
    expect(c).not.toMatch(/\s|signature/);
    expect(c.startsWith('{"band_bps":200,"chain_id":177,')).toBe(true);
  });

  it('rejects a change to any single field', async () => {
    const t = await sign(unsigned);
    const other2 = '0x000000000000000000000000000000000000bEEF';
    const changed: Record<string, unknown> = {
      band_bps: 201,
      l_min_usd_micros: 1,
      price_usd_micros_per_hour: 2,
      pay_to: other2,
      pool: other2,
      valid_from: '2026-11-29T00:00:00Z',
      valid_until: '2026-12-08T00:00:00Z',
      meter_version: '1.0.1',
      signer: other.address,
      signature: await signTerms({ ...t, valid_until: '2026-12-09T00:00:00Z' }, operator),
    };
    for (const key of Object.keys(t)) {
      const mutated = { ...t, [key]: changed[key] ?? 'x' };
      const r = await verifyTerms(mutated, allow);
      expect(r.ok, key).toBe(false);
    }
    // A changed signed field must be caught as a signature failure, not only by the schema.
    expect(await verifyTerms({ ...t, band_bps: 201 }, allow)).toEqual({
      ok: false,
      reason: 'bad_signature',
    });
  });

  it('rejects a signer that is not allowed', async () => {
    const t = await sign({ ...unsigned, signer: other.address }, other);
    expect(await verifyTerms(t, allow)).toEqual({ ok: false, reason: 'signer_not_allowed' });
  });

  it('rejects an allowed signer field signed by a different key', async () => {
    const t = await sign(unsigned, other);
    expect(await verifyTerms(t, allow)).toEqual({ ok: false, reason: 'bad_signature' });
  });

  it('rejects expired and not-yet-valid terms', async () => {
    const t = await sign(unsigned);
    expect(await verifyTerms(t, { ...allow, now: new Date('2026-12-07T00:00:01Z') })).toEqual({
      ok: false,
      reason: 'expired',
    });
    expect(await verifyTerms(t, { ...allow, now: new Date('2026-11-29T00:00:00Z') })).toEqual({
      ok: false,
      reason: 'not_yet_valid',
    });
  });

  it('rejects a pinned-hash mismatch and accepts a match', async () => {
    const t = await sign(unsigned);
    const pinnedHash = termsHash(await sign({ ...unsigned, band_bps: 300 }));
    expect(await verifyTerms(t, { ...allow, pinnedHash })).toEqual({
      ok: false,
      reason: 'hash_mismatch',
    });
    expect((await verifyTerms(t, { ...allow, pinnedHash: termsHash(t) })).ok).toBe(true);
  });

  it('returns schema failure without throwing', async () => {
    for (const bad of [null, 'x', {}, { ...unsigned, extra: 1, signature: '0x' }]) {
      expect(await verifyTerms(bad, allow)).toEqual({ ok: false, reason: 'schema' });
    }
  });

  it('treats a malformed signature as bad_signature', async () => {
    const t = { ...(await sign(unsigned)), signature: '0x1234' as const };
    expect(await verifyTerms(t, allow)).toEqual({ ok: false, reason: 'bad_signature' });
  });
});

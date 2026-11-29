import { privateKeyToAccount } from 'viem/accounts';
import { describe, expect, it } from 'vitest';
import {
  checkMandate,
  ClientMandateSchema,
  signMandate,
  verifyMandateSig,
  type ClientMandate,
} from '../src/mandate';

const owner = privateKeyToAccount(`0x${'11'.repeat(32)}`);
const payTo = '0x2222222222222222222222222222222222222222';
const termsHash = `0x${'ab'.repeat(32)}` as const;
const now = new Date('2026-12-01T10:00:00Z');

const base: Omit<ClientMandate, 'owner_sig'> = {
  id: 'm1',
  owner: owner.address,
  max_usd_per_hour: 2_000_000n,
  max_usd_per_day: 24_000_000n,
  payee_allowlist: [payTo],
  pinned_terms_hash: termsHash,
  valid_until: '2026-12-05T00:00:00.000Z',
};
const signed = async (over: Partial<ClientMandate> = {}): Promise<ClientMandate> => {
  const m = { ...base, ...over };
  return { ...m, owner_sig: await signMandate(m, owner) };
};
const input = { owedMicros: 1_000_000n, payTo, termsHash, dayTotalMicros: 0n, now } as const;

describe('checkMandate', () => {
  it('passes within caps', async () => {
    expect(checkMandate(await signed(), input)).toEqual({ ok: true });
  });
  it('rejects over the hour cap', async () => {
    expect(checkMandate(await signed(), { ...input, owedMicros: 2_000_001n })).toEqual({
      ok: false,
      rule: 'hour_cap',
    });
  });
  it('rejects when the day total would pass the day cap', async () => {
    const r = checkMandate(await signed(), { ...input, dayTotalMicros: 23_500_000n });
    expect(r).toEqual({ ok: false, rule: 'day_cap' });
  });
  it('rejects a payee off the allowlist', async () => {
    const other = '0x3333333333333333333333333333333333333333';
    expect(checkMandate(await signed(), { ...input, payTo: other })).toEqual({
      ok: false,
      rule: 'payee',
    });
  });
  it('rejects changed terms', async () => {
    const r = checkMandate(await signed(), { ...input, termsHash: `0x${'cd'.repeat(32)}` });
    expect(r).toEqual({ ok: false, rule: 'terms_hash' });
  });
  it('rejects an expired mandate', async () => {
    const r = checkMandate(await signed(), { ...input, now: new Date('2026-12-06T00:00:00Z') });
    expect(r).toEqual({ ok: false, rule: 'expired' });
  });
  it('does not reject zero owed', async () => {
    expect(checkMandate(await signed(), { ...input, owedMicros: 0n })).toEqual({ ok: true });
  });
  it('passes exactly at the hour cap', async () => {
    expect(checkMandate(await signed(), { ...input, owedMicros: 2_000_000n })).toEqual({
      ok: true,
    });
  });
  it('passes exactly at the day cap', async () => {
    const r = checkMandate(await signed(), {
      ...input,
      dayTotalMicros: 22_000_000n,
      owedMicros: 2_000_000n,
    });
    expect(r).toEqual({ ok: true });
  });
});

describe('mandate signature', () => {
  it('verifies an owner signature and rejects a bad one', async () => {
    const m = await signed();
    expect(await verifyMandateSig(m)).toBe(true);
    const stranger = privateKeyToAccount(`0x${'22'.repeat(32)}`);
    const forged = { ...m, owner_sig: await signMandate(m, stranger) };
    expect(await verifyMandateSig(forged)).toBe(false);
    expect(await verifyMandateSig({ ...m, owner_sig: '0x1234' })).toBe(false);
  });
  it('fails when any single field changes', async () => {
    const m = await signed();
    const changes: Partial<ClientMandate>[] = [
      { id: 'm2' },
      { owner: privateKeyToAccount(`0x${'22'.repeat(32)}`).address },
      { max_usd_per_hour: 2_000_001n },
      { max_usd_per_day: 24_000_001n },
      { payee_allowlist: [payTo, '0x3333333333333333333333333333333333333333'] },
      { pinned_terms_hash: `0x${'cd'.repeat(32)}` },
      { valid_until: '2026-12-06T00:00:00.000Z' },
    ];
    expect(changes.length).toBe(Object.keys(base).length);
    for (const c of changes) expect(await verifyMandateSig({ ...m, ...c })).toBe(false);
  });
});

describe('ClientMandateSchema', () => {
  const row = {
    id: 'm1',
    owner: owner.address,
    max_usd_per_hour: '2.00',
    max_usd_per_day: '24.000001',
    payee_allowlist: [payTo],
    pinned_terms_hash: termsHash,
    owner_sig: '0x1234',
    valid_until: '2026-12-05T00:00:00.000Z',
  };
  it('parses numeric strings to micros', () => {
    const m = ClientMandateSchema.parse(row);
    expect([m.max_usd_per_hour, m.max_usd_per_day]).toEqual([2_000_000n, 24_000_001n]);
  });
  it('rejects more than 6 decimals and unknown fields', () => {
    expect(ClientMandateSchema.safeParse({ ...row, max_usd_per_hour: '2.0000001' }).success).toBe(
      false,
    );
    expect(ClientMandateSchema.safeParse({ ...row, extra: 1 }).success).toBe(false);
  });
});

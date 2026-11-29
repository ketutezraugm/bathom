import { privateKeyToAccount } from 'viem/accounts';
import { describe, expect, it } from 'vitest';
import type { HourCtx } from '../src/hourly';
import { checkMandate, signMandate, type ClientMandate } from '../src/mandate';
import { run as mandateStage } from '../src/stages/mandate';

const owner = privateKeyToAccount(`0x${'11'.repeat(32)}`);
const payTo = '0x2222222222222222222222222222222222222222';
const termsHash = `0x${'ab'.repeat(32)}` as const;
const now = new Date('2026-12-01T10:00:00Z');
const HOUR = new Date('2026-12-01T09:00:00Z');

const base: Omit<ClientMandate, 'owner_sig'> = {
  id: '1',
  owner: owner.address,
  max_usd_per_hour: 2_000_000n,
  max_usd_per_day: 10_000_000n,
  payee_allowlist: [payTo],
  pinned_terms_hash: termsHash,
  valid_until: '2026-12-05T00:00:00.000Z',
};
const signed = async (): Promise<ClientMandate> => ({
  ...base,
  owner_sig: await signMandate(base, owner),
});
const input = { owedMicros: 3_200_000n, payTo, termsHash, dayTotalMicros: 0n, now } as const;

describe('checkMandate with an owner approval', () => {
  it('waives the hour cap for an owed amount the owner approved', async () => {
    const m = await signed();
    expect(checkMandate(m, input)).toEqual({ ok: false, rule: 'hour_cap' });
    expect(checkMandate(m, { ...input, approvedMicros: 3_200_000n })).toEqual({ ok: true });
  });

  it('waives the day cap too, but not for a larger owed amount', async () => {
    const m = await signed();
    const i = { ...input, dayTotalMicros: 9_000_000n };
    expect(checkMandate(m, { ...i, approvedMicros: 3_200_000n })).toEqual({ ok: true });
    expect(checkMandate(m, { ...i, owedMicros: 3_200_001n, approvedMicros: 3_200_000n })).toEqual({
      ok: false,
      rule: 'hour_cap',
    });
  });

  it('never waives expiry, terms hash or payee', async () => {
    const m = await signed();
    const ok = { ...input, approvedMicros: 9_000_000n };
    expect(checkMandate(m, { ...ok, now: new Date('2027-01-01T00:00:00Z') })).toEqual({
      ok: false,
      rule: 'expired',
    });
    expect(checkMandate(m, { ...ok, termsHash: `0x${'cd'.repeat(32)}` })).toEqual({
      ok: false,
      rule: 'terms_hash',
    });
    expect(checkMandate(m, { ...ok, payTo: '0x3333333333333333333333333333333333333333' })).toEqual(
      { ok: false, rule: 'payee' },
    );
  });
});

type Prior = { stage: string; status: string; flow_id?: string };

async function stage(approved: bigint, prior?: Prior) {
  const m = await signed();
  const db = {
    readPayment: async () => prior,
    clientMandate: async () => ({ ...m, max_usd_per_hour: '2.00', max_usd_per_day: '10.00' }),
    paidToday: async () => 0n,
    approvedMicros: async () => approved,
  };
  const ctx = {
    hourStart: HOUR,
    termsHash,
    terms: { pay_to: payTo },
    result: { owedUsdMicros: 3_200_000n },
    deps: { db, now: () => now, config: { CLIENT_OWNER_ADDRESS: owner.address } },
  } as unknown as HourCtx;
  return mandateStage(ctx);
}

describe('mandate stage', () => {
  it('pauses an over-cap hour without an approval', async () => {
    expect(await stage(0n)).toMatchObject({ next: 'done', patch: { statusReason: 'hour_cap' } });
  });

  it('pays an over-cap hour once the owner approved its owed amount', async () => {
    expect(await stage(3_200_000n)).toEqual({ next: 'hsp' });
  });

  it('an approved row with no order yet is still judged by the mandate', async () => {
    const reset = { stage: 'ordered', status: 'approved_by_owner' };
    expect(await stage(0n, reset)).toMatchObject({ next: 'done' });
    expect(await stage(3_200_000n, reset)).toEqual({ next: 'hsp' });
  });

  it('a row with an order in flight skips the check', async () => {
    expect(await stage(0n, { stage: 'ordered', status: 'ordered', flow_id: 'f1' })).toEqual({
      next: 'hsp',
    });
  });
});

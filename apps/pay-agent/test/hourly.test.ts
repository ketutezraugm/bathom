import type { BlockSample } from '@bathom/meter';
import { MERCHANT_NAME, signTerms, type Terms } from '@bathom/shared';
import type { Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  replayHour: vi.fn(),
  attestMeterHour: vi.fn(),
  attestPaymentLink: vi.fn(async () => `0x${'ef'.repeat(32)}`),
}));
const BASE = 1_700_000_000;
const HEAD = 100_000_000n;
// block n is stamped BASE + 2n seconds, so an hour is exactly 1800 blocks
vi.mock('@bathom/shared', async (orig) => ({
  ...(await orig<typeof import('@bathom/shared')>()),
  getClient: () => ({
    getBlock: async ({ blockNumber }: { blockNumber?: bigint } = {}) => ({
      number: blockNumber ?? HEAD,
      timestamp: BigInt(BASE) + 2n * (blockNumber ?? HEAD),
    }),
  }),
  replayHour: mocks.replayHour,
  attestMeterHour: mocks.attestMeterHour,
  attestPaymentLink: mocks.attestPaymentLink,
}));

import { parseConfig } from '../src/config';
import { runHour, type HourCtx, type Stage, type StageName } from '../src/hourly';

const HOUR_START = new Date('2026-11-29T10:00:00Z');
const FROM = (HOUR_START.getTime() / 1000 - BASE) / 2;
const operator = privateKeyToAccount(`0x${'11'.repeat(32)}`);
const UID: Hex = `0x${'ab'.repeat(32)}`;

async function signedTerms(over: Partial<Terms> = {}): Promise<Terms> {
  const t = {
    version: 1,
    merchant_name: MERCHANT_NAME,
    pool: operator.address,
    chain_id: 177,
    band_bps: 200,
    l_min_usd_micros: 1,
    price_usd_micros_per_hour: 1_000_000,
    reference: 'pool-twap-1800s',
    pay_to: operator.address,
    valid_from: '2026-11-01T00:00:00Z',
    valid_until: '2026-12-31T00:00:00Z',
    meter_version: '1.0.0',
    signer: operator.address,
    ...over,
  } as const;
  return { ...t, signature: await signTerms(t, operator) } as Terms;
}

const serve = (body: unknown) =>
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify(body)));

function setup(pinned: Hex = `0x${'00'.repeat(32)}`) {
  const reports = new Map<string, Record<string, unknown>>();
  const payments: Record<string, unknown>[] = [];
  const db = {
    meterUid: vi.fn(async (h: string) => (reports.get(h)?.meter_uid as Hex) ?? null),
    upsertHourReport: vi.fn(async (r: { hour_start: string }) => void reports.set(r.hour_start, r)),
    recordPayment: vi.fn(async (r: Record<string, unknown>) => void payments.push(r)),
    readLink: vi.fn(async () => null),
  };
  const config = parseConfig({
    PAYER_PRIVATE_KEY: `0x${'22'.repeat(32)}`,
    OPERATOR_ADDRESS: operator.address,
    VAULT_ADDRESS: operator.address,
    TERMS_URL: 'https://example.test/terms.json',
    PINNED_TERMS_HASH: pinned,
    SUPABASE_URL: 'https://example.test',
    SUPABASE_SERVICE_ROLE_KEY: 'k',
  });
  const ctx: HourCtx = {
    hourStart: HOUR_START,
    deps: {
      db: db as never, // only the methods the stages call
      config,
      wallet: {} as never,
      journalFile: 'unused',
      now: () => new Date('2026-11-29T11:05:00Z'),
    },
  };
  return { reports, payments, db, ctx };
}

// The hash of the terms the test serves, so the pin check passes.
async function goodSetup() {
  const t = await signedTerms();
  serve(t);
  const { termsHash } = await import('@bathom/shared');
  return setup(termsHash(t));
}

let sent = 0;
beforeEach(() => {
  vi.clearAllMocks();
  sent = 0;
  mocks.replayHour.mockImplementation(
    async (from: bigint, to: bigint) =>
      Array.from({ length: Number(to - from) + 1 }, (_, i) => ({
        blockNumber: from + BigInt(i),
        blockHash: `0x${'01'.repeat(32)}`,
        sqrtPriceX96: 1n,
        tick: 0,
        liquidity: 1n,
        refTick: 0,
        tokenId: 0n,
        paused: false,
        position: null,
      })) as BlockSample[],
  );
  // like the real one: findExisting first, a tx only when it finds nothing
  mocks.attestMeterHour.mockImplementation(
    async (_r: unknown, d: { findExisting: () => Promise<Hex | null> }) => {
      const known = await d.findExisting();
      if (known) return known;
      sent++;
      return UID;
    },
  );
});

describe('hourly runner', () => {
  it('bad terms pause for the owner and attest nothing', async () => {
    serve({ ...(await signedTerms()), band_bps: 999 }); // signature no longer matches
    const { ctx: c0, reports, payments } = setup();
    const { ctx, error } = await runHour(c0);
    expect(error).toBeUndefined();
    expect(ctx.status).toBe('paused_for_owner');
    expect(ctx.statusReason).toBe('terms: bad_signature');
    expect(mocks.attestMeterHour).not.toHaveBeenCalled();
    expect(reports.size).toBe(0);
    expect(payments[0]).toMatchObject({
      status: 'paused_for_owner',
      status_reason: 'terms: bad_signature',
    });
  });

  it('meters exactly the hour, writes one report, an empty hour ends as skipped_zero', async () => {
    const { ctx: c0, reports } = await goodSetup();
    const { ctx, error } = await runHour(c0);
    expect(error).toBeUndefined();
    expect(mocks.replayHour).toHaveBeenCalledWith(BigInt(FROM), BigInt(FROM + 1799), {
      vault: operator.address,
    });
    expect(ctx.meterUid).toBe(UID);
    expect(ctx.status).toBe('skipped_zero'); // the replay has no position, so nothing is owed
    expect(reports.get(HOUR_START.toISOString())).toMatchObject({
      meter_uid: UID,
      blocks_total: 1800,
      from_block: FROM,
      to_block: FROM + 1799,
    });
  });

  it('IncompleteReplay: no attestation, error returned so the hour is retried', async () => {
    const { ctx: c0, reports } = await goodSetup();
    mocks.replayHour.mockRejectedValueOnce(new Error('replay incomplete'));
    const { error } = await runHour(c0);
    expect(error?.message).toContain('stage meter');
    expect(error?.message).toContain(HOUR_START.toISOString());
    expect(mocks.attestMeterHour).not.toHaveBeenCalled();
    expect(reports.size).toBe(0);
  });

  it('the same hour twice: one row, one attestation sent', async () => {
    const { ctx: c0, reports } = await goodSetup();
    await runHour(c0);
    const second = await runHour(c0);
    expect(reports.size).toBe(1);
    expect(second.ctx.meterUid).toBe(UID);
    expect(mocks.attestMeterHour).toHaveBeenCalledTimes(2);
    expect(sent).toBe(1);
  });

  it('never runs a stage after done; a throwing stage is wrapped with its context', async () => {
    const { ctx } = setup();
    const calls: string[] = [];
    const stage = (name: StageName): Stage => ({
      run: async () => (calls.push(name), { next: 'done' }),
    });
    const stages = {
      terms: stage('terms'),
      meter: stage('meter'),
      attest: stage('attest'),
      zero: stage('zero'),
      mandate: stage('mandate'),
      hsp: stage('hsp'),
      paylink: stage('paylink'),
    };
    await runHour(ctx, stages);
    expect(calls).toEqual(['terms']);

    stages.terms = {
      run: async () => {
        throw new Error('boom');
      },
    };
    const r = await runHour(ctx, stages);
    expect(r.error?.message).toContain('stage terms');
    expect((r.error?.cause as Error).message).toBe('boom');
  });
});

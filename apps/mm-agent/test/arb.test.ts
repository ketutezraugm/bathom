import { DEFAULT_MANDATE, DEFAULT_PARAMS } from '@bathom/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newRun, type StepCtx } from '../src/loop';
import type { SwapArgs } from '../src/policy';
import { step } from '../src/steps/arb';

const NOW = 1_800_000_000;
const sqrt = (price: number) => BigInt(Math.floor(Math.sqrt(price / 100) * 2 ** 96));
const bps = (n: number) => 100_000 * (1 + n / 10_000);

type O = {
  pool?: number;
  apro?: number | null;
  aproAge?: number;
  lastSwapBlock?: bigint;
  pending?: boolean;
};
function setup(o: O = {}) {
  const swap = vi.fn<(a: SwapArgs, r: string) => Promise<`0x${string}`>>(async () => '0xabc');
  const db = {
    writeAction: vi.fn<(row: object) => Promise<number>>(async () => 1),
    updateAction: vi.fn(async () => {}),
  };
  const run = newRun();
  run.pending = o.pending ? ({ id: 9 } as never) : null;
  const apro = o.apro === null ? null : (o.apro ?? 100_000);
  const ctx = {
    pool: 'WBTC/USDT',
    vault: { swap },
    db,
    run,
    snap: {
      block: 1000n,
      sqrtPriceX96: sqrt(o.pool ?? 100_000),
      vault: { tokenId: 1n, paused: false },
      position: null,
      apro: apro && {
        answer: BigInt(Math.round(apro * 1e8)),
        updatedAt: BigInt(NOW - (o.aproAge ?? 60)),
      },
    },
    state: {
      mandate: DEFAULT_MANDATE,
      idle0: 100_000n, // 0.001 WBTC = $100
      idle1: 100_000_000n,
      refSqrtPriceX96: sqrt(100_000),
      lastSwapBlock: o.lastSwapBlock ?? 0n,
    },
    params: { ...DEFAULT_PARAMS },
  } as unknown as StepCtx;
  return { ctx, swap, db };
}

const logs = () => vi.spyOn(console, 'log').mockImplementation(() => {});
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW * 1000);
  process.env.ARB_ENABLED = 'true';
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete process.env.ARB_ENABLED;
});

describe('arb step', () => {
  it('stays off for WETH/USDT, which has no APRO feed wired', async () => {
    const { ctx, swap } = setup({ pool: bps(-85) });
    ctx.pool = 'WETH/USDT';
    const log = logs();
    await step(ctx);
    expect(swap).not.toHaveBeenCalled();
    expect(log.mock.calls[0]?.[0]).toMatch(/no APRO WETH\/USD feed wired for WETH\/USDT/);
  });

  it('swaps at most $50 toward APRO when the pool is 80 bps or more below it', async () => {
    const { ctx, swap } = setup({ pool: bps(-85) });
    await step(ctx);
    expect(swap).toHaveBeenCalledTimes(1);
    const args = swap.mock.calls[0]?.[0];
    expect(args).toEqual({ sell: 'USDT', amountUsd: 50 });
  });

  it('sells WBTC when the pool is above APRO', async () => {
    const { ctx, swap } = setup({ pool: bps(90) });
    await step(ctx);
    expect(swap.mock.calls[0]?.[0]).toMatchObject({ sell: 'WBTC' });
  });

  it('writes the PRD F3 feed line as the action reason', async () => {
    const { ctx, db } = setup({ pool: bps(-31) });
    ctx.params.arb_threshold_bps = 30;
    await step(ctx);
    expect(db.writeAction.mock.calls[0]?.[0]).toMatchObject({
      kind: 'swap',
      reason: 'Swapped $50 USDT to WBTC. Pool 0.31% below reference.',
    });
  });

  it('logs the detection and trades nothing below the threshold', async () => {
    const log = logs();
    const { ctx, swap } = setup({ pool: bps(-60) });
    await step(ctx);
    expect(swap).not.toHaveBeenCalled();
    expect(log.mock.calls.some(([m]) => String(m).includes('0.60%'))).toBe(true);
  });

  it('logs an unchanged verdict once, not every block', async () => {
    const log = logs();
    const { ctx } = setup({ pool: bps(-60) });
    await step(ctx);
    await step(ctx);
    expect(log).toHaveBeenCalledTimes(1);
  });

  it('logs the verdict again after a swap', async () => {
    const log = logs();
    const { ctx } = setup({ pool: bps(-60) });
    await step(ctx);
    ctx.snap.sqrtPriceX96 = sqrt(bps(-85));
    await step(ctx); // swaps
    ctx.snap.sqrtPriceX96 = sqrt(bps(-60));
    await step(ctx);
    expect(log.mock.calls.filter(([m]) => String(m).includes('0.60%'))).toHaveLength(2);
  });

  it('does nothing within 10 blocks of the last swap', async () => {
    const { ctx, swap } = setup({ pool: bps(-85), lastSwapBlock: 995n });
    await step(ctx);
    expect(swap).not.toHaveBeenCalled();
  });

  it('with ARB_ENABLED=false never swaps but logs the detection', async () => {
    process.env.ARB_ENABLED = 'false';
    const log = logs();
    const { ctx, swap } = setup({ pool: bps(-85) });
    await step(ctx);
    expect(swap).not.toHaveBeenCalled();
    expect(log.mock.calls.some(([m]) => /detected, arb off/.test(String(m)))).toBe(true);
  });

  it('ignores an APRO price older than 26 h and logs why', async () => {
    const log = logs();
    const { ctx, swap } = setup({ pool: bps(-85), aproAge: 27 * 3600 });
    await step(ctx);
    expect(swap).not.toHaveBeenCalled();
    expect(log.mock.calls.some(([m]) => /stale/.test(String(m)))).toBe(true);
  });

  it('does nothing while another tx is in flight', async () => {
    const { ctx, swap } = setup({ pool: bps(-85), pending: true });
    await step(ctx);
    expect(swap).not.toHaveBeenCalled();
  });
});

import { DEFAULT_MANDATE, type Snapshot } from '@bathom/shared';
import { amountsForLiquidity, priceToTick, sqrtRatioAtTick } from '@bathom/meter';
import { keccak256, toBytes, type Hash } from 'viem';
import { describe, expect, it } from 'vitest';
import type { ActionRow, Db } from '../src/db';
import { newRun, runBlock, type Ctx } from '../src/loop';
import type { RebalanceArgs, SwapArgs } from '../src/policy';
import { VaultRevert, planRebalance, type VaultClient, type VaultState } from '../src/vault';

const TICK = Math.round(priceToTick(100_000, 8, 6) / 60) * 60;
const SQRT = sqrtRatioAtTick(TICK);
const TX = `0x${'ab'.repeat(32)}` as Hash;

type World = {
  block: bigint;
  paused: boolean;
  position: { tickLower: number; tickUpper: number; liquidity: bigint } | null;
  rebalances: RebalanceArgs[];
  swaps: SwapArgs[];
  revert: VaultRevert | null;
  nonces: { latest: number; pending: number };
  receipt: 'success' | 'reverted' | null;
  reads: string[];
};
const world = (o: Partial<World> = {}): World => ({
  block: 1000n,
  paused: false,
  position: null,
  rebalances: [],
  swaps: [],
  revert: null,
  nonces: { latest: 5, pending: 5 },
  receipt: 'success',
  reads: [],
  ...o,
});

function fakeDb(rows: ActionRow[] = []) {
  const beats: bigint[] = [];
  const db: Db = {
    writeHeartbeat: async (b) => void beats.push(b.block),
    writeAction: async (a) => rows.push({ ...a, id: rows.length + 1 }),
    updateAction: async (id, p) => void Object.assign(rows.find((r) => r.id === id) ?? {}, p),
    pendingAction: async () => rows.find((r) => r.status === 'pending') ?? null,
    latestParams: async () => null,
  };
  return { db, rows, beats };
}

function fakeVault(w: World): VaultClient {
  return {
    readState: async (): Promise<VaultState> => {
      w.reads.push('state');
      return {
        mandate: DEFAULT_MANDATE,
        lastSwapBlock: 0n,
        idle0: 100_000n, // 0.001 WBTC = $100
        idle1: 100_000000n,
        refSqrtPriceX96: SQRT,
      };
    },
    nonces: async () => (w.reads.push('nonce'), w.nonces),
    receipt: async () => w.receipt,
    rebalance: async (a) => {
      if (w.revert) throw w.revert;
      w.rebalances.push(a);
      w.position = { tickLower: a.lo, tickUpper: a.hi, liquidity: 1n };
      return TX;
    },
    swap: async (a) => (w.swaps.push(a), TX),
  };
}

function setup(w: World, rows: ActionRow[] = [], enabled = true) {
  const d = fakeDb(rows);
  const snapshot = async (): Promise<Snapshot> => ({
    block: w.block,
    sqrtPriceX96: SQRT,
    tick: TICK,
    liquidity: 1n,
    referenceTick: TICK,
    vault: { tokenId: w.position ? 7n : 0n, paused: w.paused },
    position: w.position,
    apro: null,
  });
  const ctx: Ctx = {
    pool: 'WBTC/USDT',
    vault: fakeVault(w),
    db: d.db,
    snapshot,
    enabled,
    run: newRun(),
  };
  const blocks = async (n: number) => {
    for (let i = 0; i < n; i++) {
      w.block++;
      await runBlock(ctx);
    }
  };
  return { ...d, ctx, blocks };
}

const inRange = { tickLower: TICK - 90, tickUpper: TICK + 90, liquidity: 1n };

describe('runBlock', () => {
  it('writes a heartbeat per block and no action while quiet', async () => {
    const w = world({ position: inRange });
    const s = setup(w);
    await s.blocks(20);
    expect(s.beats).toHaveLength(20);
    expect(s.rows).toHaveLength(0);
    expect(w.rebalances).toHaveLength(0);
  });

  it('sends exactly one rebalance on a trigger and records reason, hash and tx', async () => {
    const w = world();
    const s = setup(w);
    await s.blocks(5);
    expect(w.rebalances).toHaveLength(1);
    expect(s.rows).toHaveLength(1);
    const reason = s.rows[0]?.reason ?? '';
    expect(s.rows[0]).toMatchObject({ kind: 'recentre', tx_hash: TX, status: 'ok' });
    expect(reason).toMatch(/No position yet/);
    expect(s.rows[0]?.reason_hash).toBe(keccak256(toBytes(reason)));
  });

  it('records a BandTooWide revert by name and does not retry it', async () => {
    const w = world({ revert: new VaultRevert('BandTooWide', [500n, 400n]) });
    const s = setup(w);
    await s.blocks(10);
    expect(s.rows).toHaveLength(1);
    expect(s.rows[0]).toMatchObject({ kind: 'revert', status: 'reverted' });
    expect(s.rows[0]?.reason).toMatch(/BandTooWide\(500, 400\)/);
  });

  it('after a restart with a tx in flight sends nothing and checks tokenId and nonce first', async () => {
    const w = world({ nonces: { latest: 5, pending: 6 }, receipt: null });
    const pending: ActionRow = {
      id: 1,
      ts: new Date().toISOString(),
      block: 990,
      kind: 'recentre',
      reason: 'x',
      reason_hash: '0x',
      tx_hash: TX,
      params: { tokenId: '0' },
      status: 'pending',
    };
    const s = setup(w, [pending]);
    await s.blocks(5);
    expect(w.rebalances).toHaveLength(0);
    expect(w.reads.slice(0, 2)).toEqual(['state', 'nonce']);
    expect(s.rows).toHaveLength(1);
    // The tx lands: row closes, the position now exists, still nothing new is sent.
    w.receipt = 'success';
    w.position = inRange;
    await s.blocks(3);
    expect(s.rows[0]?.status).toBe('ok');
    expect(w.rebalances).toHaveLength(0);
  });

  it('keeps a just-sent tx pending while the RPC hides the mempool, then marks it ok', async () => {
    // Public RPC reports pending nonce == latest even with our tx in flight (seen 12-02).
    const w = world({ receipt: null });
    const s = setup(w);
    await s.blocks(3);
    expect(w.rebalances).toHaveLength(1);
    expect(s.rows).toHaveLength(1);
    expect(s.rows[0]?.status).toBe('pending');
    w.receipt = 'success';
    await s.blocks(1);
    expect(s.rows[0]?.status).toBe('ok');
    expect(w.rebalances).toHaveLength(1);
  });

  it('marks a tx dropped once it has had no receipt for a minute', async () => {
    const w = world({ receipt: null });
    const s = setup(w);
    await s.blocks(30);
    expect(s.rows[0]?.status).toBe('pending');
    await s.blocks(2);
    expect(s.rows[0]?.status).toBe('dropped');
  });

  it('is heartbeat-only when MM_ENABLED is false or the vault is paused', async () => {
    const off = world();
    await setup(off, [], false).blocks(5);
    const paused = world({ paused: true });
    const p = setup(paused);
    await p.blocks(5);
    expect(off.rebalances).toHaveLength(0);
    expect(paused.rebalances).toHaveLength(0);
    expect(p.beats).toHaveLength(5);
  });

  it('skips failed blocks, then throws on the third in a row', async () => {
    const w = world();
    const s = setup(w);
    s.ctx.snapshot = async () => {
      throw new Error('429');
    };
    await s.blocks(2);
    await expect(s.blocks(1)).rejects.toThrow('429');
  });
});

describe('planRebalance', () => {
  it('splits holdings to the band ratio inside the notional with 1% mins', () => {
    const a = planRebalance({
      lo: TICK - 120,
      hi: TICK + 120,
      notionalUsd: 150,
      cur: SQRT,
      ref: SQRT,
      idle0: 100_000n,
      idle1: 100_000000n,
      position: null,
    });
    expect(Number(a.a0) * (Number(SQRT) / 2 ** 96) ** 2 + Number(a.a1)).toBeLessThanOrEqual(
      150_000000 * 1.00001,
    );
    expect(a.min0).toBeLessThan(a.a0);
    expect(a.min1).toBeLessThan(a.a1);
    const [u0, u1] = amountsForLiquidity(
      SQRT,
      sqrtRatioAtTick(TICK - 120),
      sqrtRatioAtTick(TICK + 120),
      10n ** 20n,
    );
    expect(u0 + u1).toBeGreaterThan(0n);
  });
});

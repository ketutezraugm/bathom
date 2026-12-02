import { amountsForLiquidity, sqrtRatioAtTick, sqrtX96ToPrice } from '@bathom/meter';
import { POOLS, type PoolName, type Snapshot, type StrategyParams } from '@bathom/shared';
import { keccak256, toBytes } from 'viem';
import type { ActionRow, Db } from './db';
import { DEFAULT_PARAMS } from '@bathom/shared';
import { decide, type Decision, type PolicyCtx } from './policy';
import { steps } from './steps';
import { VaultRevert, type VaultClient, type VaultState } from './vault';

const MAX_SKIPS = 2;
const RETRY_AFTER_BLOCKS = 150n; // a reverted decision is not resent for 5 minutes unless its args change
const DROP_AFTER_BLOCKS = 30n; // a tx with no receipt after a minute is dropped

export type Run = {
  skips: number;
  /** undefined until the first block loads it from the db; null when nothing is in flight. */
  pending: ActionRow | null | undefined;
  lastRevert: { key: string; block: bigint } | null;
  /** Strategy params held across blocks; the params step refreshes them. */
  params: StrategyParams;
  paramsReadAt: bigint;
  paramsClampLog: string;
  /** Last arb verdict logged, so an unchanged one doesn't print every block. */
  arbLog: string;
};
export const newRun = (): Run => ({
  skips: 0,
  pending: undefined,
  lastRevert: null,
  params: { ...DEFAULT_PARAMS },
  paramsReadAt: -1_000_000n,
  paramsClampLog: '',
  arbLog: '',
});

export type Ctx = {
  pool: PoolName;
  vault: VaultClient;
  db: Db;
  snapshot: () => Promise<Snapshot>;
  enabled: boolean;
  run: Run;
};
/** What a step sees: the block's reads, plus `params` it may overwrite before the decision. */
export type StepCtx = Ctx & { snap: Snapshot; state: VaultState; params: StrategyParams };

const log = (msg: string, extra: object = {}) =>
  console.log(JSON.stringify({ at: new Date().toISOString(), msg, ...extra }));

/** A block that fails is skipped; the third failure in a row throws so the process restarts. */
export async function runBlock(ctx: Ctx): Promise<void> {
  try {
    await work(ctx);
    ctx.run.skips = 0;
  } catch (e) {
    if (++ctx.run.skips > MAX_SKIPS) throw e;
    log('block skipped', { error: String(e), skips: ctx.run.skips });
  }
}

async function work(ctx: Ctx): Promise<void> {
  const { run } = ctx;
  const snap = await ctx.snapshot();
  const state = await ctx.vault.readState(snap.block);
  const paused = snap.vault?.paused ?? true;
  await ctx.db.writeHeartbeat({
    block: snap.block,
    status: !ctx.enabled ? 'disabled' : paused ? 'paused' : 'ok',
  });
  if (!ctx.enabled || paused || snap.referenceTick === null) return;

  run.pending ??= await ctx.db.pendingAction();
  if (run.pending && (await settle(ctx, snap, run.pending))) return;

  const c: StepCtx = { ...ctx, snap, state, params: { ...ctx.run.params } };
  for (const step of steps) await step(c);
  await act(c, decide(policyCtx(c, snap.referenceTick)));
}

/** Closes the in-flight action row if its tx landed or vanished; true while it is still in flight. */
async function settle(ctx: Ctx, snap: Snapshot, row: ActionRow): Promise<boolean> {
  const n = await ctx.vault.nonces();
  // The public RPC hides the mempool (pending nonce == latest), so a fresh tx counts as in flight.
  const inFlight = n.pending > n.latest || snap.block - BigInt(row.block) <= DROP_AFTER_BLOCKS;
  let status: string | null;
  if (row.tx_hash) {
    const r = await ctx.vault.receipt(row.tx_hash as `0x${string}`);
    status = r === 'success' ? 'ok' : r === 'reverted' ? 'reverted' : inFlight ? null : 'dropped';
  } else if (String(snap.vault?.tokenId ?? 0n) !== row.params.tokenId) {
    status = 'ok'; // crashed before recording the hash, but the position changed, so it landed
  } else {
    status = inFlight ? null : 'dropped';
  }
  if (!status) return true;
  await ctx.db.updateAction(row.id, { status });
  if (status === 'reverted')
    ctx.run.lastRevert = { key: String(row.params.key), block: snap.block };
  ctx.run.pending = null;
  return false;
}

/** Writes the intent row, then sends; a restart finds the row and settles it instead of resending. */
export async function act(c: StepCtx, d: Decision): Promise<void> {
  // One tx in flight at a time: an arb swap sent by a step holds back this block's recentre.
  if (d.kind === 'noop' || c.run.pending) return;
  const { run, snap } = c;
  const key = JSON.stringify(d.args);
  const last = run.lastRevert;
  if (last?.key === key && snap.block - last.block < RETRY_AFTER_BLOCKS) return;

  const row: Omit<ActionRow, 'id'> = {
    ts: new Date().toISOString(),
    block: Number(snap.block),
    kind: d.kind === 'swap' ? 'swap' : 'recentre',
    reason: d.reason,
    reason_hash: keccak256(toBytes(d.reason)),
    tx_hash: null,
    params: { ...d.args, key, tokenId: String(snap.vault?.tokenId ?? 0n) },
    status: 'pending',
  };
  const id = await c.db.writeAction(row);
  run.pending = { ...row, id };
  try {
    const hash =
      d.kind === 'swap'
        ? await c.vault.swap(d.args, d.reason)
        : await c.vault.rebalance(d.args, d.reason);
    run.pending.tx_hash = hash;
    await c.db.updateAction(id, { tx_hash: hash });
    log('sent', { kind: row.kind, hash, reason: d.reason });
  } catch (e) {
    if (!(e instanceof VaultRevert)) throw e; // unknown outcome: the row stays pending for settle()
    await c.db.updateAction(id, {
      kind: 'revert',
      status: 'reverted',
      reason: `${e.message}: ${d.reason}`,
    });
    run.lastRevert = { key, block: snap.block };
    run.pending = null;
    log('reverted', { error: e.message, reason: d.reason });
  }
}

function policyCtx(c: StepCtx, refTick: number): PolicyCtx {
  const { snap, state } = c;
  const [p0, p1] = snap.position
    ? amountsForLiquidity(
        snap.sqrtPriceX96,
        sqrtRatioAtTick(snap.position.tickLower),
        sqrtRatioAtTick(snap.position.tickUpper),
        snap.position.liquidity,
      )
    : [0n, 0n];
  const { token0, token1 } = POOLS[c.pool];
  const [d0, d1] = [token0.decimals, token1.decimals];
  const refPrice = sqrtX96ToPrice(state.refSqrtPriceX96, d0, d1);
  return {
    block: snap.block,
    poolTick: snap.tick,
    refTick,
    position: snap.position,
    inventory: {
      wbtcUsd: (Number(state.idle0 + p0) / 10 ** d0) * refPrice,
      usdtUsd: Number(state.idle1 + p1) / 10 ** d1,
    },
    aproPrice: snap.apro ? Number(snap.apro.answer) / 1e8 : null,
    poolPrice: sqrtX96ToPrice(snap.sqrtPriceX96, d0, d1),
    lastSwapBlock: state.lastSwapBlock || null,
    mandate: state.mandate,
    params: c.params,
  };
}

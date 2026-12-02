import { sqrtX96ToPrice } from '@bathom/meter';
import { EnvSchema, POOLS } from '@bathom/shared';
import { readApro } from '../apro';
import { act, type StepCtx } from '../loop';
import { decideArb, type Decision } from '../policy';

const STALE_AFTER_S = 26 * 3600; // APRO heartbeat is 24 h; two hours of slack

/** Trades the pool toward APRO when it drifts past the threshold; logs each new verdict once. */
export async function step(ctx: StepCtx): Promise<void> {
  const { snap, state, params } = ctx;
  const log = (msg: string, extra: object = {}) => {
    if (msg === ctx.run.arbLog) return;
    ctx.run.arbLog = msg;
    console.log(JSON.stringify({ at: new Date().toISOString(), msg, ...extra }));
  };
  const { apro: hasFeed, token0, token1 } = POOLS[ctx.pool];
  if (!hasFeed) return log(`arb: no APRO ${token0.symbol}/USD feed wired for ${ctx.pool}, arb off`);
  const apro = readApro(snap);
  if (!apro) return log('arb: no APRO price');
  const ageS = Date.now() / 1000 - apro.updatedAt;
  if (ageS > STALE_AFTER_S)
    return log(
      `arb: APRO price is stale (${(ageS / 3600).toFixed(1)} h old, limit 26 h), no trade`,
    );

  const [d0, d1] = [token0.decimals, token1.decimals];
  const refPrice = sqrtX96ToPrice(state.refSqrtPriceX96, d0, d1);
  const poolPrice = sqrtX96ToPrice(snap.sqrtPriceX96, d0, d1);
  const d = decideArb({
    block: snap.block,
    poolTick: snap.tick,
    refTick: snap.referenceTick ?? snap.tick,
    position: snap.position,
    // Idle balances only: a swap spends what the vault holds outside the position.
    inventory: {
      wbtcUsd: (Number(state.idle0) / 10 ** d0) * refPrice,
      usdtUsd: Number(state.idle1) / 10 ** d1,
    },
    aproPrice: apro.price,
    poolPrice,
    lastSwapBlock: state.lastSwapBlock || null,
    mandate: state.mandate,
    params,
  });
  const gap = Math.abs(poolPrice / apro.price - 1) * 100;
  const prices = { pool: poolPrice, apro: apro.price, gapPct: Number(gap.toFixed(2)) };
  if (d.kind !== 'swap') return log(`arb: ${d.reason}`, prices);
  if (!EnvSchema.shape.ARB_ENABLED.parse(process.env.ARB_ENABLED))
    return log(`arb: detected, arb off. ${d.reason}`, prices);
  if (ctx.run.pending) return log('arb: another tx is in flight, no swap', prices);
  ctx.run.arbLog = ''; // the state after a swap is news even if the verdict text repeats
  await act(ctx, feedReason(d, poolPrice, apro.price));
}

/** PRD F3 line up to the part only known after the swap; the feed appends the post-swap gap and tx. */
function feedReason(d: Extract<Decision, { kind: 'swap' }>, pool: number, apro: number): Decision {
  const { sell, amountUsd } = d.args;
  const buy = sell === 'WBTC' ? 'USDT' : 'WBTC';
  const gap = (Math.abs(pool / apro - 1) * 100).toFixed(2);
  const side = pool > apro ? 'above' : 'below';
  return {
    ...d,
    reason: `Swapped $${amountUsd.toFixed(0)} ${sell} to ${buy}. Pool ${gap}% ${side} reference.`,
  };
}

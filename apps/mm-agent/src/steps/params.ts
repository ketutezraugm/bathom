import type { Mandate, StrategyParams } from '@bathom/shared';
import type { Run, StepCtx } from '../loop';
import { DEFAULT_PARAMS, TICK_SPACING } from '../policy';

// latestParams is a network call: read every 5 blocks (10 s), which is still "next block" for a human.
const READ_EVERY_BLOCKS = 5n;

type Held = { params: StrategyParams; readAt: bigint; clampLog: string };
// Params outlive a block but the loop rebuilds ctx each time, so they hang off the run.
const held = new WeakMap<Run, Held>();

const log = (msg: string, extra: object = {}) =>
  console.log(JSON.stringify({ at: new Date().toISOString(), msg, ...extra }));

/** The vault enforces the mandate anyway; clamping here keeps a bad row from reverting every recentre. */
function clamp(p: StrategyParams, m: Mandate): StrategyParams {
  const maxWidth = Math.floor(m.maxWidthTicks / TICK_SPACING) * TICK_SPACING;
  return {
    ...p,
    band_width_ticks: Math.min(p.band_width_ticks, maxWidth),
    max_notional_usd: Math.min(p.max_notional_usd, Number(m.maxNotionalUsd) / 1e6),
    swap_cap_usd: Math.min(p.swap_cap_usd, Number(m.maxSwapUsd) / 1e6),
  };
}

/** A failed or malformed read keeps the previous params and never throws, so it adds nothing to the loop's skip count. */
export async function step(ctx: StepCtx): Promise<void> {
  const { run, snap } = ctx;
  let h = held.get(run);
  if (!h) held.set(run, (h = { params: DEFAULT_PARAMS, readAt: -READ_EVERY_BLOCKS, clampLog: '' }));
  if (snap.block - h.readAt >= READ_EVERY_BLOCKS) {
    h.readAt = snap.block;
    try {
      const row = await ctx.db.latestParams();
      const params = row ? clamp(row, ctx.state.mandate) : DEFAULT_PARAMS;
      const changed = row && JSON.stringify(params) !== JSON.stringify(row);
      const key = changed ? JSON.stringify({ row, params }) : '';
      if (key && key !== h.clampLog) log('params clamped to mandate', { row, params });
      h.clampLog = key;
      h.params = params;
    } catch (e) {
      log('params read failed, keeping previous', { error: String(e) });
    }
  }
  ctx.params = { ...h.params };
}

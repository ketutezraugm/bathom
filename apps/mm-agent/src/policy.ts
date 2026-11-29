import type { Mandate, StrategyParams } from '@bathom/shared';

// Pool WBTC/USDT 0.3% (spacing 60); a 400-tick mandate cap allows at most 360 aligned.
export const TICK_SPACING = 60;
const EDGE_FRACTION = 0.25; // recentre when price is within 25% of half-width from an edge
const MIN_SIDE_SHARE = 0.2; // inventory skew: one side under 20% of position value
const HEADROOM_MIN = 0.1; // notify when mandate headroom falls under 10%
const SWAP_GAP_BLOCKS = 10; // never swap twice inside 10 blocks, whatever the vault allows

// D4: ±~1% band.
export const DEFAULT_PARAMS: StrategyParams = {
  band_width_ticks: 180,
  recentre_threshold_bps: 50,
  swap_cap_usd: 50,
  arb_threshold_bps: 80,
  max_notional_usd: 250,
};

export type RebalanceArgs = { lo: number; hi: number; notionalUsd: number };
/** Token-agnostic: the vault client maps `sell` onto the pool's token order. */
export type SwapArgs = { sell: 'WBTC' | 'USDT'; amountUsd: number };
export type Decision =
  | { kind: 'noop'; reason: string; notify?: undefined; args?: undefined }
  | { kind: 'recentre'; args: RebalanceArgs; reason: string; notify?: boolean }
  | { kind: 'swap'; args: SwapArgs; reason: string; notify?: boolean };

export type PolicyCtx = {
  block: bigint;
  poolTick: number;
  /** TWAP tick: what the vault checks the band centre against. */
  refTick: number;
  position: { tickLower: number; tickUpper: number } | null;
  inventory: { wbtcUsd: number; usdtUsd: number };
  /** USD per BTC. */
  aproPrice: number | null;
  poolPrice: number;
  lastSwapBlock: bigint | null;
  mandate: Mandate;
  params: StrategyParams;
};

const tickBps = (ticks: number) => (1.0001 ** Math.abs(ticks) - 1) * 10_000;
const pct = (bps: number) => `${(bps / 100).toFixed(2)}%`;

function recentreReason(c: PolicyCtx): string | null {
  const p = c.position;
  if (!p) return 'No position yet';
  const half = (p.tickUpper - p.tickLower) / 2;
  const edge = Math.min(c.poolTick - p.tickLower, p.tickUpper - c.poolTick);
  if (edge < half * EDGE_FRACTION)
    return `Price is ${Math.max(edge, 0)} ticks from a band edge (limit ${half * EDGE_FRACTION} of ${half})`;
  const moved = tickBps((p.tickLower + p.tickUpper) / 2 - c.refTick);
  if (moved > c.params.recentre_threshold_bps)
    return `Reference moved ${pct(moved)} from the band centre (threshold ${pct(c.params.recentre_threshold_bps)})`;
  const total = c.inventory.wbtcUsd + c.inventory.usdtUsd;
  const share = total > 0 ? Math.min(c.inventory.wbtcUsd, c.inventory.usdtUsd) / total : 1;
  if (share < MIN_SIDE_SHARE)
    return `Smaller side is ${(share * 100).toFixed(1)}% of position value (limit ${MIN_SIDE_SHARE * 100}%)`;
  return null;
}

export function decide(c: PolicyCtx): Decision {
  const why = recentreReason(c);
  if (!why) return { kind: 'noop', reason: 'In range, centred and balanced' };

  const capWidth = c.mandate.maxWidthTicks;
  const wanted = Math.min(c.params.band_width_ticks, capWidth);
  const width = Math.max(TICK_SPACING, Math.floor(wanted / TICK_SPACING) * TICK_SPACING);
  // Rounding lo to the nearest step keeps the centre within spacing/2 ticks of the reference.
  const lo = Math.round((c.refTick - width / 2) / TICK_SPACING) * TICK_SPACING;
  const hi = lo + width;
  if (tickBps((lo + hi) / 2 - c.refTick) > c.mandate.maxCenterDevBps)
    return {
      kind: 'noop',
      reason: `Cannot centre within ${c.mandate.maxCenterDevBps} bps of the reference at spacing ${TICK_SPACING}`,
    };

  const mandateUsd = Number(c.mandate.maxNotionalUsd) / 1e6;
  const total = c.inventory.wbtcUsd + c.inventory.usdtUsd;
  const notionalUsd = Math.min(total, c.params.max_notional_usd, mandateUsd);
  const tight =
    1 - notionalUsd / mandateUsd < HEADROOM_MIN
      ? `notional $${notionalUsd.toFixed(0)} of $${mandateUsd}`
      : 1 - width / capWidth < HEADROOM_MIN
        ? `width ${width} of ${capWidth} ticks`
        : null;
  return {
    kind: 'recentre',
    args: { lo, hi, notionalUsd },
    reason: `${why}; recentring to ${lo}..${hi} (${width} ticks, $${notionalUsd.toFixed(0)})${tight ? `; mandate headroom under 10%: ${tight}` : ''}`,
    ...(tight ? { notify: true } : {}),
  };
}

export function decideArb(c: PolicyCtx): Decision {
  if (c.aproPrice === null) return { kind: 'noop', reason: 'No APRO price' };
  const dev = ((c.poolPrice - c.aproPrice) / c.aproPrice) * 10_000;
  const gap = pct(Math.abs(dev));
  if (Math.abs(dev) < c.params.arb_threshold_bps)
    return {
      kind: 'noop',
      reason: `Pool ${gap} from APRO, under ${pct(c.params.arb_threshold_bps)}`,
    };

  const wait = Math.max(SWAP_GAP_BLOCKS, c.mandate.swapCooldownBlocks);
  if (c.lastSwapBlock !== null && c.block - c.lastSwapBlock < wait)
    return {
      kind: 'noop',
      reason: `Swap ${c.block - c.lastSwapBlock} blocks ago; cooldown is ${wait}`,
    };

  // Pool above APRO means WBTC is dear there: sell it in, which pushes the pool price down.
  const sell = dev > 0 ? 'WBTC' : 'USDT';
  const side = dev > 0 ? 'above' : 'below';
  const have = sell === 'WBTC' ? c.inventory.wbtcUsd : c.inventory.usdtUsd;
  const amountUsd = Math.min(c.params.swap_cap_usd, Number(c.mandate.maxSwapUsd) / 1e6, have);
  if (amountUsd <= 0)
    return { kind: 'noop', reason: `Pool ${gap} ${side} APRO but no ${sell} to swap` };
  return {
    kind: 'swap',
    args: { sell, amountUsd },
    reason: `Pool ${gap} ${side} APRO (threshold ${pct(c.params.arb_threshold_bps)}); selling $${amountUsd.toFixed(0)} ${sell}`,
  };
}

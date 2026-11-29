import {
  counterfactual,
  depthInBand,
  sqrtX96ToPrice,
  type PoolState,
  type Position,
  type TickInfo,
} from '@bathom/meter';

// HSKSwap WBTC/USDT constants the snapshot does not carry.
export const POOL_CONSTS = { fee: 3000, tickSpacing: 60, dec0: 8, dec1: 6 } as const;

export const poolState = (s: {
  sqrtPriceX96: bigint;
  tick: number;
  liquidity: bigint;
}): PoolState => ({
  ...s,
  ...POOL_CONSTS,
});

/** Impact with/without our position, pool depth, and our own depth within 2% (for the share line). */
export function impactFor(
  s: PoolState,
  ticks: TickInfo[],
  ourPos: Position | null,
  sizeUsd: number,
  zeroForOne: boolean,
) {
  const r = counterfactual(s, ticks, ourPos, sizeUsd, zeroForOne);
  let ourDepthWithin2pct = 0;
  if (ourPos) {
    const { tickLower: lo, tickUpper: hi, liquidity: L } = ourPos;
    const only = depthInBand(
      { ...s, liquidity: s.tick >= lo && s.tick < hi ? L : 0n },
      [
        { tick: lo, liquidityNet: L },
        { tick: hi, liquidityNet: -L },
      ],
      sqrtX96ToPrice(s.sqrtPriceX96, s.dec0, s.dec1),
      200,
    );
    ourDepthWithin2pct = only.usd;
  }
  return { ...r, ourDepthWithin2pct };
}

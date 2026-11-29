import type { Position } from './types';
import {
  amountsForLiquidity,
  depthInBand,
  segments,
  simulateSwap,
  sqrtRatioAtTick,
  sqrtX96ToPrice,
  type PoolState,
  type TickInfo,
} from './v3math';

const usd = (a0: bigint, a1: bigint, p: number, s: PoolState) =>
  (Number(a0) / 10 ** s.dec0) * p + Number(a1) / 10 ** s.dec1;

// Impact = shortfall of execution price against the pre-trade mid price, in bps, fee excluded.
function impactBps(s: PoolState, ticks: TickInfo[], amountIn: bigint, zeroForOne: boolean) {
  const r = simulateSwap(s, ticks, amountIn, zeroForOne);
  const used = Number(amountIn - r.unfilled) * (1 - s.fee / 1e6); // unfilled input is not traded
  if (used <= 0) return 0;
  const px = Number(s.sqrtPriceX96) ** 2 / 2 ** 192; // token1 raw per token0 raw
  const out = Number(r.amountOut) / (used * (zeroForOne ? px : 1 / px));
  return Math.max(0, (1 - out) * 1e4);
}

// ticks must be complete and include ourPos; "without" removes our liquidity from the map.
export function counterfactual(
  s: PoolState,
  ticks: TickInfo[],
  ourPos: Position | null,
  sizeUsd: number,
  zeroForOne: boolean,
) {
  const p = sqrtX96ToPrice(s.sqrtPriceX96, s.dec0, s.dec1);
  const amountIn = BigInt(
    Math.floor(zeroForOne ? (sizeUsd / p) * 10 ** s.dec0 : sizeUsd * 10 ** s.dec1),
  );
  let without = { s, ticks };
  let ourShareOfTvlBps = 0;
  if (ourPos) {
    const { tickLower: lo, tickUpper: hi, liquidity: L } = ourPos;
    without = {
      s: { ...s, liquidity: s.tick >= lo && s.tick < hi ? s.liquidity - L : s.liquidity },
      ticks: ticks.map((t) =>
        t.tick === lo
          ? { ...t, liquidityNet: t.liquidityNet - L }
          : t.tick === hi
            ? { ...t, liquidityNet: t.liquidityNet + L }
            : t,
      ),
    };
    const [a0, a1] = amountsForLiquidity(
      s.sqrtPriceX96,
      sqrtRatioAtTick(lo),
      sqrtRatioAtTick(hi),
      L,
    );
    let tvl = 0;
    for (const g of segments(s, ticks)) {
      const [x, y] = amountsForLiquidity(s.sqrtPriceX96, g.lo, g.hi, g.L);
      tvl += usd(x, y, p, s);
    }
    ourShareOfTvlBps = tvl > 0 ? (usd(a0, a1, p, s) / tvl) * 1e4 : 0;
  }
  return {
    impactWithBps: impactBps(s, ticks, amountIn, zeroForOne),
    impactWithoutBps: impactBps(without.s, without.ticks, amountIn, zeroForOne),
    depthWithin1pct: depthInBand(s, ticks, p, 100).usd,
    depthWithin2pct: depthInBand(s, ticks, p, 200).usd,
    ourShareOfTvlBps,
  };
}

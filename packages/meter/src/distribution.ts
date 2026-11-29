import type { Position } from './types';
import {
  amountsForLiquidity,
  priceToSqrtX96,
  segments,
  sqrtX96ToPrice,
  type PoolState,
  type TickInfo,
} from './v3math';

// USD value of the liquidity profile (s, ticks) inside each [lo, hi] sqrt-price bucket, priced at p.
function valueByBucket(
  s: PoolState,
  ticks: TickInfo[],
  buckets: { lo: bigint; hi: bigint }[],
  p: number,
) {
  const segs = segments(s, ticks);
  return buckets.map((b) => {
    let v = 0;
    for (const g of segs) {
      const lo = g.lo > b.lo ? g.lo : b.lo,
        hi = g.hi < b.hi ? g.hi : b.hi;
      if (hi <= lo) continue;
      const [a0, a1] = amountsForLiquidity(s.sqrtPriceX96, lo, hi, g.L);
      v += (Number(a0) / 10 ** s.dec0) * p + Number(a1) / 10 ** s.dec1;
    }
    return v;
  });
}

// Pool value (USD) per price bucket within +-rangePct of the current price; ourUsd is our position's share.
// ticks must be complete and include our position.
export function liquidityByPrice(
  s: PoolState,
  ticks: TickInfo[],
  position: Position | null,
  rangePct = 10,
  buckets = 60,
): { priceLo: number; priceHi: number; usd: number; ourUsd: number }[] {
  const p = sqrtX96ToPrice(s.sqrtPriceX96, s.dec0, s.dec1);
  const prices = Array.from(
    { length: buckets + 1 },
    (_, i) => p * (1 - rangePct / 100 + ((2 * rangePct) / 100) * (i / buckets)),
  );
  const bs = Array.from({ length: buckets }, (_, i) => {
    const priceLo = prices[i] ?? p,
      priceHi = prices[i + 1] ?? p;
    return {
      priceLo,
      priceHi,
      lo: priceToSqrtX96(priceLo, s.dec0, s.dec1),
      hi: priceToSqrtX96(priceHi, s.dec0, s.dec1),
    };
  });
  const all = valueByBucket(s, ticks, bs, p);
  let ours = all.map(() => 0);
  if (position) {
    const { tickLower: lo, tickUpper: hi, liquidity: L } = position;
    const only = { ...s, liquidity: s.tick >= lo && s.tick < hi ? L : 0n };
    ours = valueByBucket(
      only,
      [
        { tick: lo, liquidityNet: L },
        { tick: hi, liquidityNet: -L },
      ],
      bs,
      p,
    );
  }
  return bs.map(({ priceLo, priceHi }, i) => ({
    priceLo,
    priceHi,
    usd: all[i] ?? 0,
    ourUsd: ours[i] ?? 0,
  }));
}

import { liquidityByPrice, sqrtX96ToPrice, type PoolState, type TickInfo } from '@bathom/meter';
import type { Level } from '../components/Echogram';

export const ROWS = 28;
export const HALF_PCT = 4.2; // 28 rows of 0.3%, centred on the current price

export type Band = { lo: number; hi: number; liquidity: bigint };
// Inputs are sorted oldest first. amount is signed: + for a Mint, - for a Burn.
export type LiquidityEvent = {
  block: bigint;
  tickLower: number;
  tickUpper: number;
  amount: bigint;
};
export type SwapEvent = { block: bigint; sqrtPriceX96: bigint };
// range is null when the vault pulled its liquidity out (Tripped, VaultPaused).
export type BandEvent = { block: bigint; range: Band | null };

/**
 * One column per entry of `ends` (block numbers, oldest first, last = now): liquidity by price on
 * rows centred on the current price, as the pool stood at that block. The current tick map is
 * rewound by undoing every Mint/Burn after the column's end block.
 */
export function buildHistory(i: {
  now: PoolState;
  ticks: TickInfo[];
  ends: bigint[];
  liquidity: LiquidityEvent[];
  swaps: SwapEvent[];
  band: BandEvent[];
  /** Pool price at the first column's block; columns before the first swap use it. */
  startSqrtPriceX96?: bigint;
}) {
  const net = new Map(i.ticks.map((t) => [t.tick, t.liquidityNet]));
  const add = (tick: number, d: bigint) => net.set(tick, (net.get(tick) ?? 0n) + d);

  // Prices go oldest first, so a column with no swap carries the previous one.
  let price = i.startSqrtPriceX96 ?? i.now.sqrtPriceX96;
  const sqrtAt = i.ends.map((end) => {
    for (const w of i.swaps) if (w.block <= end) price = w.sqrtPriceX96;
    return price;
  });

  let undone = i.liquidity.length;
  const columns: Level[][] = [];
  const without: Level[][] = [];
  for (let c = i.ends.length - 1; c >= 0; c--) {
    const end = i.ends[c] as bigint;
    while (undone > 0 && (i.liquidity[undone - 1] as LiquidityEvent).block > end) {
      const e = i.liquidity[--undone] as LiquidityEvent;
      add(e.tickLower, -e.amount);
      add(e.tickUpper, e.amount);
    }
    const ticks = [...net]
      .filter(([, l]) => l !== 0n)
      .map(([tick, liquidityNet]) => ({ tick, liquidityNet }))
      .sort((a, b) => a.tick - b.tick);
    const active = ticks.reduce((L, t) => (t.tick <= i.now.tick ? L + t.liquidityNet : L), 0n);
    const range = i.band.findLast((b) => b.block <= end)?.range ?? null;
    const p = sqrtX96ToPrice(sqrtAt[c] as bigint, i.now.dec0, i.now.dec1);
    // Top row = highest price.
    const rows = liquidityByPrice(
      { ...i.now, liquidity: active },
      ticks,
      range && { tickLower: range.lo, tickUpper: range.hi, liquidity: range.liquidity },
      HALF_PCT,
      ROWS,
    ).reverse();
    const other = rows.map((b): Level => (b.usd - b.ourUsd > 0 ? 1 : 0));
    columns[c] = rows.map((b, r) =>
      b.ourUsd > 0 ? (b.priceLo <= p && p < b.priceHi ? 4 : 3) : (other[r] as Level),
    );
    without[c] = other;
  }
  return { columns, without, price: sqrtX96ToPrice(i.now.sqrtPriceX96, i.now.dec0, i.now.dec1) };
}

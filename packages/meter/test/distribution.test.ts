import { describe, expect, it } from 'vitest';
import fixture from './fixtures/quoter.json';
import { liquidityByPrice } from '../src/distribution';
import {
  addPosition,
  amountsForLiquidity,
  depthInBand,
  sqrtRatioAtTick,
  sqrtX96ToPrice,
  type PoolState,
  type TickInfo,
} from '../src/v3math';

const { state: raw, ticks: rawTicks } = fixture;
const state: PoolState = {
  ...raw,
  sqrtPriceX96: BigInt(raw.sqrtPriceX96),
  liquidity: BigInt(raw.liquidity),
};
const ticks: TickInfo[] = rawTicks.map((t) => ({
  tick: t.tick,
  liquidityNet: BigInt(t.liquidityNet),
}));
const mid = sqrtX96ToPrice(state.sqrtPriceX96, state.dec0, state.dec1);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

describe('liquidityByPrice', () => {
  it('buckets are contiguous, ascending and finite; ourUsd is 0 without a position', () => {
    const b = liquidityByPrice(state, ticks, null, 10, 60);
    expect(b).toHaveLength(60);
    b.forEach((x, i) => {
      expect(x.priceHi).toBeGreaterThan(x.priceLo);
      expect(Number.isFinite(x.usd) && Number.isFinite(x.ourUsd)).toBe(true);
      expect(x.ourUsd).toBe(0);
      if (i > 0) expect(x.priceLo).toBeCloseTo(b[i - 1]?.priceHi ?? NaN, 6);
    });
  });

  it('total equals the pool value within +-10% of the price', () => {
    const total = sum(liquidityByPrice(state, ticks, null).map((x) => x.usd));
    const ref = depthInBand(state, ticks, mid, 1000).usd;
    expect(total).toBeGreaterThan(0);
    expect(Math.abs(total / ref - 1)).toBeLessThan(0.01);
  });

  it('ourUsd sums to the position value inside the range', () => {
    const ours = addPosition(state, ticks, mid, 100, 200);
    const pos = { tickLower: ours.tl, tickUpper: ours.tu, liquidity: ours.L };
    const [a0, a1] = amountsForLiquidity(
      ours.state.sqrtPriceX96,
      sqrtRatioAtTick(pos.tickLower),
      sqrtRatioAtTick(pos.tickUpper),
      pos.liquidity,
    );
    const own = (Number(a0) / 10 ** state.dec0) * mid + Number(a1) / 10 ** state.dec1;
    const b = liquidityByPrice(ours.state, ours.ticks, pos);
    expect(Math.abs(sum(b.map((x) => x.ourUsd)) / own - 1)).toBeLessThan(0.01);
    expect(sum(b.map((x) => x.usd))).toBeGreaterThan(sum(b.map((x) => x.ourUsd)));
  });
});

import { describe, expect, it } from 'vitest';
import fixture from './fixtures/quoter.json';
import { counterfactual } from '../src/impact';
import { addPosition, sqrtX96ToPrice, type PoolState, type TickInfo } from '../src/v3math';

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

// Seeded LCG so the sizes are reproducible.
function rng(seed: number) {
  let x = seed;
  return () => (x = (x * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32;
}

describe('counterfactual', () => {
  const ours = addPosition(state, ticks, mid, 100, 200);
  const ourPos = { tickLower: ours.tl, tickUpper: ours.tu, liquidity: ours.L };

  it('with <= without for 20 seeded sizes, both directions', () => {
    const r = rng(7);
    for (let i = 0; i < 20; i++) {
      const c = counterfactual(ours.state, ours.ticks, ourPos, 10 + r() * 1990, i % 2 === 0);
      expect(Number.isFinite(c.impactWithBps)).toBe(true);
      expect(Number.isFinite(c.impactWithoutBps)).toBe(true);
      expect(c.impactWithBps).toBeLessThanOrEqual(c.impactWithoutBps);
    }
  });

  it('removing our liquidity restores the pool before us', () => {
    const a = counterfactual(ours.state, ours.ticks, ourPos, 200, true);
    const b = counterfactual(state, ticks, null, 200, true);
    expect(a.impactWithoutBps).toBeCloseTo(b.impactWithBps, 6);
    expect(a.impactWithBps).toBeLessThan(a.impactWithoutBps);
  });

  it('without-us path matches the quoter fixture (ex-fee impact from its amountOut)', () => {
    for (const q of fixture.quotes) {
      // size back-derived from the exact raw input so rounding of sizeUsd does not matter
      const raw = Number(q.amountIn) / 10 ** (q.zeroForOne ? state.dec0 : state.dec1);
      const size = (q.zeroForOne ? raw * mid : raw) * (1 + 1e-12);
      const c = counterfactual(state, ticks, null, size, q.zeroForOne);
      const px = Number(state.sqrtPriceX96) ** 2 / 2 ** 192;
      const midOut = q.zeroForOne ? px : 1 / px;
      const net = (Number(q.amountIn) * (1e6 - state.fee)) / 1e6;
      const expected = (1 - Number(q.amountOut) / (net * midOut)) * 1e4;
      expect(c.impactWithoutBps).toBeCloseTo(expected, 3);
    }
  });

  it('size above in-band depth stays finite', () => {
    for (const z of [true, false]) {
      const c = counterfactual(ours.state, ours.ticks, ourPos, 5e9, z);
      expect(Number.isFinite(c.impactWithBps)).toBe(true);
      expect(Number.isFinite(c.impactWithoutBps)).toBe(true);
    }
  });

  it('size 0 gives 0', () => {
    const c = counterfactual(ours.state, ours.ticks, ourPos, 0, true);
    expect(c.impactWithBps).toBe(0);
    expect(c.impactWithoutBps).toBe(0);
  });

  it('crossing several initialized ticks still has with <= without', () => {
    let s = state,
      t = ticks,
      pos = null as typeof ourPos | null;
    for (const bps of [20, 40, 80]) {
      const a = addPosition(s, t, mid, bps, 300);
      s = a.state;
      t = a.ticks;
      pos = { tickLower: a.tl, tickUpper: a.tu, liquidity: a.L };
    }
    for (const z of [true, false]) {
      const c = counterfactual(s, t, pos, 1500, z);
      expect(c.impactWithBps).toBeLessThanOrEqual(c.impactWithoutBps);
    }
  });

  it('reports depth and share', () => {
    const c = counterfactual(ours.state, ours.ticks, ourPos, 200, true);
    expect(c.depthWithin2pct).toBeGreaterThanOrEqual(c.depthWithin1pct);
    expect(c.ourShareOfTvlBps).toBeGreaterThan(0);
    expect(counterfactual(state, ticks, null, 200, true).ourShareOfTvlBps).toBe(0);
  });
});

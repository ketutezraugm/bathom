import { describe, expect, it } from 'vitest';
import fixture from '../../../packages/meter/test/fixtures/quoter.json';
import { addPosition, sqrtX96ToPrice, type PoolState, type TickInfo } from '@bathom/meter';
import { impactFor } from '../lib/impact-client';

const state: PoolState = {
  ...fixture.state,
  sqrtPriceX96: BigInt(fixture.state.sqrtPriceX96),
  liquidity: BigInt(fixture.state.liquidity),
};
const base: TickInfo[] = fixture.ticks.map((t) => ({
  tick: t.tick,
  liquidityNet: BigInt(t.liquidityNet),
}));
const mid = sqrtX96ToPrice(state.sqrtPriceX96, state.dec0, state.dec1);
// Synthetic position so the cached map has several initialized ticks.
const ours = addPosition(state, base, mid, 100, 200);
const pos = { tickLower: ours.tl, tickUpper: ours.tu, liquidity: ours.L };

describe('impactFor', () => {
  it('p95 of 200 slider calls is under 300 ms', () => {
    const ms: number[] = [];
    for (let i = 0; i < 200; i++) {
      const t = performance.now();
      impactFor(ours.state, ours.ticks, pos, 10 + ((i * 10) % 1991), i % 2 === 0);
      ms.push(performance.now() - t);
    }
    const p95 = ms.sort((a, b) => a - b)[Math.floor(ms.length * 0.95)] ?? Infinity;
    console.log(`slider p95 ${p95.toFixed(2)} ms`);
    expect(p95).toBeLessThan(300);
  });

  it('has no NaN at $10 and $2,000, both directions', () => {
    for (const size of [10, 2000])
      for (const dir of [true, false])
        for (const v of Object.values(impactFor(ours.state, ours.ticks, pos, size, dir)))
          expect(Number.isNaN(v)).toBe(false);
  });
});

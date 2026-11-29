import { describe, expect, it } from 'vitest';
import fixture from './fixtures/quoter.json';
import { simulateSwap, type PoolState, type TickInfo } from '../src/v3math';

const { state: raw, ticks: rawTicks, quotes } = fixture;
const state: PoolState = {
  ...raw,
  sqrtPriceX96: BigInt(raw.sqrtPriceX96),
  liquidity: BigInt(raw.liquidity),
};
const ticks: TickInfo[] = rawTicks.map((t) => ({
  tick: t.tick,
  liquidityNet: BigInt(t.liquidityNet),
}));

describe('simulateSwap vs QuoterV2 at block ' + fixture.blockNumber, () => {
  it.each(quotes)('$sizeUsd USD, zeroForOne=$zeroForOne', (q) => {
    const r = simulateSwap(state, ticks, BigInt(q.amountIn), q.zeroForOne);
    expect(r.amountOut).toBe(BigInt(q.amountOut));
    expect(r.sqrtPriceAfter).toBe(BigInt(q.sqrtPriceAfter));
  });
});

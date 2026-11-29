import { describe, expect, it } from 'vitest';
import {
  APRO_BTC_USD,
  aproAbi,
  getClient,
  readSnapshot,
  readTickMap,
  requestCount,
} from '../src/chain';
import { POOL } from '../src/chains';

const median = (xs: number[]) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;

async function latency(withObserve: boolean) {
  const t: number[] = [];
  for (let i = 0; i < 5; i++) {
    const s = performance.now();
    await readSnapshot({ withObserve });
    t.push(performance.now() - s);
  }
  return Math.round(median(t));
}

describe.skipIf(!process.env.RPC_URL)('chain readers (mainnet)', () => {
  it('reads a snapshot with a TWAP reference near spot', async () => {
    const s = await readSnapshot();
    expect(s.block).toBeGreaterThan(0n);
    expect(s.liquidity).toBeGreaterThan(0n);
    expect(s.referenceTick).not.toBeNull();
    expect(Math.abs((s.referenceTick ?? 1e9) - s.tick)).toBeLessThan(2000);
    expect(s.vault).toBeNull();
    expect(s.position).toBeNull();
    // BTC/USD feed answers a plausible 8-decimal price
    expect(
      await getClient().readContract({
        address: APRO_BTC_USD,
        abi: aproAbi,
        functionName: 'decimals',
      }),
    ).toBe(8);
    expect(s.apro?.answer).toBeGreaterThan(1_000_000_000_000n);
  });

  it('reads a non-empty tick map, sorted', async () => {
    const ticks = await readTickMap(POOL);
    expect(ticks.length).toBeGreaterThan(0);
    expect(ticks.map((t) => t.tick)).toEqual([...ticks.map((t) => t.tick)].sort((a, b) => a - b));
    // initialised ticks net to zero liquidity across the pool
    expect(ticks.reduce((a, t) => a + t.liquidityNet, 0n)).toBe(0n);
  });

  it('prints multicall latency with and without observe', async () => {
    const without = await latency(false);
    const withObs = await latency(true);
    console.log(
      `snapshot latency median of 5: without observe ${without} ms, with observe ${withObs} ms, rpc requests ${requestCount()}`,
    );
    expect(withObs).toBeGreaterThan(0);
  }, 60_000);
});

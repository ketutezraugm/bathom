import { describe, expect, it } from 'vitest';
import { priceToSqrtX96, priceToTick } from '@bathom/meter';
import { poolState } from '../lib/impact-client';
import { buildHistory, ROWS, type Band } from '../lib/history';

const sqrt = (usd: number) => priceToSqrtX96(usd, 8, 6);
const tick = Math.floor(priceToTick(100_000, 8, 6) / 60) * 60;
const now = poolState({ sqrtPriceX96: sqrt(100_000), tick, liquidity: 0n });
const L = 10n ** 15n;
const band: Band = { lo: tick - 120, hi: tick + 180, liquidity: L };
const ends = [100n, 200n, 300n];
const run = (o: Partial<Parameters<typeof buildHistory>[0]>) =>
  buildHistory({ now, ticks: [], ends, liquidity: [], swaps: [], band: [], ...o });
const rowOf4 = (col: number[]) => col.indexOf(4);

describe('buildHistory', () => {
  it('returns one column of 28 rows per end block', () => {
    const h = run({});
    expect(h.columns).toHaveLength(3);
    expect(h.columns.every((c) => c.length === ROWS)).toBe(true);
    expect(h.columns.flat().every((l) => l === 0)).toBe(true);
  });

  it('undoes a mint after the boundary and a burn after it', () => {
    // Today the position exists, minted at block 150: the first column predates it.
    const minted = run({
      ticks: [
        { tick: tick - 120, liquidityNet: L },
        { tick: tick + 180, liquidityNet: -L },
      ],
      liquidity: [{ block: 150n, tickLower: tick - 120, tickUpper: tick + 180, amount: L }],
    }).columns.map((c) => c.some((l) => l === 1));
    expect(minted).toEqual([false, true, true]);
    // Today it is gone, burned at block 250: the first two columns still had it.
    const burned = run({
      liquidity: [{ block: 250n, tickLower: tick - 120, tickUpper: tick + 180, amount: -L }],
    }).columns.map((c) => c.some((l) => l === 1));
    expect(burned).toEqual([true, true, false]);
  });

  it('carries the last swap price forward', () => {
    const lower = sqrt(99_500);
    const h = run({
      band: [{ block: 0n, range: band }],
      swaps: [{ block: 50n, sqrtPriceX96: lower }],
    });
    const rows = h.columns.map(rowOf4);
    expect(rows[0]).toBeGreaterThanOrEqual(0);
    expect(rows).toEqual([rows[0], rows[0], rows[0]]);
    // Current price would sit on a different row than 99,500.
    const atNow = rowOf4(run({ band: [{ block: 0n, range: band }] }).columns[0] as number[]);
    expect(rows[0]).toBeGreaterThan(atNow);
  });

  it('starts from the price at the window start, not the current one, before the first swap', () => {
    const b = [{ block: 0n, range: band }];
    const h = run({
      band: b,
      startSqrtPriceX96: sqrt(99_500),
      swaps: [{ block: 250n, sqrtPriceX96: now.sqrtPriceX96 }],
    });
    const atStart = rowOf4(
      run({ band: b, swaps: [{ block: 50n, sqrtPriceX96: sqrt(99_500) }] }).columns[0] as number[],
    );
    const atNow = rowOf4(run({ band: b }).columns[0] as number[]);
    expect(h.columns.map(rowOf4)).toEqual([atStart, atStart, atNow]);
  });

  it('shows our band between Rebalanced and Tripped, with level 4 on the price row', () => {
    const h = run({
      band: [
        { block: 150n, range: band },
        { block: 250n, range: null },
      ],
    });
    const has = h.columns.map((c) => c.some((l) => l >= 3));
    expect(has).toEqual([false, true, false]);
    const mid = h.columns[1] as number[];
    expect(mid.filter((l) => l === 4)).toHaveLength(1);
    expect(mid.filter((l) => l === 3).length).toBeGreaterThan(3);
    // Without our band the same column is empty (no other liquidity in this fixture).
    expect(h.without[1]?.every((l) => l === 0)).toBe(true);
  });
});

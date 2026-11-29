import { describe, expect, it } from 'vitest';
import { hourAggregate, sqrtRatioAtTick, type BlockSample, type MeterTerms } from '../src';
import pkg from '../package.json';

const terms: MeterTerms = {
  band_bps: 100,
  l_min_usd_micros: 1_000_000n,
  price_usd_micros_per_hour: 1_000_000n,
};
const hash = (n: number) => `0x${n.toString(16).padStart(64, '0')}` as const;
const make = (n: number, inBandCount: number): BlockSample[] =>
  Array.from({ length: n }, (_, i) => ({
    blockNumber: BigInt(1000 + i),
    blockHash: hash(i + 1),
    sqrtPriceX96: sqrtRatioAtTick(0),
    tick: i < inBandCount ? 0 : 500,
    liquidity: 0n,
    refTick: 0,
    tokenId: 7n,
    paused: false,
    position: { tickLower: -100, tickUpper: 100, liquidity: 10n ** 12n },
  }));

describe('hourAggregate', () => {
  it('1692 of 1800 owes 940000', () => {
    const r = hourAggregate(make(1800, 1692), terms);
    expect(r).toMatchObject({ blocksInBand: 1692, blocksTotal: 1800, owedUsdMicros: 940_000n });
    expect(r.meterVersion).toBe(pkg.version);
  });
  it('none in band owes 0', () => {
    expect(hourAggregate(make(1800, 0), terms).owedUsdMicros).toBe(0n);
  });
  it('samplesHash is stable and sensitive', () => {
    const a = hourAggregate(make(10, 5), terms).samplesHash;
    expect(hourAggregate(make(10, 5), terms).samplesHash).toBe(a);
    expect(hourAggregate(make(10, 6), terms).samplesHash).not.toBe(a);
    const s = make(10, 5).map((x, i) => (i === 3 ? { ...x, blockHash: hash(999) } : x));
    expect(hourAggregate(s, terms).samplesHash).not.toBe(a);
  });
  it('rejects empty and non-consecutive samples', () => {
    expect(() => hourAggregate([], terms)).toThrow();
    const s = make(5, 5);
    s.splice(2, 1);
    expect(() => hourAggregate(s, terms)).toThrow(/consecutive/);
  });
});

import { describe, expect, it } from 'vitest';
import { inBand, sqrtRatioAtTick, type BlockSample, type MeterTerms } from '../src';

const terms: MeterTerms = {
  band_bps: 100,
  l_min_usd_micros: 1_000_000n,
  price_usd_micros_per_hour: 1_000_000n,
};
const base: BlockSample = {
  blockNumber: 1n,
  blockHash: '0x01',
  sqrtPriceX96: sqrtRatioAtTick(0),
  tick: 0,
  liquidity: 0n,
  refTick: 0,
  tokenId: 7n,
  paused: false,
  position: { tickLower: -100, tickUpper: 100, liquidity: 10n ** 12n },
};

describe('inBand', () => {
  it('in band with enough depth', () => {
    const r = inBand(base, terms);
    expect(r.inBand).toBe(true);
    expect(r.depthUsdMicros).toBeGreaterThan(1_000_000n);
  });
  it('depth below l_min', () => {
    const r = inBand(base, { ...terms, l_min_usd_micros: 10n ** 15n });
    expect(r.inBand).toBe(false);
    expect(r.depthUsdMicros).toBeGreaterThan(0n);
  });
  it('tick == tickUpper is out, tick == tickLower is in', () => {
    expect(inBand({ ...base, tick: 100 }, terms).inBand).toBe(false);
    expect(inBand({ ...base, tick: 99 }, terms).inBand).toBe(true);
    expect(inBand({ ...base, tick: -100 }, terms).inBand).toBe(true);
    expect(inBand({ ...base, tick: -101 }, terms).inBand).toBe(false);
  });
  it('tokenId 0, paused, no position', () => {
    expect(inBand({ ...base, tokenId: 0n }, terms).inBand).toBe(false);
    expect(inBand({ ...base, paused: true }, terms).inBand).toBe(false);
    const r = inBand({ ...base, position: null }, terms);
    expect(r).toEqual({ inBand: false, depthUsdMicros: 0n });
  });
  it('position outside the band has zero depth', () => {
    const p = { tickLower: 500, tickUpper: 600, liquidity: 10n ** 12n };
    expect(inBand({ ...base, position: p, tick: 550 }, terms).depthUsdMicros).toBe(0n);
  });
  it('depth clamps to the band, not the whole position', () => {
    const wide = { tickLower: -10000, tickUpper: 10000, liquidity: 10n ** 12n };
    const narrow = { tickLower: -100, tickUpper: 100, liquidity: 10n ** 12n };
    const w = inBand({ ...base, position: wide }, terms).depthUsdMicros;
    const n = inBand({ ...base, position: narrow }, terms).depthUsdMicros;
    // 1% band is about +-100 ticks, so both see about the same depth
    expect(w > n - n / 20n && w < n + n / 20n).toBe(true);
  });
});

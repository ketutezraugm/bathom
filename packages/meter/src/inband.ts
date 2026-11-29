import { amountsForLiquidity, sqrtRatioAtTick } from './v3math';
import type { BlockSample, MeterTerms } from './types';

const BPS = 10_000n;

function isqrt(n: bigint): bigint {
  if (n < 2n) return n;
  let x = n;
  let y = (x + 1n) >> 1n;
  while (y < x) {
    x = y;
    y = (x + n / x) >> 1n;
  }
  return x;
}

// sqrt(1 +- band) * 2^96, integer only
const factorX96 = (bps: bigint) => isqrt((bps << 192n) / BPS);

export function inBand(s: BlockSample, t: MeterTerms): { inBand: boolean; depthUsdMicros: bigint } {
  const p = s.position;
  if (!p || s.tokenId === 0n || s.paused) return { inBand: false, depthUsdMicros: 0n };
  const band = BigInt(t.band_bps);
  const refSqrt = sqrtRatioAtTick(s.refTick);
  const lo0 = (refSqrt * factorX96(BPS - band)) >> 96n;
  const hi0 = (refSqrt * factorX96(BPS + band)) >> 96n;
  const pl = sqrtRatioAtTick(p.tickLower);
  const pu = sqrtRatioAtTick(p.tickUpper);
  const lo = pl > lo0 ? pl : lo0;
  const hi = pu < hi0 ? pu : hi0;
  let depth = 0n;
  if (lo < hi) {
    // price the clamped range at the reference, so amounts split around refSqrt
    const [a0, a1] = amountsForLiquidity(refSqrt, lo, hi, p.liquidity);
    // token1 is USDT (6 decimals): raw units are usd micros
    depth = a1 + (a0 * refSqrt * refSqrt) / (1n << 192n);
  }
  const active = p.tickLower <= s.tick && s.tick < p.tickUpper;
  return { inBand: active && depth >= t.l_min_usd_micros, depthUsdMicros: depth };
}

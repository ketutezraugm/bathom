// Pure Uniswap V3 math (bigint, no RPC). Liftable into the product.
export const Q96 = 1n << 96n;
export const MIN_TICK = -887272,
  MAX_TICK = 887272;
const MIN_SQRT = 4295128739n,
  MAX_SQRT = 1461446703485210103287273052203988822378723970342n;
const MAXU256 = (1n << 256n) - 1n;

export type PoolState = {
  sqrtPriceX96: bigint;
  tick: number;
  liquidity: bigint;
  fee: number;
  tickSpacing: number;
  dec0: number;
  dec1: number;
};
export type TickInfo = { tick: number; liquidityNet: bigint };

const MAGIC: [number, bigint][] = [
  [0x2, 0xfff97272373d413259a46990580e213an],
  [0x4, 0xfff2e50f5f656932ef12357cf3c7fdccn],
  [0x8, 0xffe5caca7e10e4e61c3624eaa0941cd0n],
  [0x10, 0xffcb9843d60f6159c9db58835c926644n],
  [0x20, 0xff973b41fa98c081472e6896dfb254c0n],
  [0x40, 0xff2ea16466c96a3843ec78b326b52861n],
  [0x80, 0xfe5dee046a99a2a811c461f1969c3053n],
  [0x100, 0xfcbe86c7900a88aedcffc83b479aa3a4n],
  [0x200, 0xf987a7253ac413176f2b074cf7815e54n],
  [0x400, 0xf3392b0822b70005940c7a398e4b70f3n],
  [0x800, 0xe7159475a2c29b7443b29c7fa6e889d9n],
  [0x1000, 0xd097f3bdfd2022b8845ad8f792aa5825n],
  [0x2000, 0xa9f746462d870fdf8a65dc1f90e061e5n],
  [0x4000, 0x70d869a156d2a1b890bb3df62baf32f7n],
  [0x8000, 0x31be135f97d08fd981231505542fcfa6n],
  [0x10000, 0x9aa508b5b7a84e1c677de54f3e99bc9n],
  [0x20000, 0x5d6af8dedb81196699c329225ee604n],
  [0x40000, 0x2216e584f5fa1ea926041bedfe98n],
  [0x80000, 0x48a170391f7dc42444e8fa2n],
];
export function sqrtRatioAtTick(tick: number): bigint {
  const abs = Math.abs(tick);
  let r = abs & 1 ? 0xfffcb933bd6fad37aa2d162d1a594001n : 1n << 128n;
  for (const [bit, m] of MAGIC) if (abs & bit) r = (r * m) >> 128n;
  if (tick > 0) r = MAXU256 / r;
  return (r >> 32n) + (r % (1n << 32n) === 0n ? 0n : 1n);
}

// ponytail: float64 precision (~1e-15 rel), fine for choosing a band edge; not for settlement-grade math.
export function priceToSqrtX96(usdPerToken0: number, dec0: number, dec1: number): bigint {
  const raw = usdPerToken0 * 10 ** (dec1 - dec0); // token1 raw per token0 raw
  return BigInt(Math.round(Math.sqrt(raw) * 2 ** 48)) << 48n;
}
export function sqrtX96ToPrice(s: bigint, dec0: number, dec1: number): number {
  const x = Number(s) / 2 ** 96;
  return x * x * 10 ** (dec0 - dec1);
}
export function priceToTick(usdPerToken0: number, dec0: number, dec1: number): number {
  return Math.log(usdPerToken0 * 10 ** (dec1 - dec0)) / Math.log(1.0001);
}

const cdiv = (a: bigint, d: bigint) => (a + d - 1n) / d;
export function amount0Delta(a: bigint, b: bigint, L: bigint, roundUp = false): bigint {
  if (a > b) [a, b] = [b, a];
  const n = (L << 96n) * (b - a);
  return roundUp ? cdiv(cdiv(n, b), a) : n / b / a;
}
export function amount1Delta(a: bigint, b: bigint, L: bigint, roundUp = false): bigint {
  if (a > b) [a, b] = [b, a];
  return roundUp ? cdiv(L * (b - a), Q96) : (L * (b - a)) / Q96;
}
// token amounts held by liquidity L between sqrt prices lo<hi when current price is cur
export function amountsForLiquidity(
  cur: bigint,
  lo: bigint,
  hi: bigint,
  L: bigint,
): [bigint, bigint] {
  if (cur <= lo) return [amount0Delta(lo, hi, L), 0n];
  if (cur >= hi) return [0n, amount1Delta(lo, hi, L)];
  return [amount0Delta(cur, hi, L), amount1Delta(lo, cur, L)];
}
// LiquidityAmounts.getLiquidityForAmounts
export function liquidityForAmounts(
  cur: bigint,
  lo: bigint,
  hi: bigint,
  a0: bigint,
  a1: bigint,
): bigint {
  const L0 = (a0 * ((lo * hi) / Q96)) / (hi - lo),
    L1 = (a1 * Q96) / (hi - lo);
  if (cur <= lo) return L0;
  if (cur >= hi) return L1;
  const l0 = (a0 * ((cur * hi) / Q96)) / (hi - cur),
    l1 = (a1 * Q96) / (cur - lo);
  return l0 < l1 ? l0 : l1;
}

const toUsd = (a0: bigint, a1: bigint, p: number, d0: number, d1: number) =>
  (Number(a0) / 10 ** d0) * p + Number(a1) / 10 ** d1;

// Liquidity profile as segments with constant L, built from current L + liquidityNet.
// ticks must be sorted ascending and complete (all initialized ticks).
export function segments(s: PoolState, ticks: TickInfo[]): { lo: bigint; hi: bigint; L: bigint }[] {
  const out: { lo: bigint; hi: bigint; L: bigint }[] = [];
  const up = ticks.filter((t) => t.tick > s.tick);
  const down = ticks.filter((t) => t.tick <= s.tick).reverse();
  let L = s.liquidity,
    lo = s.sqrtPriceX96;
  for (const t of up) {
    const hi = sqrtRatioAtTick(t.tick);
    out.push({ lo, hi, L });
    L += t.liquidityNet;
    lo = hi;
  }
  out.push({ lo, hi: MAX_SQRT, L });
  L = s.liquidity;
  let hi = s.sqrtPriceX96;
  for (const t of down) {
    const lo2 = sqrtRatioAtTick(t.tick);
    out.push({ lo: lo2, hi, L });
    L -= t.liquidityNet;
    hi = lo2;
  }
  out.push({ lo: MIN_SQRT, hi, L });
  return out.filter((x) => x.hi > x.lo && x.L > 0n);
}

// Token amounts and USD value of liquidity inside [ref*(1-bps), ref*(1+bps)].
export function depthInBand(s: PoolState, ticks: TickInfo[], refPrice: number, bandBps: number) {
  const bLo = priceToSqrtX96(refPrice * (1 - bandBps / 1e4), s.dec0, s.dec1);
  const bHi = priceToSqrtX96(refPrice * (1 + bandBps / 1e4), s.dec0, s.dec1);
  let a0 = 0n,
    a1 = 0n;
  for (const g of segments(s, ticks)) {
    const lo = g.lo > bLo ? g.lo : bLo,
      hi = g.hi < bHi ? g.hi : bHi;
    if (hi <= lo) continue;
    const [x, y] = amountsForLiquidity(s.sqrtPriceX96, lo, hi, g.L);
    a0 += x;
    a1 += y;
  }
  return { amount0: a0, amount1: a1, usd: toUsd(a0, a1, refPrice, s.dec0, s.dec1) };
}

function swapStep(
  cur: bigint,
  target: bigint,
  L: bigint,
  amtRemaining: bigint,
  fee: number,
  zeroForOne: boolean,
) {
  const feeD = 1000000n,
    f = BigInt(fee);
  const inLessFee = (amtRemaining * (feeD - f)) / feeD;
  const maxIn = zeroForOne
    ? amount0Delta(target, cur, L, true)
    : amount1Delta(cur, target, L, true);
  const reached = inLessFee >= maxIn;
  let next: bigint;
  if (reached) next = target;
  else if (zeroForOne) {
    const n = L << 96n;
    next = cdiv(n * cur, n + inLessFee * cur);
  } else next = cur + (inLessFee * Q96) / L;
  const amtIn = reached
    ? maxIn
    : zeroForOne
      ? amount0Delta(next, cur, L, true)
      : amount1Delta(cur, next, L, true);
  const amtOut = zeroForOne ? amount1Delta(next, cur, L) : amount0Delta(cur, next, L);
  const feeAmt = reached ? cdiv(amtIn * f, feeD - f) : amtRemaining - amtIn;
  return { next, amtIn, amtOut, feeAmt };
}

// Exact-input swap simulation across initialized ticks.
export function simulateSwap(
  s: PoolState,
  ticks: TickInfo[],
  amountIn: bigint,
  zeroForOne: boolean,
) {
  let L = s.liquidity,
    cur = s.sqrtPriceX96,
    rem = amountIn,
    out = 0n,
    crossed = 0;
  const list = zeroForOne
    ? ticks.filter((t) => t.tick <= s.tick).reverse()
    : ticks.filter((t) => t.tick > s.tick);
  let i = 0;
  while (rem > 0n) {
    const t = list[i];
    const target = t ? sqrtRatioAtTick(t.tick) : zeroForOne ? MIN_SQRT + 1n : MAX_SQRT - 1n;
    const r = swapStep(cur, target, L, rem, s.fee, zeroForOne);
    rem -= r.amtIn + r.feeAmt;
    out += r.amtOut;
    cur = r.next;
    if (cur === target && t) {
      L += zeroForOne ? -t.liquidityNet : t.liquidityNet;
      i++;
      crossed++;
    } else if (cur === target) break; // ran out of ticks
  }
  return { amountOut: out, sqrtPriceAfter: cur, crossed, unfilled: rem };
}

// Add a position worth `usd` over [ref*(1-bps), ref*(1+bps)] (tick-aligned); returns new state/ticks.
export function addPosition(
  s: PoolState,
  ticks: TickInfo[],
  refPrice: number,
  bandBps: number,
  usd: number,
) {
  const sp = s.tickSpacing;
  const tl = Math.floor(priceToTick(refPrice * (1 - bandBps / 1e4), s.dec0, s.dec1) / sp) * sp;
  const tu = Math.ceil(priceToTick(refPrice * (1 + bandBps / 1e4), s.dec0, s.dec1) / sp) * sp;
  const lo = sqrtRatioAtTick(tl),
    hi = sqrtRatioAtTick(tu);
  const unit = 10n ** 18n;
  const [x, y] = amountsForLiquidity(s.sqrtPriceX96, lo, hi, unit);
  const p = sqrtX96ToPrice(s.sqrtPriceX96, s.dec0, s.dec1);
  const L = BigInt(Math.round((Number(unit) * usd) / toUsd(x, y, p, s.dec0, s.dec1)));
  const m = new Map(ticks.map((t) => [t.tick, t.liquidityNet]));
  m.set(tl, (m.get(tl) ?? 0n) + L);
  m.set(tu, (m.get(tu) ?? 0n) - L);
  const nt = [...m]
    .map(([tick, liquidityNet]) => ({ tick, liquidityNet }))
    .sort((a, b) => a.tick - b.tick);
  const inRange = s.tick >= tl && s.tick < tu;
  return {
    state: { ...s, liquidity: s.liquidity + (inRange ? L : 0n) },
    ticks: nt,
    L,
    tl,
    tu,
    inRange,
  };
}

// self-check: `npx tsx v3math.ts`
if (process.argv[1]?.endsWith('v3math.ts')) {
  console.assert(sqrtRatioAtTick(0) === Q96, 'tick0');
  console.assert(sqrtRatioAtTick(MIN_TICK) === MIN_SQRT, 'min');
  console.assert(sqrtRatioAtTick(MAX_TICK) === MAX_SQRT, 'max');
  const s: PoolState = {
    sqrtPriceX96: Q96,
    tick: 0,
    liquidity: 10n ** 18n,
    fee: 3000,
    tickSpacing: 60,
    dec0: 18,
    dec1: 18,
  };
  const t = [
    { tick: -600, liquidityNet: 10n ** 18n },
    { tick: 600, liquidityNet: -(10n ** 18n) },
  ];
  const r = simulateSwap(s, t, 10n ** 15n, true);
  console.assert(
    r.amountOut > 99n * 10n ** 13n && r.amountOut < 10n ** 15n,
    'swap sane ' + r.amountOut,
  );
  console.log('v3math ok', r.amountOut);
}

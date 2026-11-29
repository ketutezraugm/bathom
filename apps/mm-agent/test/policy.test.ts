import { DEFAULT_MANDATE } from '@bathom/shared';
import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMS, TICK_SPACING, decide, decideArb, type PolicyCtx } from '../src/policy';

const base: PolicyCtx = {
  block: 1000n,
  poolTick: 0,
  refTick: 0,
  position: { tickLower: -90, tickUpper: 90 },
  inventory: { wbtcUsd: 100, usdtUsd: 100 },
  aproPrice: 100_000,
  poolPrice: 100_000,
  lastSwapBlock: null,
  mandate: DEFAULT_MANDATE,
  params: DEFAULT_PARAMS,
};
const ctx = (o: Partial<PolicyCtx>): PolicyCtx => ({ ...base, ...o });
const bps = (n: number) => (1 + n / 10_000) * 100_000;

describe('decide', () => {
  it('holds when centred, balanced and quiet', () => {
    expect(decide(base).kind).toBe('noop');
  });

  it('recentres when price is within 25% of half-width from an edge', () => {
    // half-width 90, 25% = 22.5 ticks: tick 70 is 20 from the top edge
    const d = decide(ctx({ poolTick: 70 }));
    expect(d.kind).toBe('recentre');
    expect(d.reason).toMatch(/edge/);
    expect(decide(ctx({ poolTick: 60 })).kind).toBe('noop');
  });

  it('recentres when the reference moved more than the threshold', () => {
    // 60 ticks is about 60 bps, above the 50 bps threshold; the pool tick stays centred
    const d = decide(ctx({ refTick: 60 }));
    expect(d.kind).toBe('recentre');
    expect(d.reason).toMatch(/Reference moved 0\.60%/);
    expect(decide(ctx({ refTick: 40 })).kind).toBe('noop');
  });

  it('recentres when one side is under 20% of position value', () => {
    const d = decide(ctx({ inventory: { wbtcUsd: 15, usdtUsd: 185 } }));
    expect(d.kind).toBe('recentre');
    expect(d.reason).toMatch(/7\.5%/);
    expect(decide(ctx({ inventory: { wbtcUsd: 25, usdtUsd: 75 } })).kind).toBe('noop');
  });

  it('mints when there is no position', () => {
    expect(decide(ctx({ position: null })).kind).toBe('recentre');
  });

  it('sets notify when notional or width headroom is under 10%', () => {
    const near = decide(ctx({ refTick: 60, inventory: { wbtcUsd: 120, usdtUsd: 120 } }));
    expect(near.notify).toBe(true);
    expect(near.reason).toMatch(/headroom/);
    const wide = decide(ctx({ refTick: 60, params: { ...DEFAULT_PARAMS, band_width_ticks: 360 } }));
    expect(wide.notify).toBe(true);
    expect(decide(ctx({ refTick: 60 })).notify).toBeFalsy();
  });

  it('clamps strategy params to the mandate', () => {
    const rich = { wbtcUsd: 400, usdtUsd: 400 };
    const d = decide(
      ctx({
        position: null,
        params: { ...DEFAULT_PARAMS, band_width_ticks: 900, max_notional_usd: 900 },
        inventory: rich,
      }),
    );
    if (d.kind !== 'recentre') throw new Error('expected recentre');
    expect(d.args.hi - d.args.lo).toBe(360);
    expect(d.args.notionalUsd).toBe(250);
    const s = decideArb(
      ctx({
        poolPrice: bps(300),
        params: { ...DEFAULT_PARAMS, swap_cap_usd: 500 },
        inventory: rich,
      }),
    );
    if (s.kind !== 'swap') throw new Error('expected swap');
    expect(s.args.amountUsd).toBe(50);
  });

  it('recentre args always pass the vault checks', () => {
    for (let ref = -887_000; ref <= 887_000; ref += 7919) {
      for (const width of [60, 180, 360, 900]) {
        const d = decide(
          ctx({
            refTick: ref,
            poolTick: ref,
            position: null,
            params: { ...DEFAULT_PARAMS, band_width_ticks: width },
          }),
        );
        if (d.kind !== 'recentre') throw new Error('expected recentre');
        const { lo, hi } = d.args;
        expect(Math.abs(lo % TICK_SPACING)).toBe(0);
        expect(Math.abs(hi % TICK_SPACING)).toBe(0);
        expect(hi).toBeGreaterThan(lo);
        expect(hi - lo).toBeLessThanOrEqual(DEFAULT_MANDATE.maxWidthTicks);
        const devBps = (1.0001 ** Math.abs((lo + hi) / 2 - ref) - 1) * 10_000;
        expect(devBps).toBeLessThanOrEqual(DEFAULT_MANDATE.maxCenterDevBps);
      }
    }
  });
});

describe('decideArb', () => {
  it('sells WBTC when the pool is above APRO by at least 80 bps', () => {
    const d = decideArb(ctx({ poolPrice: bps(90) }));
    expect(d.kind).toBe('swap');
    expect(d.args).toEqual({ sell: 'WBTC', amountUsd: 50 });
    expect(d.reason).toMatch(/0\.90%/);
  });

  it('sells USDT when the pool is below APRO', () => {
    expect(decideArb(ctx({ poolPrice: bps(-90) })).args).toMatchObject({ sell: 'USDT' });
  });

  it('holds under the threshold, without an APRO price, or with nothing to sell', () => {
    expect(decideArb(ctx({ poolPrice: bps(79) })).kind).toBe('noop');
    expect(decideArb(ctx({ poolPrice: bps(200), aproPrice: null })).kind).toBe('noop');
    const none = ctx({ poolPrice: bps(200), inventory: { wbtcUsd: 0, usdtUsd: 100 } });
    expect(decideArb(none).kind).toBe('noop');
  });

  it('holds inside 10 blocks and inside the vault cooldown', () => {
    const p = bps(200);
    expect(decideArb(ctx({ poolPrice: p, lastSwapBlock: 995n })).kind).toBe('noop');
    expect(decideArb(ctx({ poolPrice: p, lastSwapBlock: 975n })).reason).toMatch(/cooldown/);
    expect(decideArb(ctx({ poolPrice: p, lastSwapBlock: 960n })).kind).toBe('swap');
  });
});

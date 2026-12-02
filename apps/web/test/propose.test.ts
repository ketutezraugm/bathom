import { DEFAULT_MANDATE, PROPOSAL_PARAMS, type StrategyParams } from '@bathom/shared';
import { describe, expect, it } from 'vitest';
import { proposeChange } from '../lib/chat/propose';
import { TOOL_NAMES, TOOLS } from '../lib/chat/tools';

const mandate = DEFAULT_MANDATE; // width 400, notional $250, swap $50
const current: StrategyParams = {
  band_width_ticks: 240,
  max_notional_usd: 100,
  recentre_threshold_bps: 30,
  swap_cap_usd: 20,
  arb_threshold_bps: 80,
};
const caps: Record<string, number> = {
  band_width_ticks: 400,
  max_notional_usd: 250,
  recentre_threshold_bps: mandate.maxCenterDevBps,
  swap_cap_usd: 50,
  arb_threshold_bps: mandate.maxSwapDevBps,
};
const ask = (param: string, value: unknown) =>
  proposeChange({ param, value, rationale: 'test' }, mandate, current);

describe('proposeChange', () => {
  it('never proposes above the mandate cap (seeded property)', () => {
    let s = 42;
    const rnd = () => (s = (s * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32;
    for (const param of PROPOSAL_PARAMS.filter((p) => p !== 'pool')) {
      for (let i = 0; i < 300; i++) {
        const r = ask(param, Math.round((rnd() * 4000 - 500) * 100) / 100);
        if (r.kind === 'strategy') expect(r.proposed).toBeLessThanOrEqual(caps[param] ?? 0);
      }
    }
  });

  it('width 300 uses 75% of the 400-tick limit', () => {
    const r = ask('band_width_ticks', 300);
    expect(r).toMatchObject({ kind: 'strategy', proposed: 300, clamped: false });
    expect(r.kind === 'strategy' && r.diff).toBe(
      'Widening to 300 ticks would use 75% of your 400-tick width limit',
    );
  });

  it('floors width to the 60-tick spacing', () => {
    expect(ask('band_width_ticks', 310)).toMatchObject({ proposed: 300, clamped: true });
    expect(ask('band_width_ticks', 30).kind).toBe('refused');
  });

  it('clamps notional 1000 to 250', () => {
    expect(ask('max_notional_usd', 1000)).toMatchObject({
      kind: 'strategy',
      proposed: 250,
      clamped: true,
    });
  });

  it('refuses above the hard ceiling and names it', () => {
    const r = ask('band_width_ticks', 2000);
    expect(r).toMatchObject({ kind: 'refused' });
    expect(r.kind === 'refused' && r.reason).toMatch(/1000/);
  });

  it('asks for the owner signature when width needs a mandate change', () => {
    expect(ask('band_width_ticks', 600)).toMatchObject({
      kind: 'needs_owner_signature',
      mandateField: 'maxWidthTicks',
      proposed: 600,
    });
  });

  it.each([NaN, Infinity, -Infinity, -5, 0, '300', null, undefined])('refuses value %s', (v) => {
    expect(ask('band_width_ticks', v).kind).toBe('refused');
  });

  it('refuses unknown params and extra keys', () => {
    expect(ask('withdraw', 1).kind).toBe('refused');
    expect(
      proposeChange(
        { param: 'swap_cap_usd', value: 1, rationale: 'x', limit: 9999 },
        mandate,
        current,
      ).kind,
    ).toBe('refused');
    expect(proposeChange('nope', mandate, current).kind).toBe('refused');
  });

  it('accepts WETH/USDT as a pool proposal and rejects other values', () => {
    const pool = (p: unknown) =>
      proposeChange({ param: 'pool', pool: p, rationale: 'test' }, mandate, current);
    expect(pool('WETH/USDT')).toMatchObject({
      kind: 'pool',
      current: 'WBTC/USDT',
      proposed: 'WETH/USDT',
    });
    expect(pool('ETH/USDC').kind).toBe('refused');
    expect(pool('WBTC/USDT').kind).toBe('refused');
    expect(ask('pool', 1).kind).toBe('refused'); // a number is not a pool
    expect(ask('band_width_ticks', 'WETH/USDT').kind).toBe('refused');
  });

  it('a numeric param sent as a string is refused, not coerced', () => {
    expect(ask('max_notional_usd', '250').kind).toBe('refused');
  });
});

describe('tools', () => {
  it('are exactly the 7 of ARCHITECTURE 9.1 with no money tool', () => {
    expect([...TOOL_NAMES].sort()).toEqual(
      [
        'get_hour_report',
        'get_market',
        'get_mandate',
        'get_pnl',
        'get_position',
        'get_recent_actions',
        'propose_change',
      ].sort(),
    );
    expect(TOOLS.map((t) => t.name).sort()).toEqual([...TOOL_NAMES].sort());
    for (const n of TOOL_NAMES) expect(n).not.toMatch(/sign|transfer|send|withdraw|pay|swap/i);
  });
});

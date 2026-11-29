import { DEFAULT_MANDATE, type StrategyParams } from '@bathom/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { newRun, type StepCtx } from '../src/loop';
import { DEFAULT_PARAMS } from '@bathom/shared';
import { step } from '../src/steps/params';

const row = (o: Partial<StrategyParams> = {}): StrategyParams => ({ ...DEFAULT_PARAMS, ...o });

/** One agent run; `at(block)` runs the step as that block and returns the params `decide` would use. */
function agent(latest: () => Promise<StrategyParams | null>, mandate = DEFAULT_MANDATE) {
  const run = newRun();
  const db = { latestParams: vi.fn(latest) };
  return {
    db,
    async at(block: bigint) {
      const ctx = {
        run,
        db,
        snap: { block },
        state: { mandate },
        params: { ...DEFAULT_PARAMS },
      } as unknown as StepCtx;
      await step(ctx);
      return ctx.params;
    },
  };
}

const logs = () => vi.spyOn(console, 'log').mockImplementation(() => {});
afterEach(() => vi.restoreAllMocks());

describe('params step', () => {
  it('uses DEFAULT_PARAMS when there is no row', async () => {
    const a = agent(async () => null);
    expect(await a.at(100n)).toEqual(DEFAULT_PARAMS);
  });

  it('a newer row changes the band width from the next read', async () => {
    let latest = row({ band_width_ticks: 120 });
    const a = agent(async () => latest);
    expect((await a.at(100n)).band_width_ticks).toBe(120);
    latest = row({ band_width_ticks: 240 });
    expect((await a.at(101n)).band_width_ticks).toBe(120); // within the read interval
    expect((await a.at(105n)).band_width_ticks).toBe(240);
    expect(a.db.latestParams).toHaveBeenCalledTimes(2);
  });

  it('clamps values above the mandate and logs the clamp once', async () => {
    const log = logs();
    const a = agent(async () =>
      row({ band_width_ticks: 399, max_notional_usd: 900, swap_cap_usd: 500 }),
    );
    const p = await a.at(100n);
    expect(p).toMatchObject({ band_width_ticks: 360, max_notional_usd: 250, swap_cap_usd: 50 });
    await a.at(105n);
    await a.at(110n);
    expect(log.mock.calls.filter(([m]) => String(m).includes('clamped'))).toHaveLength(1);
  });

  it('floors the width cap to the tick spacing', async () => {
    const a = agent(async () => row({ band_width_ticks: 400 }), {
      ...DEFAULT_MANDATE,
      maxWidthTicks: 400,
    });
    expect((await a.at(100n)).band_width_ticks).toBe(360);
  });

  it('keeps previous params and logs on a malformed row or db error, without throwing', async () => {
    const log = logs();
    let next: () => Promise<StrategyParams | null> = async () => row({ band_width_ticks: 120 });
    const a = agent(() => next());
    await a.at(100n);
    next = async () => {
      throw new Error('bad row');
    };
    expect((await a.at(105n)).band_width_ticks).toBe(120);
    next = async () => {
      throw new Error('supabase: down');
    };
    expect((await a.at(110n)).band_width_ticks).toBe(120);
    expect(log.mock.calls.filter(([m]) => String(m).includes('failed'))).toHaveLength(2);
  });
});

import { describe, expect, it, vi } from 'vitest';
import { createCache } from '../lib/cache';

describe('createCache', () => {
  it('shares one in-flight load between concurrent callers', async () => {
    const cache = createCache<number>(5_000, () => 0);
    const load = vi.fn(async () => 7);
    const results = await Promise.all([cache(load), cache(load), cache(load)]);
    expect(load).toHaveBeenCalledTimes(1);
    expect(results.map((r) => r.value)).toEqual([7, 7, 7]);
  });

  it('does not retry a failed load within one TTL, then serves stale or rethrows', async () => {
    let t = 0;
    const cache = createCache<number>(5_000, () => t);
    await cache(async () => 1);
    t = 6_000;
    const failing = vi.fn(async () => {
      throw new Error('429');
    });
    expect(await cache(failing)).toMatchObject({ value: 1, stale: true });
    t = 7_000;
    expect(await cache(failing)).toMatchObject({ value: 1, stale: true });
    expect(failing).toHaveBeenCalledTimes(1);

    const empty = createCache<number>(5_000, () => 0);
    await expect(empty(failing)).rejects.toThrow('429');
    await expect(empty(failing)).rejects.toThrow('429');
    expect(failing).toHaveBeenCalledTimes(2);
  });
});

describe('chat limiter reservation', () => {
  it('reserves tokens per call so parallel calls cannot overshoot the daily budget', async () => {
    const { createLimiter, DAILY_TOKEN_BUDGET, TOKEN_RESERVE } =
      await import('../lib/chat/ratelimit');
    const lim = createLimiter(() => 0);
    const slots = DAILY_TOKEN_BUDGET / TOKEN_RESERVE;
    for (let i = 0; i < slots; i++) expect(lim.check(`s${i}`)).toBe('ok');
    expect(lim.check('one-more')).toBe('budget');
    lim.addTokens(1_000 - TOKEN_RESERVE); // one call settles at 1k real tokens: 49k free, still short
    expect(lim.check('one-more')).toBe('budget');
    lim.addTokens(1_000 - TOKEN_RESERVE); // a second one: 98k free
    expect(lim.check('one-more')).toBe('ok');
  });
});

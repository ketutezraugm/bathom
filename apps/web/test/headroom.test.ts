import { describe, expect, it } from 'vitest';
import { DEFAULT_MANDATE } from '@bathom/shared';
import { headroom } from '../components/console/vault/headroom';

describe('headroom', () => {
  it('reads width, notional and stop-loss distance against the mandate', () => {
    const h = headroom(DEFAULT_MANDATE, { width: 100, value: 100_000000n, hwm: 100_000000n });
    expect(h.widthPct).toBe(25); // 100 of 400 ticks
    expect(h.notionalPct).toBe(40); // $100 of $250
    expect(h.stopLossPct).toBe(10); // trips below 90% of hwm
  });

  it('is zero stop-loss distance at or under the threshold and handles an empty vault', () => {
    expect(
      headroom(DEFAULT_MANDATE, { width: 0, value: 89_000000n, hwm: 100_000000n }).stopLossPct,
    ).toBe(0);
    expect(headroom(DEFAULT_MANDATE, { width: 0, value: 0n, hwm: 0n }).stopLossPct).toBeNull();
  });
});

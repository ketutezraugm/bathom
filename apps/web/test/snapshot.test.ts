import { describe, expect, it } from 'vitest';
import type { Snapshot } from '@bathom/shared';
import { snapshotHandler } from '../lib/chain';

const snap = { block: 7n, tick: -1 } as Snapshot;

describe('snapshotHandler', () => {
  it('serves fresh, then the last good copy as stale, 503 with none', async () => {
    let t = 0;
    let fail = false;
    const get = snapshotHandler(
      async () => {
        if (fail) throw new Error('rpc down');
        return snap;
      },
      5_000,
      () => t,
    );

    expect(await (await get()).json()).toMatchObject({ block: '7', stale: false });

    fail = true;
    t = 10_000;
    expect(await (await get()).json()).toMatchObject({
      block: '7',
      stale: true,
      asOf: new Date(0).toISOString(),
    });

    const cold = await snapshotHandler(() => Promise.reject(new Error('rpc down')))();
    expect(cold.status).toBe(503);
    expect(await cold.json()).toEqual({ error: 'snapshot unavailable: rpc down' });
  });
});

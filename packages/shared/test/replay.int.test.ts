/* eslint-disable @typescript-eslint/no-non-null-assertion -- arrays are sized by construction */
import { describe, expect, it } from 'vitest';
import { getClient, readSnapshot } from '../src/chain';
import { IncompleteReplay, replayHour, replayRequests } from '../src/chain/replay';

describe.skipIf(!process.env.RPC_URL)('hour replay (mainnet)', () => {
  // Pinned window: T08 read 30793800, so history there is served.
  const to = 30_793_800n;
  const from = to - 1_799n;

  it('replays 1,800 blocks under 120 s on the public RPC (rate-limited, ~27 blocks/s) and matches the archive path (S-METER-1)', async () => {
    const r0 = replayRequests();
    const t0 = performance.now();
    const samples = await replayHour(from, to);
    const secs = (performance.now() - t0) / 1000;
    console.log(`replay 1800 blocks: ${secs.toFixed(1)} s, ${replayRequests() - r0} http requests`);
    expect(samples).toHaveLength(1800);
    samples.forEach((s, i) => expect(s.blockNumber).toBe(from + BigInt(i)));
    expect(samples.every((s) => /^0x[0-9a-f]{64}$/.test(s.blockHash))).toBe(true);
    expect(samples.every((s) => s.tokenId === 0n && !s.paused && s.position === null)).toBe(true);

    // 10 evenly spaced blocks, plus both ends
    const picks = [0, 1, 199, 400, 611, 900, 1177, 1400, 1650, 1799];
    for (const i of picks) {
      const s = samples[i]!;
      const a = await readSnapshot({ block: s.blockNumber });
      expect({ p: s.sqrtPriceX96, t: s.tick, l: s.liquidity, r: s.refTick }).toEqual({
        p: a.sqrtPriceX96,
        t: a.tick,
        l: a.liquidity,
        r: a.referenceTick,
      });
    }
    expect(secs).toBeLessThan(120);
  }, 300_000);

  it('throws IncompleteReplay on a failed chunk and returns no samples', async () => {
    const client = { ...getClient(), getLogs: () => Promise.reject(new Error('boom')) };
    await expect(replayHour(from, from + 99n, { client } as never)).rejects.toBeInstanceOf(
      IncompleteReplay,
    );
  });
});

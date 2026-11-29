import { POOL, readSnapshot, readTickMap, type Snapshot } from '@bathom/shared';
import { createCache } from './cache';

// Chain payloads carry bigints; JSON gets them as decimal strings.
export const json = (body: unknown, status = 200) =>
  new Response(
    JSON.stringify(body, (_, v) => (typeof v === 'bigint' ? v.toString() : v)),
    {
      status,
      headers: { 'content-type': 'application/json' },
    },
  );

export function snapshotHandler(
  read: () => Promise<Snapshot>,
  ttlMs = 5_000,
  now: () => number = Date.now,
) {
  const cached = createCache<Snapshot>(ttlMs, now);
  return async () => {
    try {
      const { value, asOf, stale } = await cached(read);
      return json({ ...value, stale, asOf: new Date(asOf).toISOString() });
    } catch (e) {
      return json({ error: `snapshot unavailable: ${(e as Error).message}` }, 503);
    }
  };
}

const vault = process.env.VAULT_ADDRESS as `0x${string}` | undefined;
export const snapshot = snapshotHandler(() => readSnapshot({ vault: vault || undefined }));

const cachedTicks = createCache<Awaited<ReturnType<typeof readTickMap>>>(30_000);
export const ticks = async () => {
  try {
    return json((await cachedTicks(() => readTickMap(POOL))).value);
  } catch (e) {
    return json({ error: `ticks unavailable: ${(e as Error).message}` }, 503);
  }
};
